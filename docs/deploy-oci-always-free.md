# Deployment AE di Oracle Cloud Always Free

Target: staging capstone memakai **data sintetis**. Jangan gunakan data pasien tanpa persetujuan dan pemeriksaan privasi/keamanan terpisah. Tidak perlu GPU. Ini adalah panduan deployment yang belum diuji pada VM Oracle; build arm64, inferensi, latensi, kuota Gemini, dan ketersediaan kapasitas harus diverifikasi.

## 1. Buat instance tanpa biaya

- Masuk ke Oracle Cloud Console, *Compute > Instances > Create instance*.
- Pilih Ubuntu 24.04 **aarch64**, shape **VM.Standard.A1.Flex** dan hanya resource berlabel **Always Free eligible**. Dokumentasi OCI per 12 Juni 2026 menyatakan kuota setara 2 OCPU, 12 GB RAM. Alokasi ini berbagi kuota dengan instance lain dalam tenancy; jangan melewati jatah yang tersisa.
- Pilih boot volume Always Free (minimum 47 GB; 60–80 GB lebih nyaman untuk build image besar jika kuota volume tersedia), tanpa volume/backup/fitur berbayar tambahan.
- Sediakan networking yang diizinkan dalam tier gratis. Catat public IPv4. Port SSH hanya dari IP admin yang diizinkan; jangan membuka 7860 atau 11434 di security list/NSG.
- Buat atau unggah **public** SSH key. Simpan private key secara lokal; jangan kirim ke chat atau GitHub. Jangan upgrade ke Pay As You Go hanya untuk mengatasi kehabisan kapasitas.
- Confirm label Always Free sebelum create. Kapasitas A1 tidak dijamin; hentikan jika hanya tersedia resource berbayar.

Referensi: https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm

## 2. Persiapan server

Dari laptop, login dengan `ssh -i /path/to/private-key ubuntu@<PUBLIC_IP>`. Pada VM Ubuntu:

```bash
uname -m
free -h
df -h /
```

Pastikan arsitektur `aarch64`, RAM/disk cukup, dan tidak memakai data produksi. Pasang Docker Engine + Compose plugin mengikuti instruksi Ubuntu arm64 resmi: https://docs.docker.com/engine/install/ubuntu/. Verifikasi:

```bash
sudo docker version
sudo docker compose version
```

## 3. Pindahkan kode dari repo privat

Di laptop yang sudah memiliki akses GitHub, checkout branch `feat/ae-docker-deployment` dari repo tim. Gunakan `git archive` agar hanya file yang versioned dan diperlukan yang ditransfer; jangan transfer `.env`, database, atau kredensial:

```bash
git archive --format=tar.gz -o sehat-alami-oci.tar.gz HEAD ai-service/app ai-service/requirements.txt ai-service/Dockerfile ai-service/.dockerignore ai-service/deploy deploy/oci
scp -i /path/to/private-key sehat-alami-oci.tar.gz ubuntu@<PUBLIC_IP>:~/
```

Di VM:

```bash
mkdir -p ~/sehat-alami
tar -xzf ~/sehat-alami-oci.tar.gz -C ~/sehat-alami
cd ~/sehat-alami
```

## 4. Masukkan secret (jangan ke Git atau Docker build)

```bash
umask 077
mkdir -p ~/.config/sehat-alami
chmod 700 ~/.config/sehat-alami
test -e ~/.config/sehat-alami/oci.env || (printf 'AI_SERVICE_API_KEY='; openssl rand -hex 32) > ~/.config/sehat-alami/oci.env
chmod 600 ~/.config/sehat-alami/oci.env
nano ~/.config/sehat-alami/oci.env
```

Isi `GEMINI_API_KEY=<key dari akun tim>` dan, bila diperlukan, `GEMINI_MODEL=<model tersedia>` di editor. Simpan secret yang dihasilkan; nilai AI_SERVICE_API_KEY yang sama nanti diatur pada secret manager backend. Jangan menyalin nilai di chat. Untuk menghindari kerusakan key, file yang sudah ada tidak ditimpa.

