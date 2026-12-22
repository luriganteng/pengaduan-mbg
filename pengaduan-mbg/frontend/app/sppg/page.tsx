"use client";
import { useCallback, useEffect, useState } from "react";
import { CheckCheck, MessageSquareReply, PlayCircle } from "lucide-react";
import { api } from "@/lib/api";
import type { Aduan, Ringkasan } from "@/lib/types";
import { AduanCard } from "@/components/aduan-card";
import { RequireAuth } from "@/components/require-auth";
import { RingkasanTray } from "@/components/ringkasan-tray";
import { Button } from "@/components/ui/button";
import { Pesan, Textarea } from "@/components/ui/field";

function Baris({ a, sesudah }: { a: Aduan; sesudah: () => void }) {
  const [buka, setBuka] = useState(false);
  const [isi, setIsi] = useState("");
  const [info, setInfo] = useState<{ ok: boolean; t: string } | null>(null);
  const [proses, setProses] = useState(false);

  async function jalankan(fn: () => Promise<unknown>, sukses: string) {
    setProses(true); setInfo(null);
    try { await fn(); setInfo({ ok: true, t: sukses }); setIsi(""); setBuka(false); sesudah(); }
    catch (e) { setInfo({ ok: false, t: (e as Error).message }); }
    setProses(false);
  }
  const balas = () => isi.trim() ? jalankan(() => api(`/aduan/${a.id}/tanggapan`, { json: { isi: isi.trim() } }), "Balasan terkirim.") : setInfo({ ok: false, t: "Tulis dulu balasannya." });
  const status = (s: "diterima" | "diproses" | "selesai" | "ditolak") => {
    if (!window.confirm(`Ubah status laporan menjadi ${s}?`)) return;
    return jalankan(() => api(`/aduan/${a.id}/status`, { method: "PATCH", json: { status: s } }), `Status diubah ke ${s}.`);
  };

  return (
    <li className="space-y-2">
      <AduanCard a={a} tampilBelumDitanggapi />
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="soft" onClick={() => setBuka((v) => !v)}><MessageSquareReply className="size-4" aria-hidden />Balas</Button>
        {a.status !== "diproses" && <Button size="sm" variant="outline" disabled={proses} onClick={() => status("diproses")}><PlayCircle className="size-4" aria-hidden />Proses</Button>}
        {a.status !== "selesai" && <Button size="sm" variant="outline" disabled={proses} onClick={() => status("selesai")}><CheckCheck className="size-4" aria-hidden />Selesai</Button>}
        {a.status !== "ditolak" && <Button size="sm" variant="outline" disabled={proses} onClick={() => status("ditolak")}>Tolak</Button>}
      </div>
      {buka && (
        <div className="space-y-2">
          <Textarea aria-label="Balasan" className="min-h-20" value={isi} onChange={(e) => setIsi(e.target.value)} placeholder="Tulis balasan untuk pelapor…" />
          <Button size="sm" disabled={proses} onClick={balas}>{proses ? "Mengirim…" : "Kirim balasan"}</Button>
        </div>
      )}
      {info && <Pesan tone={info.ok ? "ok" : "error"}>{info.t}</Pesan>}
    </li>
  );
}

function Panel() {
  const [d, setD] = useState<{ items: Aduan[]; ringkasan: Ringkasan } | null>(null);
  const [error, setError] = useState("");

  const muat = useCallback(() => {
    return api<{ items: Aduan[]; ringkasan: Ringkasan }>("/sppg/aduan").then((x) => { setD(x); setError(""); }).catch((e) => setError(e.message));
  }, []);
  useEffect(() => { muat(); }, [muat]);

  return (
    <div className="space-y-5">
      <h1 className="text-[28px] font-semibold">Panel SPPG</h1>
      <RingkasanTray r={d?.ringkasan ?? null} />
      {!!d?.ringkasan.belum_ditanggapi && <p className="rounded-xl bg-sambal-soft px-4 py-2.5 text-sm font-semibold text-sambal-ink">{d.ringkasan.belum_ditanggapi} aduan belum ditanggapi</p>}
      {error && <Pesan>{error}</Pesan>}
      <ul className="space-y-5">{d?.items.map((a) => <Baris key={a.id} a={a} sesudah={muat} />)}</ul>
      {d && d.items.length === 0 && <p className="rounded-2xl border border-dashed border-line bg-surface px-5 py-10 text-center text-muted">Tidak ada aduan di daftar ini.</p>}
    </div>
  );
}

export default function HalamanPanel() {
  return <RequireAuth hanya="sppg"><Panel /></RequireAuth>;
}
