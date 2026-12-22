import type { Ringkasan } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Ringkasan status dibuat seperti nampan makan: tiga sekat, satu per status. */
export function RingkasanTray({ r, memuat }: { r: Ringkasan | null; memuat?: boolean }) {
  const sekat = [
    { k: "diterima", label: "Diterima", n: r?.diterima ?? r?.baru, warna: "bg-sambal-soft text-sambal-ink" },
    { k: "diproses", label: "Diproses", n: r?.diproses, warna: "bg-kunyit-soft text-kunyit-ink" },
    { k: "selesai", label: "Selesai", n: r?.selesai, warna: "bg-daun-soft text-daun-ink" },
    { k: "ditolak", label: "Ditolak", n: r?.ditolak, warna: "bg-slate-100 text-slate-700" },
  ];
  return (
    <div className="rounded-[28px] border-2 border-line bg-surface p-2" aria-label="Ringkasan status aduan">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {sekat.map((s) => (
            <div key={s.k} className={cn("rounded-xl px-3 py-3", s.warna)}>
            <div className={cn("font-display text-3xl font-semibold leading-none", memuat && "opacity-40")}>{s.n ?? "–"}</div>
            <div className="mt-1.5 text-[13px] font-semibold">{s.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
