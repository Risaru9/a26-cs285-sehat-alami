# Temuan analisis data kunjungan

**Status:** analisis deskriptif awal berdasarkan data simulasi.  
**Rentang kunjungan:** 2026-01-06 s.d. 2026-12-08.  
**Sumber angka:** `hasil_ds/dataset_acuan_metrik.csv`, `hasil_ds/tabel_per_layanan.csv`, dan keluaran `python metrik_dashboard.py`.

## Temuan

1. Terdapat 546 kunjungan selesai dari 299 pelanggan unik.
2. Pemeriksaan yang dijalankan pada dataset melaporkan 0 duplikat pasangan pelanggan-tanggal, 0 urutan kunjungan tidak valid, 0 perbedaan nilai observabilitas, 0 label berbeda dari hitung ulang pada baris teramati, dan 0 label terisi pada observasi yang belum cukup.
3. Ada 51 dari 546 catatan kunjungan yang belum lengkap (9,3%). Definisi yang dipakai skrip: setidaknya satu dari `nama_layanan`, `keluhan_utama`, atau `jenis_terapi` kosong.
4. Dari 299 kunjungan pertama/pelanggan baru, 265 memiliki observasi cukup untuk menilai jendela 30 hari. Sebanyak 113 dari 265 kembali dalam 30 hari (42,6%); 34 belum cukup diamati dan tidak masuk penyebut.
5. Untuk bulan penuh dalam data, September 2026 mencatat jumlah kunjungan selesai tertinggi, 69. Desember hanya diamati sampai tanggal 8 (12 kunjungan), sehingga tidak dibandingkan sebagai bulan penuh.
6. Layanan dengan jumlah kunjungan terbanyak adalah Akupunktur Badan - Keluhan Sedang (70). Di antara layanan dengan minimal lima observasi tindak lanjut, Akupunktur Slimming - Full Body (Complete) memiliki 16 dari 24 observasi berlabel kembali (66,7%). Angka per layanan adalah deskriptif dan ukuran sampelnya bervariasi; ini bukan bukti bahwa layanan tersebut menyebabkan pelanggan kembali.

## Batasan dan definisi

- Dataset ditandai simulasi/fiktif; angka tidak menggambarkan performa pelanggan nyata.
- Dataset berisi kunjungan selesai saja. Booking, pembatalan, dan kehadiran tidak tersedia dan tidak dihitung.
- Tingkat kembali 30 hari menggunakan observasi yang cukup saja. Untuk total, 34 pelanggan baru belum cukup diamati.
- Definisi pelanggan baru, kelengkapan catatan, periode, dan zona waktu harus disinkronkan dengan backend sebelum menyebut hasil sebagai cocok dengan dashboard.
- Hasil ini tidak mendukung klaim sebab-akibat atau rekomendasi klinis.

## Usulan untuk ditinjau owner/PIC

1. Tinjau kolom yang wajib diisi saat kunjungan agar 51 catatan yang belum lengkap dapat dikurangi; keputusan kolom wajib berada pada owner/PIC.
2. Pertimbangkan percobaan pengingat untuk pelanggan baru dan ukur hasilnya pada periode observasi berikutnya. Bandingkan dengan kelompok/periode yang sesuai sebelum menyimpulkan dampak.
3. Tinjau layanan dengan jumlah observasi kecil bersama PIC sebelum menggunakan persentase per layanan untuk keputusan operasional.
4. Jangan menetapkan target atau ambang berdasarkan data simulasi saja; kumpulkan data aktual dengan izin dan definisi yang disepakati.

## Reproduksi

Dari folder `data-science`:

```powershell
python metrik_dashboard.py
```

Kemudian buka dan jalankan semua sel `notebooks/analisis_kunjungan.ipynb`. Notebook membaca artefak agregat dari `hasil_ds/` dan tidak memuat data individu.
