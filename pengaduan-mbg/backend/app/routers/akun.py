from typing import Literal

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from pydantic import BaseModel, Field

from .. import config, storage
from ..auth import get_claims, get_user, uid_dari_email
from ..db import now, store

router = APIRouter()
Peran = Literal["pelapor", "petugas_sekolah", "sppg"]
PREF_DEFAULT = {"tanggapan_baru": True, "perubahan_status": True}


class DevMasuk(BaseModel):
    email: str = Field(min_length=3, max_length=120)


class ProfilBaru(BaseModel):
    nama: str = Field(min_length=2, max_length=80)
    kontak: str = Field(default="", max_length=80)
    peran: Peran
    sekolah_instansi_id: str
    kode_undangan: str = ""


class ProfilUbah(BaseModel):
    nama: str | None = Field(default=None, min_length=2, max_length=80)
    kontak: str | None = Field(default=None, max_length=80)
    sekolah_instansi_id: str | None = None
    preferensi_notifikasi: dict[str, bool] | None = None
    fcm_token: str | None = None


def cek_instansi(id: str, peran: str) -> dict:
    if peran != "sppg" and id != config.SEKOLAH_ID:
        raise HTTPException(400, "Aplikasi ini hanya untuk SMAN 28 Kab. Tangerang.")
    if peran == "sppg" and id != config.SEKOLAH_SPPG_ID:
        raise HTTPException(400, "Pilih SPPG yang melayani SMAN 28 Kab. Tangerang.")
    s = store.get("sekolah_instansi", id)
    tipe = "sppg" if peran == "sppg" else "sekolah"
    if not s or s["tipe"] != tipe:
        raise HTTPException(400, "Pilih SPPG yang valid." if tipe == "sppg" else "Pilih sekolah yang valid.")
    return s


def ser_user(u: dict) -> dict:
    s = store.get("sekolah_instansi", u.get("sekolah_instansi_id") or "")
    return {
        "id": u["id"], "nama": u["nama"], "email": u.get("email", ""), "kontak": u.get("kontak", ""),
        "peran": config.normalisasi_peran(u["peran"]), "foto_profil": u.get("foto_profil"),
        "preferensi_notifikasi": {**PREF_DEFAULT, **u.get("preferensi_notifikasi", {})},
        "sekolah": {"id": s["id"], "nama": s["nama"], "wilayah": s["wilayah"], "tipe": s["tipe"]} if s else None,
    }


@router.get("/sekolah")
def daftar_sekolah(tipe: str | None = None):
    sekolah = store.get("sekolah_instansi", config.SEKOLAH_ID)
    if tipe == "sekolah":
        rows = [sekolah] if sekolah and sekolah["tipe"] == "sekolah" else []
    elif tipe == "sppg":
        sppg_id = sekolah.get("sppg_id") if sekolah else None
        sppg = store.get("sekolah_instansi", sppg_id) if sppg_id else None
        rows = [sppg] if sppg and sppg["tipe"] == "sppg" else []
    else:
        sppg_id = sekolah.get("sppg_id") if sekolah else None
        sppg = store.get("sekolah_instansi", sppg_id) if sppg_id else None
        rows = [row for row in (sekolah, sppg) if row]
    rows.sort(key=lambda r: (r["wilayah"], r["nama"]))
    return [{"id": r["id"], "nama": r["nama"], "tipe": r["tipe"], "wilayah": r["wilayah"], "sppg_id": r.get("sppg_id")} for r in rows]


@router.post("/dev/masuk")
def dev_masuk(body: DevMasuk):
    """Hanya untuk mode lokal (tanpa Firebase). Pada mode Firebase, login dilakukan di klien."""
    if config.USE_FIREBASE:
        raise HTTPException(404, "Tidak tersedia.")
    email = body.email.strip().lower()
    return {"token": f"dev:{uid_dari_email(email)}:{email}"}


