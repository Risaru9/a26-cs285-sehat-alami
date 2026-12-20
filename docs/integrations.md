# Status kontrak integrasi DS dan AE/AI

Dokumen ini mencatat kebutuhan backend yang telah diketahui dan informasi
eksternal yang masih diperlukan. DDL aktual ada di
[`database/schema.sql`](../database/schema.sql). Belum ada implementasi koneksi layanan DS
atau AE/AI pada repository ini. Endpoint, payload, model, embedding, dan
metode autentikasi eksternal tidak diasumsikan.

## Verifikasi database aktual

Pada 13 Desember 2026, backend berhasil terhubung ke Supabase memakai
konfigurasi PostgreSQL/TLS yang tersedia. Probe read-only `SELECT 1` berhasil;
catalog memuat seluruh delapan tabel yang dipakai dalam jalur integrasi:
`bookings`, `booking_reminders`, `chat_messages`, `chat_sessions`,
`medical_records`, `patient_features`, `patients`, dan `users`.

Tes opt-in
[`database.integration.test.js`](../backend/src/tests/database.integration.test.js)
dijalankan dengan koneksi database aktual dan lulus. Tes menggunakan fixture
user/pasien sintetis, menguji endpoint login, pasien, dashboard Admin/Owner,
booking/reminder, rekam medis/riwayat, patient features, sesi/pesan chat, serta
metadata generasi. Akses Owner ke riwayat/rekam medis/fitur pasien ditolak;
akses sesi chat pengguna lain tidak mengembalikan riwayat.

Semua operasi tulis tes dibungkus transaksi luar. Commit internal model
diubah menjadi pelepasan savepoint hanya dalam proses tes, lalu transaksi
di-rollback. Pemeriksaan pasca-rollback memastikan tidak ada fixture user,
pasien, booking, reminder, rekam medis, patient feature, sesi/pesan, atau
metadata generasi yang tertinggal. Tidak ada schema/migration yang dijalankan
dan data pasien yang sudah ada tidak dibaca atau diubah. PostgreSQL tidak
me-rollback identity sequence, sehingga pengujian semacam ini dapat
meninggalkan celah nilai ID; jalankan hanya pada staging/integration database,
bukan produksi.

Tes database nyata dilewati dalam `npm test` biasa. Untuk menjalankannya,
ikuti perintah opt-in dan persyaratan environment di
[`backend/README.md`](../backend/README.md). Hasil suite penuh terakhir:
31 lulus, 0 gagal, 1 tes integrasi dilewati karena flag opt-in tidak disetel.

## Data Science

Tujuan bisnis yang disepakati: prediksi pasien kembali dalam 30 hari.
Fitur yang diizinkan backend hanya:

- tanggal kunjungan yang berbeda;
- hari sejak kunjungan terakhir;
- median interval antar kunjungan.

Nama, kontak, keluhan, diagnosis, dan detail terapi tidak boleh menjadi fitur.
Demo mensyaratkan minimal 3 tanggal kunjungan berbeda. Fitur tersimpan di
`patient_features` (`reference_date`, `distinct_visit_count`,
`days_since_last_visit`, `median_visit_interval_days`, `data_sufficient`).
Backend kini menyediakan endpoint Admin untuk menghitung dan menyimpan fitur
ini. Endpoint tersebut tidak membuat prediksi dan tidak memanggil layanan DS.

Schema `return_predictions` sudah menetapkan jendela 30 hari, versi model,
tanggal acuan, probabilitas 0..1, status, kecukupan data, alasan, dan pesan
error. `prediction_evaluations` sudah menetapkan label aktual, status
evaluasi, dan rentang target. Saat kontrak layanan tersedia, konektor harus
mengisi kolom tersebut tanpa menggunakan fitur klinis atau identitas.

Sebelum implementasi konektor, tim DS perlu memberikan kontrak aktual:

1. Base URL dan metode/route layanan.
2. Versi model dan skema request/response, termasuk nilai skor dan penanda
   insufficient-history.
