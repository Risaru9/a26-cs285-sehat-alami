# Kontrak endpoint backend

Base URL lokal: `http://localhost:5000`. Semua endpoint API selain login
menggunakan `Authorization: Bearer <accessToken>`. Error memakai bentuk umum
`{ "status": "failed", "message": "...", "errors": [] }`; sebagian endpoint
lama tidak menyertakan properti `errors` jika tidak ada validasi body.

Role di bawah adalah role JWT yang saat ini diperiksa middleware backend:
`admin` dan `owner`.

## Authentication

| Method dan path | Role | Request | Hasil |
| --- | --- | --- | --- |
| `POST /api/auth/login` | Publik | `{ "username": "...", "password": "..." }` | `200`, `data.accessToken` dan metadata pengguna. Kredensial salah menghasilkan `401`. |

## Pasien

Semua endpoint pasien hanya untuk Admin.

| Method dan path | Request | Hasil |
| --- | --- | --- |
| `GET /api/patients?search=...` | Query opsional `search` | Maksimal 50 pasien, pencarian kode/nama/telepon. |
| `GET /api/patients/{id}` | ID pasien numerik | Profil pasien atau `404`. |
| `POST /api/patients` | `name` wajib; opsional `birth_date` (`YYYY-MM-DD`), `gender`, `phone`, `address`, `occupation`, `notes` | `201`, `data.patient`; properti yang tidak dikenal diabaikan. |

Umur tidak disimpan oleh endpoint ini; gunakan `birth_date` untuk menghitungnya.

## Booking dan pengingat

Semua endpoint booking dan pengingat hanya untuk Admin.

| Method dan path | Request | Hasil |
| --- | --- | --- |
| `GET /api/bookings` | — | Daftar booking. |
| `GET /api/bookings/{id}` | ID booking numerik | Detail booking atau `404`. |
| `POST /api/bookings` | `patient_id` wajib; opsional `service_id`, `booking_source`; `booking_date` (`YYYY-MM-DD`) dan `booking_time` (`HH:mm` atau `HH:mm:ss`) wajib | `201`; booking dan reminder yang memenuhi syarat dibuat dalam satu transaksi. `created_by` diambil dari JWT. |
| `PUT /api/bookings/{id}/reschedule` | `booking_date`, `booking_time` | Memperbarui jadwal booking berstatus `scheduled` dan reminder terkait secara atomik. |
| `PATCH /api/bookings/{id}/status` | `{ "booking_status": "scheduled\|cancelled\|completed" }` | Memperbarui status booking serta reminder terkait. |
| `PATCH /api/bookings/{id}/attendance` | `{ "attendance_status": "pending\|present\|absent" }` | Memperbarui status kehadiran secara terpisah dari status booking dan rekam medis. |
| `GET /api/booking-reminders/upcoming` | — | Reminder `pending` dalam 24 jam ke depan. |

Reminder yang dikembalikan adalah data antrean untuk diolah; pengiriman WhatsApp
atau kanal notifikasi belum terhubung.

## Rekam medis dan riwayat pasien

Semua endpoint di bagian ini hanya untuk Admin. Rekam medis dibuat sebagai
`draft`; hanya rekam medis `completed` yang dihitung sebagai kunjungan.
Rekam medis walk-in boleh tidak memiliki `booking_id`. Satu booking hanya
boleh memiliki satu rekam medis utama melalui pemeriksaan transaksi backend.
`recorded_by` selalu berasal dari pengguna terautentikasi.

| Method dan path | Request/query | Hasil |
| --- | --- | --- |
| `POST /api/medical-records` | `patient_id`, `service_date` wajib. Opsional `booking_id`, `service_id`, `practitioner_id`, `notes`, `anamnesis`, `examination`, `treatments[]`, `evaluation`, `consent`. | `201`, rekam medis draft beserta bagian yang dikirim. |
| `GET /api/medical-records` | Filter opsional `patient_id`, `date_from`, `date_to` | Daftar metadata rekam medis berdasarkan tanggal pelayanan. |
| `GET /api/medical-records/{id}` | ID numerik | Detail rekam medis atau `404`. |
| `PUT /api/medical-records/{id}` | Minimal satu properti dari `service_date`, `service_id`, `practitioner_id`, `notes`, `anamnesis`, `examination`, `treatments[]`, `evaluation`, `consent` | Mengubah draft; status selesai tidak dapat diedit. Nilai nullable dapat dihapus dengan `null`. |
| `PATCH /api/medical-records/{id}/complete` | — | Menyelesaikan draft jika anamnesis, pemeriksaan, terapi, evaluasi, dan persetujuan bernilai ya tersedia. |
| `GET /api/patient-history/{patient_id}` | ID pasien positif dalam rentang `BIGINT` | Profil pasien dan rekam medis `completed`, terbaru lebih dahulu; owner tidak memiliki akses. |

