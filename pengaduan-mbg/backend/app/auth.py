import re

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from . import config
from .db import store

bearer = HTTPBearer(auto_error=False)


def uid_dari_email(email: str) -> str:
    return re.sub(r"[^a-z0-9]", "_", email.strip().lower())


def claims_dari_token(token: str) -> dict:
    if not config.USE_FIREBASE:
        # Mode lokal: token "dev:<uid>:<email>" (hanya aktif tanpa kredensial Firebase).
        if token.startswith("dev:"):
            _, uid, email = (token.split(":", 2) + ["", ""])[:3]
            if uid:
                return {"uid": uid, "email": email}
        raise HTTPException(401, "Sesi tidak valid, silakan masuk lagi.")
    from firebase_admin import auth as fb_auth

    try:
        c = fb_auth.verify_id_token(token)
    except Exception:
        raise HTTPException(401, "Sesi tidak valid, silakan masuk lagi.")
    return {"uid": c["uid"], "email": c.get("email", "")}


def get_claims(creds: HTTPAuthorizationCredentials | None = Depends(bearer)) -> dict:
    if not creds:
        raise HTTPException(401, "Silakan masuk dulu.")
    return claims_dari_token(creds.credentials)


def get_user_opsional(creds: HTTPAuthorizationCredentials | None = Depends(bearer)):
    if not creds:
        return None
    try:
        user = store.get("users", claims_dari_token(creds.credentials)["uid"])
        return _normalisasi_user_lama(user) if user else None
    except HTTPException:
        return None


def get_user(claims: dict = Depends(get_claims)) -> dict:
    user = store.get("users", claims["uid"])
    if not user:
        raise HTTPException(403, "Profil belum dibuat. Lengkapi pendaftaran dulu.")
    return _normalisasi_user_lama(user)


def _normalisasi_user_lama(user: dict) -> dict:
    peran_baru = config.normalisasi_peran(user.get("peran", ""))
    if peran_baru != user.get("peran"):
        user = {**user, "peran": peran_baru}
        store.update("users", user["id"], {"peran": peran_baru})
    return user


def require_sppg(user: dict = Depends(get_user)) -> dict:
    if user["peran"] != "sppg":
        raise HTTPException(403, "Halaman ini hanya untuk petugas SPPG.")
    return user


def require_peran(*peran: str):
    def dependency(user: dict = Depends(get_user)) -> dict:
        if user["peran"] not in peran:
            raise HTTPException(403, "Kamu tidak punya akses ke halaman ini.")
        return user
    return dependency
