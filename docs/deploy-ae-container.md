# Deploy layanan AI (AE) dengan Docker

Branch ini hanya menambahkan packaging deployment untuk AE; tidak mengubah model, kontrak API, backend, atau data. DS tetap merupakan layanan tersendiri. Gunakan staging dan data sintetis dahulu. Jangan unggah repo privat atau data pasien ke hosting publik.

## Build / host

Container berisi FastAPI, classifier intent, FAISS, Ollama CPU, Qwen2.5 1.5B Q4 dan Qwen3 Embedding 0.6B. Model Ollama publik diunduh saat build; tidak perlu host Ollama terpisah. Daemon Ollama tetap pada loopback; hanya port FastAPI terbuka. Mulai dengan kapasitas sekitar 4–8 GB RAM dan uji latensi serta pemakaian memori sebelum memilih kapasitas final. Jangan gunakan host 512 MB. Unduhan dan image bisa besar. Tag Ollama dapat dipin lewat build arg OLLAMA_IMAGE setelah verifikasi.

- Build dari root repo: `docker build -t sehat-alami-ae ./ai-service`
- Hosting Git-backed: root/build context `ai-service`, Dockerfile `Dockerfile`. Jika platform memakai root repo, set Dockerfile path `ai-service/Dockerfile` dan Docker context `ai-service`.
- Set health path `/health`. Port bawaan 7860; container mengikuti `PORT` dari host. Untuk integrasi backend gunakan origin HTTPS atau jaringan privat. Jangan expose port 11434.
- Runtime wajib menyediakan secret `AI_SERVICE_API_KEY` (minimal 32 karakter ASCII tanpa spasi, unik) dan `GEMINI_API_KEY`. `GEMINI_MODEL` dapat ditetapkan ke model yang tersedia pada akun tim sesuai konfigurasi proyek; default dari source code. Jangan menyetel secret sebagai Docker build arg.
- Untuk menjalankan lokal buat environment file di luar Git, lalu `docker run --rm --env-file /path/to/private-ae.env -p 127.0.0.1:7860:7860 sehat-alami-ae`.

Jangan gunakan Dockerfile ini untuk model DS. `data-science/models/return_30d.joblib` tidak tercatat di Git; untuk deploy DS gunakan artefak terverifikasi yang dibagikan privat oleh tim DS dan ikuti `data-science/docs/layanan-prediksi.md`.

## Integrasi website

Set di environment backend, bukan frontend:
- `AI_SERVICE_URL=https://<host-ae>` (origin saja)
- `AI_SERVICE_API_KEY` = secret yang sama dengan AE
- `AI_TIMEOUT=150000`
- Untuk staging AE dahulu: `AI_SERVICES_ENABLED=true`, `AE_SERVICE_ENABLED=true`, `DS_SERVICE_ENABLED=false`. Chatbot dan insight aktif; percobaan menjalankan prediksi ditolak dengan HTTP 503, hasil historis tetap dapat dibaca.
- Setelah artefak DS tersedia dan teruji, set `DS_SERVICE_ENABLED=true`, `PREDICTION_SERVICE_URL`, `PREDICTION_API_KEY` dan `PREDICTION_API_ENDPOINT=/predict/return-30d`.

Jalur chatbot backend: `POST /chat/answer` dengan JSON dan header `X-API-Key`. Check readiness: `GET /ready` (autentikasi). OpenAPI: `/docs`.

## Verifikasi

Jalankan `python ai-service/deploy/smoke.py` dengan environment `AI_BASE_URL` dan `AI_SERVICE_API_KEY`. Skrip hanya mengirim data sintetis, menguji respons sehat, 401, readiness, 422, penolakan out-of-scope, Qwen RAG bersumber dan generasi Gemini. Lanjutkan `npm run check:deployment` pada backend; cek DS akan dilewati secara eksplisit bila DS dinonaktifkan.

Status saat ini: packaging disiapkan; build Docker, inferensi cloud, kuota Gemini, kesiapan DS, kapasitas host, latensi, dan integrasi live masih harus diuji di lingkungan tujuan. Jangan memakai konfigurasi demo untuk data pasien asli.
