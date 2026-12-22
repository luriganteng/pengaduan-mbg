"use client";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2 } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { KATEGORI, MAX_ISI, SEKOLAH_ID } from "@/lib/constants";
import type { Aduan } from "@/lib/types";
import { NAMA_SEKOLAH } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { FotoUploader, type FotoItem } from "@/components/foto-uploader";
import { RequireAuth } from "@/components/require-auth";
import { Button, tombolClass } from "@/components/ui/button";
import { Field, Pesan, Select, Textarea } from "@/components/ui/field";

function Form() {
  const { user } = useAuth();
  const [isi, setIsi] = useState("");
  const [kategori, setKategori] = useState("");
  const [foto, setFoto] = useState<FotoItem[]>([]);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [proses, setProses] = useState(false);
  const [hasil, setHasil] = useState<Aduan | null>(null);

  async function kirim(e: FormEvent) {
    e.preventDefault();
    const x: Record<string, string> = {};
    if (!isi.trim()) x.isi = "Tulis dulu isi aduanmu.";
    if (!kategori) x.kategori = "Pilih jenis masalahnya.";
    setErrs(x);
    if (Object.keys(x).length) { setError(`Masih ada bagian yang belum lengkap: ${Object.values(x).length} bagian.`); return; }
    setProses(true); setError("");
    const fd = new FormData();
    fd.set("isi", isi.trim()); fd.set("kategori", kategori); fd.set("sekolah_instansi_id", user?.sekolah?.id ?? SEKOLAH_ID);
    foto.forEach((f) => fd.append("foto", f.file));
    try { setHasil(await api<Aduan>("/aduan", { form: fd })); }
    catch (err) { setError(`${(err as Error).message} Isi aduanmu masih tersimpan di sini, tinggal kirim ulang.`); }
    setProses(false);
  }

  if (hasil) {
    return (
      <div className="space-y-4 text-center">
        <CheckCircle2 className="mx-auto size-14 text-daun" aria-hidden />
        <h1 className="text-[28px] font-semibold">Aduanmu sudah diterima</h1>
        <p className="text-muted">Nomor aduan <b className="text-ink">MBG-{hasil.id.slice(0, 6).toUpperCase()}</b>. Petugas SPPG akan menindaklanjuti, dan kamu dapat kabar lewat notifikasi.</p>
        <div className="rounded-2xl border border-line bg-surface p-4 text-left">
          <p className="text-sm font-semibold">{KATEGORI[hasil.kategori]} · {hasil.sekolah.nama}</p>
          <p className="mt-1 line-clamp-3 text-[15px]">{hasil.isi}</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Link href={`/aduan/${hasil.id}`} className={tombolClass("primary")}>Lihat aduanku</Link>
          <Link href="/" className={tombolClass("outline")}>Ke beranda</Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={kirim} className="space-y-5" noValidate>
      <div>
        <h1 className="text-[28px] font-semibold">Tulis aduan</h1>
        <p className="mt-1 text-muted">Ceritakan apa yang terjadi dengan kata-katamu sendiri.</p>
      </div>
      <Field label="Apa yang mau kamu laporkan?" error={errs.isi} hint="Tulis kapan kejadiannya, apa yang kamu lihat, dan siapa yang terdampak.">
        <Textarea value={isi} maxLength={MAX_ISI} onChange={(e) => setIsi(e.target.value)} error={errs.isi} placeholder="Contoh: Tadi pagi nasinya sudah dingin dan lauknya sedikit…" />
        <span className="mt-1 block text-right text-xs text-muted">{isi.length}/{MAX_ISI}</span>
      </Field>
      <div>
        <span className="mb-1.5 block text-sm font-semibold">Foto bukti (boleh dikosongkan)</span>
        <FotoUploader foto={foto} onChange={setFoto} />
      </div>
      <fieldset>
        <legend className="mb-1.5 text-sm font-semibold">Jenis masalah</legend>
        <div className="flex flex-wrap gap-2">
          {Object.entries(KATEGORI).map(([k, v]) => (
            <label key={k} className={cn("cursor-pointer rounded-full border px-4 py-2.5 text-sm font-semibold", kategori === k ? "border-daun bg-daun text-white" : "border-line bg-surface")}>
              <input type="radio" name="kategori" className="sr-only" checked={kategori === k} onChange={() => setKategori(k)} />{v}
            </label>
          ))}
        </div>
        {errs.kategori && <p role="alert" className="mt-1 text-[13px] font-medium text-sambal-ink">{errs.kategori}</p>}
      </fieldset>
      <Field label="Sekolah"><p className="rounded-xl border border-line bg-bg px-3 py-2.5 text-sm">{NAMA_SEKOLAH}</p></Field>
      {error && <Pesan>{error}</Pesan>}
      <Button size="block" disabled={proses}>{proses ? "Mengirim…" : "Kirim aduan"}</Button>
    </form>
  );
}

export default function TulisAduan() {
  return <RequireAuth kecuali="sppg"><Form /></RequireAuth>;
}
