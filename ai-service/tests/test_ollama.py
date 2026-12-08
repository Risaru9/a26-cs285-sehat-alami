import json
import os
import unittest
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
                    "OLLAMA_CHAT_MODEL": OLLAMA_CHAT_MODEL,
                    "GEMINI_API_KEY": "must-not-be-used",
                },
            )
        )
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
            vectors = [
                [0, 0, 1] if self.no_match and text.startswith("Instruct:")
                else ([1, 0, 0] if "pengingat" in text.lower() else [0, 1, 0])
                for text in payload["input"]
            ]
            return httpx2.Response(200, json={"embeddings": vectors})
        self.assertEqual(path, "/api/chat")
        self.assertEqual(payload["model"], OLLAMA_CHAT_MODEL)
        self.assertEqual(set(payload["format"]["required"]), {"answer", "source_ids"})
        context = json.loads(payload["messages"][1]["content"])
        source_ids = [source["id"] for source in context["references"]]
        expected = "demo-reminder" if "pengingat" in context["question"] else "demo-return-metric"
        self.assertEqual(source_ids, [expected])
        return httpx2.Response(
            200,
            json={
                "done": True,
                "done_reason": "length" if self.truncate_reply else "stop",
                "message": {"content": json.dumps({"answer": "Jawaban simulasi.", "source_ids": source_ids})},
            },
        )

    def test_local_flow_uses_two_models_and_reuses_index(self):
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
