"""Export only the administrative/visit fields used by the local DS seed."""
import csv
import json
import sys
from pathlib import Path

source = Path(__file__).resolve().parents[2] / "data-science" / "dataset_kembali_30h.csv"
destination = Path(sys.argv[1])
columns = (
    "nomor_rm", "tgl", "nama_layanan", "umur", "jenis_kelamin",
    "alamat", "pekerjaan", "keluhan_utama", "jenis_terapi",
    "sejak_kapan_keluhan_dirasakan", "riwayat_terapi_sebelumnya", "tingkat_nyeri",
)
with source.open(encoding="utf-8-sig") as file:
    rows = [{key: row[key] for key in columns} for row in csv.DictReader(file)]
destination.write_text(json.dumps(rows, ensure_ascii=False), encoding="utf-8")
print(f"{len(rows)} rows from DS, {len({row['nomor_rm'] for row in rows})} patient codes")
