"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Profil } from "@/lib/types";
import { cn } from "@/lib/utils";
import { RequireAuth } from "@/components/require-auth";
import { Pesan } from "@/components/ui/field";

const JENIS = [
  { k: "tanggapan_baru", judul: "Tanggapan baru", info: "Kabar saat ada yang membalas aduanmu." },
  { k: "perubahan_status", judul: "Perubahan status", info: "Kabar saat aduanmu diproses atau selesai." },
] as const;

function Isi() {
  const { user, setUser } = useAuth();
  const [error, setError] = useState("");
  if (!user) return null;

  async function ubah(k: (typeof JENIS)[number]["k"]) {
    const sebelum = user!;
    const nilai = !sebelum.preferensi_notifikasi[k];
    setUser({ ...sebelum, preferensi_notifikasi: { ...sebelum.preferensi_notifikasi, [k]: nilai } }); // optimistis
    try { setUser(await api<Profil>("/me", { method: "PATCH", json: { preferensi_notifikasi: { [k]: nilai } } })); setError(""); }
    catch (e) { setUser(sebelum); setError((e as Error).message); }
  }

  return (
    <div className="space-y-4">
      <Link href="/notifikasi" className="inline-flex items-center gap-1 text-sm font-semibold text-muted"><ArrowLeft className="size-4" aria-hidden />Notifikasi</Link>
      <h1 className="text-[28px] font-semibold">Atur notifikasi</h1>
      {error && <Pesan>{error}</Pesan>}
      <ul className="space-y-2">
        {JENIS.map((j) => {
          const on = user.preferensi_notifikasi[j.k];
          return (
            <li key={j.k} className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-4">
              <span><span className="block font-semibold">{j.judul}</span><span className="text-sm text-muted">{j.info}</span></span>
              <button role="switch" aria-checked={on} aria-label={j.judul} onClick={() => ubah(j.k)}
                className={cn("relative h-8 w-14 shrink-0 rounded-full transition-colors", on ? "bg-daun" : "bg-line")}>
                <span className={cn("absolute top-1 size-6 rounded-full bg-white transition-all", on ? "left-7" : "left-1")} />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function Pengaturan() {
  return <RequireAuth kecuali="sppg"><Isi /></RequireAuth>;
}
