"""
Latih dan bandingkan dua model kembali-30-hari pada pembagian waktu yang sama.

Contoh:
  python -m src.train --csv dataset_kembali_30h.csv --observation-end 2026-11-30 --cutoff 2026-09-15
  python -m src.train --events samples/visit-events.json
  python -m src.train --simulate            # data fiktif untuk uji pipeline

Keluaran (folder --out, default models/):
  data_latih.csv, data_uji.csv   dataset modeling (ID internal, tiga fitur, label; tanpa nama/kontak/teks klinis)
  return_30d.joblib        model terpilih + metadata (dimuat layanan prediksi)
  metrics.json             seluruh angka evaluasi dan rentang observasi
  model_comparison.md      tabel untuk README beserta alasan pemilihan
Data dianggap SIMULASI kecuali diberi --real-data.
"""
from __future__ import annotations

import argparse
import json
from datetime import date
from pathlib import Path

import joblib
import pandas as pd
from sklearn.dummy import DummyClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import average_precision_score, brier_score_loss, f1_score
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

from src.features import (FEATURE_COLUMNS, HORIZON_DAYS, ID_COLUMN, build_training_table,
                          load_events, load_visits_csv, time_split)

TARGET = "kembali_30h"


def _models(seed: int) -> dict:
    return {
        "regresi_logistik": Pipeline([("scaler", StandardScaler()),
                                      ("clf", LogisticRegression(max_iter=1000, random_state=seed))]),
        "random_forest": RandomForestClassifier(n_estimators=200, min_samples_leaf=5,
                                                random_state=seed, n_jobs=1),
    }


def evaluate(model, df: pd.DataFrame) -> dict:
    y = df[TARGET].to_numpy()
    p = model.predict_proba(df[FEATURE_COLUMNS])[:, 1]
    return {
        "n": int(len(df)), "positif": int(y.sum()), "negatif": int(len(y) - y.sum()),
        "pr_auc": round(float(average_precision_score(y, p)), 4) if y.sum() > 0 else None,
        "brier": round(float(brier_score_loss(y, p)), 4),
        "f1@0.5": round(float(f1_score(y, (p >= 0.5).astype(int), zero_division=0)), 4),
    }


def run(events: pd.DataFrame, observation_end: date, cutoff: date | None = None,
        step_days: int = 7, seed: int = 42, out_dir: str | Path = "models",
        is_simulated: bool = True) -> dict:
    table = build_training_table(events, observation_end, step_days)
    if table.empty:
        raise ValueError("Tabel latih kosong: tidak ada pelanggan dengan >=3 tanggal kunjungan berbeda.")
    if cutoff is None:
        cutoff = table["reference_date"].quantile(0.7).date()
    train, test = time_split(table, cutoff)
    for nama, df in (("latih", train), ("uji", test)):
        if df.empty or df[TARGET].nunique() < 2:
            raise ValueError(f"Data {nama} kosong atau hanya satu kelas (cutoff={cutoff}). "
                             "Ubah --cutoff atau tambah data.")

    results = {}
    fitted = {}
    base = DummyClassifier(strategy="prior").fit(train[FEATURE_COLUMNS], train[TARGET])
    results["pembanding_prior"] = {"uji": evaluate(base, test)}
    for name, model in _models(seed).items():
        model.fit(train[FEATURE_COLUMNS], train[TARGET])
        fitted[name] = model
        res = {"uji": evaluate(model, test)}
        unseen = test[test["test_unseen"]]
        if len(unseen) and unseen[TARGET].nunique() == 2:
            res["uji_pelanggan_baru"] = evaluate(model, unseen)
        results[name] = res

    best = max(fitted, key=lambda n: (results[n]["uji"]["pr_auc"] or 0, -results[n]["uji"]["brier"]))
    other = [n for n in fitted if n != best][0]
    b, o = results[best]["uji"], results[other]["uji"]
    alasan = (f"{best} dipilih karena PR-AUC tertinggi pada data uji yang sama "
              f"({b['pr_auc']} vs {o['pr_auc']}); Brier {b['brier']} vs {o['brier']}.")

    version = f"{best}-{observation_end:%Y%m%d}-s{seed}"
    report = {
        "model_version": version, "is_simulated": is_simulated, "horizon_days": HORIZON_DAYS,
        "fitur": FEATURE_COLUMNS, "observation_end": str(observation_end), "cutoff": str(cutoff),
        "step_days": step_days, "seed": seed,
        "rentang_acuan": [str(table["reference_date"].min().date()), str(table["reference_date"].max().date())],
        "pelanggan_latih": int(train[ID_COLUMN].nunique()), "pelanggan_uji": int(test[ID_COLUMN].nunique()),
        "hasil": results, "model_terpilih": best, "alasan_pemilihan": alasan,
    }

    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    cols = [ID_COLUMN, "reference_date", *FEATURE_COLUMNS, TARGET]
    train[cols].to_csv(out / "data_latih.csv", index=False)
    test[cols + ["test_unseen"]].to_csv(out / "data_uji.csv", index=False)
    joblib.dump({"pipeline": fitted[best], "model_name": best, "model_version": version,
                 "feature_columns": FEATURE_COLUMNS, "is_simulated": is_simulated,
                 "horizon_days": HORIZON_DAYS}, out / "return_30d.joblib")
    (out / "metrics.json").write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    (out / "model_comparison.md").write_text(_markdown(report), encoding="utf-8")
    return report


