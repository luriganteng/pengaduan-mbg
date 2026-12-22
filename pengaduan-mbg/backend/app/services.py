from fastapi import HTTPException

from . import config
from .db import now, store


class Ctx:
    """Cache kecil per-request + siapa yang melihat (untuk aturan privasi identitas)."""

    def __init__(self, viewer):
        self.viewer = viewer
        self._u, self._s = {}, {}

    def user(self, id):
        if id not in self._u:
            self._u[id] = store.get("users", id)
            if self._u[id]:
                self._u[id] = {**self._u[id], "peran": config.normalisasi_peran(self._u[id].get("peran", ""))}
        return self._u[id]

    def sekolah(self, id):
        if id not in self._s:
            self._s[id] = store.get("sekolah_instansi", id)
        return self._s[id]


def boleh_lihat_identitas(a: dict, viewer) -> bool:
    if not viewer:
        return False
    return viewer["id"] == a["pelapor_id"]


def identitas(u, a: dict, viewer) -> dict:
    """Nama & foto lengkap hanya untuk pemilik aduan, SPPG terkait, petugas SPPG, atau diri sendiri."""
    if not u:
        return {"nama": "Akun dihapus", "foto_profil": None, "peran": None}
    if boleh_lihat_identitas(a, viewer) or (viewer and viewer["id"] == u["id"]):
        peran = config.normalisasi_peran(u["peran"])
        return {"nama": u["nama"], "foto_profil": u.get("foto_profil"), "peran": peran}
    peran = config.normalisasi_peran(u["peran"])
    return {"nama": config.PERAN.get(peran, "Pelapor"), "foto_profil": None, "peran": peran}


def ser_aduan(a: dict, ctx: Ctx) -> dict:
    s = ctx.sekolah(a["sekolah_instansi_id"]) or {}
    status = "diterima" if a["status"] == "baru" else a["status"]
    return {
        "id": a["id"],
        "isi": a["isi"],
        "kategori": a["kategori"],
        "status": status,
        "foto": a.get("foto_urls", []),
        "sekolah": {"id": s.get("id"), "nama": s.get("nama", "-"), "wilayah": s.get("wilayah", "-")},
        "sppg_id": a["sppg_id"],
        "dibuat_pada": a["dibuat_pada"],
        "diperbarui_pada": a["diperbarui_pada"],
        "jumlah_tanggapan": a.get("jumlah_tanggapan", 0),
        "belum_ditanggapi": not a.get("ditanggapi_sppg", False),
        "pelapor": identitas(ctx.user(a["pelapor_id"]), a, ctx.viewer),
        "milik_saya": bool(ctx.viewer and ctx.viewer["id"] == a["pelapor_id"]),
    }


def ringkasan(items: list[dict]) -> dict:
    r = {s: 0 for s in config.STATUS}
    for i in items:
        status = "diterima" if i["status"] == "baru" else i["status"]
        if status in r:
            r[status] += 1
    r["total"] = len(items)
    return r


def ambil_aduan(id: str) -> dict:
    a = store.get("aduan", id)
    if not a:
        raise HTTPException(404, "Aduan tidak ditemukan.")
    return a


def cek_sppg_terkait(user: dict, a: dict):
    if user["peran"] != "sppg" or user.get("sekolah_instansi_id") != a["sppg_id"]:
        raise HTTPException(403, "Aduan ini bukan untuk SPPG kamu.")


# ---- notifikasi ----
def notify(pengguna_id: str, a: dict, tipe: str, pesan: str):
    u = store.get("users", pengguna_id)
    if not u:
        return
    if not u.get("preferensi_notifikasi", {}).get(tipe, True):
        return  # dimatikan pengguna -> benar-benar tidak dikirim
    store.set(
        "notifikasi",
        store.new_id(),
        {"pengguna_id": pengguna_id, "aduan_id": a["id"], "tipe": tipe, "pesan": pesan, "dibaca": False, "dibuat_pada": now()},
    )
    push_fcm(u, pesan)


def push_fcm(u: dict, pesan: str):
    """Kirim push FCM bila pengguna punya token perangkat (opsional; gagal tidak boleh mengganggu)."""
    token = u.get("fcm_token")
    if not (config.USE_FIREBASE and token):
        return
    try:
        from firebase_admin import messaging

        messaging.send(messaging.Message(notification=messaging.Notification(title="Aduan MBG", body=pesan), token=token))
    except Exception:
        pass


def kategori_label(a: dict) -> str:
    return config.KATEGORI.get(a["kategori"], a["kategori"]).lower()
