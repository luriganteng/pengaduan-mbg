"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { PenLine } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { NAMA_SEKOLAH } from "@/lib/constants";
import type { Aduan, Ringkasan } from "@/lib/types";
import { cn } from "@/lib/utils";
import { AduanCard } from "@/components/aduan-card";
import { RingkasanTray } from "@/components/ringkasan-tray";
import { Pesan } from "@/components/ui/field";
import { tombolClass } from "@/components/ui/button";

type RekapMenu = { menu_hari_ini: string; respon_pelapor: Record<string, number>; jumlah_respon: number; respon_saya?: string | null };

export default function Beranda() {
  const { user, siap } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<{ items: Aduan[]; ringkasan: Ringkasan } | null>(null);
  const [menu, setMenu] = useState<RekapMenu | null>(null);
  const [sudahRespon, setSudahRespon] = useState(false);
  const [pesanRespon, setPesanRespon] = useState("");
  const [error, setError] = useState("");
  const [memuat, setMemuat] = useState(true);

  useEffect(() => {
    if (!siap) return;
    if (user?.peran === "sppg") { router.replace("/sppg"); return; }
    if (user?.peran === "petugas_sekolah") { router.replace("/sekolah"); return; }
    if (!user) { setMemuat(false); return; }
    setMemuat(true);
    api<{ items: Aduan[]; ringkasan: Ringkasan }>("/aduan")
      .then((d) => { setData(d); setError(""); })
      .catch((e) => setError(e.message))
      .finally(() => setMemuat(false));
  }, [siap, user?.id, user?.peran, router]);

  useEffect(() => {
    if (!siap || user?.peran !== "pelapor") return;
    api<RekapMenu>("/sekolah/rekap").then((r) => { setMenu(r); setSudahRespon(!!r.respon_saya); }).catch(() => {});
  }, [siap, user?.peran]);

  async function kirimRespon(respon: string) {
    setPesanRespon("");
    try {
      const r = await api<RekapMenu>("/sekolah/respon", { method: "POST", json: { respon } });
      setMenu(r); setSudahRespon(true); setPesanRespon("Responmu tersimpan. Terima kasih!");
    } catch (e) { setPesanRespon((e as Error).message); }
  }

  return (
    <div className="space-y-5">
      <section>
        <h1 className="text-[28px] font-semibold leading-tight">Aduan MBG {NAMA_SEKOLAH}</h1>
        <p className="mt-1 text-muted">Catat masalah MBG dan pantau tindak lanjutnya.</p>
      </section>

      {!user && siap && (
        <div className="rounded-2xl bg-daun-soft p-4">
          <p className="font-semibold text-daun-ink">Punya keluhan atau masukan soal MBG?</p>
          <p className="mt-0.5 text-sm text-daun-ink/80">Masuk atau daftar untuk mengirim laporan dan memantau tindak lanjut.</p>
          <div className="mt-3 flex gap-2">
            <Link href="/daftar" className={tombolClass("primary", "sm")}>Daftar</Link>
            <Link href="/masuk" className={tombolClass("outline", "sm")}>Masuk</Link>
          </div>
        </div>
      )}

      {user && user.peran === "pelapor" && (
        <section className="space-y-3 rounded-2xl border border-line bg-surface p-4">
          <div>
            <h2 className="font-semibold">Menu MBG hari ini</h2>
            <p className="mt-1 text-sm text-muted">{menu?.menu_hari_ini || "Menu hari ini belum dicatat."}</p>
          </div>
          <div>
            <h3 className="text-sm font-semibold">Bagaimana menu hari ini?</h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {[["suka", "Suka"], ["biasa", "Biasa"], ["kurang_suka", "Kurang suka"]].map(([key, label]) => (
                <button key={key} disabled={sudahRespon || !menu?.menu_hari_ini} onClick={() => kirimRespon(key)} className={cn("rounded-full border px-4 py-2 text-sm font-semibold", "border-line bg-bg", (sudahRespon || !menu?.menu_hari_ini) && "opacity-60")}>{label}</button>
              ))}
            </div>
          </div>
          {pesanRespon && <p className="text-sm text-muted" role="status">{pesanRespon}</p>}
        </section>
      )}

      {user && <RingkasanTray r={data?.ringkasan ?? null} memuat={memuat} />}
      {error && <Pesan>{error}</Pesan>}
      {user && <section aria-live="polite" className="space-y-3">
        <h2 className="text-lg font-semibold">Laporan saya</h2>
        {data?.items.map((a) => <AduanCard key={a.id} a={a} />)}
        {data && data.items.length === 0 && (
          <div className="rounded-2xl border border-dashed border-line bg-surface px-5 py-10 text-center">
            <p className="font-display text-lg font-semibold">Belum ada laporan</p>
            <p className="mt-1 text-sm text-muted">Jika ada masalah dengan MBG, sampaikan melalui tombol Tulis aduan.</p>
          </div>
        )}
      </section>}

      {user && user.peran === "pelapor" && (
        <Link href="/aduan/baru" className={cn(tombolClass("primary"), "fixed bottom-20 right-4 z-10 h-12 rounded-full px-5 shadow-lg md:hidden")}>
          <PenLine className="size-4" aria-hidden />Tulis aduan
        </Link>
      )}
    </div>
  );
}
