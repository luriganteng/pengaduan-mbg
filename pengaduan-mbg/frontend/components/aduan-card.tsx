import Link from "next/link";
import { Camera, MessageCircle } from "lucide-react";
import type { Aduan } from "@/lib/types";
import { KATEGORI } from "@/lib/constants";
import { waktuRelatif } from "@/lib/utils";
import { Avatar } from "./avatar";
import { StatusBadge, WARNA_STATUS } from "./status-badge";

export function AduanCard({ a, tampilBelumDitanggapi }: { a: Aduan; tampilBelumDitanggapi?: boolean }) {
  return (
    <Link href={`/aduan/${a.id}`} className="relative block overflow-hidden rounded-2xl border border-line bg-surface p-4 pl-5 transition-shadow hover:shadow-md">
      <span className={`absolute inset-y-0 left-0 w-1.5 ${WARNA_STATUS[a.status].strip}`} aria-hidden />
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={a.status} />
        <span className="rounded-full bg-bg px-2.5 py-1 text-xs font-semibold text-muted">{KATEGORI[a.kategori] ?? a.kategori}</span>
        {tampilBelumDitanggapi && a.belum_ditanggapi && (
          <span className="rounded-full bg-sambal px-2.5 py-1 text-xs font-bold text-white">Belum ditanggapi</span>
        )}
      </div>
      <p className="mt-2.5 line-clamp-2 text-[15px] leading-relaxed">{a.isi}</p>
      <p className="mt-2 text-[13px] text-muted">{a.sekolah.nama}, {a.sekolah.wilayah}</p>
      <div className="mt-3 flex items-center gap-2 text-[13px] text-muted">
        <Avatar nama={a.pelapor.nama} foto={a.pelapor.foto_profil} className="size-6 text-[10px]" />
        <span className="truncate font-medium text-ink">{a.pelapor.nama}</span>
        <span aria-hidden>·</span>
        <span className="shrink-0">{waktuRelatif(a.dibuat_pada)}</span>
        <span className="ml-auto flex shrink-0 items-center gap-3">
          {a.foto.length > 0 && <span className="flex items-center gap-1"><Camera className="size-3.5" aria-hidden />{a.foto.length}</span>}
          <span className="flex items-center gap-1"><MessageCircle className="size-3.5" aria-hidden />{a.jumlah_tanggapan}</span>
        </span>
      </div>
    </Link>
  );
}
