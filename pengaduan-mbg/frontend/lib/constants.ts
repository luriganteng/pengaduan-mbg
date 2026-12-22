export const KATEGORI: Record<string, string> = {
  porsi: "Porsi",
  kualitas: "Kualitas makanan",
  kebersihan: "Kebersihan",
  keterlambatan: "Keterlambatan",
  lainnya: "Lainnya",
};
export const STATUS = ["diterima", "diproses", "selesai", "ditolak"] as const;
export const STATUS_LABEL: Record<string, string> = { diterima: "Diterima", baru: "Diterima", diproses: "Diproses", selesai: "Selesai", ditolak: "Ditolak" };
export const PERAN: Record<string, { label: string; info: string }> = {
  pelapor: { label: "Pelapor", info: "Kamu bisa menyampaikan masalah MBG dan memantau tindak lanjutnya." },
  petugas_sekolah: { label: "Petugas Sekolah", info: "Kamu membantu sekolah melihat rekap MBG dan pengaduan." },
  sppg: { label: "Petugas SPPG", info: "Kamu dari dapur/unit SPPG yang menyiapkan MBG." },
};
export const SEKOLAH_ID = "sman-28-kab-tangerang";
export const NAMA_SEKOLAH = "SMAN 28 Kab. Tangerang";
export const MAX_ISI = 1000;
export const MAX_FOTO = 3;
