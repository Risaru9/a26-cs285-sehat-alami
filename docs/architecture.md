# Arsitektur awal

Status: rancangan untuk dibahas tim dan PIC.

```mermaid
flowchart LR
    U[Admin dan owner] --> W[React dan Vite]
    W --> B[Express API]
    B --> P[(PostgreSQL)]
    B --> A[FastAPI AE]
    B --> M[FastAPI DS - model kunjungan ulang]
    A --> I[Klasifikasi intent lokal]
    I --> R[FAISS - referensi nonklinis]
    R --> Q[Qwen lokal RAG]
    I --> G[Gemini API - rekomendasi bisnis]
    D[Pipeline Data Science] --> T[Dataset administratif untuk pelatihan]
    T --> M
```

## Alur dan batas data

- Admin mencari atau membuat profil pasien, mencatat booking, lalu mengonfirmasi kehadiran. Catatan pemeriksaan, terapi, dan evaluasi tersimpan pada kunjungan. Terapis memvalidasi isi klinis sesuai alur yang disepakati PIC.
- Backend adalah sumber data untuk jadwal, dashboard, dan pengingat. Definisi metrik mengikuti kesepakatan FS dan DS. Akses owner dan admin diperiksa oleh backend.
- Layanan prediksi membaca fitur administratif. Chatbot menerima agregat dan referensi operasional. Identitas pasien dan isi klinis tetap berada di sistem rekam medis.
- Pencatatan pembayaran menunggu persetujuan tim dan PIC. Analisis omzet memerlukan data pembayaran aktual.

## Chatbot RAG

Mode hybrid menyediakan dua jalur generasi. Qwen menggunakan embedding lokal dan FAISS untuk menjawab pertanyaan prosedur operasional dengan sumber. Gemini digunakan untuk fitur insight bisnis di dashboard dan chatbot dengan data agregat yang telah dihitung backend, termasuk ringkasan skor DS. Klasifikasi intent, pembatasan konteks, dan validasi jawaban berlaku sebelum dan setelah generasi. Identitas pasien, catatan klinis, dan pesan pengguna mentah tetap berada di jalur lokal. Jika Gemini tidak tersedia, angka operasional tetap dapat dibaca dan status rekomendasi ditampilkan.

Rancangan antarkomponen ada di [kontrak API](api-contract.md). Bentuk pencatatan dijelaskan di [kamus data](data-dictionary.md).
