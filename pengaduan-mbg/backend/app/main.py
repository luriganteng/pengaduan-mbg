import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from . import config
from .routers import aduan, akun, notifikasi, sppg, sekolah
from .seed import seed_jika_kosong

@asynccontextmanager
async def lifespan(_):
    seed_jika_kosong()
    yield


app = FastAPI(title="API Pengaduan MBG", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=config.CORS_ORIGINS, allow_methods=["*"], allow_headers=["*"])

for r in (akun.router, aduan.router, notifikasi.router, sppg.router, sekolah.router):
    app.include_router(r)

if not config.USE_FIREBASE:  # foto disajikan lokal hanya di mode lokal
    os.makedirs(config.MEDIA_DIR, exist_ok=True)
    app.mount("/media", StaticFiles(directory=config.MEDIA_DIR), name="media")


@app.get("/")
def sehat():
    return {"ok": True, "mode": "firebase" if config.USE_FIREBASE else "lokal"}
