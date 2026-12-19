import json
import sys
from datetime import date
from pathlib import Path

import pandas as pd
import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from src.features import (FEATURE_COLUMNS, build_training_table, compute_features,  # noqa: E402
                          label_30d, load_events, time_split, to_wib_date)

CASES = json.loads((Path(__file__).parent / "parity_cases.json").read_text(encoding="utf-8"))
d = date.fromisoformat


@pytest.mark.parametrize("c", CASES["feature_cases"], ids=lambda c: c["id"])
def test_fitur_sesuai_nilai_harapan(c):
    got = compute_features([d(x) for x in c["visit_dates"]], d(c["reference_date"]))
    assert got == c["expected"]


@pytest.mark.parametrize("c", CASES["label_cases"], ids=lambda c: c["id"])
def test_label(c):
    got = label_30d([d(x) for x in c["visit_dates"]], d(c["reference_date"]), d(c["observation_end"]))
    assert got == c["expected"]


def test_zona_waktu_wib():
    # 06:00 WIB = 23:00 UTC hari sebelumnya; tanggal kalender harus WIB
    assert to_wib_date("2026-09-30T06:00:00+07:00") == date(2026, 9, 30)
    assert to_wib_date("2026-09-29T23:00:00+00:00") == date(2026, 9, 30)
    with pytest.raises(ValueError):
        to_wib_date("2026-09-30T06:00:00")


def test_muat_contoh_visit_events():
    sample = {"is_simulated": True, "events": [
        {"customer_key": "demo_001", "event_type": "visit_completed", "occurred_at": "2026-09-02T09:50:00+07:00"},
        {"customer_key": "demo_001", "event_type": "visit_completed", "occurred_at": "2026-09-19T10:10:00+07:00"},
        {"customer_key": "demo_002", "event_type": "visit_completed", "occurred_at": "2026-09-05T14:00:00+07:00"},
        {"customer_key": "demo_002", "event_type": "visit_cancelled", "occurred_at": "2026-09-06T14:00:00+07:00"},
    ]}
    df = load_events(sample)
    assert len(df) == 3 and df.attrs["is_simulated"] is True
    t = build_training_table(df, date(2026, 12, 1))
    assert t.empty  # keduanya < 3 tanggal -> tanpa skor, tidak masuk data latih


def _events(customer, dates):
    return pd.DataFrame({"customer_key": customer, "visit_date": [d(x) for x in dates]})


def test_tabel_latih_dan_tanpa_kebocoran():
    ev = _events("a", ["2026-01-01", "2026-01-11", "2026-01-21", "2026-03-01"])
    t = build_training_table(ev, date(2026, 6, 1), step_days=7)
    assert set(t.columns) >= set(FEATURE_COLUMNS) and not t.empty
    assert t["days_since_last_visit"].nunique() > 1  # bervariasi, bukan selalu 0
    assert (t["distinct_visit_count"] >= 3).all()
    # fitur pada tanggal acuan tidak berubah bila kunjungan masa depan ditambahkan
    ref = date(2026, 2, 10)
    base = compute_features([d(x) for x in ["2026-01-01", "2026-01-11", "2026-01-21"]], ref)
    plus = compute_features([d(x) for x in ["2026-01-01", "2026-01-11", "2026-01-21", "2026-03-01"]], ref)
    assert base == plus


def test_pemisahan_waktu_ada_jeda_dan_tanpa_tumpang_tindih():
    ev = pd.concat([_events("a", ["2026-01-01", "2026-01-15", "2026-02-01", "2026-04-01"]),
                    _events("b", ["2026-02-01", "2026-02-20", "2026-03-10", "2026-05-01"])])
    t = build_training_table(ev, date(2026, 7, 1), step_days=7)
    cutoff = date(2026, 4, 1)
    train, test = time_split(t, cutoff)
    assert train["reference_date"].max() + pd.Timedelta(days=30) <= pd.Timestamp(cutoff)
    assert test["reference_date"].min() > pd.Timestamp(cutoff)
    assert not set(train.index) & set(test.index)
