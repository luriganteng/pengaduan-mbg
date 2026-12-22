import { cn } from "@/lib/utils";

export function Avatar({ nama, foto, className }: { nama: string; foto?: string | null; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  if (foto) return <img src={foto} alt="" className={cn("size-8 rounded-full object-cover", className)} />;
  return (
    <span aria-hidden className={cn("grid size-8 shrink-0 place-items-center rounded-full bg-daun-soft text-xs font-bold text-daun-ink", className)}>
      {nama.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}
