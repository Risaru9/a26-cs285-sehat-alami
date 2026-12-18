# Draft kontrak layanan skor kembali 30 hari (usulan DS, perlu disepakati FS dan AE)

Status: **usulan**. Nama fitur sudah disamakan dengan kolom `patient_features` (`distinct_visit_count`, `days_since_last_visit`, `median_visit_interval_days`, `data_sufficient`). Backend saat ini hanya menyimpan fitur dan belum memanggil model. Hasil prediksi akan disimpan di `return_predictions` dan label aktual di `prediction_evaluations` (lihat `database/schema.sql`).

## Alur
1. Admin memicu `POST /api/patient-features/{patient_id}` dengan `reference_date`.
2. Backend menghitung dan menyimpan fitur dari tanggal `service_date` rekam medis `completed`.
3. Backend mengirim fitur (tanpa nama, kontak, keluhan, diagnosis, atau tindakan) ke layanan DS/AE, lalu menyimpan atau menampilkan skor di dashboard sebagai **estimasi model**, terpisah dari fakta riwayat.

## Endpoint layanan AE (FastAPI)

`POST /predict/return-30d`

Request:
```json
{
  "patient_id": 12,
  "reference_date": "2026-12-13",
  "features": {
    "distinct_visit_count": 4,
    "days_since_last_visit": 9,
    "median_visit_interval_days": 14.0
  },
  "data_sufficient": true
}
```

Response `200`:
```json
{
  "patient_id": 12,
  "reference_date": "2026-12-13",
  "horizon_days": 30,
  "data_status": "sufficient",
  "score": 0.72,
  "reason": "Jeda sejak kunjungan terakhir mendekati median jeda pelanggan",
  "model_version": "logreg-2026-12-xx",
  "is_simulated": true
}
```

Aturan:
- `reason` wajib ada saat `score` terisi, agar daftar potensial di dashboard bisa menampilkan alasan yang dapat diperiksa.
- Evaluasi: label aktual dihitung dengan `label_30d` di `src/features.py`. Hasil `None` berarti jendela 30 hari belum penuh, jadi status evaluasi tetap menunggu. Hasil 1 atau 0 mengisi `prediction_evaluations`.
- `data_sufficient: false` (kurang dari 3 tanggal berbeda) menghasilkan `data_status: "insufficient"` dan `score: null`. Tidak ada skor semu.
- `422` untuk fitur tidak valid atau tidak lengkap. `503` atau timeout ditangani backend dengan pesan gagal. Penyimpanan rekam medis tidak boleh bergantung pada layanan ini.
- Payload hanya berisi ID internal dan tiga fitur di atas. Tidak ada nama, kontak, atau teks klinis. Skor yang berasal dari data fiktif ditandai `is_simulated`.
- Ambang 60% untuk daftar potensial adalah aturan demonstrasi, ditetapkan di sisi backend atau dashboard, bukan di model.

## Yang harus dikonfirmasi

| # | Pertanyaan | Kepada | Mengapa penting |
|---|---|---|---|
| 1 | Apakah backend hanya memakai `service_date <= reference_date`? (kasus F07) | FS | Mencegah kebocoran saat fitur dihitung ulang untuk tanggal acuan lampau |
| 2 | Median interval: rata-rata dua nilai tengah untuk jumlah genap (setara `percentile_cont`)? (kasus F05) | FS | Nilai fitur harus identik dengan data latih |
| 3 | Untuk 1 tanggal, `median_visit_interval_days` bernilai null? Untuk 2 tanggal, tetap dihitung? | FS | Menentukan perlakuan `data_sufficient: false` |
| 4 | Apakah tanggal dihitung dalam kalender WIB dan `service_date` bertipe tanggal saja? | FS | Dashboard sudah memakai WIB; harus konsisten |
| 5 | Nilai enum `status` di `return_predictions` dan `prediction_evaluations` (cek `schema.sql`) | FS | Menyamakan `data_status` dan status evaluasi di respons |
| 6 | Siapa yang menyimpan model dan `model_version`, serta di mana layanan di-hosting? | AE (Rizal/Kenzie) | Kontrak endpoint dan uji integrasi |
| 7 | Definisi "pelanggan baru" di dashboard: `new_patients` memakai `created_at` pasien, sedangkan DS memakai kunjungan pertama | FS + DS | Angka acuan dan dashboard bisa berbeda walau keduanya benar |

## Dokumentasi eksperimen yang harus diisi di README

| Butir | Isi |
|---|---|
| Rentang observasi | `[tanggal pertama data] s.d. [akhir observasi]` |
| Aturan label | Positif: kunjungan selesai dalam 30 hari setelah tanggal acuan. Negatif: 30 hari penuh teramati tanpa kunjungan. Sisanya dikeluarkan |
| Tanggal acuan | Snapshot tiap 7 hari mulai dari tanggal kunjungan ke-3 per pelanggan (`build_training_table`) |
| Pemisahan waktu | Cutoff `[tanggal]`; latih jika `acuan + 30 hari <= cutoff`, uji jika `acuan > cutoff`; baris di antaranya dibuang. Pelanggan uji yang belum muncul di latih ditandai `test_unseen` |
| Validasi | Per pelanggan atau per waktu, karena baris satu pelanggan berkorelasi |
| Keterbatasan | Data fiktif atau simulasi; jumlah pelanggan dengan ≥3 tanggal kecil; akurasi pada pelanggan nyata belum diketahui; model memakai tiga fitur administratif saja |
