import json
import logging
import os
import re
import secrets
from collections import Counter
from contextlib import ExitStack, asynccontextmanager
from datetime import date, datetime
from pathlib import Path
from threading import Lock
from typing import Annotated, Literal
from urllib.parse import urlsplit

import faiss
import httpx2
import numpy as np
from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import FileResponse, JSONResponse
from fastapi.security import APIKeyHeader
from fastapi.staticfiles import StaticFiles
from google import genai
from google.genai import errors, types
from dotenv import load_dotenv
from pydantic import BaseModel, ConfigDict, StringConstraints, model_validator

from .intents import OUT_OF_SCOPE, classify_intent, normalize_question, train_intent
from .operational_context import METRIC_LABELS, OperationalContext, answer_backend_context
from .providers import GEMINI_BUSINESS_MODEL, OLLAMA_CHAT_MODEL, OLLAMA_EMBED_MODEL, ChatModels, GeminiBusinessAdvisor, GeminiModels, GroundedAnswer, OllamaModels
from .question_policy import CODING, FINANCE_WORDS, PERIOD_HINT, SENSITIVE, check_question, policy_reply
from .visit_stats import SOURCE as VISIT_SOURCE
from .visit_stats import WIB, answer_visit_stats, booking_events, matched_month_windows, service_visit_counts, format_date, visit_comparison_lines


QUESTIONS = {
    "booking_reminders": "Kapan dan di mana admin melihat pengingat booking?",
    "return_visit_metric": "Bagaimana definisi kunjungan ulang dalam 30 hari?",
}
logger = logging.getLogger(__name__)
TOPIC_SOURCES = {
    "booking_reminders": "demo-reminder",
    "return_visit_metric": "demo-return-metric",
}
INTENT_SOURCES = {
    "booking": TOPIC_SOURCES["booking_reminders"],
    "kunjungan_ulang": TOPIC_SOURCES["return_visit_metric"],
    "informasi_layanan": "demo-services",
}
INTENT_REPLIES = {
    OUT_OF_SCOPE: (
        "out_of_scope",
        "Maaf, saya hanya bisa membantu soal pengingat booking, kunjungan ulang, statistik kunjungan, "
        "performa bisnis, informasi layanan, dan pengaduan layanan Sehat Alami.",
    ),
    "keluhan_layanan": (
        "handoff_required",
        "Silakan sampaikan keluhan pelayanan kepada PIC atau pemilik Sehat Alami melalui kanal resmi UMKM.",
    ),
}
INSUFFICIENT = {
    "status": "insufficient_context",
    "answer": "Referensi yang tersedia belum cukup untuk menjawab pertanyaan ini.",
    "sources": [],
    "is_simulated": True,
}


class TopicRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    topic: Literal["booking_reminders", "return_visit_metric"]


class QuestionRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    question: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=400)]
    context: OperationalContext | None = None

    @model_validator(mode="after")
    def check_context(self):
        if "context" in self.model_fields_set and self.context is None:
            raise ValueError("Context tidak boleh null")
        return self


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

    def retrieve(self, question: str, source_id: str) -> list[dict]:
        with self.index_lock:
            if self.index is None:
                vectors = self.embed([source["text"] for source in self.sources])
                index = faiss.IndexFlatIP(vectors.shape[1])
                index.add(vectors)
                self.index = index
        query = self.embed([question], query=True)
        if query.shape[1] != self.index.d:
            raise ValueError("Embedding dimensions do not match")
        scores, positions = self.index.search(query, len(self.sources))
        # shortcut: calibrate this demo threshold with labeled retrieval cases before integration.
        return [
            self.sources[position]
            for score, position in zip(scores[0], positions[0])
            if position >= 0 and score >= 0.45 and self.sources[position]["id"] == source_id
        ]

    def answer(self, question: str, source_id: str, *, statistics: dict | None = None) -> dict:
        retrieved = self.retrieve(question, source_id)
        if not retrieved:
            return INSUFFICIENT
        context = {"question": question, "references": retrieved}
        if statistics is not None:
            context.update(statistics)
        response = self.models.generate(json.dumps(context, ensure_ascii=False))
        if not response:
            return INSUFFICIENT
        result = GroundedAnswer.model_validate_json(response)
        answer = result.answer.strip()
        by_id = {source["id"]: source for source in retrieved}
        if (
            not answer
            or "```" in answer
            or FINANCE_WORDS.search(normalize_question(answer))
            or answer.rstrip("?.! ").casefold() == question.rstrip("?.! ").casefold()
            or not result.source_ids
            or any(source_id not in by_id for source_id in result.source_ids)
            or (
                statistics is not None
                and re.search(r"\d|\b(?:rupiah|ribu|juta|miliar|triliun)\b", answer, re.I)
            )
        ):
            return INSUFFICIENT
        return {
            "status": "answered",
            "answer": answer,
            "sources": [
                {key: by_id[source_id][key] for key in ("id", "title", "version")}
                for source_id in dict.fromkeys(result.source_ids)
            ],
            "is_simulated": True,
        }


