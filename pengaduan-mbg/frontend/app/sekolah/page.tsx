"use client";
import { useEffect, useState, type FormEvent } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { NAMA_SEKOLAH } from "@/lib/constants";
import type { Ringkasan } from "@/lib/types";
import { RequireAuth } from "@/components/require-auth";
import { RingkasanTray } from "@/components/ringkasan-tray";
import { Button } from "@/components/ui/button";
import { Field, Input, Pesan } from "@/components/ui/field";

type Rekap = { tanggal: string; menu_hari_ini: string; respon_pelapor: Record<string, number>; jumlah_respon: number; ringkasan: Ringkasan };

function Isi() {
  const { user } = useAuth();
  const [data, setData] = useState<Rekap | null>(null);
  const [menu, setMenu] = useState("");
  const [pesan, setPesan] = useState<{ ok: boolean; teks: string } | null>(null);

  async function muat() {
    const r = await api<Rekap>("/sekolah/rekap");
    setData(r); setMenu(r.menu_hari_ini);
  }
  useEffect(() => { muat().catch((e) => setPesan({ ok: false, teks: e.message })); }, []);

  async function simpan(e: FormEvent) {
    e.preventDefault(); setPesan(null);
    if (data?.menu_hari_ini && menu.trim() !== data.menu_hari_ini && !window.confirm("Perbarui menu MBG hari ini?")) return;
    try { await api("/sekolah/menu", { method: "POST", json: { menu } }); await muat(); setPesan({ ok: true, teks: "Menu hari ini tersimpan." }); }
    catch (e) { setPesan({ ok: false, teks: (e as Error).message }); }
  }

  return (
    <div className="space-y-5">
      <header><h1 className="text-[28px] font-semibold">Rekap MBG</h1><p className="mt-1 text-muted">{NAMA_SEKOLAH} · {data?.tanggal ?? "Hari ini"}</p></header>
      {data && <>
        <section className="rounded-2xl border border-line bg-surface p-4">
          <h2 className="font-semibold">Menu MBG hari ini</h2>
          <p className="mt-1 text-sm text-muted">{data.menu_hari_ini || "Menu belum dicatat."}</p>
        </section>
        {user?.peran === "petugas_sekolah" && <form onSubmit={simpan} className="space-y-3 rounded-2xl border border-line bg-surface p-4">
          <Field label="Catat atau perbarui menu" hint="Tuliskan menu MBG yang dibagikan hari ini."><Input value={menu} onChange={(e) => setMenu(e.target.value)} maxLength={500} /></Field>
          <Button disabled={menu.trim().length < 2}>Simpan menu</Button>
        </form>}
        <section className="space-y-2 rounded-2xl border border-line bg-surface p-4">
      <h2 className="font-semibold">Respon pelapor hari ini</h2>
          <p className="text-sm text-muted">Total respon: {data.jumlah_respon}</p>
          <dl className="grid grid-cols-3 gap-2 text-center">
      {[["suka", "Suka"], ["biasa", "Biasa"], ["kurang_suka", "Kurang suka"]].map(([key, label]) => <div key={key} className="rounded-xl bg-bg p-3"><dd className="font-display text-2xl font-semibold">{data.respon_pelapor[key] ?? 0}</dd><dt className="text-xs text-muted">{label}</dt></div>)}
          </dl>
        </section>
        <section><h2 className="mb-2 text-lg font-semibold">Jumlah laporan per status</h2><RingkasanTray r={data.ringkasan} /></section>
      </>}
      {pesan && <Pesan tone={pesan.ok ? "ok" : "error"}>{pesan.teks}</Pesan>}
    </div>
  );
}

export default function HalamanSekolah() {
  return <RequireAuth hanya="petugas_sekolah"><Isi /></RequireAuth>;
}
