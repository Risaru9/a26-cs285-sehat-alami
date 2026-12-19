import sys
from pathlib import Path

import pandas as pd

PATH = sys.argv[1] if len(sys.argv) > 1 else "dataset_kembali_30h.csv"
OUT = Path("hasil_ds")
OUT.mkdir(exist_ok=True)

# Kolom yang dianggap "catatan lengkap". Sesuaikan jika definisi tim berbeda.
KOLOM_CATATAN = ["nama_layanan", "keluhan_utama", "jenis_terapi"]

# ---------------------------------------------------------------- muat & rapikan
df = pd.read_csv(PATH)
df["tgl"] = pd.to_datetime(df["tgl"])
df["bisa_diamati"] = df["bisa_diamati"].astype(str).str.upper().eq("TRUE")
df["kembali_30h"] = pd.to_numeric(df["kembali_30h"], errors="coerce")
df["kunjungan_ke"] = pd.to_numeric(df["kunjungan_ke"], errors="coerce")
df["nama_layanan"] = df["nama_layanan"].fillna("(kosong)")
df = df.sort_values(["nomor_rm", "tgl"]).reset_index(drop=True)

AKHIR = pd.to_datetime(sys.argv[2]) if len(sys.argv) > 2 else df["tgl"].max()
print(f"Baris: {len(df)} | Pelanggan: {df['nomor_rm'].nunique()} | "
      f"Rentang: {df['tgl'].min().date()} s.d. {df['tgl'].max().date()} | Akhir data dipakai: {AKHIR.date()}")

# ---------------------------------------------------------------- cek label (hitung ulang mandiri)
df["tgl_next"] = df.groupby("nomor_rm")["tgl"].shift(-1)
df["selisih_cek"] = (df["tgl_next"] - df["tgl"]).dt.days
df["diamati_cek"] = (df["tgl"] + pd.Timedelta(days=30)) <= AKHIR
df["label_cek"] = (df["selisih_cek"] <= 30).astype(int)  # NaN -> 0

cek = {
    "duplikat (nomor_rm, tgl)": int(df.duplicated(["nomor_rm", "tgl"]).sum()),
    "kunjungan_ke tidak urut": int((df["kunjungan_ke"] != df.groupby("nomor_rm").cumcount() + 1).sum()),
    "bisa_diamati beda dari hitungan ulang": int((df["bisa_diamati"] != df["diamati_cek"]).sum()),
    "label beda dari hitungan ulang (baris teramati)": int(
        ((df["kembali_30h"] != df["label_cek"]) & df["diamati_cek"]).sum()),
    "label terisi tapi tidak teramati": int((df["kembali_30h"].notna() & ~df["diamati_cek"]).sum()),
}
print("\n== Cek label ==")
for k, v in cek.items():
    print(f"  {k}: {v}")
bermasalah = df[(df["kembali_30h"] != df["label_cek"]) & df["diamati_cek"]
                | (df["bisa_diamati"] != df["diamati_cek"])]
bermasalah.to_csv(OUT / "cek_label_selisih.csv", index=False)

# ---------------------------------------------------------------- indikator (periode, pembilang, penyebut, data kurang)
def baris(metrik, periode, pembilang, penyebut=None, kurang=0):
    nilai = round(100 * pembilang / penyebut, 1) if penyebut else None
    return dict(metrik=metrik, periode=periode, pembilang=int(pembilang),
                penyebut=None if penyebut is None else int(penyebut),
                nilai_persen=nilai, data_belum_cukup=int(kurang))


