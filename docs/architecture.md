# Arsitektur Sehat Alami

Diagram menunjukkan target integrasi web dan database. Prototipe chatbot sudah menyediakan satu kontrak FastAPI dengan mode Ollama dan Gemini untuk referensi simulasi.

```mermaid
flowchart LR
    U["Admin dan owner"] --> W["React dan Vite"]
    W --> B["Express API"]
    B --> P[("PostgreSQL: booking dan rekam medis")]
    B -->|"Topik dan agregat operasional"| A["FastAPI chatbot"]
    A <-->|"Cari referensi nonklinis"| R["Indeks FAISS"]
    A <-->|"Embedding dan generation, mode lokal"| O["Ollama dengan dua model Qwen"]
    A <-->|"Embedding dan generation, mode Gemini"| G["Gemini API"]
    P -->|"Data administratif"| D["Pipeline Data Science"]
    D --> M["FastAPI prediksi kunjungan ulang"]
    B -->|"Kirim fitur administratif"| M
```

## Alur data sesuai ERD

1. Admin mencari pasien lewat Nomor RM (`patients.patient_code`) lalu membuat booking. `bookings` menyimpan jadwal, pasien, layanan yang dipesan, dan status terkait. `booking_reminders` mendukung pengingat di dashboard.
2. Saat kunjungan berlangsung, admin mencatatnya di `medical_records` beserta bagian B–F. `practitioners` mengidentifikasi terapis dan `recorded_by` mengidentifikasi akun yang memasukkan catatan. Tim perlu menyepakati pencatatan validasi terapis dengan PIC.
3. Backend dan DS menyepakati satu definisi waktu kunjungan selesai untuk dashboard dan prediksi. `customer_features`, `return_predictions`, dan `prediction_evaluations` mewakili fitur pada tanggal acuan, hasil model, dan hasil observasi sesudah jendela prediksi. Detail tabel ada di [kamus data](data-dictionary.md).

## Chatbot RAG

1. **Referensi.** Alur target memakai `knowledge_sources` untuk persetujuan referensi, `knowledge_documents` untuk versi dokumen, dan `knowledge_chunks` untuk potongan serta identitas vektor. `embedding_jobs` melacak proses indeks. Demo memakai referensi fiktif dan indeks FAISS di memori.
2. **Pertanyaan dan intent.** Mode Ollama menerima pertanyaan bebas. Model Main Quest versi awal memakai TF-IDF dan regresi logistik untuk menentukan intent. Keluhan pelayanan mendapat arahan ke PIC atau pemilik. Pertanyaan di luar konteks ditolak di FastAPI. Kedua respons ini selesai sebelum embedding dan generation. ID topik tetap tersedia untuk demo Ollama dan Gemini.
3. **Retrieval dan jawaban.** Provider membuat embedding dokumen dan pertanyaan. FastAPI mencari potongan di FAISS, membatasi sumber ke intent yang sesuai, dan menyaring skor dengan ambang kemiripan demo. Qwen menyusun jawaban JSON dan FastAPI memeriksa ID sumbernya. Jika referensi kurang, responsnya `insufficient_context`. Saat integrasi, Express memeriksa hak akses dan menghitung agregat sebelum meneruskannya ke AI service.
4. **Riwayat dan evaluasi.** ERD menyediakan `chat_sessions`, `chat_messages`, `ai_generations`, dan `integration_logs` untuk integrasi berikutnya. Simpan hanya konteks operasional yang diperlukan. Batasi log API pada status, durasi, dan ID permintaan. Identitas pasien serta teks klinis tetap berada di sistem rekam medis.

```mermaid
sequenceDiagram
    participant FS as Web atau Swagger lokal
    participant API as FastAPI
    participant C as Model intent
    participant E as Model embedding
    participant I as FAISS
    participant G as Model penulis jawaban
    FS->>API: POST /chat/answer dengan pertanyaan bebas
    API->>C: Klasifikasi intent di mode Ollama
    C-->>API: Intent
    alt Di luar konteks atau keluhan layanan
        API-->>FS: Penolakan atau arahan ke petugas
    else Booking, kunjungan ulang, atau informasi layanan
        API->>E: Embedding pertanyaan
        E-->>API: Vektor pertanyaan
        API->>I: Cari referensi sesuai intent
        I-->>API: Potongan dan skor
        alt Referensi cukup
            API->>G: Pertanyaan dan potongan sumber
            G-->>API: Jawaban JSON dan ID sumber
            API-->>FS: Jawaban dengan sumber yang lolos validasi
        else Referensi kurang
            API-->>FS: insufficient_context
        end
    end
```

Saat permintaan RAG pertama, FastAPI membuat embedding referensi demo dan membangun indeks FAISS di memori. Mode `ollama` memakai Qwen3 Embedding 0.6B untuk pencarian dan Qwen2.5 1.5B Instruct sebagai penjawab bawaan pada host FastAPI. Mode `gemini` memakai API Google untuk topik tetap. Kegagalan provider menghasilkan HTTP 503 dengan pesan umum. Tim perlu mengkalibrasi ambang intent dan kemiripan dengan referensi PIC sebelum integrasi.

Untuk integrasi, FS dapat menjalankan web, FastAPI, dan Ollama pada mesin yang sama selama demo. Untuk penggunaan dari mesin lain, Express memanggil FastAPI melalui akses privat dengan otorisasi antarlayanan, dan Ollama tetap terikat ke loopback. Referensi PIC, agregat database, penyimpanan sesi, dan pengiriman ke web masih menjadi tahap integrasi. Untuk omzet, backend memerlukan data pembayaran aktual setelah ruang lingkupnya disetujui.

Untuk penggunaan Qwen lokal, fitur generatif berbasis API proprietary untuk D7 perlu ditunjukkan secara terpisah. Kandidatnya adalah ringkasan dashboard melalui Gemini dari agregat yang sudah dihitung backend. Ringkasan itu masih rencana. Model prediksi kunjungan ulang yang dilatih tim juga merupakan alur terpisah. Lihat [cara menjalankan dan menguji](../ai-service/README.md).
