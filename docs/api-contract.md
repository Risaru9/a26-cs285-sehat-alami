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
- Chatbot menerima pertanyaan operasional dan konteks yang lolos penyaringan, lalu mengembalikan jawaban beserta sumber atau keterangan bahwa bukti belum cukup. Kontrak detail disusun setelah contoh data dan referensi awal tersedia.
