# Kontrak API awal

Status: usulan untuk tahap pertama. FS, DS, dan AE meninjau nama field, bentuk error, dan aturan akses sebelum implementasi.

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

## API chatbot lokal

`POST /chat/answer` menerima `{"topic":"booking_reminders"}` atau `{"topic":"return_visit_metric"}`. FastAPI mengubah ID topik menjadi pertanyaan operasional yang sudah ditentukan.

| HTTP | Bentuk hasil |
| --- | --- |
| 200 | `status` berisi `answered` atau `insufficient_context`. `answer` berisi pesan untuk pengguna. `sources` berisi daftar `id`, `title`, dan `version` yang mendukung jawaban. `is_simulated` bernilai `true`. |
| 422 | `error.code: INVALID_TOPIC` untuk nilai topik atau field yang tidak diizinkan. |
| 503 | `error.code: CHAT_UNAVAILABLE` saat konfigurasi belum lengkap, provider gagal, atau respons provider tidak valid. |

`GET /health` memeriksa apakah aplikasi lokal merespons. `chat_configured` menunjukkan bahwa layanan sudah memilih provider dan konteks konfigurasi tersedia. Permintaan chat menguji apakah Ollama atau Gemini benar-benar merespons. Pemilihan provider dilakukan di server melalui `CHAT_PROVIDER`. Kedua mode memakai format respons yang sama.
