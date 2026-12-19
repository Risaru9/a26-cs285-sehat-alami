Data Science: Prediksi Pelanggan Kembali dalam 30 Hari

Tim A26-CS285, Praktek Mandiri Akupunktur Sehat Alami. Bagian ini mendokumentasikan data, label, fitur, pembagian data, dan hasil model agar eksperimen dapat diulang. 

1. Masalah dan pengguna

Owner dan admin perlu tahu pelanggan yang berpotensi kembali dalam 30 hari ke depan. Model memberi skor peringkat per pelanggan pada tanggal acuan. Skor adalah estimasi model, bukan fakta riwayat, dan bukan probabilitas yang terkalibrasi.

2. Sumber data dan label simulasi
Sumber: tab dataset_kembali_30h (Google Sheets tim DS), hasil pembersihan dataset kotor pada repositori proses data-preprocessing-akupuntur-sehat-alami. [Jelaskan cara pembuatan data fiktif: dibuat oleh siapa, berdasarkan apa.]
Data ini simulasi/fiktif. Model dan respons layanan ditandai is_simulated: true. Riwayat nyata UMKM dan izin pemakaiannya belum terkonfirmasi (Project Plan, Sumber Daya).
Ukuran: 546 baris kunjungan selesai, 299 pelanggan, rentang 2026-01-06 sampai 2026-12-08. Hanya 65 pelanggan (22%) punya ≥3 tanggal kunjungan berbeda; 158 pelanggan hanya 1 tanggal dan 76 pelanggan 2 tanggal.
3. Label dan fitur

Tanggal acuan: snapshot tiap 7 hari per pelanggan, mulai dari tanggal kunjungan ke-3 (build_training_table di src/features.py).

Label kembali_30h:

1 jika ada kunjungan selesai pada (tanggal acuan, tanggal acuan + 30 hari].
0 hanya jika 30 hari penuh teramati (tanggal acuan + 30 hari ≤ akhir observasi 2026-12-08) tanpa kunjungan.
Observasi yang belum genap 30 hari dan tidak ada kunjungan dikeluarkan dari data berlabel.

Fitur (sama dengan kolom patient_features di backend; dihitung dari tanggal kunjungan selesai dalam kalender WIB, kunjungan di tanggal yang sama dihitung satu):

Fitur	Arti
distinct_visit_count	Jumlah tanggal kunjungan berbeda sampai tanggal acuan
days_since_last_visit	Hari dari kunjungan terakhir ke tanggal acuan
median_visit_interval_days	Median jeda antar tanggal kunjungan (jumlah jeda genap: rata-rata dua nilai tengah)

Nama, kontak, keluhan, diagnosis, tindakan, dan data pembayaran tidak menjadi fitur. Data minimal 3 tanggal berbeda; kurang dari itu ditandai "data belum cukup" dan tidak diberi skor.

4. Pembagian data dan pencegahan kebocoran
Pemisahan menurut waktu dengan cutoff 2026-09-30 dan jeda 30 hari: data latih bila tanggal acuan + 30 hari ≤ cutoff; data uji bila tanggal acuan > cutoff. Baris di antaranya dibuang agar jendela label latih tidak menyentuh periode uji.
Pelanggan uji yang belum muncul di data latih ditandai test_unseen.
Fitur pada tanggal acuan hanya memakai kunjungan ≤ tanggal acuan (diuji di tests/test_features.py).
Seluruh transformasi dipelajari dari data latih saja (pipeline scikit-learn). ID internal customer_key tidak menjadi fitur.
Kolom penunjuk masa depan di dataset Sheets (tgl_kunjungan_berikutnya, selisih_hari_ke_berikutnya) tidak dipakai; tabel modeling dibangun ulang dari tanggal kunjungan.
Latih: 36 pelanggan; uji: 57 pelanggan, 293 baris (22 positif, 271 negatif). Seed 42.
5. Perbandingan model (data uji yang sama, cutoff 2026-09-30)
Model	PR-AUC	Brier	F1@0.5	Baris uji (positif/negatif)
pembanding_prior	0.0751	0.0695	0.0	293 (22/271)
regresi_logistik	0.6704	0.0498	0.0	293 (22/271)
random_forest	0.4229	0.0552	0.2963	293 (22/271)

Model terpilih: regresi logistik (regresi_logistik-20261208-s42), karena PR-AUC tertinggi dan Brier terendah pada data uji yang sama.

