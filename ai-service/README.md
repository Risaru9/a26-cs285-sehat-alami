# AI Service

Layanan FastAPI untuk demo chatbot operasional dengan RAG. Coba dua topik awal, yaitu pengingat booking dan definisi kunjungan ulang 30 hari. FAISS mencari referensi simulasi dan API mengembalikan sumber yang dipakai. Mode Ollama menjalankan embedding dan penulisan jawaban di mesin yang sama. Mode Gemini menggunakan model lewat API Google. Lihat [arsitektur dan batas integrasi](../docs/architecture.md#chatbot-rag).

## Jalankan di Windows

Dari root repo, gunakan Python 3.11. Simpan konfigurasi di `.env` yang diabaikan Git.

```powershell
Set-Location ai-service
py -3.11 -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements.txt
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

### Mode Ollama

Pasang dan buka [Ollama untuk Windows](https://docs.ollama.com/windows) di mesin yang menjalankan FastAPI. Gunakan `CHAT_PROVIDER=ollama` di `.env` dan unduh kedua model.

```powershell
ollama pull qwen2.5:1.5b-instruct-q4_K_M
ollama pull qwen3-embedding:0.6b
```

- **Penjawab bawaan** memakai [Qwen2.5 1.5B Instruct Q4](https://ollama.com/library/qwen2.5:1.5b-instruct-q4_K_M), dengan unduhan sekitar 986 MB.
- **Embedding:** [Qwen3 Embedding 0.6B](https://ollama.com/library/qwen3-embedding:0.6b), unduhan sekitar 639 MB. Model ini membentuk vektor dokumen dan pertanyaan untuk FAISS.

Jika `.env` lama masih menetapkan model 4B, hapus baris `OLLAMA_CHAT_MODEL` untuk memakai nilai bawaan atau ubah nilainya ke `qwen2.5:1.5b-instruct-q4_K_M`. Mulai ulang FastAPI setelah mengubah konfigurasi. Untuk membandingkan ulang dengan [Qwen3 4B Instruct Q4](https://ollama.com/library/qwen3:4b-instruct-2507-q4_K_M), unduh model itu dan atur `OLLAMA_CHAT_MODEL=qwen3:4b-instruct-2507-q4_K_M`.

Uji satu permintaan pada satu waktu di laptop pengembangan. Mode ini memanggil Ollama melalui `127.0.0.1:11434` dengan konteks 2.048 token dan meminta Ollama melepas model setelah setiap panggilan agar ruang memori tersedia untuk model berikutnya. Ukuran unduhan berbeda dari kebutuhan RAM atau VRAM saat inferensi.

Untuk demo lokal, set `OLLAMA_NO_CLOUD=1` di lingkungan Ollama dan mulai ulang aplikasinya. Periksa kedua model muncul di `ollama list`. [Pengaturan lokal Ollama](https://docs.ollama.com/faq#how-do-i-disable-ollamas-cloud-features)

### Mode Gemini

Atur `CHAT_PROVIDER=gemini` dan isi `GEMINI_API_KEY` di `.env`. `GEMINI_MODEL` bisa diubah ke model yang tersedia pada akun. Jika `CHAT_PROVIDER` tidak ditentukan, layanan mempertahankan mode Gemini dari prototipe sebelumnya.

### Jalankan API dan coba kedua topik

Jalankan API dengan bind lokal.

```powershell
.\.venv\Scripts\python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --env-file .env
```

Buka [Swagger UI lokal](http://127.0.0.1:8000/docs) atau kirim request dari terminal kedua.

```powershell
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:8000/chat/answer -ContentType 'application/json' -Body '{"topic":"booking_reminders"}'
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:8000/chat/answer -ContentType 'application/json' -Body '{"topic":"return_visit_metric"}'
```

Permintaan chat pertama membangun indeks FAISS di memori dari [referensi demo](app/demo_sources.json). Indeks dibangun ulang saat layanan dimulai ulang setelah perpindahan mode. Gunakan tabel ini saat demo:

| Skenario | Hasil yang diharapkan |
| --- | --- |
| `booking_reminders` | Jawaban sesuai pengingat di dashboard dan mencantumkan sumber `demo-reminder`. |
| `return_visit_metric` | Jawaban sesuai definisi kunjungan selesai dalam jendela 30 hari, dengan sumber `demo-return-metric`. |
| Topik lain atau field `question` tambahan | HTTP 422 sebelum aplikasi menghubungi model. |
| Ollama berhenti, model lokal belum tersedia, atau konfigurasi Gemini tidak lengkap | HTTP 503. Pemilihan mode tetap mengikuti konfigurasi. |

`GET /health` memeriksa apakah API hidup dan mode dipilih dengan konfigurasi lokal. Panggil `/chat/answer` untuk membuktikan model dan retrieval bekerja.

## Hasil uji model lokal

Kedua model asli diuji lewat `POST /chat/answer` menggunakan CPU laptop, Qwen3 Embedding 0.6B, FAISS, dan referensi simulasi yang sama. Setiap topik diukur sekali per model. Kunjungan ulang diuji lebih dulu dan waktunya mencakup pembangunan indeks FAISS. Booking memakai indeks yang sudah tersedia.

| Topik | Qwen2.5 1.5B | Qwen3 4B | Kualitas jawaban |
| --- | ---: | ---: | --- |
| Pengingat booking | 13,24 detik | 27,52 detik | Keduanya menyebut pengingat pada dashboard 30 menit sebelum jadwal booking yang masih aktif. Versi 1.5B juga menyebut dashboard harus terbuka dan booking batal tidak memicu pengingat. |
| Kunjungan ulang 30 hari | 22,23 detik | 52,43 detik | Jawaban identik dan mencakup tiga poin pada referensi, termasuk perlakuan saat masa pengamatan belum genap 30 hari. |

Semua permintaan mendapat HTTP 200 dan mengutip sumber yang sesuai, yaitu `demo-reminder` atau `demo-return-metric`. Pada dua skenario ini, 1.5B memotong waktu respons sekitar 52–58%. Pengukuran ini mencakup pencarian sumber, pemuatan model, dan penulisan jawaban.

## Verifikasi tanpa API key

```powershell
.\.venv\Scripts\python -m unittest discover -s tests -v
```

Tes menjalankan FastAPI dan FAISS sungguhan dengan respons Gemini tiruan dan transport HTTP tiruan untuk Ollama. Tes memeriksa model lokal bawaan, pemilihan sumber, penggunaan ulang indeks, penolakan input, kondisi referensi belum cukup, serta respons saat provider gagal. Uji dengan referensi PIC dan evaluasi pertanyaan bebas untuk Side Quest D21 masih perlu dilakukan.

Acuan implementasi: [Ollama Embed](https://docs.ollama.com/api/embed), [Ollama Chat](https://docs.ollama.com/api/chat), [Gemini Embeddings](https://aistudio.google.com/docs/embeddings), dan [FAISS cosine similarity](https://github.com/facebookresearch/faiss/wiki/MetricType-and-distances).
