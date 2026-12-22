export type Peran = "pelapor" | "petugas_sekolah" | "sppg";
export type Status = "diterima" | "diproses" | "selesai" | "ditolak";
export type Sekolah = { id: string; nama: string; tipe: "sekolah" | "sppg"; wilayah: string; sppg_id: string | null };
export type Profil = {
  id: string; nama: string; email: string; kontak: string; peran: Peran; foto_profil: string | null;
  preferensi_notifikasi: { tanggapan_baru: boolean; perubahan_status: boolean };
  sekolah: { id: string; nama: string; wilayah: string; tipe: string } | null;
};
export type Identitas = { nama: string; foto_profil: string | null; peran: Peran | null };
export type Aduan = {
  id: string; isi: string; kategori: string; status: Status; foto: string[];
  sekolah: { id: string; nama: string; wilayah: string }; sppg_id: string;
  dibuat_pada: string; diperbarui_pada: string; jumlah_tanggapan: number; belum_ditanggapi: boolean;
  pelapor: Identitas; milik_saya: boolean;
};
export type Tanggapan = { id: string; isi: string; tipe: "resmi" | "diskusi"; dibuat_pada: string; penulis: Identitas };
export type AduanDetail = Aduan & {
  tanggapan: Tanggapan[];
  riwayat_status: { status_lama: string; status_baru: string; diubah_pada: string; diubah_oleh: string }[];
  bisa_ubah_status: boolean;
};
export type Ringkasan = { diterima: number; baru?: number; diproses: number; selesai: number; ditolak: number; total: number; belum_ditanggapi?: number };
export type Notif = { id: string; aduan_id: string; tipe: "tanggapan_baru" | "perubahan_status"; pesan: string; dibaca: boolean; dibuat_pada: string };
