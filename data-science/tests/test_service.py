import sys
from datetime import date
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from service import prediction  # noqa: E402
from service.app import create_app  # noqa: E402
from src.simulate import simulate_events  # noqa: E402
from src.train import run  # noqa: E402

KEY = "kunci-uji"
OK_BODY = {"patient_id": 12, "reference_date": "2026-12-13", "data_sufficient": True,
           "features": {"distinct_visit_count": 4, "days_since_last_visit": 9, "median_visit_interval_days": 14.0}}
KURANG_BODY = {"patient_id": 13, "reference_date": "2026-12-13", "data_sufficient": False,
               "features": {"distinct_visit_count": 2, "days_since_last_visit": 6, "median_visit_interval_days": 17.0}}


@pytest.fixture(scope="module")
def model_path(tmp_path_factory):
    out = tmp_path_factory.mktemp("models")
    ev = simulate_events(n_customers=100)
    run(ev, max(ev["visit_date"]), out_dir=out, is_simulated=True)
    return str(out / "return_30d.joblib")


@pytest.fixture
def client(monkeypatch, model_path):
    monkeypatch.setenv("PREDICTION_API_KEY", KEY)
    prediction.store.load(model_path)
    return TestClient(create_app())


H = {"X-API-Key": KEY}


def test_health_tanpa_auth(client):
    r = client.get("/health")
    assert r.status_code == 200 and r.json()["model_loaded"] is True


def test_prediksi_cukup_data(client):
    r = client.post("/predict/return-30d", json=OK_BODY, headers=H)
    assert r.status_code == 200
    b = r.json()
    assert b["data_status"] == "sufficient" and 0 <= b["score"] <= 1
    assert b["horizon_days"] == 30 and b["is_simulated"] is True and b["model_version"]
    assert b["reference_date"] == "2026-12-13" and b["reason"]


def test_data_kurang_tanpa_skor_semu(client):
    b = client.post("/predict/return-30d", json=KURANG_BODY, headers=H).json()
    assert b["data_status"] == "insufficient" and b["score"] is None


def test_auth_ditolak(client):
    assert client.post("/predict/return-30d", json=OK_BODY).status_code == 401
    assert client.post("/predict/return-30d", json=OK_BODY, headers={"X-API-Key": "salah"}).status_code == 401
    body = client.post("/predict/return-30d", json={}, headers={"X-API-Key": "salah"})
    assert body.status_code == 401  # auth diperiksa sebelum validasi body
    assert body.json() == {"status": "failed", "message": "API key tidak valid", "errors": []}


def test_kunci_belum_dikonfigurasi(client, monkeypatch):
    monkeypatch.delenv("PREDICTION_API_KEY")
    assert client.post("/predict/return-30d", json=OK_BODY, headers=H).status_code == 503


def test_validasi_422_format_backend(client):
    r = client.post("/predict/return-30d", json={"patient_id": 1}, headers=H)
    assert r.status_code == 422 and r.json()["status"] == "failed" and r.json()["errors"]
    tak_konsisten = {**OK_BODY, "features": {**OK_BODY["features"], "distinct_visit_count": 2}}
    r = client.post("/predict/return-30d", json=tak_konsisten, headers=H)
    assert r.status_code == 422
    assert client.post("/predict/return-30d", json={**OK_BODY, "reference_date": "bukan-tanggal"}, headers=H).status_code == 422


def test_model_belum_tersedia(client, tmp_path):
    prediction.store.load(str(tmp_path / "tidak-ada.joblib"))
    r = client.post("/predict/return-30d", json=OK_BODY, headers=H)
    assert r.status_code == 503 and r.json()["status"] == "failed"
    # data kurang tidak butuh model
    r2 = client.post("/predict/return-30d", json=KURANG_BODY, headers=H)
    assert r2.status_code == 200 and r2.json()["score"] is None