3. Cara autentikasi, timeout, retry, dan kode error.
4. Protokol versi/kalibrasi model dan cara melaporkan hasil evaluasi.
5. Aturan kapan dan bagaimana prediksi/evaluasi dipicu; DDL penyimpanan kini
   tersedia di `database/schema.sql`.

Folder `data-science/` saat ini hanya berisi README dan sample event JSON;
tidak ada server prediksi yang bisa dipanggil. Fitur administratif dihitung
secara lokal, namun prediksi, model version, confidence calibration, dan
evaluasi otomatis tetap menunggu kontrak tim DS. Tidak ada mock yang
dinyatakan sebagai integrasi nyata.

## AE/AI, Gemini, dan RAG

Gemini harus dipanggil hanya dari server. Backend nantinya perlu membatasi
chatbot pada operasi, ringkasan, dan prioritas kerja; menolak diagnosis,
keputusan terapi, rekomendasi titik akupunktur, dan keputusan klinis lain.
Konteks Owner harus berupa agregat operasional dan referensi curated/active/
approved saja, bukan rincian rekam medis. Simpan metadata generasi dan
referensi sumber RAG tanpa mencatat secret atau detail pasien yang tidak perlu.

Schema `database/schema.sql` menyediakan tabel sesi/pesan, metadata generasi,
log integrasi, knowledge source/document/chunk, dan embedding job. Backend
kini mendukung pembuatan sesi dan pembacaan riwayat milik pengguna yang
terautentikasi. Pesan `system` dan metadata internal tidak dikirim pada
endpoint riwayat. Repository `ai_generations` menyediakan pencatatan lifecycle
`processing` → `success`/`failed` dan hanya menyimpan kategori error internal
yang aman; repository ini belum dipanggil oleh layanan generasi. Penulisan
pesan assistant/user melalui gateway tetap menunggu kontrak layanan.

Tim AE/AI perlu memberikan kontrak aktual berikut sebelum gateway/RAG
diimplementasikan:

1. Base URL, route, versi API, dan metode autentikasi layanan.
2. Skema request/response dan bentuk error/retry.
3. Spesifikasi model Gemini serta pengelolaan key di environment server.
4. Spesifikasi embedding: provider, model, dimensi, format, dan strategi
   perubahan versi.
5. Strategi retrieval/reranking, metadata dokumen approved/active, dan format
   referensi sumber.
6. Kontrak dan urutan status generasi yang diharapkan untuk
   `ai_generations`, serta kebijakan transaksi yang menyatukan pesan dengan
   metadata dan aturan penggunaan token.

`ai-service/` saat ini hanya berisi README rencana. Tidak ada endpoint,
provider, model, embedding dimension, metrik similarity, atau autentikasi
layanan yang tersedia. DDL menetapkan `knowledge_chunks.embedding` sebagai
`jsonb`, namun tidak menetapkan format atau dimensinya. Karena itu, belum
dibuat retrieval ranking, gateway generasi, atau perubahan skema spekulatif.

## Persyaratan environment dan deployment

Tidak ada variabel environment layanan eksternal yang ditambahkan karena
nama, endpoint, dan autentikasinya belum dikonfirmasi. Variabel runtime
backend yang sudah diketahui didokumentasikan di
[`backend/README.md`](../backend/README.md). Kunci Gemini, token layanan, dan
connection string hanya boleh disimpan pada secret store deployment atau
environment lokal di luar Git.

## Pengiriman booking reminder

Schema `booking_reminders` mendukung status `pending`, `sent`, `cancelled`,
dan `failed`. Backend saat ini menjadwalkan, membatalkan, dan menyajikan
reminder yang akan jatuh tempo; tidak ada worker/provider yang mengirim pesan
atau memperbarui status menjadi `sent`/`failed`. Sebelum delivery dikerjakan,
tim perlu menetapkan provider (WhatsApp, email, atau push), autentikasi,
template/payload yang disetujui, aturan retry/idempotensi, serta kebijakan
penyimpanan error yang tidak mencatat data pasien berlebihan.
