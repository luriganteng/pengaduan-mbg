import csv
import io
from collections import Counter
from datetime import timedelta
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import Response

from .. import config
from ..auth import require_sppg
from ..db import now, store
from ..services import Ctx, ringkasan, ser_aduan

router = APIRouter(prefix="/sppg", tags=["sppg"])
WIB = ZoneInfo("Asia/Jakarta")


@router.get("/aduan")
def aduan_masuk(user: dict = Depends(require_sppg)):
    rows = store.query("aduan", [("sppg_id", user["sekolah_instansi_id"]), ("sekolah_instansi_id", config.SEKOLAH_ID)], order_by="dibuat_pada")
    ctx = Ctx(user)
    items = [ser_aduan(a, ctx) for a in rows]
    total = ringkasan(items)
    total["belum_ditanggapi"] = sum(1 for i in items if i["belum_ditanggapi"])
    return {"items": items, "ringkasan": total}


def _periode(user, hari):
    batas = now() - timedelta(days=hari)
    if user.get("sekolah_instansi_id") != config.SEKOLAH_SPPG_ID:
        raise HTTPException(403, "Akun ini tidak terdaftar untuk sekolah ini.")
    where = [("sppg_id", user["sekolah_instansi_id"]), ("sekolah_instansi_id", config.SEKOLAH_ID)]
    rows = store.query("aduan", where, order_by="dibuat_pada")
    return [a for a in rows if a["dibuat_pada"] >= batas]


@router.get("/statistik")
def statistik(hari: int = Query(30, ge=1, le=365), user: dict = Depends(require_sppg)):
    rows = _periode(user, hari)
    per_kategori = Counter(a["kategori"] for a in rows)
    per_hari = Counter(a["dibuat_pada"].astimezone(WIB).date().isoformat() for a in rows)
    hari_list = [(now().astimezone(WIB) - timedelta(days=i)).date().isoformat() for i in range(min(hari, 30) - 1, -1, -1)]
    return {
        "hari": hari,
        "total": len(rows),
        "per_status": {s: sum(1 for a in rows if ("diterima" if a["status"] == "baru" else a["status"]) == s) for s in config.STATUS},
        "per_kategori": [{"kategori": k, "label": v, "jumlah": per_kategori.get(k, 0)} for k, v in config.KATEGORI.items()],
        "per_hari": [{"tanggal": d, "jumlah": per_hari.get(d, 0)} for d in hari_list],
    }


@router.get("/laporan.csv")
def laporan(hari: int = Query(30, ge=1, le=365), user: dict = Depends(require_sppg)):
    ctx, buf = Ctx(user), io.StringIO()
    w = csv.writer(buf)
    w.writerow(["id", "tanggal", "sekolah", "kategori", "status", "jumlah_tanggapan", "isi"])
    for a in _periode(user, hari):
        w.writerow([a["id"], a["dibuat_pada"].astimezone(WIB).strftime("%Y-%m-%d %H:%M"),
                    (ctx.sekolah(a["sekolah_instansi_id"]) or {}).get("nama", ""), config.KATEGORI.get(a["kategori"], a["kategori"]),
                    a["status"], a.get("jumlah_tanggapan", 0), a["isi"].replace("\n", " ")])
    return Response(buf.getvalue(), media_type="text/csv; charset=utf-8",
                    headers={"Content-Disposition": f'attachment; filename="laporan-aduan-mbg-{hari}-hari.csv"'})
