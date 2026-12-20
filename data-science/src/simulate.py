"""Pembangkit data kunjungan FIKTIF untuk uji pipeline dan demo. Semua hasil harus ditandai simulasi."""
from __future__ import annotations

from datetime import date, timedelta

import numpy as np
import pandas as pd


def simulate_events(n_customers: int = 150, start: date = date(2026, 1, 5),
                    end: date = date(2026, 11, 30), seed: int = 7) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    rows = []
    for i in range(n_customers):
        d = start + timedelta(days=int(rng.integers(0, 200)))
        interval = int(rng.integers(7, 45))
        for _ in range(int(rng.integers(1, 10))):
            if d > end:
                break
            rows.append({"customer_key": f"sim_{i:03d}", "visit_date": d})
            if rng.random() < 0.15:  # berhenti datang
                break
            d += timedelta(days=max(2, interval + int(rng.integers(-3, 6))))
    df = pd.DataFrame(rows).drop_duplicates()
    df.attrs["is_simulated"] = True
    return df
