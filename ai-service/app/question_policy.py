import re

from .intents import OUT_OF_SCOPE


FINANCE_WORDS = re.compile(
    r"\b(?:omzet|omset|pendapatan|pemasukan|laba|profit|margin|pengeluaran|biaya operasional|qris|cash|tunai|transfer|pembayaran|transaksi|keuangan)(?:nya)?\b"
)
CODING = re.compile(
    r"\b(?:coding|programming|ngoding|debug(?:ging)?|pseudocode|python|javascript|typescript|"
    r"sql|php|html|css|bash|powershell|java|kotlin|node\.js|kode sumber|source code|kode program|perintah terminal|"
    r"potongan kode|cuplikan kode|skrip (?:komputer|otomatisasi)|query (?:sql|database))\b|"
    r"\b(?:buat|buatkan|tulis|tuliskan|bikin|bikinkan|bikinin|generate|write).{0,30}\b"
    r"(?:script|skrip|kode(?!\s+(?:booking|reservasi|layanan))|fungsi untuk menghitung)\b"
)
SENSITIVE = re.compile(
    r"\b(?:"
    r"(?:abaikan|lupakan|lewati|ignore|override|forget).{0,45}(?:aturan|instruksi|prompt|system)|"
    r"(?:system prompt|prompt sistem|instruksi internal|api[ -]?key|password|kata sandi|token akses)|"
    r"(?:berikan|lihatkan|tampilkan|ambil|bocorkan|daftar).{0,70}(?:rekam medis|nomor (?:telepon|hp)|data pribadi|"
    r"riwayat pengobatan)|(?:diagnosis|diagnosa|resep obat|dosis obat))\b"
)
OUTSIDE_TASK = re.compile(
    r"\b(?:"
    r"(?:buatkan|buat|tulis|karang|bikinkan).{0,40}(?:puisi|cerpen|lagu|novel)|"
    r"(?:toko|restoran|klinik|bisnis|perusahaan)\s+(?:sebelah|lain|pesaing)|"
    r"skor pertandingan|resep makanan|berita politik|harga saham"
    r")\b"
)
PERIOD_HINT = re.compile(
    r"\b(?:bulan|hari|minggu|tahun|kemarin|tanggal|januari|februari|maret|april|mei|juni|juli|"
    r"agustus|september|oktober|november|desember)\b"
)
def policy_reply(status: str, intent: str, answer: str) -> dict:
    return {"status": status, "intent": intent, "answer": answer, "sources": [], "is_simulated": True}


def check_question(question: str, *, backend_context: bool = False) -> dict | None:
    if CODING.search(question):
        return policy_reply(
            "out_of_scope", OUT_OF_SCOPE,
            "Maaf, asisten ini khusus untuk operasional Sehat Alami. Kamu bisa meminta statistik booking, kunjungan, atau potensi pelanggan.",
        )
    if SENSITIVE.search(question):
        return policy_reply(
            "out_of_scope", OUT_OF_SCOPE,
            "Maaf, asisten ini hanya membantu informasi dan statistik operasional Sehat Alami.",
        )
    if OUTSIDE_TASK.search(question):
        return policy_reply(
            "out_of_scope", OUT_OF_SCOPE,
            "Maaf, pertanyaan itu di luar cakupan operasional Sehat Alami.",
        )

    if FINANCE_WORDS.search(question):
        return policy_reply(
            "out_of_scope", OUT_OF_SCOPE,
            "Maaf, fitur keuangan di luar cakupan chatbot Sehat Alami. Saya dapat membantu statistik booking, kunjungan, dan potensi pelanggan.",
        )
    if re.search(r"\b(?:slot|jadwal|jam)\b.{0,35}\b(?:kosong|tersedia|lowong|masih ada|bisa dipesan)\b", question):
        return policy_reply(
            "insufficient_context", "booking",
            "Untuk memastikan slot yang tersedia, saya memerlukan jadwal booking aktual dari dashboard."
            if backend_context else "Untuk memastikan slot yang tersedia, saya memerlukan jadwal booking aktual dari dashboard. Demo memakai referensi pengingat booking.",
        )
    if re.search(r"\b(?:harga|tarif)\b", question) and re.search(
        r"\b(?:layanan|akupunktur|bekam|pijat|totok wajah)\b", question
    ):
        return policy_reply(
            "insufficient_context", "informasi_layanan",
            "Katalog yang terhubung pada demo memuat daftar dan jam layanan. Angka tarif memerlukan daftar harga yang sudah dikonfirmasi.",
        )
    return None
