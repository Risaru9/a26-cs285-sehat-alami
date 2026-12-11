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

`POST /chat/answer` menerima salah satu dari dua format berikut.

- `{"question":"Pengingat reservasi muncul berapa menit sebelum jadwal?"}` untuk pertanyaan bebas dengan `CHAT_PROVIDER=ollama`. Panjang setelah spasi awal dan akhir dibuang adalah 1–400 karakter. Gunakan pertanyaan simulasi.
- `{"topic":"booking_reminders"}` atau `{"topic":"return_visit_metric"}` untuk topik tetap di mode Ollama atau Gemini.

| HTTP | Bentuk hasil |
| --- | --- |
| 200 | Semua format memberi `answer`, `sources`, dan `is_simulated: true`. Status `answered` mencantumkan `id`, `title`, dan `version` sumber. Status `insufficient_context` berarti rujukan belum cukup. Pertanyaan bebas juga mengembalikan `intent` dan dapat menghasilkan `out_of_scope` atau `handoff_required` dengan sumber kosong. |
| 422 | `error.code: INVALID_TOPIC` untuk topik tidak dikenal, pertanyaan kosong atau terlalu panjang, field tambahan, atau pengiriman kedua format bersamaan. |
| 503 | `error.code: CHAT_UNAVAILABLE` untuk pertanyaan bebas di mode Gemini, konfigurasi belum lengkap, provider gagal, atau respons provider tidak valid. |

`GET /health` memeriksa apakah aplikasi lokal merespons. `chat_configured` menunjukkan bahwa layanan sudah memilih provider dan konteks konfigurasi tersedia. Permintaan chat dengan topik RAG menguji apakah Ollama atau Gemini merespons. Pemilihan provider dilakukan di server melalui `CHAT_PROVIDER`. Lihat [daftar intent dan alurnya](../ai-service/README.md#klasifikasi-intent-main-quest).
