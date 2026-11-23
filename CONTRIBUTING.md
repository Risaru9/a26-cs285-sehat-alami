# Kontribusi

1. Ambil satu Issue dan sepakati hasil yang dapat diperiksa. Tandai area kerja dengan label `frontend`, `backend`, `data-science`, `ai`, atau `docs`.
2. Buat branch dari `main` terbaru. Gunakan nama seperti `feat/12-create-booking` atau `fix/18-booking-status`, dengan nomor Issue jika tersedia.
3. Buat commit dengan pesan yang menyebut perubahan, misalnya `feat(backend): create patient booking`.
4. Buka PR ke `main` dan tautkan Issue. Isi cara verifikasi dan sebutkan perubahan kontrak atau struktur database.
5. Minta satu anggota lain melakukan review. Untuk perubahan API, data, atau integrasi AI, libatkan anggota dari komponen yang menerima perubahan tersebut.
6. Gunakan squash merge setelah review dan pemeriksaan lulus, lalu hapus branch kerja.

## Yang diperiksa saat review

- Reviewer bisa mengulang langkah verifikasi menggunakan data simulasi.
- Perubahan kontrak API atau kamus data disertakan dalam PR yang sama dengan implementasinya.
- Perubahan database memiliki migrasi dan contoh data uji jika relevan.
- Contoh konfigurasi memakai `.env.example` berisi nama variabel dan nilai aman. Nilai kunci API, data pasien, dump database, dan artefak lokal tetap di luar Git.

Untuk perubahan yang belum siap ditinjau, gunakan Draft PR dan tulis bagian mana yang masih dikerjakan.
