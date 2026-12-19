# Sehat Alami

Capstone Asah 2026 · Tim A26-CS285

Sehat Alami adalah aplikasi internal praktik akupunktur untuk membantu admin mencatat booking, mencari riwayat pasien, dan menerima pengingat jadwal. Dashboard menampilkan aktivitas kunjungan, prediksi kunjungan ulang, serta insight bisnis melalui Gemini API. Chatbot menggunakan Gemini untuk rekomendasi berbasis agregat dan Qwen lokal + FAISS RAG untuk pertanyaan referensi operasional nonklinis.

Backend Express/PostgreSQL kini memiliki implementasi route, tes, dokumentasi,
dan Postman collection; lihat [panduan backend](backend/README.md). Frontend,
Data Science, dan AI Service masih tahap awal. Kontrak eksternal DS, AE/AI,
dan delivery notifikasi belum tersedia, jadi integrasi tersebut belum
dinyatakan selesai. DDL yang diberikan untuk database ada di
[database/schema.sql](database/schema.sql).

| Bagian | Stack rencana | Tanggung jawab awal |
| --- | --- | --- |
| [Frontend](frontend/README.md) | React + Vite | FS · Arsyanda dan Muhammad |
| [Backend](backend/README.md) | Node.js + Express + PostgreSQL | FS · Arsyanda dan Muhammad |
| [Data Science](data-science/README.md) | Python + pandas | DS · Alen dan Revalina |
| [AI Service](ai-service/README.md) | FastAPI + scikit-learn + Gemini API + Qwen/Ollama + FAISS RAG | AE · Rizal dan Kenzie |

## Mulai bekerja

1. Clone repo dan buka foldernya dari editor.
2. Baca [panduan kontribusi](CONTRIBUTING.md), lalu ambil satu Issue.
3. Apabila pekerjaan menyentuh lebih dari satu komponen, cocokkan perubahan dengan [kontrak API](docs/api-contract.md) dan [kamus data](docs/data-dictionary.md).

Target integrasi pertama adalah menyimpan booking untuk pasien fiktif dan membukanya kembali dari penyimpanan. Baca [arsitektur](docs/architecture.md) untuk melihat hubungan antar komponen.

Gunakan [contoh data simulasi](data-science/samples/visit-events.json) untuk pengembangan dan review. Simpan data pasien, database praktik, dan nilai kunci API di luar Git, termasuk Issues dan PR.
