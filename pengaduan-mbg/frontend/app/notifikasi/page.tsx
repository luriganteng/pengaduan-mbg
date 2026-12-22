"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Bell, MessageCircle, RefreshCw, Settings } from "lucide-react";
import { api } from "@/lib/api";
import type { Notif } from "@/lib/types";
import { cn, waktuRelatif } from "@/lib/utils";
import { RequireAuth } from "@/components/require-auth";
import { Pesan } from "@/components/ui/field";

function Daftar() {
  const router = useRouter();
  const [d, setD] = useState<{ items: Notif[]; belum_dibaca: number } | null>(null);
  const [error, setError] = useState("");
  const muat = () => api<{ items: Notif[]; belum_dibaca: number }>("/notifikasi").then(setD).catch((e) => setError(e.message));
  useEffect(() => { muat(); }, []);

  async function buka(n: Notif) {
    if (!n.dibaca) api(`/notifikasi/${n.id}/dibaca`, { method: "POST" }).catch(() => {});
    router.push(`/aduan/${n.aduan_id}${n.tipe === "tanggapan_baru" ? "#diskusi" : ""}`);
  }
  async function semua() { await api("/notifikasi/dibaca-semua", { method: "POST" }); muat(); }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-[28px] font-semibold">Notifikasi</h1>
        <Link href="/notifikasi/pengaturan" aria-label="Atur notifikasi" className="grid size-11 place-items-center rounded-full text-muted hover:bg-daun-soft"><Settings className="size-5" aria-hidden /></Link>
      </div>
      {error && <Pesan>{error}</Pesan>}
      {!!d?.belum_dibaca && <button onClick={semua} className="text-sm font-semibold text-daun-ink underline underline-offset-2">Tandai semua sudah dibaca ({d.belum_dibaca})</button>}
      <ul className="space-y-2">
        {d?.items.map((n) => (
          <li key={n.id}>
            <button onClick={() => buka(n)} className={cn("flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left", n.dibaca ? "border-line bg-surface" : "border-daun/40 bg-daun-soft")}>
              <span className={cn("mt-0.5 grid size-9 shrink-0 place-items-center rounded-full", n.dibaca ? "bg-bg text-muted" : "bg-daun text-white")}>
                {n.tipe === "tanggapan_baru" ? <MessageCircle className="size-4" aria-hidden /> : <RefreshCw className="size-4" aria-hidden />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] leading-snug">{n.pesan}</span>
                <span className="mt-1 block text-xs text-muted">{waktuRelatif(n.dibuat_pada)}{!n.dibaca && " · belum dibaca"}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {d && d.items.length === 0 && (
        <div className="rounded-2xl border border-dashed border-line bg-surface px-5 py-10 text-center text-muted">
          <Bell className="mx-auto mb-2 size-6" aria-hidden />Belum ada notifikasi. Kabar tanggapan dan perubahan status aduanmu muncul di sini.
        </div>
      )}
    </div>
  );
}

export default function Notifikasi() {
  return <RequireAuth kecuali="sppg"><Daftar /></RequireAuth>;
}
