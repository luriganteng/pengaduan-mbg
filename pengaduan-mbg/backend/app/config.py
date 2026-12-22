import os

FIREBASE_CREDENTIALS = os.getenv("FIREBASE_CREDENTIALS", "").strip()
USE_FIREBASE = bool(FIREBASE_CREDENTIALS)
CLOUDINARY_CLOUD_NAME = os.getenv("CLOUDINARY_CLOUD_NAME", "").strip()
CLOUDINARY_API_KEY = os.getenv("CLOUDINARY_API_KEY", "").strip()
CLOUDINARY_API_SECRET = os.getenv("CLOUDINARY_API_SECRET", "").strip()
CLOUDINARY_FOLDER = os.getenv("CLOUDINARY_FOLDER", "pengaduan-mbg").strip().strip("/") or "pengaduan-mbg"
USE_CLOUDINARY = bool(CLOUDINARY_CLOUD_NAME and CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET)

CORS_ORIGINS = [o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",") if o.strip()]
PUBLIC_BASE_URL = os.getenv("PUBLIC_BASE_URL", "http://localhost:8000").rstrip("/")
MEDIA_DIR = os.getenv("MEDIA_DIR", "./media")
SPPG_INVITE_CODE = os.getenv("SPPG_INVITE_CODE", "").strip() or ("demo-sppg" if not USE_FIREBASE else "")
PETUGAS_SEKOLAH_INVITE_CODE = os.getenv("PETUGAS_SEKOLAH_INVITE_CODE", "").strip() or ("demo-sekolah" if not USE_FIREBASE else "")

MAX_ISI = 1000
MAX_FOTO = 3
MAX_FOTO_BYTES = 3 * 1024 * 1024

KATEGORI = {
    "porsi": "Porsi",
    "kualitas": "Kualitas makanan",
    "kebersihan": "Kebersihan",
    "keterlambatan": "Keterlambatan",
    "lainnya": "Lainnya",
}
PERAN = {"pelapor": "Pelapor", "petugas_sekolah": "Petugas Sekolah", "sppg": "Petugas SPPG"}


def normalisasi_peran(peran: str) -> str:
    """Akun dengan role lama murid/guru tetap berfungsi sebagai pelapor."""
    return "pelapor" if peran in {"murid", "guru"} else peran
SEKOLAH_ID = "sman-28-kab-tangerang"
SEKOLAH_SPPG_ID = "sppg-sman-28-tangerang"
NAMA_SEKOLAH = "SMAN 28 Kab. Tangerang"
STATUS = ["diterima", "diproses", "selesai", "ditolak"]