Bentuk properti bagian medis mengikuti validator backend:

- `anamnesis`: `main_complaint`, `complaint_duration`, `complaint_location`,
  `pain_level`, `accompanying_complaints`, `previous_diseases`,
  `allergy_history`, `current_medications`, `previous_therapy_history`.
- `examination`: `systolic_pressure`, `diastolic_pressure`, `pulse_rate`,
  `temperature`, `physical_examination`, `tongue_examination`,
  `pulse_examination`, `working_diagnosis`, `tcm_diagnosis`.
- `treatments[]`: `service_id`, `therapy_type` (wajib), `acupuncture_points`,
  `needle_count`, `duration_minutes`, `electroacupuncture`, `moxibustion`,
  `additional_actions`.
- `evaluation`: `patient_response`, `complaint_changes`, `side_effects`,
  `next_therapy_plan`, `patient_education`.
- `consent`: `consent_given` (wajib), `patient_signed_name`,
  `patient_signature_path`, `practitioner_signed_name`,
  `practitioner_signature_path`, `signed_at`.

Endpoint rekam medis berisi data klinis dan tidak boleh dipakai untuk konteks
chatbot Owner.

## Dashboard operasional

`GET /api/dashboard/summary?date_from=YYYY-MM-DD&date_to=YYYY-MM-DD`

Role: Admin dan Owner. Kedua role mendapat hitungan operasional yang sama tanpa
nama, kontak, maupun detail klinis. Respons `data.metrics` berisi
`total_bookings`, `scheduled_bookings`, `cancelled_bookings`,
`completed_bookings`, `present_bookings`, `absent_bookings`,
`completed_visits`, `draft_medical_records`, dan `new_patients`.

Periode inklusif dalam kalender WIB. Booking dikelompokkan memakai
`booking_date`, kunjungan memakai `service_date`, dan pasien baru memakai
`created_at` yang dibatasi pada hari WIB. Tidak ada
perhitungan omzet karena tabel transaksi pembayaran belum menjadi bagian
kontrak yang tersedia.

## Fitur administratif untuk Data Science

`POST /api/patient-features/{patient_id}`

Role: Admin. Request body:

```json
{
  "reference_date": "2026-12-13"
}
```

Backend memakai hanya tanggal `service_date` dari rekam medis `completed`,
menghitung tanggal kunjungan berbeda, hari sejak kunjungan terakhir, dan median
interval antar tanggal. Fitur disimpan/upsert ke `patient_features` dengan
`data_sufficient: true` hanya jika ada minimal 3 tanggal berbeda. Tidak ada
nama, kontak, keluhan, diagnosis, atau tindakan medis dalam query fitur ini.
Endpoint ini hanya menyiapkan fitur; ia tidak memanggil model atau membuat
prediksi.

## Sesi dan riwayat chat

Semua route menggunakan Bearer JWT dan hanya mengakses sesi milik pengguna
terautentikasi (Admin atau Owner).

| Method dan path | Request | Hasil |
| --- | --- | --- |
| `GET /api/chat/sessions` | — | Daftar sesi milik pengguna. |
| `POST /api/chat/sessions` | Opsional `{ "session_title": "..." }`, maksimal 150 karakter | `201`, membuat sesi milik JWT aktif. |
| `GET /api/chat/sessions/{session_id}/messages` | ID sesi positif `BIGINT` | Sesi dan riwayat pesan milik pengguna; sesi milik pengguna lain menghasilkan `404`. |

Pesan berjenis `system` serta metadata internal tidak dikembalikan ke klien.
Belum ada endpoint submit pesan/generate respons sampai kontrak AE/AI dan
kebijakan klinis dapat diuji.

## Postman

Collection tersedia pada
[`backend/postman/sehat-alami-backend.postman_collection.json`](../backend/postman/sehat-alami-backend.postman_collection.json).
Atur `base_url`, `access_token`, `patient_id`, dan `booking_id` di environment
Postman sebelum mengirim request yang memerlukan data tersimpan.
