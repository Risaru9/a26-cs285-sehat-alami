import pandas as pd

d = pd.read_csv("dataset_kembali_30h.csv", parse_dates=["tgl"])
print("Jumlah baris          :", len(d))
print("Tanggal pertama       :", d.tgl.min().date())
print("Tanggal terakhir      :", d.tgl.max().date())
print("Jumlah pelanggan      :", d.nomor_rm.nunique())

tgl_per_pelanggan = d.groupby("nomor_rm").tgl.nunique()
print("Pelanggan >=3 tanggal :", (tgl_per_pelanggan >= 3).sum())
print("Sebaran jumlah tanggal berbeda per pelanggan:")
print(tgl_per_pelanggan.value_counts().sort_index())