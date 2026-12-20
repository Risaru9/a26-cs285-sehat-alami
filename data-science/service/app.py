"""Jalankan: PREDICTION_API_KEY=... uvicorn service.app:app --port 8001  (dari folder data-science/)"""
from fastapi import FastAPI

from service.prediction import register_error_handlers, router


def create_app() -> FastAPI:
    app = FastAPI(title="Layanan Prediksi Kembali 30 Hari (DS)", version="0.1.0")
    app.include_router(router)
    register_error_handlers(app)
    return app


app = create_app()
