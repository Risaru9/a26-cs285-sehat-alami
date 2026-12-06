# AI Service

Layanan FastAPI untuk demo chatbot operasional Gemini + RAG. Coba dua topik awal, yaitu pengingat booking dan definisi kunjungan ulang 30 hari. FAISS mencari referensi simulasi dan API mengembalikan sumber yang dipakai. Integrasi Express, penyimpanan PostgreSQL, dan model prediksi kunjungan ulang ada di [rancangan arsitektur](../docs/architecture.md).

## Jalankan di Windows

Dari root repo, gunakan Python 3.11.

```powershell
Set-Location ai-service
py -3.11 -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Isi `GEMINI_API_KEY` pada `ai-service/.env`. Ubah `GEMINI_MODEL` jika akun memakai model lain yang mendukung structured output. Jalankan dengan bind lokal.

```powershell
.\.venv\Scripts\python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --env-file .env
```

Buka [Swagger UI lokal](http://127.0.0.1:8000/docs) atau kirim request dari terminal kedua.

```powershell
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:8000/chat/answer -ContentType 'application/json' -Body '{"topic":"booking_reminders"}'
```

Tanpa API key, `GET /health` memberi `chat_configured: false` dan `POST /chat/answer` mengembalikan `503 CHAT_UNAVAILABLE`. Permintaan chat pertama membangun indeks FAISS di memori dari [referensi demo](app/demo_sources.json).

## Verifikasi tanpa API key

```powershell
.\.venv\Scripts\python -m unittest discover -s tests -v
```

Tes memakai respons Gemini tiruan dan indeks FAISS lokal. Endpoint demo menerima ID topik yang diizinkan dan referensinya tetap fiktif. Sambungkan ke backend setelah tim menyiapkan autentikasi, pembatasan akses, dan konteks terstruktur. Penilaian relevansi sumber dengan dokumen PIC merupakan tahap terpisah.

Acuan implementasi: [Gemini Embeddings](https://aistudio.google.com/docs/embeddings), [Google Gen AI Python SDK](https://github.com/googleapis/python-genai), dan [FAISS cosine similarity](https://github.com/facebookresearch/faiss/wiki/MetricType-and-distances).
