"""
Fitur administratif dan label "kembali dalam 30 hari" (Data Science, A26-CS285).

Aturan (selaras dengan Project Plan dan POST /api/patient-features/{patient_id}):
- Hanya tanggal kunjungan SELESAI (rekam medis `completed`) yang dipakai.
- Tanggal dihitung dalam kalender WIB. Beberapa kunjungan di tanggal sama dihitung satu.
- Fitur pada tanggal acuan t hanya memakai tanggal <= t (tanpa kebocoran masa depan).
- data_sufficient = True jika minimal 3 tanggal kunjungan berbeda.
- Label 1 : ada kunjungan selesai pada (t, t + 30 hari] yang sudah teramati.
  Label 0 : tidak ada kunjungan dan t + 30 hari <= akhir observasi (30 hari penuh teramati).
  None    : belum bisa dinilai -> dikeluarkan dari data berlabel.
"""
from __future__ import annotations

import json
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from statistics import median

import pandas as pd

WIB = timezone(timedelta(hours=7))  # WIB tanpa DST
HORIZON_DAYS = 30
MIN_DISTINCT_DATES = 3
FEATURE_COLUMNS = ["distinct_visit_count", "days_since_last_visit", "median_visit_interval_days"]
ID_COLUMN = "customer_key"  # ID internal, BUKAN fitur


def to_wib_date(timestamp: str) -> date:
    """ISO-8601 dengan offset -> tanggal kalender WIB. Timestamp tanpa offset ditolak."""
    dt = datetime.fromisoformat(timestamp)
    if dt.tzinfo is None:
        raise ValueError(f"Timestamp tanpa offset zona waktu: {timestamp!r}")
    return dt.astimezone(WIB).date()


def load_events(source) -> pd.DataFrame:
    """Baca format samples/visit-events.json (path atau dict). Kolom: customer_key, visit_date."""
    if isinstance(source, (str, Path)):
        source = json.loads(Path(source).read_text(encoding="utf-8"))
    rows = [
        {ID_COLUMN: e["customer_key"], "visit_date": to_wib_date(e["occurred_at"])}
        for e in source["events"]
        if e.get("event_type") == "visit_completed"
    ]
    df = pd.DataFrame(rows, columns=[ID_COLUMN, "visit_date"])
    df.attrs["is_simulated"] = bool(source.get("is_simulated", False))
    return df


def compute_features(visit_dates, reference_date: date) -> dict:
    dates = sorted({d for d in visit_dates if d <= reference_date})
    if not dates:
        return {"distinct_visit_count": 0, "days_since_last_visit": None,
                "median_visit_interval_days": None, "data_sufficient": False}
    gaps = [(b - a).days for a, b in zip(dates, dates[1:])]
    return {
        "distinct_visit_count": len(dates),
        "days_since_last_visit": (reference_date - dates[-1]).days,
        "median_visit_interval_days": float(median(gaps)) if gaps else None,  # genap -> rata-rata dua tengah
        "data_sufficient": len(dates) >= MIN_DISTINCT_DATES,
    }


def label_30d(visit_dates, reference_date: date, observation_end: date,
              horizon: int = HORIZON_DAYS):
    window_end = reference_date + timedelta(days=horizon)
    upper = min(window_end, observation_end)
    if any(reference_date < d <= upper for d in set(visit_dates)):
        return 1
    if window_end <= observation_end:
        return 0
    return None


def build_training_table(events: pd.DataFrame, observation_end: date,
                         step_days: int = 7, horizon: int = HORIZON_DAYS) -> pd.DataFrame:
    """Snapshot per pelanggan tiap `step_days` hari, mulai dari tanggal kunjungan ke-3.

    Snapshot (bukan hanya pada hari kunjungan) dipakai agar `days_since_last_visit`
    bervariasi seperti saat layanan dipanggil pada tanggal acuan sembarang.
    Baris dari satu pelanggan saling berkorelasi -> validasi harus per pelanggan/waktu.
    """
    out = []
    for key, grp in events.groupby(ID_COLUMN):
        dates = sorted(set(grp["visit_date"]))
        if len(dates) < MIN_DISTINCT_DATES:
            continue
        ref = dates[MIN_DISTINCT_DATES - 1]
        while ref <= observation_end:
            y = label_30d(dates, ref, observation_end, horizon)
            if y is not None:
                row = {ID_COLUMN: key, "reference_date": pd.Timestamp(ref)}
                row.update({k: v for k, v in compute_features(dates, ref).items()
                            if k in FEATURE_COLUMNS})
                row["kembali_30h"] = y
                out.append(row)
            ref += timedelta(days=step_days)
    cols = [ID_COLUMN, "reference_date", *FEATURE_COLUMNS, "kembali_30h"]
    return pd.DataFrame(out, columns=cols)


def time_split(table: pd.DataFrame, cutoff: date, horizon: int = HORIZON_DAYS):
    """Pemisahan waktu dengan jeda (purge) sepanjang horizon.

    train: reference_date + horizon <= cutoff   (jendela label selesai sebelum cutoff)
    test : reference_date > cutoff
    Baris di antaranya dibuang. Kolom `test_unseen` menandai pelanggan uji yang tidak ada di train.
    """
    cut = pd.Timestamp(cutoff)
    train = table[table["reference_date"] + pd.Timedelta(days=horizon) <= cut].copy()
    test = table[table["reference_date"] > cut].copy()
    test["test_unseen"] = ~test[ID_COLUMN].isin(set(train[ID_COLUMN]))
    return train, test


def load_visits_csv(path, id_col: str = "nomor_rm", date_col: str = "tgl") -> pd.DataFrame:
    """Baca dataset kunjungan selesai (mis. export tab dataset_kembali_30h). Satu baris = satu kunjungan selesai."""
    raw = pd.read_csv(path, usecols=[id_col, date_col])
    out = pd.DataFrame({ID_COLUMN: raw[id_col].astype(str),
                        "visit_date": pd.to_datetime(raw[date_col]).dt.date})
    return out.drop_duplicates().reset_index(drop=True)
