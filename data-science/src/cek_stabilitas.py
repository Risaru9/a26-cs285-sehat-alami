"""
Cek kestabilan hasil model dan sebaran skor.

  python -m src.cek_stabilitas --csv dataset_kembali_30h.csv --observation-end 2026-12-08
  python -m src.cek_stabilitas --simulate

1) Menjalankan pelatihan pada beberapa cutoff berbeda dan membandingkan PR-AUC (tidak menimpa folder models/).
2) Jika models/return_30d.joblib dan models/data_uji.csv ada: menampilkan sebaran skor pada data uji
   untuk melihat apakah ambang 60% (aturan demonstrasi) menghasilkan daftar potensial.
"""
from __future__ import annotations

import argparse
import tempfile
from datetime import date
from pathlib import Path

import joblib
import pandas as pd

from src.features import FEATURE_COLUMNS, ID_COLUMN, build_training_table, load_events, load_visits_csv
from src.train import TARGET, run


def stabilitas(ev, end, step_days=7, quantiles=(0.5, 0.6, 0.7, 0.8)):
    table = build_training_table(ev, end, step_days)
    rows = []
    for q in quantiles:
        cutoff = table["reference_date"].quantile(q).date()
        with tempfile.TemporaryDirectory() as tmp:
            try:
                r = run(ev, end, cutoff, step_days, out_dir=tmp)
                h = r["hasil"]
                u = h["regresi_logistik"]["uji"]
                rows.append({"cutoff": str(cutoff), "uji (pos/neg)": f"{u['n']} ({u['positif']}/{u['negatif']})",
                             "PR-AUC prior": h["pembanding_prior"]["uji"]["pr_auc"],
                             "PR-AUC regresi_logistik": u["pr_auc"],
                             "PR-AUC random_forest": h["random_forest"]["uji"]["pr_auc"],
                             "dipilih": r["model_terpilih"]})
            except ValueError as exc:
                rows.append({"cutoff": str(cutoff), "uji (pos/neg)": f"gagal: {exc}"[:60]})
    return pd.DataFrame(rows)


def sebaran_skor(model_path: Path, uji_path: Path):
    bundle = joblib.load(model_path)
    uji = pd.read_csv(uji_path)
    p = bundle["pipeline"].predict_proba(uji[FEATURE_COLUMNS])[:, 1]
    uji = uji.assign(skor=p)
    print(f"\nSebaran skor pada data uji ({bundle['model_name']}), n={len(uji)}")
    print(f"  skor min/median/maks : {p.min():.3f} / {pd.Series(p).median():.3f} / {p.max():.3f}")
    for t in (0.6, 0.5, 0.3, 0.2):
        print(f"  baris dengan skor >= {t:.0%} : {(p >= t).sum()}")
    n_pos = int(uji[TARGET].sum())
    print(f"  baris positif: {n_pos} dari {uji[ID_COLUMN][uji[TARGET] == 1].nunique()} pelanggan")
    k = max(1, int(len(uji) * 0.10))
    top = uji.nlargest(k, "skor")
    print(f"  10% skor tertinggi ({k} baris): {int(top[TARGET].sum())} positif "
          f"(presisi {top[TARGET].mean():.0%}, dasar {uji[TARGET].mean():.0%})")


def main():
    ap = argparse.ArgumentParser()
    g = ap.add_mutually_exclusive_group(required=True)
    g.add_argument("--csv"); g.add_argument("--events"); g.add_argument("--simulate", action="store_true")
    ap.add_argument("--observation-end"); ap.add_argument("--step-days", type=int, default=7)
    ap.add_argument("--model", default="models/return_30d.joblib"); ap.add_argument("--uji", default="models/data_uji.csv")
    a = ap.parse_args()
    if a.csv:
        ev = load_visits_csv(a.csv)
    elif a.events:
        ev = load_events(a.events)
    else:
        from src.simulate import simulate_events
        ev = simulate_events()
    end = date.fromisoformat(a.observation_end) if a.observation_end else max(ev["visit_date"])
    print("== Kestabilan terhadap pilihan cutoff ==")
    print(stabilitas(ev, end, a.step_days).to_string(index=False))
    if Path(a.model).exists() and Path(a.uji).exists():
        sebaran_skor(Path(a.model), Path(a.uji))
    else:
        print("\n(models/return_30d.joblib atau data_uji.csv belum ada: jalankan src.train dulu untuk sebaran skor.)")


if __name__ == "__main__":
    main()
