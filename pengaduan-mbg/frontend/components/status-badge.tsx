import { STATUS_LABEL } from "@/lib/constants";
import { cn } from "@/lib/utils";

export const WARNA_STATUS: Record<string, { strip: string; badge: string; dot: string }> = {
  diterima: { strip: "bg-sambal", badge: "bg-sambal-soft text-sambal-ink", dot: "bg-sambal" },
  baru: { strip: "bg-sambal", badge: "bg-sambal-soft text-sambal-ink", dot: "bg-sambal" },
  diproses: { strip: "bg-kunyit", badge: "bg-kunyit-soft text-kunyit-ink", dot: "bg-kunyit" },
  selesai: { strip: "bg-daun", badge: "bg-daun-soft text-daun-ink", dot: "bg-daun" },
  ditolak: { strip: "bg-slate-500", badge: "bg-slate-100 text-slate-700", dot: "bg-slate-500" },
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const w = WARNA_STATUS[status];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold", w.badge, className)}>
      <span className={cn("size-2 rounded-full", w.dot)} aria-hidden />
      {STATUS_LABEL[status]}
    </span>
  );
}