Kestabilan terhadap cutoff (PR-AUC): regresi logistik 0.54 (2026-08-26), 0.55 (09-13), 0.67 (09-30), 0.82 (10-14); random forest 0.40, 0.43, 0.42, 0.63; pembanding prior 0.07–0.09. Regresi logistik terpilih di keempat cutoff.

Sebaran skor pada data uji: maksimum 0.454; tidak ada baris dengan skor ≥50%; 8 baris ≥30%; 22 baris ≥20%. Dari 10% skor tertinggi (29 baris), 14 positif (presisi 48% dibanding dasar 8%). Ambang demonstrasi 60% pada Project Plan akan menghasilkan daftar kosong; ambang atau peringkat teratas ditetapkan bersama PIC setelah meninjau kesalahan model.

6. Keterbatasan
Data simulasi; akurasi pada pelanggan nyata belum diketahui.
Sampel kecil: hanya 65 pelanggan memenuhi syarat 3 tanggal; data uji hanya 22 positif dari 9 pelanggan. Baris dari satu pelanggan saling berkorelasi, sehingga hasil dapat tidak stabil.
Model hanya memakai tiga fitur administratif dan tidak mengetahui jenis layanan atau konteks klinis.
F1 pada ambang 0.5 tidak informatif untuk regresi logistik karena skornya rendah (kelas positif sekitar 8%); skor lebih tepat dipakai untuk peringkat.
Booking dibatalkan dan ketidakhadiran tidak tersedia pada dataset ini.
7. Kamus data tabel modeling (models/data_latih.csv, models/data_uji.csv)
Kolom	Tipe	Arti	Peran
customer_key	teks	ID internal pelanggan (di dataset Sheets: nomor_rm)	ID, bukan fitur
reference_date	tanggal	Tanggal acuan snapshot	Kunci waktu
distinct_visit_count	bilangan bulat	Lihat bagian 3	Fitur
days_since_last_visit	bilangan bulat	Lihat bagian 3	Fitur
median_visit_interval_days	desimal	Lihat bagian 3	Fitur
kembali_30h	0 atau 1	Label kembali dalam 30 hari	Target
test_unseen	boolean	Hanya di data uji: pelanggan belum ada di data latih	Analisis
8. Cara mengulang eksperimen
pip install -r requirements.txt
python -m pytest -q tests
python -m src.train --csv dataset_kembali_30h.csv --observation-end 2026-12-08 --cutoff 2026-09-30
python -m src.cek_stabilitas --csv dataset_kembali_30h.csv --observation-end 2026-12-08

Rincian layanan: docs/layanan-prediksi.md. Kontrak (draf): docs/kontrak-layanan-skor.md.
Analisis indikator dan visualisasi dataset acuan: jalankan `python metrik_dashboard.py`, lalu buka `notebooks/analisis_kunjungan.ipynb`. Ringkasan temuan ada di `docs/temuan-analisis-data.md`; status bukti pengujian ada di `docs/pengujian.csv`. Hasil dashboard/chatbot masih menunggu verifikasi bersama FS/AE dan tidak ditandai lulus sebelum diuji.

9. Bukti uji (salin ke docs/pengujian.csv)
ID uji	Fitur	Langkah	Hasil harapan	Hasil aktual	Status	Tanggal	Penguji	Bukti
DS-01	Label dan kebocoran data	python -m pytest -q tests/test_features.py	Label 0 hanya pada 30 hari penuh; data masa depan tidak masuk fitur	18 uji lulus (7 kasus fitur, 7 kasus label, zona waktu WIB, tanpa kebocoran masa depan, pemisahan waktu)	Lulus	17 Des 2026	[nama]	tests/test_features.py, tests/parity_cases.json
DS-02	Pemisahan waktu dan perbandingan model	python -m pytest -q tests/test_train.py lalu python -m src.train ...	Dua model dievaluasi pada data uji yang sama; hasil dapat diulang	2 uji lulus; uji 293 baris (22 positif), seed 42	Lulus	17 Des 2026	[nama]	models/metrics.json, models/model_comparison.md
DS-03	Kecocokan fitur dengan backend	Bandingkan tests/parity_cases.json dengan hasil POST /api/patient-features/{id}	Fitur sama untuk semua kasus	Menunggu FS menjalankan kasus uji	Belum dilakukan	—	—	—
DS-04	Layanan prediksi	python -m pytest -q tests/test_service.py	API key salah ditolak; input tidak valid 422; data kurang tanpa skor	7 uji lulus	Lulus	17 Des 2026	[nama]	tests/test_service.py