# Kamus data awal

Status: kamus data awal. DDL aktual PostgreSQL yang menjadi sumber kebenaran
nama kolom, tipe, constraint, dan relasi ada di
[`database/schema.sql`](../database/schema.sql). Aturan klinis yang belum
terwakili DDL tetap perlu dikonfirmasi terapis dan PIC.

| Penyimpanan | Sumber | Isi |
| --- | --- | --- |
| Profil pasien | Template A | Nomor RM, nama, tanggal lahir atau umur jika diperlukan, jenis kelamin, kontak, alamat, pekerjaan, dan informasi kunjungan pertama. |
| Booking | Jadwal admin | ID pasien, jadwal, dan status booking. |
| Kunjungan | Template B–E | Waktu hadir dan waktu selesai, anamnesis, pemeriksaan, tindakan, evaluasi, dan tindak lanjut. |
| Persetujuan dan validasi | Template F | Status persetujuan tindakan, bukti sesuai kesepakatan PIC, identitas petugas yang memvalidasi, dan waktu validasi. |
| Data administratif analisis | Turunan booking dan kunjungan | ID analitik, jenis dan waktu kejadian, tanggal acuan, serta fitur atau label yang didokumentasikan oleh DS. |

## Atribut pada contoh analisis

| Atribut | Bentuk | Makna |
| --- | --- | --- |
| `is_simulated` | Boolean | Menandai bahwa seluruh isi fixture dibuat untuk pengembangan. |
| `customer_key` | String | ID fiktif atau ID analitik; terpisah dari Nomor RM dan identitas pasien. |
| `event_type` | String | Contoh awal memuat `visit_completed` untuk kunjungan yang tercatat selesai. |
| `occurred_at` | ISO 8601 | Waktu kejadian dengan offset. |

Booking `scheduled` belum membuktikan pasien hadir. Kunjungan selesai membutuhkan pencatatan tersendiri. Gunakan tanggal pelayanan aktual untuk menghitung kunjungan ulang. Simpan keluhan, diagnosis, obat, dan catatan terapi di rekam medis dengan hak akses yang sesuai.