## 5. Build dan smoke test privat

```bash
cd ~/sehat-alami
sudo docker compose --env-file "$HOME/.config/sehat-alami/oci.env" -f deploy/oci/compose.yaml up -d --build
sudo docker compose --env-file "$HOME/.config/sehat-alami/oci.env" -f deploy/oci/compose.yaml ps
curl -fsS http://127.0.0.1:7860/health
```

Compose build mengunduh model publik Ollama. ARM64 wheel dan runtime harus lolos build. Jika gagal, jangan mengganti versi ML secara diam-diam: periksa log build dan pin versi yang tersedia ARM64, jalankan tes ulang dan dokumentasikan perubahan. Jangan membuka port 7860 di OCI. Untuk melihat log hanya di server: `sudo docker compose --env-file "$HOME/.config/sehat-alami/oci.env" -f deploy/oci/compose.yaml logs --tail=80 ae`. Ringkas error tanpa secret.

## 6. Endpoint HTTPS (setelah mendapat DNS)

Minta pemilik domain menambahkan record A untuk hostname yang disepakati (mis. `ai.example.com`) menuju public IP VM; jangan ubah DNS yang tidak disetujui. Tambahkan `API_DOMAIN=<hostname>` dalam env file privat. Izinkan ingress TCP 80 dan 443 di jaringan OCI dan firewall VM (saat ini hanya port ini akan dipakai publik oleh Caddy). Pertahankan SSH terbatas. Jangan expose port Ollama. Jangan membuka layanan publik sebelum autentikasi AE aktif.

```bash
sudo docker compose --env-file "$HOME/.config/sehat-alami/oci.env" -f deploy/oci/compose.yaml -f deploy/oci/compose.public.yaml up -d
```

Caddy mengurus sertifikat TLS jika DNS dan koneksi ACME valid. Gunakan origin `https://<hostname>`, bukan HTTP IP, untuk backend online. Tanpa DNS, pertahankan staging loopback dan gunakan SSH port-forward untuk pengujian; jangan mengirim credential melalui HTTP publik.

Dari VM, jalankan smoke test dengan secret lokal, tanpa mencetak key:

```bash
set -a
. "$HOME/.config/sehat-alami/oci.env"
set +a
export AI_BASE_URL="https://$API_DOMAIN"
python3 ai-service/deploy/smoke.py
unset AI_SERVICE_API_KEY GEMINI_API_KEY
```

Jangan source file env dari pihak lain; gunakan hanya file konfigurasi yang kamu kontrol. Tes mencakup readiness, 401, validasi, out-of-scope, Qwen RAG, dan Gemini dengan data sintetis. Kelulusan /health saja belum membuktikan model merespons.

## 7. Integrasi backend

`AI_SERVICE_URL=https://<hostname>` dan `AI_SERVICE_API_KEY` harus disetel **hanya di backend Express**. `AI_TIMEOUT=150000`. Website React tetap memanggil backend Express, bukan API AE langsung. Untuk AE saja pada branch ini, set `AI_SERVICES_ENABLED=true`, `AE_SERVICE_ENABLED=true`, `DS_SERVICE_ENABLED=false`. Backend akan menolak percobaan menjalankan prediksi dengan HTTP 503 tanpa mematikan chatbot atau insight Gemini. Setelah DS siap, set `DS_SERVICE_ENABLED=true` dan konfigurasi URL, key berbeda, serta endpoint DS. File `return_30d.joblib` milik DS diperlukan untuk prediksi, tidak untuk chatbot AE.

Status: template Compose, reverse proxy, dan panduan; deployment nyata bergantung pada akses akun OCI, capacity Always Free, domain, Gemini secret, serta hasil build dan smoke test. Jangan klaim URL berhasil sebelum diuji.
