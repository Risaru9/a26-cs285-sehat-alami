## Perbandingan model (data uji yang sama)

Rentang tanggal acuan: 2026-01-14 s.d. 2026-11-28; akhir observasi 2026-12-08; cutoff pemisahan waktu 2026-09-30 (jeda 30 hari); snapshot tiap 7 hari; seed 42.
Pelanggan latih 36, pelanggan uji 57.

| Model | PR-AUC | Brier | F1@0.5 | Baris uji (positif/negatif) |
|---|---|---|---|---|
| pembanding_prior | 0.0751 | 0.0695 | 0.0 | 293 (22/271) |
| regresi_logistik | 0.6704 | 0.0498 | 0.0 | 293 (22/271) |
| random_forest | 0.4229 | 0.0552 | 0.2963 | 293 (22/271) |

**Model terpilih:** regresi_logistik (`regresi_logistik-20261208-s42`). regresi_logistik dipilih karena PR-AUC tertinggi pada data uji yang sama (0.6704 vs 0.4229); Brier 0.0498 vs 0.0552.

Data SIMULASI: angka ini tidak menggambarkan akurasi pada pelanggan nyata.