def answer_business_performance(service: RagService, question: str) -> dict:
    intent = "ringkasan_performa"
    if not re.search(r"\bbulan (?:ini|berjalan)\b", question):
        status = "insufficient_context" if PERIOD_HINT.search(question) else "needs_clarification"
        return policy_reply(status, intent, "Pilih bulan ini atau bandingkan dengan bulan lalu.")
    today = datetime.now(WIB).date()
    previous_window, current_window = matched_month_windows(today)
    compare = bool(re.search(r"\bbulan (?:lalu|kemarin|sebelumnya)\b", question))
    window = current_window if compare else (today.replace(day=1), today)
    month_start = today.replace(day=1)

    def totals(selected_window):
        events = booking_events(month_start, *selected_window)
        outcomes = Counter(event["event_type"] for event in events)
        return {"booking": len(events), "kunjungan_selesai": outcomes["visit_completed"],
                "no_show": outcomes["booking_no_show"]}

    current = totals(window)
    lines = [f"Ringkasan operasional simulasi {format_date(window[0])}–{format_date(window[1])} WIB."]
    indicators = current
    priority = "Kelengkapan status booking dan kunjungan"
    if compare:
        previous = totals(previous_window)
        changes = {key: current[key] - previous[key] for key in current}
        lines.append(f"Bulan lalu: {format_date(previous_window[0])}–{format_date(previous_window[1])} WIB.")
        lines.extend(f"• {key.replace('_', ' ')}: {previous[key]} → {current[key]} ({changes[key]:+d})." for key in current)
        lines.extend(visit_comparison_lines(*service_visit_counts(previous_window, current_window)))
        indicators = changes
        if changes["no_show"] > 0:
            priority = "No-show meningkat: cek konfirmasi dan pengingat booking"
        elif changes["kunjungan_selesai"] < 0:
            priority = "Kunjungan selesai menurun: cek status booking"
    else:
        lines.extend(f"• {key.replace('_', ' ')}: {value}." for key, value in current.items())
        if current["no_show"]:
            priority = "Booking tidak hadir: cek konfirmasi dan pengingat booking"
    result = {"status": "answered", "intent": intent, "answer": "\n".join(lines),
              "sources": [VISIT_SOURCE], "is_simulated": True}
    return add_operational_advice(service, result, {"prioritas": priority, "indikator": indicators})


def add_operational_advice(service: RagService, report: dict, summary: dict) -> dict:
    priority = summary["prioritas"]
    report["answer"] += f"\n\nPrioritas operasional: {priority}."
    priority_text = normalize_question(priority)
    if "no-show" in priority_text or "tidak hadir" in priority_text:
        source_id = "demo-service-no-show"
    elif "pelanggan kembali" in priority_text or "tindak lanjut" in priority_text:
        source_id = "demo-customer-followup"
    else:
        source_id = "demo-performance-guide"
    try:
        advice = service.answer(
            f"Prioritas: {priority}. Gunakan referensi {source_id} untuk menyebut satu tindakan "
            f"admin yang konkret. Jangan membahas indikator lain atau mengklaim perubahan baru. "
            f"Isi source_ids dengan {source_id}.",
            source_id,
            statistics={"ringkasan_performa": {"prioritas": priority}},
        )
        if advice["status"] == "answered" and normalize_question(advice["answer"]).rstrip(".") != priority.casefold():
            return {
                **report,
                "answer": report["answer"] + "\n\nSaran Qwen dari panduan operasional: " + advice["answer"],
                "sources": report["sources"] + advice["sources"],
                "is_simulated": True,
            }
    except (errors.APIError, httpx2.HTTPError, ValueError):
        pass
    return {
        **report,
        "status": "partial_answer",
        "answer": report["answer"] + "\n\nSaran Qwen belum tersedia.",
    }


