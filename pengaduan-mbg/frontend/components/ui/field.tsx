import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const dasar = "w-full rounded-xl border bg-surface px-3.5 text-[15px] placeholder:text-muted/70";
const batas = (e?: string) => (e ? "border-sambal" : "border-line");

export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-[13px] text-muted">{hint}</span>}
      {error && <span role="alert" className="mt-1 block text-[13px] font-medium text-sambal-ink">{error}</span>}
    </label>
  );
}
export function Input({ error, className, ...p }: InputHTMLAttributes<HTMLInputElement> & { error?: string }) {
  return <input aria-invalid={!!error} className={cn(dasar, "min-h-11", batas(error), className)} {...p} />;
}
export function Textarea({ error, className, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement> & { error?: string }) {
  return <textarea aria-invalid={!!error} className={cn(dasar, "min-h-28 py-3", batas(error), className)} {...p} />;
}
export function Select({ error, className, ...p }: SelectHTMLAttributes<HTMLSelectElement> & { error?: string }) {
  return <select aria-invalid={!!error} className={cn(dasar, "min-h-11", batas(error), className)} {...p} />;
}
export const Pesan = ({ children, tone = "error" }: { children: ReactNode; tone?: "error" | "ok" }) => (
  <p role={tone === "error" ? "alert" : "status"} className={cn("rounded-xl px-3.5 py-2.5 text-sm font-medium", tone === "error" ? "bg-sambal-soft text-sambal-ink" : "bg-daun-soft text-daun-ink")}>{children}</p>
);
