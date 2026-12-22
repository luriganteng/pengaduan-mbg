import os
os.environ.pop("FIREBASE_CREDENTIALS", None)

from fastapi.testclient import TestClient
from app.main import app
from app.seed import seed_jika_kosong

PNG = (b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15\xc4\x89"
       b"\x00\x00\x00\rIDATx\x9cc\xf8\xff\xff?\x00\x05\xfe\x02\xfe\xa7\x9a\xa0\xa0\x00\x00\x00\x00IEND\xaeB`\x82")
c = TestClient(app)
seed_jika_kosong()


def masuk(email, **profil):
    t = c.post("/dev/masuk", json={"email": email}).json()["token"]
    h = {"Authorization": f"Bearer {t}"}
    if profil:
        assert c.post("/me", json=profil, headers=h).status_code == 201
    return h


def test_alur_lengkap():
    ani = masuk("ani@x.id", nama="Ani", peran="murid", sekolah_instansi_id="sd-pasirkaliki")
    budi = masuk("budi@x.id", nama="Budi", peran="orang_tua", sekolah_instansi_id="smp-coblong")
    sppg = masuk("sppg@x.id", nama="Bu Rina", peran="sppg", sekolah_instansi_id="sppg-cicendo")
    sppg_lain = masuk("lain@x.id", nama="Pak Joko", peran="sppg", sekolah_instansi_id="sppg-coblong")

    # validasi
    assert c.post("/aduan", data={"isi": " ", "kategori": "porsi", "sekolah_instansi_id": "sd-pasirkaliki"}, headers=ani).status_code == 422
    assert c.post("/aduan", data={"isi": "x", "kategori": "salah", "sekolah_instansi_id": "sd-pasirkaliki"}, headers=ani).status_code == 422
    assert c.post("/aduan", data={"isi": "x", "kategori": "porsi", "sekolah_instansi_id": "sd-pasirkaliki"}, headers=sppg).status_code == 403

    r = c.post("/aduan", data={"isi": "Porsi nasi terlalu sedikit", "kategori": "porsi", "sekolah_instansi_id": "sd-pasirkaliki"},
               files=[("foto", ("a.png", PNG, "image/png"))], headers=ani)
    assert r.status_code == 201, r.text
    a = r.json()
    assert a["status"] == "baru" and len(a["foto"]) == 1 and a["belum_ditanggapi"]

    # privasi: orang lain tidak melihat nama pelapor; pemilik & SPPG terkait melihat
    assert c.get(f"/aduan/{a['id']}", headers=budi).json()["pelapor"]["nama"] == "Murid"
    assert c.get(f"/aduan/{a['id']}", headers=ani).json()["pelapor"]["nama"] == "Ani"
    assert c.get(f"/aduan/{a['id']}", headers=sppg).json()["pelapor"]["nama"] == "Ani"

    # cari & saring + ringkasan mengikuti hasil
    assert c.get("/aduan", params={"q": "nasi"}).json()["ringkasan"]["total"] == 1
    assert c.get("/aduan", params={"q": "zzz"}).json()["items"] == []
    assert c.get("/aduan", params={"status": "selesai"}).json()["ringkasan"]["total"] == 0
    assert c.get("/aduan", params={"wilayah": "Kec. Coblong"}).json()["items"] == []

    # SPPG lain tidak boleh
    assert c.post(f"/aduan/{a['id']}/tanggapan", json={"isi": "hai"}, headers=sppg_lain).status_code == 403
    assert c.patch(f"/aduan/{a['id']}/status", json={"status": "diproses"}, headers=sppg_lain).status_code == 403
    assert c.patch(f"/aduan/{a['id']}/status", json={"status": "diproses"}, headers=ani).status_code == 403
    assert c.get("/sppg/aduan", headers=ani).status_code == 403
    assert c.get("/sppg/aduan", headers=sppg_lain).json()["items"] == []

    # panel SPPG
    p = c.get("/sppg/aduan", headers=sppg).json()
    assert len(p["items"]) == 1 and p["ringkasan"]["belum_ditanggapi"] == 1

    # balas + ubah status -> notifikasi ke pelapor
    assert c.post(f"/aduan/{a['id']}/tanggapan", json={"isi": " "}, headers=sppg).status_code == 422
    assert c.post(f"/aduan/{a['id']}/tanggapan", json={"isi": "Kami cek dapurnya."}, headers=sppg).status_code == 201
    assert c.patch(f"/aduan/{a['id']}/status", json={"status": "diproses"}, headers=sppg).status_code == 200
    d = c.get(f"/aduan/{a['id']}", headers=ani).json()
    assert d["status"] == "diproses" and d["tanggapan"][0]["tipe"] == "resmi" and not d["belum_ditanggapi"]
    assert d["riwayat_status"][0]["status_baru"] == "diproses"
    n = c.get("/notifikasi", headers=ani).json()
    assert n["belum_dibaca"] == 2
    assert c.get("/notifikasi", headers=budi).json()["items"] == []
    assert c.post(f"/notifikasi/{n['items'][0]['id']}/dibaca", headers=budi).status_code == 404
    c.post("/notifikasi/dibaca-semua", headers=ani)
    assert c.get("/notifikasi", headers=ani).json()["belum_dibaca"] == 0

    # preferensi: matikan notif status -> tidak terkirim
    c.patch("/me", json={"preferensi_notifikasi": {"perubahan_status": False}}, headers=ani)
    c.patch(f"/aduan/{a['id']}/status", json={"status": "selesai"}, headers=sppg)
    assert c.get("/notifikasi", headers=ani).json()["items"][0]["tipe"] != "perubahan_status" or c.get("/notifikasi", headers=ani).json()["belum_dibaca"] == 0

    # statistik & laporan
    s = c.get("/sppg/statistik", headers=sppg).json()
    assert s["total"] == 1 and s["per_status"]["selesai"] == 1
    assert "Porsi nasi" in c.get("/sppg/laporan.csv", headers=sppg).text

    # profil + hapus akun (aduan tetap ada)
    assert c.patch("/me", json={"nama": "Ani Baru"}, headers=ani).json()["nama"] == "Ani Baru"
    assert c.post("/me/foto", files={"foto": ("p.png", PNG, "image/png")}, headers=ani).json()["foto_profil"]
    assert c.delete("/me", headers=ani).status_code == 204
    assert c.get("/me", headers=ani).status_code == 404
    assert c.get(f"/aduan/{a['id']}").json()["pelapor"]["nama"] == "Akun dihapus"
