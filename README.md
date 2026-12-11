# Sehat Alami

Capstone Asah 2026 · Tim A26-CS285

Sehat Alami adalah aplikasi internal praktik akupunktur untuk membantu admin mencatat booking, mencari riwayat pasien, dan menerima pengingat jadwal. Dashboard menampilkan aktivitas kunjungan dan prediksi kunjungan ulang. Chatbot RAG mendukung pertanyaan operasional dengan metrik dan referensi nonklinis.

ERD tim menjadi acuan untuk profil, booking, rekam medis, dan analisis. [Layanan chatbot](ai-service/README.md) menerima pertanyaan bebas di mode lokal. Model intent mengarahkan pertanyaan ke referensi demo atau ke petugas. Frontend, backend, integrasi database, dan model prediksi masih dalam rancangan.

| Bagian | Stack rencana | Tanggung jawab awal |
| --- | --- | --- |
| [Frontend](frontend/README.md) | React + Vite | FS · Arsyanda dan Muhammad |
| [Backend](backend/README.md) | Node.js + Express + PostgreSQL | FS · Arsyanda dan Muhammad |
| [Data Science](data-science/README.md) | Python + pandas | DS · Alen dan Revalina |
| [AI Service](ai-service/README.md) | FastAPI + FAISS. Mode Ollama memakai Qwen2.5 1.5B Instruct sebagai model penjawab bawaan. Mode Gemini API juga tersedia. scikit-learn direncanakan untuk prediksi. | AE · Rizal dan Kenzie |

Lihat [evaluasi model intent](ai-service/README.md#klasifikasi-intent-main-quest), [10 uji di luar konteks](ai-service/README.md#uji-pertanyaan-di-luar-konteks), dan [perbandingan Qwen 1.5B dan 4B](ai-service/README.md#hasil-uji-model-lokal).

## Mulai bekerja

1. Clone repo dan buka foldernya dari editor.
2. Baca [panduan kontribusi](CONTRIBUTING.md), lalu ambil satu Issue.
3. Apabila pekerjaan menyentuh lebih dari satu komponen, cocokkan perubahan dengan [kontrak API](docs/api-contract.md) dan [kamus data](docs/data-dictionary.md).

Target integrasi pertama adalah menyimpan booking untuk pasien fiktif dan membukanya kembali. Lihat [alur sistem dan chatbot](docs/architecture.md) serta [pemetaan tabel ERD](docs/data-dictionary.md).

Gunakan [contoh data simulasi](data-science/samples/visit-events.json) untuk pengembangan dan review. Simpan data pasien, database praktik, dan nilai kunci API di luar Git, termasuk Issues dan PR.
