import json
import os
from contextlib import asynccontextmanager
from pathlib import Path
from threading import Lock
from typing import Literal

import faiss
import httpx2
import numpy as np
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from google import genai
from google.genai import errors, types
from pydantic import BaseModel, ConfigDict

from .providers import OLLAMA_CHAT_MODEL, ChatModels, GeminiModels, GroundedAnswer, OllamaModels


QUESTIONS = {
    "booking_reminders": "Kapan dan di mana admin melihat pengingat booking?",
    "return_visit_metric": "Bagaimana definisi kunjungan ulang dalam 30 hari?",
}
INSUFFICIENT = {
    "status": "insufficient_context",
    "answer": "Referensi yang tersedia belum cukup untuk menjawab pertanyaan ini.",
    "sources": [],
    "is_simulated": True,
}


class ChatRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    topic: Literal["booking_reminders", "return_visit_metric"]


class RagService:
    def __init__(self, models: ChatModels):
        self.models = models
        self.sources = json.loads(
            Path(__file__).with_name("demo_sources.json").read_text(encoding="utf-8")
        )
        self.index = None
        self.index_lock = Lock()

    def embed(self, texts: list[str], *, query: bool = False) -> np.ndarray:
        raw = self.models.embed(texts, query=query)
        try:
            vectors = np.array(raw, dtype=np.float32)
        except TypeError as exc:
            raise ValueError("Invalid embedding response") from exc
        if (
            vectors.ndim != 2
            or vectors.shape[0] != len(texts)
            or not np.isfinite(vectors).all()
        ):
            raise ValueError("Invalid embedding response")
        norms = np.linalg.norm(vectors, axis=1)
        if not np.isfinite(norms).all() or np.any(norms == 0):
            raise ValueError("Invalid embedding norm")
        faiss.normalize_L2(vectors)
        return vectors

    def retrieve(self, question: str) -> list[dict]:
        with self.index_lock:
            if self.index is None:
                vectors = self.embed([source["text"] for source in self.sources])
                index = faiss.IndexFlatIP(vectors.shape[1])
                index.add(vectors)
                self.index = index
        query = self.embed([question], query=True)
        if query.shape[1] != self.index.d:
            raise ValueError("Embedding dimensions do not match")
        scores, positions = self.index.search(query, min(2, len(self.sources)))
        # shortcut: calibrate this demo threshold with labeled retrieval cases before integration.
        return [
            self.sources[position]
            for score, position in zip(scores[0], positions[0])
            if position >= 0 and score >= 0.45
        ]

    def answer(self, topic: str) -> dict:
        question = QUESTIONS[topic]
        retrieved = self.retrieve(question)
        if not retrieved:
            return INSUFFICIENT
        response = self.models.generate(
            json.dumps({"question": question, "references": retrieved}, ensure_ascii=False)
        )
        if not response:
            return INSUFFICIENT
        result = GroundedAnswer.model_validate_json(response)
        by_id = {source["id"]: source for source in retrieved}
        if not result.answer.strip() or not result.source_ids or any(
            source_id not in by_id for source_id in result.source_ids
        ):
            return INSUFFICIENT
        return {
            "status": "answered",
            "answer": result.answer.strip(),
            "sources": [
                {key: by_id[source_id][key] for key in ("id", "title", "version")}
                for source_id in dict.fromkeys(result.source_ids)
            ],
            "is_simulated": True,
        }


@asynccontextmanager
async def lifespan(app: FastAPI):
    provider = os.getenv("CHAT_PROVIDER", "gemini").strip().lower()
    app.state.rag = None
    if provider == "ollama":
        model = os.getenv("OLLAMA_CHAT_MODEL", OLLAMA_CHAT_MODEL).strip()
        if not model or model.lower().endswith((":cloud", "-cloud")):
            raise ValueError("OLLAMA_CHAT_MODEL must name an installed local model")
        with httpx2.Client(
            base_url="http://127.0.0.1:11434", timeout=httpx2.Timeout(60.0, connect=2.0),
            trust_env=False,
        ) as client:
            app.state.rag = RagService(OllamaModels(client, model))
            yield
        return
    if provider != "gemini":
        raise ValueError("CHAT_PROVIDER must be gemini or ollama")

    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    model = os.getenv("GEMINI_MODEL", "gemini-3.8-flash").strip()
    if not api_key or not model:
        yield
        return
    with genai.Client(
        api_key=api_key,
        http_options=types.HttpOptions(
            timeout=10_000, retry_options=types.HttpRetryOptions(attempts=1)
        ),
    ) as client:
        app.state.rag = RagService(GeminiModels(client, model))
        yield


app = FastAPI(title="Sehat Alami AI Service", lifespan=lifespan)


@app.exception_handler(RequestValidationError)
async def invalid_request(_request: Request, _error: RequestValidationError):
    return JSONResponse(
        status_code=422,
        content={"error": {"code": "INVALID_TOPIC", "message": "Pilih topik demo yang tersedia."}},
    )


@app.get("/health")
def health(request: Request):
    return {"status": "ok", "chat_configured": request.app.state.rag is not None}


@app.post("/chat/answer")
def chat(request: Request, payload: ChatRequest):
    service = request.app.state.rag
    if service is not None:
        try:
            return service.answer(payload.topic)
        except (errors.APIError, httpx2.HTTPError, ValueError):
            pass
    return JSONResponse(
        status_code=503,
        content={
            "error": {
                "code": "CHAT_UNAVAILABLE",
                "message": "Layanan chatbot belum tersedia. Periksa konfigurasi atau coba lagi.",
            }
        },
    )
