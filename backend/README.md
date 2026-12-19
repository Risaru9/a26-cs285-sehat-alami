# Backend

API Express.js menggunakan PostgreSQL melalui `pg`. Backend tidak membuat atau
mengubah skema database saat startup; 23 tabel aplikasi harus sudah tersedia.
DDL aktual (termasuk dua tabel uji tambahan) ada di
[`database/schema.sql`](../database/schema.sql).

## Menjalankan lokal

1. Gunakan Node.js 20 atau lebih baru; dependency Joi 18 menetapkan batas
   minimum tersebut.
2. Dari folder `backend/`, jalankan `npm ci`.
3. Salin `.env.example` menjadi `.env`, lalu isi konfigurasi lokal. Jangan
   menambahkan `.env` atau kredensial ke Git.
4. TLS PostgreSQL selalu memverifikasi sertifikat server. Jika CA khusus
   diperlukan, set `DB_CA_CERT_PATH`; jika tidak, backend memakai file default
   `certs/prod-ca-2021.crt` bila tersedia dan trust store sistem sebagai fallback.
5. Jalankan `npm test` untuk tes yang tidak memerlukan database.
6. Jalankan `npm run create:admin` dan/atau `npm run create:owner` untuk
   membuat akun awal setelah tabel `users` tersedia.
7. Jalankan `npm start`; API tersedia pada port yang dikonfigurasi, default
   `5000`.

Server memeriksa koneksi PostgreSQL saat startup. Nilai environment yang
diperlukan dan opsional tercantum di bawah. Semua nilai rahasia harus
dimasukkan hanya ke environment lokal/deployment.

| Variable | Required | Kegunaan |
| --- | --- | --- |
| `DATABASE_URL` | Ya | Connection string PostgreSQL. |
| `JWT_SECRET` | Ya | Secret penandatanganan dan verifikasi JWT. |
| `APP_ORIGIN` | Ya di produksi | Origin HTTPS aplikasi yang diizinkan. Sesi JWT berlaku 1 jam dan dicatat di database. |
| `PORT` | Tidak | Port HTTP; default `5000`. |
| `DB_CA_CERT_PATH` | Tidak | Lokasi CA PostgreSQL khusus; jika tidak disetel, file default dibaca bila tersedia, lalu memakai trust store sistem. |
| `ADMIN_NAME`, `ADMIN_USERNAME`, `ADMIN_PASSWORD` | Untuk bootstrap Admin | Kredensial sekali pakai untuk `npm run create:admin`. |
| `OWNER_NAME`, `OWNER_USERNAME`, `OWNER_PASSWORD` | Untuk bootstrap Owner | Kredensial sekali pakai untuk `npm run create:owner`. |

## Unit test dan verifikasi database

`npm test` menjalankan suite Node.js bawaan. Tes unit tidak memerlukan
koneksi Supabase; tes database nyata dilewati secara default.

Untuk menjalankan tes integrasi terhadap database pada `DATABASE_URL`, gunakan
PowerShell dari folder `backend/`:

```powershell
$env:DB_INTEGRATION_TESTS = '1'
npm test -- tests/database.integration.test.js
Remove-Item Env:DB_INTEGRATION_TESTS
```

Tes integrasi menjalankan query melalui endpoint/model aplikasi dengan user dan
pasien sintetis, lalu menguji booking/reminder, rekam medis, patient features,
sesi/pesan chat, dan metadata generasi. Operasi model yang biasanya commit
dipetakan ke savepoint di dalam transaksi luar; tes me-rollback transaksi dan
memastikan fixture tidak tersisa. Gunakan environment integrasi/staging, bukan
produksi: PostgreSQL tidak me-rollback nilai identity sequence, sehingga tes
dapat meninggalkan celah ID walaupun seluruh baris fixture sudah hilang.

Pada 13 Desember 2026, koneksi TLS terverifikasi ke Supabase berhasil
(`SELECT 1`), delapan tabel yang diperlukan ditemukan, dan tes integrasi
berakhir berhasil dengan fixture di-rollback. Rincian verifikasi aktual dan
batasannya ada di
[status integrasi](../docs/integrations.md#verifikasi-database-aktual).

## Endpoint dan integrasi

- [Kontrak endpoint backend](../docs/backend-api.md)
- [Kontrak integrasi DS dan AE/AI](../docs/integrations.md)
- [Postman collection](./postman/sehat-alami-backend.postman_collection.json)
- [Kontrak API tahap awal](../docs/api-contract.md)