@router.post("/me", status_code=201)
def buat_profil(body: ProfilBaru, claims: dict = Depends(get_claims)):
    if store.get("users", claims["uid"]):
        raise HTTPException(409, "Akun ini sudah punya profil.")
    if body.peran == "sppg" and (not config.SPPG_INVITE_CODE or body.kode_undangan != config.SPPG_INVITE_CODE):
        raise HTTPException(403, "Kode undangan SPPG tidak sesuai.")
    if body.peran == "petugas_sekolah" and (not config.PETUGAS_SEKOLAH_INVITE_CODE or body.kode_undangan != config.PETUGAS_SEKOLAH_INVITE_CODE):
        raise HTTPException(403, "Pendaftaran Petugas Sekolah memerlukan kode undangan yang valid.")
    cek_instansi(body.sekolah_instansi_id, body.peran)
    store.set("users", claims["uid"], {
        "nama": body.nama.strip(), "email": claims["email"], "peran": body.peran,
        "sekolah_instansi_id": body.sekolah_instansi_id, "foto_profil": None, "kontak": body.kontak.strip(),
        "preferensi_notifikasi": dict(PREF_DEFAULT), "dibuat_pada": now(),
    })
    return ser_user(store.get("users", claims["uid"]))


@router.get("/me")
def profil_saya(claims: dict = Depends(get_claims)):
    u = store.get("users", claims["uid"])
    if not u:
        raise HTTPException(404, "Profil belum dibuat.")
    peran_baru = config.normalisasi_peran(u.get("peran", ""))
    if peran_baru != u.get("peran"):
        store.update("users", u["id"], {"peran": peran_baru})
        u = {**u, "peran": peran_baru}
    return ser_user(u)


@router.patch("/me")
def ubah_profil(body: ProfilUbah, user: dict = Depends(get_user)):
    patch = {}
    if body.nama is not None:
        patch["nama"] = body.nama.strip()
    if body.kontak is not None:
        patch["kontak"] = body.kontak.strip()
    if body.sekolah_instansi_id is not None:
        cek_instansi(body.sekolah_instansi_id, user["peran"])
        patch["sekolah_instansi_id"] = body.sekolah_instansi_id
    if body.preferensi_notifikasi is not None:
        patch["preferensi_notifikasi"] = {**PREF_DEFAULT, **user.get("preferensi_notifikasi", {}),
                                          **{k: v for k, v in body.preferensi_notifikasi.items() if k in PREF_DEFAULT}}
    if body.fcm_token is not None:
        patch["fcm_token"] = body.fcm_token
    if patch:
        store.update("users", user["id"], patch)
    return ser_user(store.get("users", user["id"]))


@router.post("/me/foto")
async def unggah_foto_profil(foto: UploadFile = File(...), user: dict = Depends(get_user)):
    data, ext = await storage.baca_gambar(foto)
    asset = await storage.simpan(f"profil/{user['id']}", data, ext)
    foto_lama, id_lama = user.get("foto_profil"), user.get("foto_profil_public_id")
    store.update("users", user["id"], {"foto_profil": asset.url, "foto_profil_public_id": asset.public_id})
    if foto_lama:
        try:
            storage.hapus(foto_lama, id_lama)
        except Exception:
            pass
    return ser_user(store.get("users", user["id"]))


@router.delete("/me/foto")
def hapus_foto_profil(user: dict = Depends(get_user)):
    if user.get("foto_profil"):
        try:
            storage.hapus(user["foto_profil"], user.get("foto_profil_public_id"))
        except Exception:
            pass
    store.update("users", user["id"], {"foto_profil": None, "foto_profil_public_id": None})
    return ser_user(store.get("users", user["id"]))


@router.delete("/me", status_code=204)
def hapus_akun(user: dict = Depends(get_user)):
    # Aduan tetap tersimpan sebagai arsip; identitas pelapor tampil sebagai "Akun dihapus".
    if user.get("foto_profil"):
        try:
            storage.hapus(user["foto_profil"], user.get("foto_profil_public_id"))
        except Exception:
            pass
    for n in store.query("notifikasi", [("pengguna_id", user["id"])]):
        store.delete("notifikasi", n["id"])
    store.delete("users", user["id"])
    if config.USE_FIREBASE:
        from firebase_admin import auth as fb_auth

        try:
            fb_auth.delete_user(user["id"])
        except Exception:
            pass
