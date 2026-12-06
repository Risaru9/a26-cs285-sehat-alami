# Arsitektur Sehat Alami

Diagram menunjukkan target integrasi. Prototipe yang tersedia saat ini adalah FastAPI → embedding Gemini → FAISS → Gemini untuk menjawab topik operasional menggunakan referensi simulasi.

```mermaid
flowchart LR
    U["Admin dan owner"] --> W["React dan Vite"]
    W --> B["Express API"]
    B --> P[("PostgreSQL: booking dan rekam medis")]
    B -->|"Topik dan agregat operasional"| A["FastAPI chatbot"]
    A -->|"Embedding dokumen dan pertanyaan"| G["Gemini API"]
    A -->|"Cari referensi nonklinis"| R["Indeks FAISS"]
    R -->|"Potongan sumber yang relevan"| A
    A -->|"Susun jawaban berdasarkan sumber"| G
    P -->|"Data administratif"| D["Pipeline Data Science"]
    D --> M["FastAPI prediksi kunjungan ulang"]
    B -->|"Kirim fitur administratif"| M
```

## Alur data sesuai ERD

1. Admin mencari pasien lewat Nomor RM (`patients.patient_code`) lalu membuat booking. `bookings` menyimpan jadwal, pasien, layanan yang dipesan, dan status terkait. `booking_reminders` mendukung pengingat di dashboard.
2. Saat kunjungan berlangsung, admin mencatatnya di `medical_records` beserta bagian B–F. `practitioners` mengidentifikasi terapis dan `recorded_by` mengidentifikasi akun yang memasukkan catatan. Tim perlu menyepakati pencatatan validasi terapis dengan PIC.
3. Backend dan DS menyepakati satu definisi waktu kunjungan selesai untuk dashboard dan prediksi. `customer_features`, `return_predictions`, dan `prediction_evaluations` mewakili fitur pada tanggal acuan, hasil model, dan hasil observasi sesudah jendela prediksi. Detail tabel ada di [kamus data](data-dictionary.md).

## Chatbot Gemini + RAG

1. **Referensi.** Alur target memakai `knowledge_sources` untuk persetujuan referensi, `knowledge_documents` untuk versi dokumen, dan `knowledge_chunks` untuk potongan serta identitas vektor. `embedding_jobs` melacak proses indeks. Demo memakai referensi fiktif dan indeks FAISS di memori.
2. **Pertanyaan.** Endpoint demo menerima pilihan topik dari daftar aplikasi. Saat diintegrasikan, Express memeriksa hak akses pengguna dan menyiapkan topik beserta agregat yang diperlukan. Perhitungan angka tetap dilakukan backend.
3. **Retrieval dan jawaban.** FastAPI membuat embedding, mengambil referensi yang relevan, lalu meminta Gemini menyusun jawaban terstruktur. Layanan hanya mengembalikan ID sumber dari hasil retrieval. Jika referensi tidak mendukung jawaban, API mengembalikan `insufficient_context`.
4. **Riwayat dan evaluasi.** ERD menyediakan `chat_sessions`, `chat_messages`, `ai_generations`, dan `integration_logs` untuk integrasi berikutnya. Simpan hanya konteks operasional yang diperlukan. Batasi log API pada status, durasi, dan ID permintaan. Identitas pasien serta teks klinis tetap berada di sistem rekam medis.

Langkah integrasi setelah demo adalah menguji relevansi jawaban pada referensi PIC, menambah otorisasi antarlayanan, dan menyepakati bentuk agregat bersama FS serta DS. Untuk omzet, backend memerlukan data pembayaran aktual setelah ruang lingkupnya disetujui.
