# Kamus data awal

Status: rancangan. Terapis dan PIC mengonfirmasi kolom wajib, kolom bersyarat, serta bentuk persetujuan sebelum tim menetapkan skema rekam medis.

| Kelompok | Tabel ERD | Isi |
| --- | --- | --- |
| Akses, tenaga praktik dan katalog | `users`, `practitioners`, `services` | Akun dan peran aplikasi, terapis, katalog layanan. |
| Profil pasien · A | `patients` | `patient_code` sebagai Nomor RM, nama, tanggal lahir, jenis kelamin, kontak, alamat, dan pekerjaan. |
| Jadwal dan pengingat | `bookings`, `booking_reminders` | Booking dan status kehadiran dicatat terpisah. Pengingat mengikuti jadwal booking aktif. |
| Rekam medis · B–E | `medical_records`, `medical_record_anamnesis`, `medical_record_examinations`, `medical_record_treatments`, `medical_record_evaluations` | Catatan pelayanan, anamnesis, pemeriksaan, satu atau beberapa tindakan, evaluasi, dan tindak lanjut. |
| Persetujuan · F | `medical_record_consents` | Status persetujuan dan bukti tanda tangan. Bentuk bukti dan validasi terapis perlu dikonfirmasi ke PIC. |
| Prediksi | `customer_features`, `return_predictions`, `prediction_evaluations` | Fitur administratif pada tanggal acuan, skor dan versi model, serta kunjungan ulang yang teramati. |
| Sumber RAG | `knowledge_sources`, `knowledge_documents`, `knowledge_chunks`, `embedding_jobs` | Persetujuan referensi, versi dokumen, potongan teks dan ID vektor, serta status pembentukan indeks. |
| Chatbot dan log | `chat_sessions`, `chat_messages`, `ai_generations`, `integration_logs` | Sesi, pesan dan referensi jawaban, status panggilan model, serta catatan integrasi. |

Sebelum migrasi, tetapkan tiga aturan. Pertama, `medical_records.patient_id` harus sesuai dengan pasien pada booking bila `booking_id` terisi. Kedua, `booking_date` dan `booking_time` di ERD dipetakan ke `scheduled_at` dengan offset zona waktu pada API. Ketiga, tentukan peristiwa kunjungan selesai yang terpisah dari jadwal dan status validasi catatan.

## Atribut pada contoh analisis

| Atribut | Bentuk | Makna |
| --- | --- | --- |
| `is_simulated` | Boolean | Menandai bahwa seluruh isi fixture dibuat untuk pengembangan. |
| `customer_key` | String | ID fiktif atau ID analitik; terpisah dari Nomor RM dan identitas pasien. |
| `event_type` | String | Contoh awal memuat `visit_completed` untuk kunjungan yang tercatat selesai. |
| `occurred_at` | ISO 8601 | Waktu kejadian dengan offset. |

Booking `scheduled` belum membuktikan pasien hadir. Kunjungan selesai membutuhkan pencatatan tersendiri. Gunakan tanggal pelayanan aktual untuk menghitung kunjungan ulang. Simpan keluhan, diagnosis, obat, dan catatan terapi di rekam medis dengan hak akses yang sesuai.
