# Data Science

Simpan notebook eksplorasi di `notebooks/`. Pindahkan transformasi yang akan digunakan ulang ke `src/` saat tersedia. Contoh untuk menguji format data ada di [samples/visit-events.json](samples/visit-events.json).

Definisikan metrik bersama FS dan data masukan model bersama AE. Untuk target kembali dalam 30 hari, gunakan tanggal kunjungan selesai. Beri label negatif hanya pada observasi yang telah memiliki 30 hari penuh tanpa kunjungan ulang. Dokumentasikan rentang observasi, pemisahan waktu, dan keterbatasan data simulasi agar eksperimen bisa diulang.

Backend menyediakan `POST /api/patient-features/{patient_id}` untuk menyiapkan
fitur administratif dari tanggal rekam medis `completed`. Demo menggunakan
minimal tiga tanggal kunjungan berbeda. Endpoint ini hanya menyimpan fitur
dan belum memanggil model prediksi; kontrak layanan DS masih perlu disepakati.
Lihat [status integrasi](../docs/integrations.md) dan
[kontrak endpoint](../docs/backend-api.md).
