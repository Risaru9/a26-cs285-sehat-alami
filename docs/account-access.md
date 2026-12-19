# Workflow akses Sehat Alami

## Akun dan undangan

1. Pengelola sistem menyediakan akun Owner awal melalui `npm run create:owner` dari `backend`, menggunakan nilai `OWNER_NAME`, `OWNER_USERNAME`, dan `OWNER_PASSWORD` yang disimpan secara privat. Password minimal 15 karakter dan maksimal 72 byte UTF-8.
2. Owner masuk ke aplikasi, buka Pengaturan → Kelola akses Admin, isi username dan email calon petugas, kemudian klik Buat undangan.
3. Owner menyalin kode acak yang ditampilkan hanya sekali dan membagikannya kepada calon Admin melalui jalur komunikasi pribadi yang terpercaya. Kode berlaku 24 jam, terikat pada username dan email, dan hanya dapat dipakai sekali. Database menyimpan hash kode.
4. Calon Admin membuka halaman `/register`, memasukkan username, email dan kode yang diberikan, mengisi nama serta password pribadi, lalu mengaktifkan akun. Server menetapkan role Admin. Owner dapat membatalkan undangan yang belum dipakai atau menerbitkan undangan baru yang membatalkan kode sebelumnya.
5. Pengguna masuk dengan username dan password. Role diperiksa oleh backend dan menentukan fitur yang bisa diakses. Owner dapat menonaktifkan atau mengaktifkan kembali Admin melalui Pengaturan. Penonaktifan membatalkan seluruh sesi aktif Admin.

Untuk menyiapkan akun Owner sebelum password dipilih, isi `OWNER_NAME` dan `OWNER_USERNAME`, lalu jalankan `npm run create:owner -- --prepare` dari `backend`. Akun tetap nonaktif. Setelah pemilik mengisi `OWNER_PASSWORD` pada lingkungan privat backend, jalankan `npm run create:owner` untuk mengaktifkannya. Perintah ini mempertahankan akun yang sudah aktif. Hapus nilai `OWNER_PASSWORD` dari `.env` setelah berhasil.

## Sesi dan pemulihan

- Login browser mengirim cookie `HttpOnly`, `SameSite=Strict`, `Secure` pada deployment HTTPS. Frontend menyimpan informasi pengguna saja. Sesi berlaku satu jam, diverifikasi terhadap database pada setiap request, dan dapat dicabut di server. API client masih dapat menggunakan Bearer dari login mode `api` dengan sesi yang sama.
- Setelah lima percobaan login per akun dalam jendela sepuluh menit, percobaan selanjutnya menerima HTTP 429. Pembatasan IP juga berlaku pada login, registrasi, dan perubahan password. Pesan login gagal sama untuk username atau password yang salah.
- Dashboard insight dan chatbot berbagi batas 30 permintaan per akun dalam jendela sepuluh menit untuk mengurangi penyalahgunaan dan pemakaian API berlebihan.
- Pengguna dapat mengubah password sendiri di Pengaturan dengan password saat ini. Perubahan membatalkan seluruh sesi. Login ulang memakai password baru.
- Jika lupa password, pengguna menghubungi Owner/pengelola melalui kanal yang sudah dikenal untuk verifikasi identitas. Pengelola yang berwenang menjalankan `npm run reset:password` dengan `RESET_USERNAME` dan `RESET_PASSWORD` dari lingkungan privat backend. Seluruh sesi lama dicabut. Pengguna menerima password sementara lewat kanal pribadi dan segera mengubahnya lewat Pengaturan. Hapus nilai sementara dari lingkungan saat selesai. Jangan mengirim password lama atau meminta kode dari pasien. Belum ada reset email otomatis atau MFA.

## Sebelum deployment

- Terapkan migrasi `003_auth_security.sql` setelah migrasi sebelumnya. Akun yang sudah ada tetap tersedia; token lama perlu login ulang.
- Gunakan `NODE_ENV=production`, `APP_ORIGIN=https://<domain-aplikasi>` dan `JWT_SECRET` acak minimal 32 byte. Pastikan frontend dan `/api` tersedia melalui origin HTTPS yang sama dengan reverse proxy. Jangan mengandalkan `VITE_API_BASE_URL` lintas situs untuk cookie `SameSite=Strict`. Aktifkan `TRUST_PROXY_HOPS` hanya jika jumlah reverse proxy tepercaya diketahui dan backend tidak bisa diakses dengan header proxy palsu.
- Siapkan akun produksi dengan password unik; akun pengembangan dan data pasien simulasi hanya untuk lingkungan demo. Batasi API AE/DS menjadi layanan privat yang dapat diakses backend, jaga API key di server, serta uji TLS, cookie Secure, akses berdasarkan role dan log out melalui domain deployment.
- Jadwalkan pemeliharaan database untuk menghapus sesi dan penghitung login yang sudah kedaluwarsa. Query maintenance: `DELETE FROM auth_sessions WHERE expires_at < now();` dan `DELETE FROM auth_rate_limits WHERE expires_at < now();`.

## Verifikasi lokal

Browser lokal dan PostgreSQL integrasi digunakan untuk menguji pembuatan undangan oleh Owner, penolakan role Owner dari registrasi, penggunaan ulang, pembatalan, kedaluwarsa, email yang tidak cocok, password pendek, pembatasan percobaan login, penolakan origin di luar aplikasi, logout, penonaktifan dan aktivasi kembali Admin, perubahan password, serta tampilan dashboard dan chat dengan cookie. Uji database memakai akun sintetis. Perilaku cookie `Secure` melalui domain deployment perlu diuji setelah HTTPS tersedia.
