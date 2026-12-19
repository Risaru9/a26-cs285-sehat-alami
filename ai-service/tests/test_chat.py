import os
import unittest
from types import SimpleNamespace
from unittest.mock import patch

import httpx2
from fastapi.testclient import TestClient

from app.main import app


class ChatTests(unittest.TestCase):
    def setUp(self):
        self.enterContext(
            patch.dict(
                os.environ,
                {"APP_ENV": "test", "AI_SERVICE_API_KEY": "", "CHAT_PROVIDER": "gemini", "GEMINI_API_KEY": "test-only", "GEMINI_MODEL": "demo-model"},
            )
        )
        self.provider = self.enterContext(patch("app.main.genai.Client"))
        self.models = self.provider.return_value.__enter__.return_value.models
        self.models.embed_content.side_effect = self.embed
        self.models.generate_content.return_value.text = (
            '{"answer":"Pengingat muncul di dashboard.", "source_ids":["demo-reminder"]}'
        )

    @staticmethod
    def embed(*, model, contents, config):
        vectors = [[1, 0, 0] if "pengingat" in text.lower() else [0, 1, 0] for text in contents]
        return SimpleNamespace(embeddings=[SimpleNamespace(values=vector) for vector in vectors])

    def test_returns_retrieved_source_and_builds_index_once(self):
        with TestClient(app) as http:
            for _ in range(2):
                response = http.post("/chat/answer", json={"topic": "booking_reminders"})
                self.assertEqual(response.status_code, 200)
                self.assertEqual(response.json()["status"], "answered")
                self.assertEqual(response.json()["sources"][0]["id"], "demo-reminder")
                self.assertTrue(response.json()["is_simulated"])
        self.assertEqual(self.models.embed_content.call_count, 3)

    def test_source_outside_retrieval_is_rejected(self):
        self.models.generate_content.return_value.text = (
            '{"answer":"Sumber lain.", "source_ids":["demo-return-metric"]}'
        )
        with TestClient(app) as http:
            result = http.post("/chat/answer", json={"topic": "booking_reminders"}).json()
        self.assertEqual((result["status"], result["sources"]), ("insufficient_context", []))

    def test_answer_that_only_repeats_question_is_rejected(self):
        self.models.generate_content.return_value.text = (
            '{"answer":"Kapan dan di mana admin melihat pengingat booking", "source_ids":["demo-reminder"]}'
        )
        with TestClient(app) as http:
            result = http.post("/chat/answer", json={"topic": "booking_reminders"}).json()
        self.assertEqual((result["status"], result["sources"]), ("insufficient_context", []))

    def test_no_relevant_source_skips_generation(self):
        def mismatched_embedding(**request):
            if request["config"].task_type == "RETRIEVAL_QUERY":
                return SimpleNamespace(embeddings=[SimpleNamespace(values=[0, 0, 1])])
            return self.embed(**request)

        self.models.embed_content.side_effect = mismatched_embedding
        with TestClient(app) as http:
            response = http.post("/chat/answer", json={"topic": "return_visit_metric"})
        self.assertEqual(response.json()["status"], "insufficient_context")
        self.models.generate_content.assert_not_called()

    def test_extra_user_text_does_not_reach_provider_or_response(self):
        with TestClient(app) as http:
            response = http.post(
                "/chat/answer", json={"topic": "booking_reminders", "question": "demo-private"}
            )
        self.assertEqual(response.status_code, 422)
        self.assertNotIn("demo-private", response.text)
        self.models.embed_content.assert_not_called()

    def test_timeout_returns_service_unavailable(self):
        self.models.embed_content.side_effect = httpx2.ReadTimeout("provider-detail")
        with TestClient(app) as http:
            response = http.post("/chat/answer", json={"topic": "booking_reminders"})
        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.json()["error"]["code"], "CHAT_UNAVAILABLE")
        self.assertNotIn("provider-detail", response.text)

    def test_free_question_is_not_forwarded_to_gemini(self):
        with TestClient(app) as http:
            response = http.post("/chat/answer", json={"question": "Pengingat booking muncul kapan?"})
        self.assertEqual(response.status_code, 503)
        self.models.embed_content.assert_not_called()
        self.models.generate_content.assert_not_called()

    def test_missing_key_leaves_health_available(self):
        with patch.dict(os.environ, {"GEMINI_API_KEY": ""}), TestClient(app) as http:
            self.assertEqual(http.get("/health").json(), {"status": "ok", "chat_configured": False, "insight_configured": False})
            self.assertEqual(
                http.post("/chat/answer", json={"topic": "booking_reminders"}).status_code, 503
            )
        self.provider.assert_not_called()
