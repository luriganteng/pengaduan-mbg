# Aduan MBG

Aplikasi web pengaduan Makan Bergizi Gratis untuk SMAN 28 Kab. Tangerang. Pengguna sistem adalah Pelapor, Petugas Sekolah, dan Petugas SPPG. Stack aplikasi saat ini:
**Next.js + Tailwind + shadcn-style UI** (`frontend/`), **FastAPI** (`backend/`), **Firebase** (Auth, Firestore, FCM), **Cloudinary** (foto), deploy **Netlify** + backend terpisah.

## Jalan lokal tanpa Firebase (cocok untuk demo tugas)
Tanpa kredensial, backend memakai data di memori, foto disimpan ke folder `backend/media/`, dan login memakai token dev. Cloudinary bersifat opsional untuk demo lokal; jika kredensial Cloudinary diisi, foto langsung disimpan di sana.

```bash
# terminal 1 (PowerShell Windows)
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload            # http://localhost:8000/docs

# terminal 2 (PowerShell Windows)
cd frontend
Copy-Item .env.example .env.local
npm install
npm run dev                              # http://localhost:3000
```
Daftar sebagai Pelapor untuk mengirim aduan; mode demo memakai kode `demo-sekolah` dan `demo-sppg` untuk membuat akun dengan akses terbatas. Pelapor hanya dapat melihat laporan miliknya sendiri. Petugas Sekolah mencatat menu dan melihat rekap, sedangkan Petugas SPPG menindaklanjuti aduan. Data demo hilang saat backend restart. Jalankan tes backend dengan `cd backend && pytest`.

## Pakai Firebase
1. Buat project Firebase, aktifkan **Authentication (Email/Password)** dan **Firestore**. Firebase Storage tidak dipakai untuk foto.
2. Frontend: isi `NEXT_PUBLIC_FIREBASE_*` di `frontend/.env.local` (atau env Netlify).
3. Buat akun Cloudinary, lalu ambil **Cloud name**, **API Key**, dan **API Secret** dari Dashboard. Isi ketiganya pada `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, dan `CLOUDINARY_API_SECRET` di `backend/.env`. Secret hanya disimpan di backend; jangan beri awalan `NEXT_PUBLIC_`.
4. Backend: isi `FIREBASE_CREDENTIALS` (path atau isi JSON service account) di `backend/.env`. `CLOUDINARY_FOLDER` opsional dan default-nya `pengaduan-mbg`. Foto laporan dan profil disimpan sebagai aset gambar Cloudinary; ID aset disimpan di Firestore untuk penghapusan.
5. Salin `backend/.env.example` menjadi `backend/.env`, isi nilainya, lalu jalankan backend dengan `uvicorn app.main:app --env-file .env --reload` dari folder `backend/`. Koleksi dan data sekolah/SPPG contoh dibuat otomatis saat startup pertama. Untuk deploy, masukkan variabel yang sama melalui pengaturan environment layanan.
6. Deploy `firestore.rules` (klien tidak boleh akses data langsung; semua lewat backend). `storage.rules` tidak diperlukan untuk unggahan foto aplikasi.
7. Atur `PETUGAS_SEKOLAH_INVITE_CODE` dan `SPPG_INVITE_CODE` untuk membatasi pendaftaran role dengan akses khusus. Di mode Firebase, akun role tersebut tidak dapat dibuat sebelum kodenya dikonfigurasi.

## Deploy
- **Frontend**: Netlify (`netlify.toml` sudah ada). Set `NEXT_PUBLIC_API_URL` ke URL backend.
- **Backend**: `backend/Dockerfile` siap untuk Cloud Run / Railway. Set `CORS_ORIGINS` ke domain Netlify, serta isi env Firebase dan Cloudinary pada konfigurasi layanan backend. Jika Firebase aktif tanpa konfigurasi Cloudinary, unggah foto mengembalikan error konfigurasi dan tidak memakai penyimpanan lokal.

## Peta fitur PRD -> kode
| Fitur | Halaman | Endpoint |
|---|---|---|
| Beranda, laporan milik pelapor, ringkasan | `/` | `GET /aduan`, `/aduan/ringkasan` |
| Tulis aduan + foto (dikompres di klien) | `/aduan/baru` | `POST /aduan` |
| Detail, ubah/batalkan laporan, status | `/aduan/[id]` | `GET/PATCH/DELETE /aduan/{id}`, `PATCH .../status` |
| Panel SPPG | `/sppg` | `GET /sppg/aduan` |
| Menu MBG dan rekap respon pelapor | `/sekolah` | `GET /sekolah/rekap`, `POST /sekolah/menu`, `POST /sekolah/respon` |
| Daftar/masuk/peran | `/daftar`, `/masuk` | `POST/GET /me` (login via Firebase Auth di klien) |
| Notifikasi + preferensi | `/notifikasi`, `/notifikasi/pengaturan` | `GET /notifikasi`, `PATCH /me` |
| Profil, info sekolah, hapus akun | `/profil` | `PATCH/DELETE /me`, `POST/DELETE /me/foto` |
| Statistik & laporan | `/sppg/statistik` | `GET /sppg/statistik`, `/sppg/laporan.csv` |

## Catatan
- Identitas pelapor (nama/foto) hanya tampil ke pemilik laporan; Petugas SPPG melihat laporan tanpa identitas.
- Sistem hanya melayani satu sekolah dan tidak menyediakan pencarian atau penyaringan laporan.
- Notifikasi push FCM: backend sudah mengirim bila pengguna punya `fcm_token` (`PATCH /me`), tapi pendaftaran token di klien (service worker) belum dibuat. Notifikasi dalam aplikasi sudah jalan (polling 30 dtk).
- Nilai `tipe` tanggapan dari SPPG memakai `resmi` (di PRD tertulis `asli`).