def _markdown(r: dict) -> str:
    rows = ["| Model | PR-AUC | Brier | F1@0.5 | Baris uji (positif/negatif) |", "|---|---|---|---|---|"]
    for name, res in r["hasil"].items():
        u = res["uji"]
        rows.append(f"| {name} | {u['pr_auc']} | {u['brier']} | {u['f1@0.5']} | {u['n']} ({u['positif']}/{u['negatif']}) |")
    catatan = ("Data SIMULASI: angka ini tidak menggambarkan akurasi pada pelanggan nyata."
               if r["is_simulated"] else "Data riwayat UMKM.")
    return (f"## Perbandingan model (data uji yang sama)\n\n"
            f"Rentang tanggal acuan: {r['rentang_acuan'][0]} s.d. {r['rentang_acuan'][1]}; akhir observasi {r['observation_end']}; "
            f"cutoff pemisahan waktu {r['cutoff']} (jeda {r['horizon_days']} hari); snapshot tiap {r['step_days']} hari; seed {r['seed']}.\n"
            f"Pelanggan latih {r['pelanggan_latih']}, pelanggan uji {r['pelanggan_uji']}.\n\n"
            + "\n".join(rows) + f"\n\n**Model terpilih:** {r['model_terpilih']} (`{r['model_version']}`). {r['alasan_pemilihan']}\n\n{catatan}\n")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    g = ap.add_mutually_exclusive_group(required=True)
    g.add_argument("--csv"); g.add_argument("--events"); g.add_argument("--simulate", action="store_true")
    ap.add_argument("--observation-end"); ap.add_argument("--cutoff")
    ap.add_argument("--step-days", type=int, default=7); ap.add_argument("--seed", type=int, default=42)
    ap.add_argument("--out", default="models"); ap.add_argument("--real-data", action="store_true")
    a = ap.parse_args()
    if a.csv:
        ev = load_visits_csv(a.csv)
    elif a.events:
        ev = load_events(a.events)
    else:
        from src.simulate import simulate_events
        ev = simulate_events()
    end = date.fromisoformat(a.observation_end) if a.observation_end else max(ev["visit_date"])
    cut = date.fromisoformat(a.cutoff) if a.cutoff else None
    sim = not a.real_data or bool(ev.attrs.get("is_simulated", False))
    rep = run(ev, end, cut, a.step_days, a.seed, a.out, sim)
    print(_markdown(rep))


if __name__ == "__main__":
    main()
