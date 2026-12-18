import json
import sys
from pathlib import Path

import joblib

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from src.features import FEATURE_COLUMNS  # noqa: E402
from src.simulate import simulate_events  # noqa: E402
from src.train import run  # noqa: E402


def test_latih_bandingkan_dan_simpan(tmp_path):
    ev = simulate_events(n_customers=100)
    rep = run(ev, max(ev["visit_date"]), out_dir=tmp_path)
    assert {"pembanding_prior", "regresi_logistik", "random_forest"} <= set(rep["hasil"])
    uji = {k: v["uji"]["n"] for k, v in rep["hasil"].items()}
    assert len(set(uji.values())) == 1  # data uji sama untuk semua model
    assert rep["is_simulated"] is True and rep["fitur"] == FEATURE_COLUMNS
    bundle = joblib.load(tmp_path / "return_30d.joblib")
    assert bundle["model_version"] == rep["model_version"] and bundle["is_simulated"] is True
    assert json.loads((tmp_path / "metrics.json").read_text(encoding="utf-8"))["cutoff"] == rep["cutoff"]
    import pandas as pd
    latih = pd.read_csv(tmp_path / "data_latih.csv")
    assert list(latih.columns) == ["customer_key", "reference_date", *FEATURE_COLUMNS, "kembali_30h"]
    assert (tmp_path / "data_uji.csv").exists()
    assert "Perbandingan model" in (tmp_path / "model_comparison.md").read_text(encoding="utf-8")


def test_dapat_diulang(tmp_path):
    ev = simulate_events(n_customers=100)
    a = run(ev, max(ev["visit_date"]), out_dir=tmp_path / "a", seed=1)
    b = run(ev, max(ev["visit_date"]), out_dir=tmp_path / "b", seed=1)
    assert a["hasil"] == b["hasil"]
