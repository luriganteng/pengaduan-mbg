from typing import Literal

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from pydantic import BaseModel, Field

from .. import config, storage
from ..auth import get_user
from ..db import now, store
from ..services import Ctx, ambil_aduan, cek_sppg_terkait, identitas, kategori_label, notify, ringkasan, ser_aduan

router = APIRouter(prefix="/aduan", tags=["aduan"])


class TanggapanBaru(BaseModel):
    isi: str = Field(min_length=1, max_length=config.MAX_ISI)


class StatusBaru(BaseModel):
    status: Literal["diterima", "diproses", "selesai", "ditolak"]


class AduanUbah(BaseModel):
    isi: str | None = Field(default=None, min_length=1, max_length=config.MAX_ISI)
    kategori: str | None = None


def _terbaru(viewer, limit=50):
    if viewer["peran"] not in {"pelapor", "sppg"}:
        raise HTTPException(403, "Peran ini tidak dapat melihat daftar laporan.")
    rows = store.query("aduan", order_by="dibuat_pada", limit=300)
    ctx = Ctx(viewer)
    out = []
    for a in rows:
        if a["sekolah_instansi_id"] != config.SEKOLAH_ID:
            continue
        if viewer["peran"] == "pelapor" and a["pelapor_id"] != viewer["id"]:
            continue
        if viewer["peran"] == "sppg" and a["sppg_id"] != viewer.get("sekolah_instansi_id"):
            continue
        if viewer["peran"] == "petugas_sekolah":
            continue
        item = ser_aduan(a, ctx)
        out.append(item)
    return out[:limit]


@router.get("")
def daftar_aduan(user: dict = Depends(get_user)):
    items = _terbaru(user)
    return {"items": items, "ringkasan": ringkasan(items)}  # ringkasan mengikuti hasil yang tampil


@router.get("/ringkasan")
def ringkasan_status(user: dict = Depends(get_user)):
    rows = store.query("aduan", [("sekolah_instansi_id", config.SEKOLAH_ID)], order_by="dibuat_pada", limit=300)
    return ringkasan([ser_aduan(a, Ctx(user)) for a in rows])


@router.post("", status_code=201)
async def kirim_aduan(
    isi: str = Form(...), kategori: str = Form(...), sekolah_instansi_id: str = Form(...),
    foto: list[UploadFile] = File(default=[]), user: dict = Depends(get_user),
):
    if user["peran"] != "pelapor":
        raise HTTPException(403, "Hanya pelapor yang dapat menulis laporan.")
    isi = isi.strip()
    if not isi:
        raise HTTPException(422, "Isi aduan belum diisi.")
    if len(isi) > config.MAX_ISI:
        raise HTTPException(422, f"Isi aduan maksimal {config.MAX_ISI} karakter.")
    if kategori not in config.KATEGORI:
        raise HTTPException(422, "Pilih kategori masalah.")
    lokasi = store.get("sekolah_instansi", sekolah_instansi_id)
    if not lokasi or lokasi["tipe"] != "sekolah" or lokasi["id"] != config.SEKOLAH_ID:
        raise HTTPException(422, "Pilih lokasi kejadian.")
    if not lokasi.get("sppg_id"):
        raise HTTPException(422, "Sekolah ini belum terhubung ke SPPG.")
    foto = [f for f in foto if f.filename]
    if len(foto) > config.MAX_FOTO:
        raise HTTPException(422, f"Foto bukti maksimal {config.MAX_FOTO}.")
    berkas = [await storage.baca_gambar(f) for f in foto]

    aduan_id, t = store.new_id(), now()
    foto_ids, urls = [], []
    for data, ext in berkas:
        asset = await storage.simpan(f"aduan/{aduan_id}", data, ext)
        url = asset.url
        fid = store.new_id()
        store.set("foto_bukti", fid, {"aduan_id": aduan_id, "url": url, "public_id": asset.public_id,
                                      "ukuran": len(data), "diunggah_pada": t})
        foto_ids.append(fid)
        urls.append(url)
    store.set("aduan", aduan_id, {
        "pelapor_id": user["id"], "sekolah_instansi_id": sekolah_instansi_id, "sppg_id": lokasi["sppg_id"],
        "isi": isi, "kategori": kategori, "status": "diterima", "foto_ids": foto_ids, "foto_urls": urls,
        "jumlah_tanggapan": 0, "ditanggapi_sppg": False, "dibuat_pada": t, "diperbarui_pada": t,
    })
    return ser_aduan(store.get("aduan", aduan_id), Ctx(user))


@router.get("/{id}")
def detail_aduan(id: str, viewer: dict = Depends(get_user)):
    a, ctx = ambil_aduan(id), Ctx(viewer)
    if a["sekolah_instansi_id"] != config.SEKOLAH_ID:
        raise HTTPException(404, "Laporan tidak ditemukan.")
    if viewer["peran"] not in {"pelapor", "sppg"}:
        raise HTTPException(403, "Peran ini tidak dapat melihat detail laporan.")
    if viewer["peran"] == "pelapor" and a["pelapor_id"] != viewer["id"]:
        raise HTTPException(403, "Kamu hanya dapat melihat laporan milikmu sendiri.")
    if viewer["peran"] == "petugas_sekolah":
        raise HTTPException(403, "Petugas Sekolah melihat laporan melalui halaman rekap.")
    if viewer["peran"] == "sppg":
        cek_sppg_terkait(viewer, a)
    tanggapan = store.query("tanggapan", [("aduan_id", id)], order_by="dibuat_pada", desc=False)
    riwayat = store.query("riwayat_status", [("aduan_id", id)], order_by="diubah_pada", desc=False)
    return {
        **ser_aduan(a, ctx),
        "tanggapan": [{"id": t["id"], "isi": t["isi"], "tipe": t["tipe"], "dibuat_pada": t["dibuat_pada"],
                       "penulis": identitas(ctx.user(t["penulis_id"]), a, viewer)} for t in tanggapan],
        "riwayat_status": [{"status_lama": r["status_lama"], "status_baru": r["status_baru"], "diubah_pada": r["diubah_pada"],
                            "diubah_oleh": (ctx.user(r["diubah_oleh"]) or {}).get("nama", "Petugas SPPG")} for r in riwayat],
        "bisa_ubah_status": viewer["peran"] == "sppg" and viewer.get("sekolah_instansi_id") == a["sppg_id"],
    }