periode = [("Total", df)] + [(str(p), g) for p, g in df.groupby(df["tgl"].dt.to_period("M"))]
hasil = []
for label, sub in periode:
    hasil.append(baris("kunjungan_selesai", label, len(sub)))
    hasil.append(baris("pelanggan_unik", label, sub["nomor_rm"].nunique()))
    hasil.append(baris("kunjungan_pelanggan_baru", label, (sub["kunjungan_ke"] == 1).sum()))
    hasil.append(baris("kunjungan_pelanggan_ulang", label, (sub["kunjungan_ke"] > 1).sum()))
    belum_lengkap = sub[KOLOM_CATATAN].isna().any(axis=1) | sub["nama_layanan"].eq("(kosong)")
    hasil.append(baris("catatan_belum_lengkap", label, belum_lengkap.sum(), len(sub)))
    baru = sub[sub["kunjungan_ke"] == 1]
    baru_ok = baru[baru["bisa_diamati"]]
    hasil.append(baris("pelanggan_baru_kembali_30h", label, baru_ok["kembali_30h"].sum(),
                       len(baru_ok), kurang=len(baru) - len(baru_ok)))

acuan = pd.DataFrame(hasil)
acuan.to_csv(OUT / "dataset_acuan_metrik.csv", index=False)
print("\n== Ringkasan Total ==")
print(acuan[acuan["periode"] == "Total"].to_string(index=False))
print("\nCatatan: booking dan kehadiran terkonfirmasi TIDAK dihitung karena dataset hanya "
      "memuat kunjungan selesai. Putuskan: disimulasikan atau ditandai belum tersedia.")

# ---------------------------------------------------------------- pola per layanan
ok = df[df["bisa_diamati"]]
per_layanan = (
    df.groupby("nama_layanan")
    .agg(kunjungan=("nomor_rm", "size"), pelanggan=("nomor_rm", "nunique"),
         median_jeda_hari=("hari_sejak_kunjungan_sebelumnya", lambda s: pd.to_numeric(s, errors="coerce").median()))
    .join(ok.groupby("nama_layanan").agg(n_teramati=("kembali_30h", "size"),
                                         kembali_30h=("kembali_30h", "sum")))
    .fillna({"n_teramati": 0, "kembali_30h": 0})
)
per_layanan["tingkat_kembali_persen"] = (100 * per_layanan["kembali_30h"] / per_layanan["n_teramati"]).round(1)
per_layanan = per_layanan.sort_values("kunjungan", ascending=False)
per_layanan.to_csv(OUT / "tabel_per_layanan.csv")

# ---------------------------------------------------------------- grafik
try:
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt

    bulan = acuan[(acuan["periode"] != "Total")]
    pv = bulan[bulan["metrik"].isin(["kunjungan_pelanggan_baru", "kunjungan_pelanggan_ulang"])] \
        .pivot(index="periode", columns="metrik", values="pembilang")
    pv.plot(kind="bar", stacked=True, figsize=(8, 4), color=["#4C9F70", "#2F6DB5"])
    plt.title("Kunjungan selesai per bulan: pelanggan baru vs ulang")
    plt.xlabel("Bulan"); plt.ylabel("Jumlah kunjungan"); plt.xticks(rotation=0)
    plt.tight_layout(); plt.savefig(OUT / "kunjungan_per_bulan.png", dpi=150); plt.close()

    pl = per_layanan[per_layanan["n_teramati"] >= 5].sort_values("tingkat_kembali_persen")
    if len(pl):
        pl["tingkat_kembali_persen"].plot(kind="barh", figsize=(8, 5), color="#2F6DB5")
        plt.title("Tingkat kembali 30 hari per layanan (min. 5 kunjungan teramati)")
        plt.xlabel("%"); plt.tight_layout()
        plt.savefig(OUT / "kembali_30h_per_layanan.png", dpi=150); plt.close()

    jeda = df["selisih_cek"].dropna()
    if len(jeda):
        plt.figure(figsize=(7, 4)); plt.hist(jeda, bins=20, color="#4C9F70")
        plt.axvline(30, color="red", linestyle="--", label="batas 30 hari")
        plt.title("Sebaran jeda ke kunjungan berikutnya"); plt.xlabel("Hari"); plt.legend()
        plt.tight_layout(); plt.savefig(OUT / "sebaran_jeda.png", dpi=150); plt.close()
    print(f"\nGrafik tersimpan di {OUT}/")
except ImportError:
    print("\nmatplotlib belum terpasang: pip install matplotlib")
