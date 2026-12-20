# Kontrak API awal

Status: rancangan tahap awal. Contoh booking dan format error di bagian ini
belum menjadi kontrak implementasi aktif; gunakan
[kontrak endpoint backend](./backend-api.md) untuk route dan payload yang
benar-benar tersedia. Bagian riwayat pasien di bawah sesuai implementasi.

| Operasi | Akses | Hasil |
| --- | --- | --- |
| `POST /api/patients` | Admin | Membuat profil fiktif saat uji dan mengembalikan ID pasien serta Nomor RM. |
| `POST /api/bookings` | Admin | Membuat booking untuk profil yang sudah ada. |
| `GET /api/bookings/{booking_id}` | Admin | Membuka kembali booking yang disimpan. |

Contoh request booking untuk pengembangan. Gunakan waktu ISO 8601 dengan offset dan tampilkan jadwal dalam WIB di antarmuka.

```json
{
  "patient_id": "patient_demo_001",
  "scheduled_at": "2026-11-26T09:30:00+07:00"
}
```

Contoh respons `201 Created`.

```json
{
  "booking_id": "booking_demo_001",
  "patient_id": "patient_demo_001",
  "scheduled_at": "2026-11-26T09:30:00+07:00",
  "status": "scheduled"
}
```

Untuk kesalahan, gunakan kode HTTP yang sesuai dan objek `error` dengan `code` serta `message`. Contoh `404` dan `PATIENT_NOT_FOUND` jika profil yang dipilih tidak ditemukan.

## Integrasi setelah alur booking

- Backend menghitung metrik dengan periode yang jelas, misalnya jumlah booking dan kunjungan selesai. Filter dan definisi metrik perlu kesepakatan FS dan DS.
- Prediksi menerima fitur administratif dan tanggal acuan. Respons perlu membedakan skor dan kondisi data belum cukup.
- Chatbot menerima pertanyaan operasional dan konteks yang lolos penyaringan, lalu mengembalikan jawaban beserta sumber atau keterangan bahwa bukti belum cukup. Kontrak detail disusun setelah contoh data dan referensi awal tersedia.

## Riwayat rekam medis pasien

`GET /api/patient-history/{patient_id}`

- Authentication: Bearer JWT.
- Role: Admin.
- Owner tidak diizinkan mengakses endpoint ini.
- `patient_id` wajib berupa ID numerik positif dalam batas `BIGINT` PostgreSQL.

Respons sukses:

```json
{
  "status": "success",
  "message": "Riwayat rekam medis pasien berhasil diambil",
  "data": {
    "patient": {},
    "total_visits": 0,
    "first_visit_date": null,
    "last_visit_date": null,
    "visits": []
  }
}
```

Respons kegagalan menggunakan format:

```json
{
  "status": "failed",
  "message": "Pesan kegagalan",
  "errors": []
}
```

Daftar kunjungan hanya memuat rekam medis berstatus `completed`, diurutkan dari tanggal pelayanan terbaru. Endpoint tidak mengubah status booking, kehadiran, atau rekam medis.

## Kontrak implementasi backend saat ini

Untuk route, field request/response, role, dashboard operasional, cara
menjalankan backend, dan collection Postman, lihat
[kontrak endpoint backend](./backend-api.md). Status serta prasyarat integrasi
layanan Data Science dan AE/AI tercatat di [kontrak integrasi](./integrations.md).

## Insight bisnis hybrid

`POST /api/dashboard/insights` membutuhkan Bearer JWT dengan role Admin atau Owner. Backend membentuk pertanyaan performa bulan berjalan dan ringkasan agregat dari database, lalu menggunakan jalur `/chat/answer` yang juga dipakai chatbot. Request dashboard tidak memerlukan data dari frontend. Respons `data` berisi `status`, `intent`, `answer`, `sources`, `generated_at`, `is_simulated`, serta `generation_provider` dan `generation_model` ketika generasi berhasil. Status `partial_answer` mempertahankan ringkasan angka saat rekomendasi Gemini belum tersedia. RAG lokal tetap berjalan untuk pertanyaan referensi. Hasil DS berasal dari snapshot prediksi yang sama dengan dashboard.
