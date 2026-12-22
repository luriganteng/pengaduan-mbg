from datetime import datetime
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from ..auth import require_peran
from ..db import now, store
from ..services import ringkasan, ser_aduan, Ctx
from .. import config

router = APIRouter(prefix="/sekolah", tags=["sekolah"])
WIB = ZoneInfo("Asia/Jakarta")
RESPON = ("suka", "biasa", "kurang_suka")


def hari_ini() -> str:
    return datetime.now(WIB).date().isoformat()


class MenuBaru(BaseModel):
    menu: str = Field(min_length=2, max_length=500)


class ResponBaru(BaseModel):
    respon: str


def _rekap(user: dict) -> dict:
    sekolah_user = config.SEKOLAH_SPPG_ID if user["peran"] == "sppg" else config.SEKOLAH_ID
    if user.get("sekolah_instansi_id") != sekolah_user:
        raise HTTPException(403, "Akun ini tidak terdaftar untuk sekolah ini.")
    tanggal = hari_ini()
    menu = store.get("menu_mbg", tanggal)
    respon_saya = store.get("respon_murid", f"{tanggal}_{user['id']}")
    responses = store.query("respon_murid", [("tanggal", tanggal)])
    jumlah_respon = {r: 0 for r in RESPON}
    for row in responses:
        if row.get("respon") in jumlah_respon:
            jumlah_respon[row["respon"]] += 1
    rows = store.query("aduan", [("sekolah_instansi_id", config.SEKOLAH_ID)], order_by="dibuat_pada", limit=300)
    items = [ser_aduan(a, Ctx(user)) for a in rows]
    return {
        "tanggal": tanggal,
        "menu_hari_ini": menu.get("menu", "") if menu else "",
        "respon_pelapor": jumlah_respon,
        "jumlah_respon": len(responses),
        "respon_saya": respon_saya.get("respon") if respon_saya else None,
        "ringkasan": ringkasan(items),
    }


@router.get("/rekap")
def rekap(user: dict = Depends(require_peran("pelapor", "petugas_sekolah", "sppg"))):
    return _rekap(user)


@router.post("/menu")
def simpan_menu(body: MenuBaru, user: dict = Depends(require_peran("petugas_sekolah"))):
    _rekap(user)
    menu = body.menu.strip()
    if not menu:
        raise HTTPException(422, "Tulis menu MBG hari ini.")
    store.set("menu_mbg", hari_ini(), {"menu": menu, "diubah_oleh": user["id"], "diubah_pada": now()})
    return _rekap(user)


@router.post("/respon")
def kirim_respon(body: ResponBaru, user: dict = Depends(require_peran("pelapor"))):
    _rekap(user)
    if body.respon not in RESPON:
        raise HTTPException(422, "Pilih salah satu respon yang tersedia.")
    tanggal = hari_ini()
    if not store.get("menu_mbg", tanggal):
        raise HTTPException(409, "Respon tersedia setelah menu hari ini dicatat.")
    store.set("respon_murid", f"{tanggal}_{user['id']}", {
        "tanggal": tanggal, "pengguna_id": user["id"], "respon": body.respon, "dibuat_pada": now(),
    })
    return _rekap(user)
