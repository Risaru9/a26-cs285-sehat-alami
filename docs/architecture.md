# Arsitektur awal

Status: rancangan untuk dibahas tim dan PIC.

```mermaid
flowchart LR
    U[Admin dan owner] --> W[React dan Vite]
    W --> B[Express API]
    B --> P[(PostgreSQL)]
    B --> A[FastAPI]
    A --> M[Model kunjungan ulang]
    A --> R[Indeks referensi nonklinis]
    A --> G[Gemini API]
    D[Pipeline Data Science] --> T[Dataset administratif untuk pelatihan]
    T --> M
```

## Alur dan batas data

- Admin mencari atau membuat profil pasien, mencatat booking, lalu mengonfirmasi kehadiran. Catatan pemeriksaan, terapi, dan evaluasi tersimpan pada kunjungan. Terapis memvalidasi isi klinis sesuai alur yang disepakati PIC.
- Backend adalah sumber data untuk jadwal, dashboard, dan pengingat. Definisi metrik mengikuti kesepakatan FS dan DS. Akses owner dan admin diperiksa oleh backend.
- Layanan prediksi membaca fitur administratif. Chatbot menerima agregat dan referensi operasional. Identitas pasien dan isi klinis tetap berada di sistem rekam medis.
- Pencatatan pembayaran menunggu persetujuan tim dan PIC. Analisis omzet memerlukan data pembayaran aktual.

Rancangan antarkomponen ada di [kontrak API](api-contract.md). Bentuk pencatatan dijelaskan di [kamus data](data-dictionary.md).
