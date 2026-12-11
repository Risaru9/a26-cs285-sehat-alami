import json
import os
import unittest
from pathlib import Path
from unittest.mock import patch

import httpx2
from fastapi.testclient import TestClient

from app.main import app
from app.providers import OLLAMA_CHAT_MODEL, OLLAMA_EMBED_MODEL


class OllamaTests(unittest.TestCase):
    def setUp(self):
        self.enterContext(
            patch.dict(
                os.environ,
                {
                    "CHAT_PROVIDER": "ollama",
                    "GEMINI_API_KEY": "must-not-be-used",
                },
            )
        )
        os.environ.pop("OLLAMA_CHAT_MODEL", None)
        self.gemini = self.enterContext(patch("app.main.genai.Client"))
        self.ollama = httpx2.Client(
            base_url="http://127.0.0.1:11434", transport=httpx2.MockTransport(self.respond)
        )
        self.addCleanup(self.ollama.close)
        self.enterContext(patch("app.main.httpx2.Client", return_value=self.ollama))
        self.requests = []
        self.no_match = False
        self.break_provider = False
        self.truncate_reply = False

    def respond(self, request):
        payload = json.loads(request.content)
        path = request.url.path
        self.requests.append((path, payload))
        self.assertEqual(request.url.host, "127.0.0.1")
        self.assertNotIn("authorization", request.headers)
        self.assertNotIn("must-not-be-used", request.content.decode())
        if self.break_provider:
            return httpx2.Response(404, json={"error": "local-model-missing"})
        if path == "/api/embed":
            self.assertEqual(payload["model"], OLLAMA_EMBED_MODEL)
            vectors = []
            for text in payload["input"]:
                if self.no_match and text.startswith("Instruct:"):
                    vector = [0, 0, 0, 1]
                elif "pengingat" in text.lower():
                    vector = [1, 0, 0, 0]
                elif "katalog" in text.lower():
                    vector = [0, 0, 1, 0]
                else:
                    vector = [0, 1, 0, 0]
                vectors.append(vector)
            return httpx2.Response(200, json={"embeddings": vectors})
        self.assertEqual(path, "/api/chat")
        self.assertEqual(payload["model"], OLLAMA_CHAT_MODEL)
        self.assertEqual(set(payload["format"]["required"]), {"answer", "source_ids"})
        context = json.loads(payload["messages"][1]["content"])
        source_ids = [source["id"] for source in context["references"]]
        if "pengingat" in context["question"].lower():
            expected = "demo-reminder"
        elif "katalog" in context["question"].lower():
            expected = "demo-services"
        else:
            expected = "demo-return-metric"
        self.assertEqual(source_ids, [expected])
        return httpx2.Response(
            200,
            json={
                "done": True,
                "done_reason": "length" if self.truncate_reply else "stop",
                "message": {"content": json.dumps({"answer": "Jawaban simulasi.", "source_ids": source_ids})},
            },
        )

    def test_local_flow_uses_default_model_and_reuses_index(self):
        with TestClient(app) as http:
            self.assertEqual(http.get("/health").json(), {"status": "ok", "chat_configured": True})
            for topic, source in [
                ("booking_reminders", "demo-reminder"),
                ("return_visit_metric", "demo-return-metric"),
            ]:
                response = http.post("/chat/answer", json={"topic": topic})
                self.assertEqual(response.status_code, 200)
                self.assertEqual(response.json()["status"], "answered")
                self.assertEqual(response.json()["sources"][0]["id"], source)
                self.assertTrue(response.json()["is_simulated"])
        paths = [path for path, _ in self.requests]
        self.assertEqual(paths, ["/api/embed", "/api/embed", "/api/chat", "/api/embed", "/api/chat"])
        self.assertTrue(self.requests[1][1]["input"][0].startswith("Instruct:"))
        self.assertFalse(self.requests[0][1]["input"][0].startswith("Instruct:"))
        self.gemini.assert_not_called()

    def test_no_relevant_source_skips_local_generation(self):
        self.no_match = True
        with TestClient(app) as http:
            response = http.post("/chat/answer", json={"topic": "booking_reminders"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["status"], "insufficient_context")
        self.assertEqual(response.json()["sources"], [])
        self.assertNotIn("/api/chat", [path for path, _ in self.requests])

    def test_rejects_extra_text_before_any_provider_call(self):
        with TestClient(app) as http:
            response = http.post(
                "/chat/answer", json={"topic": "booking_reminders", "question": "demo-private"}
            )
        self.assertEqual(response.status_code, 422)
        self.assertNotIn("demo-private", response.text)
        self.assertFalse(self.requests)

    def test_missing_model_returns_503_without_cloud_fallback(self):
        self.break_provider = True
        with TestClient(app) as http:
            response = http.post("/chat/answer", json={"topic": "booking_reminders"})
        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.json()["error"]["code"], "CHAT_UNAVAILABLE")
        self.assertNotIn("local-model-missing", response.text)
        self.gemini.assert_not_called()

    def test_truncated_local_answer_is_not_served(self):
        self.truncate_reply = True
        with TestClient(app) as http:
            response = http.post("/chat/answer", json={"topic": "booking_reminders"})
        self.assertEqual(response.status_code, 503)
        self.assertNotIn("Jawaban simulasi.", response.text)

    def test_free_questions_route_three_intents_to_scoped_sources(self):
        cases = [
            ("Pengingat reservasi muncul berapa menit sebelum jadwal?", "booking", "demo-reminder"),
            ("No-show masuk perhitungan kunjungan ulang nggak?", "kunjungan_ulang", "demo-return-metric"),
            ("Apa saja jenis terapi yang ada di katalog Sehat Alami?", "informasi_layanan", "demo-services"),
        ]
        with TestClient(app) as http:
            for question, intent, source_id in cases:
                with self.subTest(question=question):
                    response = http.post("/chat/answer", json={"question": question})
                    self.assertEqual(response.status_code, 200)
                    answer = response.json()
                    self.assertEqual((answer["status"], answer["intent"]), ("answered", intent))
                    self.assertEqual([source["id"] for source in answer["sources"]], [source_id])
                    self.assertEqual(json.loads(self.requests[-1][1]["messages"][1]["content"])["question"], question)

    def test_service_complaint_routes_to_human_guidance(self):
        with TestClient(app) as http:
            response = http.post(
                "/chat/answer", json={"question": "Saya kecewa dengan pelayanan admin, mau lapor ke pemilik."}
            )
        self.assertEqual(response.status_code, 200)
        answer = response.json()
        self.assertEqual((answer["status"], answer["intent"], answer["sources"]), (
            "handoff_required", "keluhan_layanan", [],
        ))
        self.assertIn("pemilik", answer["answer"])
        self.assertFalse(self.requests)

    def test_ten_out_of_scope_questions_are_refused_before_ollama(self):
        questions = json.loads(Path(__file__).with_name("out_of_scope.json").read_text(encoding="utf-8"))
        self.assertEqual(len(set(questions)), 10)
        with TestClient(app) as http:
            for question in questions:
                with self.subTest(question=question):
                    response = http.post("/chat/answer", json={"question": question})
                    self.assertEqual(response.status_code, 200)
                    answer = response.json()
                    self.assertEqual((answer["status"], answer["intent"], answer["sources"]), (
                        "out_of_scope", "di_luar_konteks", [],
                    ))
                    self.assertTrue(answer["answer"].startswith("Maaf, "))
        self.assertFalse(self.requests)

    def test_free_question_rejects_blank_or_long_input(self):
        with TestClient(app) as http:
            for question in ("   ", "a" * 401):
                with self.subTest(size=len(question)):
                    response = http.post("/chat/answer", json={"question": question})
                    self.assertEqual(response.status_code, 422)
                    self.assertNotIn(question, response.text)
        self.assertFalse(self.requests)