def add_gemini_advice(advisor: GeminiBusinessAdvisor | None, report: dict, summary: dict, context: OperationalContext) -> dict:
    facts = {}
    labels = {}
    for group, prefix in (("indikator", "Tercatat"), ("perubahan", "Perubahan periode setara")):
        for key, value in summary.get(group, {}).items():
            if key in METRIC_LABELS and type(value) is int:
                facts[key] = {"jenis": group, "nilai": value}
                labels[key] = f"{prefix} {METRIC_LABELS[key]}: {value:+d}" if group == "perubahan" else f"{METRIC_LABELS[key].capitalize()}: {value}"
    prediction = context.predictions
    if prediction:
        for key, value, label in (
            ("prediction_priorities", prediction.potential, "Prioritas tindak lanjut DS"),
            ("prediction_insufficient", prediction.insufficient, "Riwayat belum cukup"),
            ("prediction_failed", prediction.failed, "Skor gagal dihitung"),
            ("prediction_pending", prediction.evaluation_pending, "Menunggu evaluasi aktual"),
        ):
            if value is not None:
                facts[key] = {"jenis": "prediksi", "nilai": value}
                labels[key] = f"{label} (acuan {format_date(prediction.reference_date)}): {value}"
    # The cloud receives only validated aggregate counts, never a raw chat message or patient records.
    priority=summary["prioritas"]
    incomplete_comparison=bool(context.is_simulated and "perubahan" in summary and prediction and prediction.latest_data_date
                               and context.generated_at and prediction.latest_data_date<context.generated_at.astimezone(WIB).date())
    if incomplete_comparison:
        priority="Verifikasi kelengkapan periode observasi sebelum menyimpulkan perubahan aktivitas"
    payload = {"fakta": facts, "prioritas": priority, "data_simulasi": context.is_simulated,
               "observasi_perbandingan_belum_lengkap": incomplete_comparison,
               "prediksi_perlu_diperbarui": bool(prediction and prediction.needs_refresh),
               "periode_prediksi_berakhir": bool(prediction and prediction.forecast_expired)}
    if prediction and prediction.latest_data_date:
        payload["data_tersedia_hingga"] = prediction.latest_data_date.isoformat()
    report = {**report, "answer": report["answer"] + f"\n\nPrioritas operasional: {priority}."}
    if prediction and prediction.latest_data_date:
        report["answer"] += f"\nData tercatat hingga {format_date(prediction.latest_data_date)}."
    if incomplete_comparison:
        report["answer"] += " Cakupan perbandingan data simulasi belum lengkap. Periksa kelengkapan catatan sebelum menyimpulkan tren bisnis."
    failure = "Periksa konfigurasi layanan dan ketersediaan data."
    if advisor and facts:
        try:
            recommendations = advisor.generate(json.dumps(payload, ensure_ascii=False)).recommendations
            seen = set()
            lines = []
            for recommendation in recommendations:
                action = recommendation.action.strip()
                insight = recommendation.insight.strip()
                combined = insight + " " + action
                if (recommendation.metric not in labels or recommendation.metric in seen or min(len(action),len(insight)) < 8
                    or re.search(r"\d|```", combined) or FINANCE_WORDS.search(combined.casefold())
                    or CODING.search(combined.casefold()) or SENSITIVE.search(combined.casefold())):
                    continue
                seen.add(recommendation.metric)
                lines.append(f"• {labels[recommendation.metric]} — {insight}\n  Tindakan: {action}")
            if not lines:
                raise ValueError("No valid business recommendation")
            sources = list(report["sources"])
            if prediction and any(key.startswith("prediction_") for key in seen) and not any(source["id"] == "prediction-summary" for source in sources):
                sources.append({"id": "prediction-summary", "title": "Ringkasan hasil model kunjungan ulang DS", "version": prediction.model_version})
            return {**report, "answer": report["answer"] + "\n\nRekomendasi Gemini:\n" + "\n".join(lines),
                    "generation_provider": "gemini", "generation_model": advisor.model,
                    "sources": [*sources, {"id": "gemini-business-advice", "title": "Gemini · rekomendasi berdasarkan ringkasan operasional", "version": advisor.model}]}
        except errors.APIError as error:
            logger.warning("Gemini advice request failed (status=%s)", error.code)
            if error.code == 429:
                failure = "Batas permintaan atau kuota Gemini tercapai. Coba kembali setelah kuota tersedia."
            elif error.code in (401, 403):
                failure = "Akses Gemini ditolak. Hubungi pengelola untuk memeriksa konfigurasi."
            elif error.code in (408, 504):
                failure = "Gemini terlalu lama merespons. Coba lagi nanti."
            else:
                failure = "Gemini mengalami kendala layanan. Coba lagi nanti."
        except httpx2.TimeoutException:
            failure = "Gemini terlalu lama merespons. Coba lagi nanti."
        except httpx2.HTTPError:
            failure = "Gemini tidak dapat dihubungi. Coba lagi nanti."
        except ValueError as error:
            logger.warning("Gemini advice rejected (type=%s)", type(error).__name__)
            failure = "Respons Gemini belum lolos pemeriksaan data. Coba lagi."
    return {**report, "status": "partial_answer", "answer": report["answer"] + "\n\nRekomendasi Gemini belum tersedia. " + failure}


