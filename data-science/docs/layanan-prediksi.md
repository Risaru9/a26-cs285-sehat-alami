# Layanan prediksi kembali 30 hari (DS)

Layanan FastAPI yang menerima tiga fitur administratif dari backend Express dan mengembalikan skor kembali 30 hari. Kontrak: `docs/kontrak-layanan-skor.md`. Autentikasi antar-layanan, timeout, dan retry masih disepakati bersama FS dan AE; nilai di bawah adalah bawaan yang mudah diganti.

## Alur kerja
1. **Latih** (dari folder `data-science/`):
   - Data riwayat: `python -m src.train --csv dataset_kembali_30h.csv --observation-end YYYY-MM-DD --cutoff YYYY-MM-DD --real-data`
   - Data simulasi untuk uji: `python -m src.train --simulate`
   - Keluaran di `models/`: `return_30d.joblib`, `metrics.json`, `model_comparison.md` (tempel tabelnya ke README).
   - Tanpa `--real-data`, model dan responsnya ditandai `is_simulated: true`.
2. **Jalankan layanan**:
   `PREDICTION_API_KEY=<rahasia> uvicorn service.app:app --port 8001`
3. **Cek**: `GET /health`, lalu `POST /predict/return-30d` dengan header `X-API-Key`.

Untuk dipasang di FastAPI milik AE: `from service.prediction import router, register_error_handlers`, lalu `app.include_router(router)` dan `register_error_handlers(app)`. Pastikan folder `src/` dan `service/` ada di `PYTHONPATH`.

## Environment
| Variabel | Fungsi |
|---|---|
| `PREDICTION_API_KEY` | Wajib. Tanpa ini endpoint prediksi menjawab 503. Simpan di env server, bukan di Git |
| `MODEL_PATH` | Lokasi model, bawaan `models/return_30d.joblib` |

## Perilaku
| Kondisi | Respons |
|---|---|
| `data_sufficient: true`, fitur lengkap, model termuat | 200, `score` 0..1, `reason`, `model_version` |
| `data_sufficient: false` | 200, `data_status: "insufficient"`, `score: null` (tidak butuh model) |
| API key salah atau tidak ada | 401 (diperiksa sebelum validasi body) |
| Key belum dikonfigurasi atau model belum ada | 503 |
| Body tidak valid atau tidak konsisten (mis. `data_sufficient: true` tetapi hanya 2 tanggal) | 422 |
| Kegagalan prediksi tak terduga | 500 tanpa mencatat payload |

Semua error berbentuk `{ "status": "failed", "message": "...", "errors": [] }`, sama dengan gaya backend.

`reason` menjelaskan fitur masukan (jeda terhadap median dan jumlah tanggal), bukan cara kerja internal model.

## Timeout (usulan, final setelah uji bersama)
- Prediksi hanya memanggil model lokal, jadi sangat cepat. Batas tunggu Express ke layanan ditetapkan FS.
- Jika layanan gagal atau timeout, backend tetap menyimpan rekam medis dan dashboard menampilkan status gagal. Tidak ada skor yang dibuat dari sumber lain.

## Keterbatasan
- Model memakai tiga fitur administratif; tidak ada nama, kontak, atau data klinis di request, log, maupun model.
- Model hasil `--simulate` hanya untuk uji integrasi. Angkanya tidak menggambarkan akurasi pada pelanggan nyata.
- Muat `joblib` hanya dari berkas model milik tim sendiri.
- Versi scikit-learn saat melatih dan menjalankan layanan sebaiknya sama.
