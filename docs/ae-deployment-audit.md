# Audit Main Quest dan Side Quest AE

Sumber checklist: Asah 2026 Checklist Tech Stack, tab Tech Stack – 3 LP, kolom D (Gen AI), serta Asah 2026 Capstone Playbook bagian Main Quest dan Side Quest Gen AI. Status berdasarkan kode dan pengujian branch integrasi lokal, bukan hasil penilaian Dicoding.

## Main Quest

| Baris | Ketentuan | Status | Bukti / kekurangan |
| --- | --- | --- | --- |
| D3 | Masalah model dan pengguna sasaran dijelaskan | Terpenuhi lokal | [README AE](../ai-service/README.md), Admin/Owner dan proses manual. |
| D4 | Model AI yang disesuaikan dengan data DS | Sebagian tervalidasi | Regresi logistik intent dilatih sendiri; statistik dan skor dari DS masuk konteks. DS belum menyediakan dataset intent berlabel. Perlu validasi cakupan/label bersama DS atau PIC. |
| D5 | Preprocessing sebelum model | Terpenuhi lokal | [intents.py](../ai-service/app/intents.py), normalisasi dan pipeline TF-IDF, fit hanya dari data latih. |
| D6 | Sumber data, model, library di README | Terpenuhi lokal | Tabel sumber README; data sintetis dan panduan rancangan ditandai. |
| D7 | Fitur tambahan dengan API proprietary | Terpenuhi lokal | Gemini 3.8 Flash asli menjawab insight dashboard dan chatbot; bukti di [integrasi lokal](local-integration.md). |
| D8 | Perbandingan minimal dua model/konfigurasi | Terpenuhi lokal | Holdout 62 pertanyaan, word TF-IDF 90,32% / 0,9180; char TF-IDF 95,16% / 0,9573 (akurasi / macro F1). |
| D9 | REST API FastAPI terhubung online ke backend | Sebagian | Express–FastAPI terintegrasi lokal dengan kunci antarservice dan timeout. URL host, jaringan privat dan pengujian online masih perlu diverifikasi. |

## Side Quest

| Baris | Ketentuan | Status | Bukti / kekurangan |
| --- | --- | --- | --- |
| D12 | Periksa dan tangani ketidakseimbangan dataset | Sebagian | 238 label sintetis, 16–78 contoh per kelas, `class_weight=balanced`; belum ada dataset intent berlabel yang disepakati DS/PIC. |
| D13 | Tingkatkan kinerja dan dokumentasikan pengaruhnya | Terpenuhi lokal | Konfigurasi char n-gram memberi peningkatan dibanding word n-gram pada holdout yang sama. |
| D14 | Uji dengan data terpisah dan metrik sesuai | Terpenuhi lokal | 62 holdout sintetis, tidak ada overlap pertanyaan setelah normalisasi, akurasi dan macro F1 dilaporkan. |
| D15 | Latih model tambahan | Belum | DS memiliki model prediksi, tetapi belum ada model tambahan yang dilatih AE. Opsional. |
| D18 | Sistem RAG generation, embedding, vector DB | Terpenuhi lokal | Qwen 2.5 1.5B + Qwen3 Embedding 0.6B + indeks FAISS. |
| D19 | Model Main Quest sebagai intent classifier ≥ 4 | Terpenuhi lokal | 7 intent, termasuk di luar konteks; routing sudah diuji. |
| D20 | Prompt terstruktur | Terpenuhi lokal | System instruction, template JSON, aturan konteks dan validasi output. |
| D21 | Minimal 10 pertanyaan di luar konteks ditolak dan didokumentasikan | Terpenuhi lokal | Fixture `out_of_scope.json`, test suite dan README AE. |
| D22 | Nilai tambah LLM lokal dapat diakses FS | Terpenuhi lokal | Qwen asli terintegrasi Express dan browser; perlu menjaga akses saat deployment. |
| D24 | Kontrak API disepakati sebelum pengembangan | Sebagian | Kontrak implementasi tersedia, bukti persetujuan/penetapan sebelum pengembangan perlu dikonfirmasi bersama FS. |
| D25 | Input invalid dan kegagalan AI ditangani | Terpenuhi lokal | HTTP 422, 503, partial_answer, pesan kuota/timeout/akses Gemini yang spesifik, regresi kegagalan provider, dan batas 30 permintaan AI per akun per 10 menit. Verifikasi kuota dan biaya generasi pada deployment masih diperlukan. |
| D26 | Integrasi kanal UMKM seperti WhatsApp/Telegram | Belum | Aplikasi internal dan antrean pengingat; belum ada pengiriman atau chatbot WhatsApp/Telegram. Opsional. |
| D27 | Swagger/OpenAPI dapat dicoba | Terpenuhi lokal | `GET /docs` dan `/openapi.json` FastAPI pada port 8002. |

## Urutan sebelum deployment

1. Tuntaskan konfigurasi hosting: HTTPS origin tunggal frontend/backend, migrasi database, akun produksi unik, cookie Secure, rotasi secret melalui environment, dan layanan AE/DS privat. Autentikasi web telah diperkuat melalui [workflow akun](account-access.md); periksa keamanan pada domain deployment.
2. Tentukan host AE yang sanggup menjalankan Qwen dan embedding lokal, atau host Ollama privat yang dapat diakses AE. Vercel preview frontend sendiri belum membuktikan akses Qwen/DS online.
3. Tempatkan FastAPI AE dan DS pada jaringan privat. Akses API generasi dan prediksi memakai kunci berbeda. Jalankan [pemeriksaan staging](deploy-staging.md) untuk memverifikasi autentikasi layanan, timeout, kuota, dan biaya operasional pada deployment.
4. Konfirmasi dokumentasi data, contoh intent, referensi RAG, kebijakan tindak lanjut, dan penggunaan data simulasi bersama DS/PIC. Gunakan catatan kepemilikan dan persetujuan data sebelum memasukkan data asli.
5. Jalankan uji end-to-end online: login, undangan, route role, prediksi DS, Gemini asli, Qwen RAG, 10 uji di luar konteks, error provider, dan Swagger; lampirkan bukti tanpa data pasien atau key.

Opsional: model tambahan dan kanal WhatsApp/Telegram. Penyelesaiannya tidak menghambat Main Quest.

Uji ulang lokal setelah penguatan login: 34 tes backend termasuk PostgreSQL integrasi, 38 tes AE, build/lint frontend, dan 10 dari 10 pertanyaan di luar konteks lulus. Browser yang memakai sesi baru berhasil membaca 65 skor DS serta menggunakan Qwen RAG dan Gemini melalui chatbot. Dalam uji ulang dashboard, Gemini sempat timeout dan mengembalikan HTTP 503 dari provider. Statistik tetap tampil dengan `partial_answer`. Periksa stabilitas Gemini dan kuota pada host deployment.