@asynccontextmanager
async def lifespan(app: FastAPI):
    load_dotenv(Path(__file__).resolve().parents[1] / ".env", override=False)
    provider = os.getenv("CHAT_PROVIDER", "ollama").strip().lower()
    app.state.rag = None
    app.state.intent_model = None
    app.state.hybrid = provider == "hybrid"
    app.state.advisor = None
    app.state.service_key = os.getenv("AI_SERVICE_API_KEY", "").encode()
    production = os.getenv("APP_ENV") == "production"
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    gemini_model = os.getenv("GEMINI_MODEL", GEMINI_BUSINESS_MODEL).strip()
    if production and (not app.state.hybrid or not re.fullmatch(rb"[\x21-\x7e]{32,}", app.state.service_key)
                       or not api_key or not gemini_model):
        raise ValueError("Production AE requires hybrid mode, AI_SERVICE_API_KEY, and Gemini configuration")
    if provider in {"ollama", "hybrid"}:
        model = os.getenv("OLLAMA_CHAT_MODEL", OLLAMA_CHAT_MODEL).strip()
        if not model or model.lower().endswith((":cloud", "-cloud")):
            raise ValueError("OLLAMA_CHAT_MODEL must name an installed local model")
        ollama_url = os.getenv("OLLAMA_BASE_URL", "http://127.0.0.1:11434").strip()
        url = urlsplit(ollama_url)
        if url.scheme not in ("http", "https") or not url.hostname or url.username is not None or url.path not in ("", "/") or url.query or url.fragment:
            raise ValueError("OLLAMA_BASE_URL must be an HTTP(S) origin without credentials")
        with ExitStack() as stack:
            client = stack.enter_context(httpx2.Client(
                base_url=ollama_url, timeout=httpx2.Timeout(100.0, connect=2.0), trust_env=False,
            ))
            app.state.intent_model = train_intent()
            app.state.rag = RagService(OllamaModels(client, model))
            if app.state.hybrid and api_key and gemini_model:
                gemini_client = stack.enter_context(genai.Client(
                    api_key=api_key, http_options=types.HttpOptions(timeout=40_000, retry_options=types.HttpRetryOptions(
                        attempts=2, initial_delay=1, max_delay=2, http_status_codes=[500, 502, 503])),
                ))
                app.state.advisor = GeminiBusinessAdvisor(gemini_client, gemini_model)
            yield
        return
    if provider != "gemini":
        raise ValueError("CHAT_PROVIDER must be hybrid, gemini or ollama")

    model = gemini_model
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
chat_ui = Path(__file__).with_name("chat_ui")
app.mount("/chat-assets", StaticFiles(directory=chat_ui), name="chat_assets")


