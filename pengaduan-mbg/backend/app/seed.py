from .db import store

SPPG = [
    ("sppg-sman-28-tangerang", "SPPG SMAN 28 Kab. Tangerang", "Kab. Tangerang", ""),
]
SEKOLAH = [
    ("sman-28-kab-tangerang", "SMAN 28 Kab. Tangerang", "Kab. Tangerang", "sppg-sman-28-tangerang"),
]


def seed_jika_kosong():
    for id, nama, wilayah, alamat in SPPG:
        store.set("sekolah_instansi", id, {"nama": nama, "tipe": "sppg", "alamat": alamat, "wilayah": wilayah, "sppg_id": None})
    for id, nama, wilayah, sppg in SEKOLAH:
        store.set("sekolah_instansi", id, {"nama": nama, "tipe": "sekolah", "alamat": "", "wilayah": wilayah, "sppg_id": sppg})
