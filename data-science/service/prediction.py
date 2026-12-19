"""
Layanan prediksi kembali 30 hari (DS).

Dijalankan sendiri lewat `service.app` atau dipasang ke FastAPI AE:
    from service.prediction import router, register_error_handlers
    app.include_router(router); register_error_handlers(app)

Environment:
  PREDICTION_API_KEY  wajib; dikirim Express lewat header X-API-Key (metode final disepakati dengan FS/AE)
  MODEL_PATH          default models/return_30d.joblib
"""
from __future__ import annotations

import os
import secrets
from datetime import date
from pathlib import Path
from typing import Literal, Optional

import joblib
import pandas as pd
from fastapi import APIRouter, Depends, FastAPI, Header, HTTPException
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field, model_validator
from starlette.exceptions import HTTPException as StarletteHTTPException

from src.features import FEATURE_COLUMNS, HORIZON_DAYS, MIN_DISTINCT_DATES

router = APIRouter()


# ------------------------------------------------------------------ skema
class Features(BaseModel):
    distinct_visit_count: int = Field(ge=0)
    days_since_last_visit: Optional[int] = Field(default=None, ge=0)
    median_visit_interval_days: Optional[float] = Field(default=None, ge=0)


class PredictRequest(BaseModel):
    patient_id: int = Field(gt=0)
    reference_date: date
    features: Features
    data_sufficient: bool

    @model_validator(mode="after")
    def _konsisten(self):
        f = self.features
        if self.data_sufficient:
            if f.distinct_visit_count < MIN_DISTINCT_DATES:
                raise ValueError(f"data_sufficient true tetapi distinct_visit_count < {MIN_DISTINCT_DATES}")
            if f.days_since_last_visit is None or f.median_visit_interval_days is None:
                raise ValueError("days_since_last_visit dan median_visit_interval_days wajib bila data_sufficient true")
        return self


class PredictResponse(BaseModel):
    patient_id: int
    reference_date: date
    horizon_days: int = HORIZON_DAYS
    data_status: Literal["sufficient", "insufficient"]
    score: Optional[float] = Field(default=None, ge=0, le=1)
    reason: str
    model_version: Optional[str] = None
    is_simulated: bool = True


# ------------------------------------------------------------------ model
class ModelStore:
    def __init__(self):
        self.bundle = None
        self.error = None
        self._tried = False

    def load(self, path: Optional[str] = None):
        self._tried = True
        p = Path(path or os.environ.get("MODEL_PATH", "models/return_30d.joblib"))
        try:
            bundle = joblib.load(p)  # hanya muat berkas model milik tim sendiri
            if list(bundle["feature_columns"]) != FEATURE_COLUMNS:
                raise ValueError("feature_columns model tidak sama dengan kontrak")
            self.bundle, self.error = bundle, None
        except Exception as exc:  # noqa: BLE001
            self.bundle, self.error = None, type(exc).__name__
        return self.bundle

    def get(self):
        return self.bundle if self._tried else self.load()


store = ModelStore()


def verify_api_key(x_api_key: Optional[str] = Header(default=None)):
    expected = os.environ.get("PREDICTION_API_KEY")
    if not expected:
        raise HTTPException(503, "Autentikasi layanan belum dikonfigurasi")
    if not x_api_key or not secrets.compare_digest(x_api_key.encode(), expected.encode()):
        raise HTTPException(401, "API key tidak valid")


def _reason(f: Features) -> str:
    d, m = f.days_since_last_visit, f.median_visit_interval_days
    ratio = d / m if m else None
    if ratio is None:
        pola = "median jeda tidak tersedia"
    elif ratio <= 1:
        pola = f"masih dalam median jeda kunjungan pelanggan ({m:g} hari)"
    elif ratio <= 2:
        pola = f"sudah melewati median jeda ({m:g} hari) tetapi belum dua kali lipatnya"
    else:
        pola = f"sudah lebih dari dua kali median jeda ({m:g} hari)"
    return f"Jeda sejak kunjungan terakhir {d} hari, {pola}. Riwayat: {f.distinct_visit_count} tanggal kunjungan berbeda."


# ------------------------------------------------------------------ endpoint
@router.get("/health")
def health():
    bundle = store.get()
    return {"status": "ok", "model_loaded": bundle is not None,
            "model_version": bundle["model_version"] if bundle else None}


@router.post("/predict/return-30d", response_model=PredictResponse, dependencies=[Depends(verify_api_key)])
def predict(req: PredictRequest):
    bundle = store.get()
    base = dict(patient_id=req.patient_id, reference_date=req.reference_date,
                model_version=bundle["model_version"] if bundle else None,
                is_simulated=bool(bundle["is_simulated"]) if bundle else True)
    if not req.data_sufficient:
        return PredictResponse(**base, data_status="insufficient", score=None,
                               reason=f"Riwayat kurang dari {MIN_DISTINCT_DATES} tanggal kunjungan berbeda; skor tidak dihitung.")
    if bundle is None:
        raise HTTPException(503, "Model prediksi belum tersedia")
    f = req.features
    try:
        X = pd.DataFrame([[getattr(f, c) for c in FEATURE_COLUMNS]], columns=FEATURE_COLUMNS)
        score = float(bundle["pipeline"].predict_proba(X)[0, 1])
    except Exception:  # noqa: BLE001  (jangan mencatat payload)
        raise HTTPException(500, "Prediksi gagal diproses")
    return PredictResponse(**base, data_status="sufficient", score=round(score, 4), reason=_reason(f))


# ------------------------------------------------------------------ format error (gaya backend)
def register_error_handlers(app: FastAPI):
    @app.exception_handler(RequestValidationError)
    async def _validasi(_, exc: RequestValidationError):
        errors = [{"field": ".".join(str(x) for x in e["loc"] if x != "body"), "message": e["msg"]}
                  for e in exc.errors()]
        return JSONResponse(status_code=422, content={"status": "failed", "message": "Request tidak valid", "errors": errors})

    @app.exception_handler(StarletteHTTPException)
    async def _http(_, exc: StarletteHTTPException):
        return JSONResponse(status_code=exc.status_code,
                            content={"status": "failed", "message": str(exc.detail), "errors": []})
