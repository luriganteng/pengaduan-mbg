from fastapi import APIRouter, Depends, HTTPException

from ..auth import get_user
from ..db import store

router = APIRouter(prefix="/notifikasi", tags=["notifikasi"])


@router.get("")
def daftar(user: dict = Depends(get_user)):
    rows = store.query("notifikasi", [("pengguna_id", user["id"])], order_by="dibuat_pada", limit=100)
    return {"items": [{k: r[k] for k in ("id", "aduan_id", "tipe", "pesan", "dibaca", "dibuat_pada")} for r in rows],
            "belum_dibaca": sum(1 for r in rows if not r["dibaca"])}


@router.post("/dibaca-semua", status_code=204)
def dibaca_semua(user: dict = Depends(get_user)):
    for r in store.query("notifikasi", [("pengguna_id", user["id"]), ("dibaca", False)]):
        store.update("notifikasi", r["id"], {"dibaca": True})


@router.post("/{id}/dibaca", status_code=204)
def dibaca(id: str, user: dict = Depends(get_user)):
    n = store.get("notifikasi", id)
    if not n or n["pengguna_id"] != user["id"]:  # hanya penerima yang berhak
        raise HTTPException(404, "Notifikasi tidak ditemukan.")
    store.update("notifikasi", id, {"dibaca": True})
