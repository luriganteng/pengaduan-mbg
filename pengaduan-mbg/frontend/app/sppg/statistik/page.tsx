"use client";
import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { api } from "@/lib/api";
import { STATUS, STATUS_LABEL } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { RequireAuth } from "@/components/require-auth";
import { WARNA_STATUS } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Pesan } from "@/components/ui/field";

type Stat = {
  hari: number; total: number; per_status: Record<string, number>;
  per_kategori: { kategori: string; label: string; jumlah: number }[];
  per_hari: { tanggal: string; jumlah: number }[];
};
type RekapMBG = { tanggal: string; menu_hari_ini: string; respon_pelapor: Record<string, number>; jumlah_respon: number };

function Isi() {
  const [hari, setHari] = useState(30);
  const [s, setS] = useState<Stat | null>(null);
  const [rekap, setRekap] = useState<RekapMBG | null>(null);
  const [error, setError] = useState("");

  useEffect(() => { api<Stat>(`/sppg/statistik?hari=${hari}`).then((d) => { setS(d); setError(""); }).catch((e) => setError(e.message)); }, [hari]);
  useEffect(() => { api<RekapMBG>("/sekolah/rekap").then(setRekap).catch((e) => setError(e.message)); }, []);

  async function unduh() {
    try {
      const b = await api<Blob>(`/sppg/laporan.csv?hari=${hari}`, { blob: true });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(b); a.download = `laporan-aduan-mbg-${hari}-hari.csv`; a.click();
      URL.revokeObjectURL(a.href);
    } catch (e) { setError((e as Error).message); }
  }

  const maksK = Math.max(1, ...(s?.per_kategori.map((k) => k.jumlah) ?? [1]));
  const maksH = Math.max(1, ...(s?.per_hari.map((k) => k.jumlah) ?? [1]));

  return (
    <div className="space-y-6">
      <h1 className="text-[28px] font-semibold">Statistik & laporan</h1>
      <div className="flex gap-2" role="group" aria-label="Periode">
        {[7, 30, 90].map((h) => (
          <button key={h} aria-pressed={hari === h} onClick={() => setHari(h)}
            className={cn("min-h-10 rounded-full border px-4 text-sm font-semibold", hari === h ? "border-daun bg-daun text-white" : "border-line bg-surface")}>{h} hari</button>
        ))}
      </div>
      {error && <Pesan>{error}</Pesan>}
      {rekap && <section className="space-y-3 rounded-2xl border border-line bg-surface p-4">
      <h2 className="font-semibold">Menu MBG dan respon pelapor · {rekap.tanggal}</h2>
        <p className="text-sm text-muted">{rekap.menu_hari_ini || "Menu hari ini belum dicatat."}</p>
        <div className="grid grid-cols-3 gap-2 text-center text-sm">
      {[ ["suka", "Suka"], ["biasa", "Biasa"], ["kurang_suka", "Kurang suka"] ].map(([key, label]) => <div key={key} className="rounded-xl bg-bg p-3"><b className="block text-xl">{rekap.respon_pelapor[key] ?? 0}</b>{label}</div>)}
        </div>
      </section>}
      {s && (
        <>
          <section className="rounded-2xl border border-line bg-surface p-4">
            <p className="text-sm text-muted">Aduan masuk dalam {s.hari} hari</p>
            <p className="font-display text-4xl font-semibold">{s.total}</p>
            <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-bg">
              {STATUS.map((k) => s.total > 0 && <div key={k} className={WARNA_STATUS[k].strip} style={{ width: `${(s.per_status[k] / s.total) * 100}%` }} title={`${STATUS_LABEL[k]}: ${s.per_status[k]}`} />)}
            </div>
            <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
              {STATUS.map((k) => <li key={k} className="flex items-center gap-1.5"><span className={cn("size-2.5 rounded-full", WARNA_STATUS[k].dot)} />{STATUS_LABEL[k]} {s.per_status[k]}</li>)}
            </ul>
          </section>

          <section>
            <h2 className="mb-2 text-lg font-semibold">Masalah yang paling sering dilaporkan</h2>
            <ul className="space-y-2">
              {[...s.per_kategori].sort((a, b) => b.jumlah - a.jumlah).map((k) => (
                <li key={k.kategori}>
                  <div className="flex justify-between text-sm"><span>{k.label}</span><b>{k.jumlah}</b></div>
                  <div className="mt-1 h-2.5 rounded-full bg-bg"><div className="h-full rounded-full bg-daun" style={{ width: `${(k.jumlah / maksK) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="mb-2 text-lg font-semibold">Aduan per hari{s.hari > 30 ? " (30 hari terakhir)" : ""}</h2>
            <div className="flex h-28 items-end gap-[3px] rounded-2xl border border-line bg-surface p-3" role="img" aria-label="Grafik batang jumlah aduan per hari">
              {s.per_hari.map((d) => <div key={d.tanggal} className="flex-1 rounded-t bg-daun" title={`${d.tanggal}: ${d.jumlah}`} style={{ height: `${Math.max(d.jumlah ? 8 : 2, (d.jumlah / maksH) * 100)}%`, opacity: d.jumlah ? 1 : 0.25 }} />)}
            </div>
          </section>

          <Button variant="outline" size="block" onClick={unduh}><Download className="size-4" aria-hidden />Unduh laporan (CSV)</Button>
        </>
      )}
    </div>
  );
}

export default function Statistik() {
  return <RequireAuth hanya="sppg"><Isi /></RequireAuth>;
}
