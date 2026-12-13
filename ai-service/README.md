# AI Service

Rencana layanan FastAPI untuk prediksi kunjungan ulang dan chatbot operasional Gemini + RAG. Letakkan aplikasi di `app/`, kode pelatihan di `training/`, dan skenario serta hasil evaluasi di `evaluation/` saat masing-masing mulai dikerjakan.

Prediksi memakai fitur administratif yang disepakati dengan DS. Chatbot menerima metrik operasional dari backend dan mencari referensi nonklinis yang disetujui PIC. Gunakan data sintetis untuk pengujian. Simpan nilai kunci Gemini di lingkungan server dan catat versi model, konfigurasi retrieval, serta cara mengevaluasi hasil di sini.

Backend kini dapat membuat sesi dan membaca riwayat chat yang dimiliki
pengguna. Endpoint generasi pesan belum tersedia sampai tim menetapkan
kontrak provider, kebijakan keselamatan, dan format RAG. DDL database tersedia
di [`database/schema.sql`](../database/schema.sql); kebutuhan kontrak yang
belum diputuskan tercatat di [status integrasi](../docs/integrations.md).