@router.post("/{id}/tanggapan", status_code=201)
def kirim_tanggapan(id: str, body: TanggapanBaru, user: dict = Depends(get_user)):
    a = ambil_aduan(id)
    if a["sekolah_instansi_id"] != config.SEKOLAH_ID:
        raise HTTPException(404, "Aduan tidak ditemukan.")
    isi = body.isi.strip()
    if not isi:
        raise HTTPException(422, "Tulis balasan dulu.")
    if user["peran"] != "sppg":
        raise HTTPException(403, "Hanya Petugas SPPG yang dapat memberi tanggapan.")
    cek_sppg_terkait(user, a)
    tid, t = store.new_id(), now()
    store.set("tanggapan", tid, {"aduan_id": id, "penulis_id": user["id"], "isi": isi,
                                 "tipe": "resmi", "dibuat_pada": t})
    store.update("aduan", id, {"jumlah_tanggapan": a.get("jumlah_tanggapan", 0) + 1,
                               "ditanggapi_sppg": True, "diperbarui_pada": t})
    if user["id"] != a["pelapor_id"]:
        notify(a["pelapor_id"], a, "tanggapan_baru", f"Aduanmu soal {kategori_label(a)} dibalas: \"{isi[:60]}\"")
    return {"id": tid, "isi": isi, "tipe": "resmi", "dibuat_pada": t,
            "penulis": identitas(user, a, user)}


@router.patch("/{id}/status")
def ubah_status(id: str, body: StatusBaru, user: dict = Depends(get_user)):
    a = ambil_aduan(id)
    if a["sekolah_instansi_id"] != config.SEKOLAH_ID:
        raise HTTPException(404, "Aduan tidak ditemukan.")
    cek_sppg_terkait(user, a)
    status_lama = "diterima" if a["status"] == "baru" else a["status"]
    if status_lama == body.status:
        return {"status": a["status"]}
    t = now()
    store.set("riwayat_status", store.new_id(), {"aduan_id": id, "status_lama": status_lama, "status_baru": body.status,
                                                 "diubah_oleh": user["id"], "diubah_pada": t})
    store.update("aduan", id, {"status": body.status, "diperbarui_pada": t})
    kata = {"diterima": "diterima", "diproses": "diproses", "selesai": "selesai ditangani", "ditolak": "ditolak"}[body.status]
    notify(a["pelapor_id"], a, "perubahan_status", f"Aduanmu soal {kategori_label(a)} kini {kata}")
    return {"status": body.status}


@router.patch("/{id}")
def ubah_aduan(id: str, body: AduanUbah, user: dict = Depends(get_user)):
    a = ambil_aduan(id)
    if a["sekolah_instansi_id"] != config.SEKOLAH_ID:
        raise HTTPException(404, "Laporan tidak ditemukan.")
    if a["pelapor_id"] != user["id"]:
        raise HTTPException(403, "Kamu hanya dapat mengubah laporan milikmu sendiri.")
    if user["peran"] != "pelapor":
        raise HTTPException(403, "Peran ini tidak dapat mengubah laporan.")
    patch = {"diperbarui_pada": now()}
    if body.isi is not None:
        if not body.isi.strip():
            raise HTTPException(422, "Isi laporan belum diisi.")
        patch["isi"] = body.isi.strip()
    if body.kategori is not None:
        if body.kategori not in config.KATEGORI:
            raise HTTPException(422, "Pilih kategori masalah yang valid.")
        patch["kategori"] = body.kategori
    if len(patch) == 1:
        raise HTTPException(422, "Tidak ada perubahan pada laporan.")
    store.update("aduan", id, patch)
    return ser_aduan(store.get("aduan", id), Ctx(user))


@router.delete("/{id}", status_code=204)
def batalkan_aduan(id: str, user: dict = Depends(get_user)):
    a = ambil_aduan(id)
    if a["sekolah_instansi_id"] != config.SEKOLAH_ID:
        raise HTTPException(404, "Laporan tidak ditemukan.")
    if a["pelapor_id"] != user["id"]:
        raise HTTPException(403, "Kamu hanya dapat membatalkan laporan milikmu sendiri.")
    if user["peran"] != "pelapor":
        raise HTTPException(403, "Peran ini tidak dapat membatalkan laporan.")
    foto_rows = store.query("foto_bukti", [("aduan_id", id)])
    foto_by_url = {row.get("url"): row.get("public_id") for row in foto_rows}
    for foto in a.get("foto_urls", []):
        try:
            storage.hapus(foto, foto_by_url.get(foto))
        except Exception:
            pass
    for collection in ("tanggapan", "riwayat_status", "foto_bukti", "notifikasi"):
        where = [("aduan_id", id)]
        if collection == "notifikasi":
            where = [("aduan_id", id)]
        for row in store.query(collection, where):
            store.delete(collection, row["id"])
    store.delete("aduan", id)
