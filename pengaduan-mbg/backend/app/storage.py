import hashlib
import os
import time
import uuid
from dataclasses import dataclass
from urllib.parse import unquote, urlparse

import httpx
from fastapi import HTTPException, UploadFile

from . import config

TIPE_OK = {"image/jpeg": "jpg", "image/png": "png", "image/webp": "webp"}


@dataclass(frozen=True)
class BerkasTersimpan:
    url: str
    public_id: str | None = None


async def baca_gambar(f: UploadFile) -> tuple[bytes, str]:
    if f.content_type not in TIPE_OK:
        raise HTTPException(400, "Foto harus berformat JPG, PNG, atau WebP.")
    data = await f.read()
    if len(data) > config.MAX_FOTO_BYTES:
        raise HTTPException(400, "Foto terlalu besar (maksimal 3 MB). Coba pilih foto lain.")
    return data, TIPE_OK[f.content_type]


def _tanda_tangan(params: dict[str, str]) -> str:
    pesan = "&".join(f"{key}={params[key]}" for key in sorted(params))
    return hashlib.sha1(f"{pesan}{config.CLOUDINARY_API_SECRET}".encode()).hexdigest()


async def simpan(folder: str, data: bytes, ext: str) -> BerkasTersimpan:
    """Simpan berkas dan kembalikan URL serta ID aset jika memakai Cloudinary."""
    if config.USE_CLOUDINARY:
        timestamp = str(int(time.time()))
        public_id = f"{config.CLOUDINARY_FOLDER}/{folder}/{uuid.uuid4().hex}"
        params = {"public_id": public_id, "timestamp": timestamp}
        form = {
            "api_key": config.CLOUDINARY_API_KEY,
            **params,
            "signature": _tanda_tangan(params),
        }
        endpoint = f"https://api.cloudinary.com/v1_1/{config.CLOUDINARY_CLOUD_NAME}/image/upload"
        try:
            async with httpx.AsyncClient(timeout=30) as client:
                response = await client.post(
                    endpoint,
                    data=form,
                    files={"file": (f"foto.{ext}", data, f"image/{'jpeg' if ext == 'jpg' else ext}")},
                )
            response.raise_for_status()
            result = response.json()
        except (httpx.HTTPError, ValueError) as exc:
            raise HTTPException(502, "Foto gagal diunggah ke Cloudinary. Coba lagi.") from exc
        return BerkasTersimpan(url=result["secure_url"], public_id=result["public_id"])

    if config.USE_FIREBASE:
        raise HTTPException(503, "Cloudinary belum dikonfigurasi untuk penyimpanan foto.")

    path = f"{folder}/{uuid.uuid4().hex}.{ext}"
    full = os.path.join(config.MEDIA_DIR, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, "wb") as fh:
        fh.write(data)
    return BerkasTersimpan(url=f"{config.PUBLIC_BASE_URL}/media/{path}")


def hapus(url: str, public_id: str | None = None) -> None:
    """Hapus aset Cloudinary atau berkas lokal yang sebelumnya disimpan."""
    if public_id and config.USE_CLOUDINARY:
        timestamp = str(int(time.time()))
        params = {"invalidate": "true", "public_id": public_id, "timestamp": timestamp}
        form = {
            "api_key": config.CLOUDINARY_API_KEY,
            **params,
            "signature": _tanda_tangan(params),
        }
        endpoint = f"https://api.cloudinary.com/v1_1/{config.CLOUDINARY_CLOUD_NAME}/image/destroy"
        response = httpx.post(endpoint, data=form, timeout=20)
        response.raise_for_status()
        return

    parsed = urlparse(url)
    marker = "/media/"
    if marker not in parsed.path:
        return
    relative = unquote(parsed.path.split(marker, 1)[1]).replace("/", os.sep)
    root = os.path.abspath(config.MEDIA_DIR)
    target = os.path.abspath(os.path.join(root, relative))
    if os.path.commonpath((root, target)) == root and os.path.isfile(target):
        os.remove(target)
