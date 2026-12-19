# Integrasi lokal Sehat Alami

Untuk konfigurasi produksi dan pemeriksaan sebelum rilis, lihat [deploy staging](deploy-staging.md).

Branch lokal: `feat/integrated-capstone-local`. Basis backend FS `875d960`, frontend `128a4b7` dengan UI yang sudah disepakati, DS `f0aa717`, dan AE dari branch lokal `feat/ai-chatbot-foundation`.

## Menjalankan

| Komponen | URL lokal | Keterangan |
| --- | --- | --- |
| React/Vite | http://127.0.0.1:5178 | UI terintegrasi |
| Express | http://127.0.0.1:5103 | API aplikasi dan JWT |
| FastAPI AE | http://127.0.0.1:8002 | Gemini untuk insight, Qwen 2.5 1.5B + RAG |
| FastAPI DS | http://127.0.0.1:8003 | API prediksi dari tim DS |
| PostgreSQL | 127.0.0.1:15433 | Database lokal khusus integrasi |
| Ollama | http://127.0.0.1:11434 | Model lokal |

1. Buat database PostgreSQL terpisah; jalankan `database/schema.sql` (schema public harus tersedia tepat sekali), kemudian migrasi `001_workspace_integration.sql`, `002_prediction_snapshots.sql`, dan `003_auth_security.sql` di `database/migrations/` secara berurutan. Untuk database integrasi lama, migrasi 002 mempertahankan skor yang telah tersimpan; migrasi 003 menambahkan sesi dan undangan tanpa mengubah data pasien atau model DS.
2. Salin `backend/.env.example` ke `backend/.env`, isi DATABASE_URL, JWT_SECRET, APP_ORIGIN, AI_SERVICE_URL, PREDICTION_SERVICE_URL, PREDICTION_API_ENDPOINT dan PREDICTION_API_KEY. Gunakan `LOCAL_INTEGRATION_DB=true` hanya pada PostgreSQL loopback tanpa TLS. Owner membuat undangan Admin dari Pengaturan. Lihat [workflow akses akun](account-access.md).
3. Dari root, jalankan `python backend/scripts/prepareDsSeed.py <path-json-lokal> <rekam_medis_bersih.csv>`. Argumen CSV rekam medis memasangkan nama lengkap dengan nomor RM yang unik. Dari backend, set LOCAL_ACCOUNT_PASSWORD dan jalankan `node scripts/seedDataScience.mjs <path-json-lokal>`. Seed hanya berjalan bila tabel pasien kosong.
4. Jalankan ulang model DS menggunakan perintah yang sudah ada pada README DS (tanpa `--real-data`), keluarkan artefak ke folder runtime terpisah. Jalankan DS dengan `PREDICTION_API_KEY` dan `MODEL_PATH` pada port 8003.
5. Jalankan Ollama dengan Qwen 2.5 1.5B dan model embedding Qwen 3 0.6B. Isi `ai-service/.env` (diabaikan Git) dengan `CHAT_PROVIDER=hybrid`, `GEMINI_API_KEY`, dan `GEMINI_MODEL`. Gunakan `AI_SERVICE_API_KEY` yang sama di backend dan AE. Jalankan AE pada port 8002, backend dengan `npm start` (PORT=5103), dan frontend `npm run dev -- --host 127.0.0.1 --port 5178`.

## Data dan perilaku

- 299 kode pasien dan 546 kunjungan selesai pada 6 Januari–8 Desember 2026 berasal dari dataset simulasi DS di commit `f0aa717`. Nama lengkap berasal dari CSV rekam medis bersih yang cocok pada seluruh 299 nomor RM. Kolom yang kosong tetap kosong. Tidak ada booking historis yang dibuat dari transaksi kunjungan.
- Skor dari layanan DS asli yang dilatih ulang dengan kode dan konfigurasi DS. Ada 65 pelanggan memenuhi minimum tiga tanggal kunjungan, 234 belum memenuhi. Prioritas sementara menggunakan 10% skor tertinggi (7 pelanggan), sampai ambang disepakati PIC/DS.
- Dashboard, halaman Potensi Pelanggan, dan chatbot membaca hasil penghitungan terakhir yang sama, termasuk tanggal acuan, versi model, peringkat, status skor, dan hasil aktual. Chatbot dapat membaca tanggal historis yang eksplisit (format YYYY-MM-DD) jika penghitungan tanggal tersebut sudah tersimpan.
- Penghitungan baru menyimpan snapshot terpisah. Data baru atau perubahan riwayat pada tanggal acuan memicu indikator perbarui. Evaluasi aktual memerlukan konfirmasi tanggal cakupan catatan kunjungan; pelanggan yang belum kembali tetap pending hingga 30 hari penuh. Evaluasi historis pada dataset simulasi tidak memberikan estimasi performa out-of-sample.
- Backend menyediakan data operasional dan agregat bagi AI. Data rekam medis detail hanya dapat diakses Admin. Owner dapat membuka dashboard, potensi pelanggan, chat dan pengaturan.
- Reminder adalah antrean di aplikasi, bukan pengiriman pesan WhatsApp. Panduan RAG dan hasil DS masih perlu persetujuan PIC sebelum produksi.
- Ini instalasi lokal; demo Vercel yang sudah ada tetap merupakan preview UI terpisah.

## Verifikasi

Backend: 31 lulus, satu pengujian database opt-in dilewati. UI: diuji melalui browser untuk registrasi, autentikasi, daftar/edit pelanggan, tambah/reschedule booking, reminder, rekam medis selesai, profil, dashboard, skor DS, chat statistik, dan hak akses Owner. AE: 35 uji unit lulus; uji Qwen asli untuk ringkasan performa dan prioritas menghasilkan jawaban bersumber (34,9 detik pada laptop).

Verifikasi snapshot (19 Desember 2026): 65 skor dari model DS pada tanggal acuan 8 Desember sama persis dengan skor sebelumnya; dashboard dan chatbot menampilkan 7 prioritas, 58 skor lainnya, 234 riwayat belum cukup, serta 65 hasil aktual pending. Penghitungan ulang membuat ID hasil baru. Tanggal acuan 1 September menghasilkan 36 skor; saat evaluasi hingga 8 Desember, 3 pelanggan kembali dan 33 tidak kembali. Uji perubahan riwayat, tanggal data baru, tanggal masa depan, kegagalan sebagian, dan layanan DS tidak tersedia lulus. Chatbot membaca snapshot historis melalui tanggal ISO dan menolak pertanyaan coding; Qwen RAG asli menjawab pertanyaan pengingat booking dengan sumber.

Verifikasi hybrid: 38 uji AE dan 31 uji backend lulus, build dan lint frontend berhasil. Jalur sukses Gemini diuji melalui browser, Express, FastAPI, dan SDK Gemini tiruan pada server QA terisolasi; pengujian tanpa key mengonfirmasi bahwa statistik tetap tampil dan rekomendasi berstatus `partial_answer`. Setelah API key dikonfigurasi, Gemini asli (`gemini-3.8-flash`) berhasil menjawab insight dashboard (18,17 detik) dan perbandingan performa melalui chatbot (9,00 detik). Kedua respons berstatus `answered` dan mencantumkan sumber. Label model juga diverifikasi setelah membuka kembali riwayat chat. Qwen RAG asli menjawab aturan pengingat booking dalam 9,86 detik, pertanyaan prediksi menampilkan 65 skor dan 7 prioritas, dan permintaan coding ditolak. Pengujian menggunakan dataset simulasi DS dengan catatan hingga 8 Desember 2026; selisih statistik perlu dibaca sesuai cakupan data tersebut.