@app.get("/chat", include_in_schema=False)
def chat_page(request: Request):
    if request.app.state.service_key:
        raise HTTPException(404)
    return FileResponse(chat_ui / "index.html", media_type="text/html")


@app.exception_handler(RequestValidationError)
async def invalid_request(_request: Request, _error: RequestValidationError):
    return JSONResponse(
        status_code=422,
        content={
            "error": {
                "code": "INVALID_TOPIC",
                "message": "Kirim satu topik demo atau pertanyaan 1–400 karakter dengan context operasional yang valid bila tersedia.",
            },
        },
    )


@app.get("/health")
def health(request: Request):
    return {"status": "ok", "chat_configured": request.app.state.rag is not None,
            "insight_configured": request.app.state.advisor is not None}


service_header = APIKeyHeader(name="X-API-Key", auto_error=False)


def authorize_backend(request: Request, key: Annotated[str | None, Depends(service_header)]):
    expected = request.app.state.service_key
    if expected and (not key or not secrets.compare_digest(key.encode(), expected)):
        raise HTTPException(401, "Autentikasi layanan diperlukan")


@app.get("/ready", dependencies=[Depends(authorize_backend)])
def ready(request: Request):
    state = request.app.state
    ollama_ready = False
    if state.rag is not None and isinstance(state.rag.models, OllamaModels):
        models = state.rag.models
        try:
            response = models.client.get("/api/tags", timeout=3)
            response.raise_for_status()
            installed = {item.get("name") for item in response.json()["models"]}
            ollama_ready = {models.model, OLLAMA_EMBED_MODEL}.issubset(installed)
        except (httpx2.HTTPError, ValueError, KeyError, TypeError, AttributeError):
            pass
    checks = {"qwen_models_installed": ollama_ready, "gemini_configured": state.advisor is not None}
    return JSONResponse(status_code=200 if all(checks.values()) else 503, content=checks)


@app.post("/chat/answer", dependencies=[Depends(authorize_backend)])
def chat(request: Request, payload: TopicRequest | QuestionRequest):
    service = request.app.state.rag
    try:
        if service is not None and isinstance(payload, TopicRequest):
            return service.answer(QUESTIONS[payload.topic], TOPIC_SOURCES[payload.topic])
        if (
            service is not None
            and isinstance(payload, QuestionRequest)
            and request.app.state.intent_model is not None
        ):
            question = normalize_question(payload.question)
            guarded_reply = check_question(question, backend_context=payload.context is not None)
            if guarded_reply is not None:
                if payload.context is not None:
                    guarded_reply["is_simulated"] = payload.context.is_simulated
                return guarded_reply
            intent = classify_intent(request.app.state.intent_model, question)
            if payload.context is not None:
                report, advice_context = answer_backend_context(question, intent, payload.context)
                if report is not None:
                    if advice_context and request.app.state.hybrid:
                        return add_gemini_advice(request.app.state.advisor, report, advice_context, payload.context)
                    return add_operational_advice(service, report, advice_context) if advice_context else report
            if intent in INTENT_REPLIES:
                status, answer = INTENT_REPLIES[intent]
                return {
                    "status": status, "answer": answer, "sources": [],
                    "is_simulated": payload.context.is_simulated if payload.context else True, "intent": intent,
                }
            if payload.context is not None and intent in {"statistik_kunjungan", "ringkasan_performa"}:
                return {**INSUFFICIENT, "is_simulated": payload.context.is_simulated, "intent": intent}
            if intent == "statistik_kunjungan":
                return {**answer_visit_stats(question), "intent": intent}
            if intent == "ringkasan_performa":
                return answer_business_performance(service, question)
            reply = service.answer(payload.question, INTENT_SOURCES[intent])
            if request.app.state.hybrid and reply["status"] == "answered":
                reply.update(generation_provider="qwen", generation_model=service.models.model)
            return {**reply, "intent": intent}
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
