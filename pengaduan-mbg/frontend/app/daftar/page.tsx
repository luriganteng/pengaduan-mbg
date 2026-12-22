"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { NAMA_SEKOLAH, PERAN, SEKOLAH_ID } from "@/lib/constants";
import { firebaseAktif } from "@/lib/firebase";
import type { Peran, Sekolah } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Field, Input, Pesan, Select } from "@/components/ui/field";

export default function Daftar() {
  const { user, daftar } = useAuth();
  const router = useRouter();
  const [peran, setPeran] = useState<Peran>("pelapor");
  const [f, setF] = useState({ nama: "", kontak: "", email: "", password: "", sekolah_instansi_id: "", kode_undangan: "" });
  const [sekolah, setSekolah] = useState<Sekolah[]>([]);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [proses, setProses] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((s) => ({ ...s, [k]: e.target.value }));

  useEffect(() => { if (user) router.replace(user.peran === "sppg" ? "/sppg" : user.peran === "petugas_sekolah" ? "/sekolah" : "/"); }, [user, router]);
  useEffect(() => {
    api<Sekolah[]>("/sekolah?tipe=sppg").then(setSekolah).catch((e) => setError(e.message));
  }, []);
  const pilihan = sekolah.filter((s) => s.tipe === "sppg");

  async function kirim(e: FormEvent) {
    e.preventDefault();
    const x: Record<string, string> = {};
    if (f.nama.trim().length < 2) x.nama = "Tulis namamu (minimal 2 huruf).";
    if (!/^\S+@\S+\.\S+$/.test(f.email)) x.email = "Format email belum benar.";
    if (firebaseAktif && f.password.length < 6) x.password = "Kata sandi minimal 6 karakter.";
    if (peran === "sppg" && !f.sekolah_instansi_id) x.sekolah_instansi_id = "Pilih SPPG kamu.";
    setErrs(x);
    if (Object.keys(x).length) return;
    setProses(true); setError("");
    try {
      await daftar({ email: f.email.trim(), password: f.password, nama: f.nama, kontak: f.kontak, peran, sekolah_instansi_id: peran === "sppg" ? f.sekolah_instansi_id : SEKOLAH_ID, kode_undangan: f.kode_undangan });
    } catch (err) { setError((err as Error).message); }
    setProses(false);
  }

  return (
    <div className="mx-auto max-w-md space-y-5">
      <h1 className="text-[28px] font-semibold">Buat akun</h1>
      <form onSubmit={kirim} className="space-y-4" noValidate>
        <fieldset>
          <legend className="mb-1.5 text-sm font-semibold">Kamu sebagai siapa?</legend>
          <div className="grid gap-2">
            {(Object.keys(PERAN) as Peran[]).map((p) => (
              <label key={p} className={cn("flex cursor-pointer gap-3 rounded-xl border p-3", peran === p ? "border-daun bg-daun-soft" : "border-line bg-surface")}>
                <input type="radio" name="peran" checked={peran === p} onChange={() => { setPeran(p); setF((s) => ({ ...s, sekolah_instansi_id: "" })); }} className="mt-1 accent-[var(--color-daun)]" />
                <span><span className="block font-semibold">{PERAN[p].label}</span><span className="text-[13px] text-muted">{PERAN[p].info}</span></span>
              </label>
            ))}
          </div>
        </fieldset>
        <Field label="Nama" error={errs.nama}><Input value={f.nama} onChange={set("nama")} autoComplete="name" error={errs.nama} /></Field>
        {peran === "sppg" ? <Field label="SPPG tempatmu bertugas" error={errs.sekolah_instansi_id}>
          <Select value={f.sekolah_instansi_id} onChange={set("sekolah_instansi_id")} error={errs.sekolah_instansi_id}>
            <option value="">Pilih…</option>
            {pilihan.map((s) => <option key={s.id} value={s.id}>{s.nama} ({s.wilayah})</option>)}
          </Select>
        </Field> : <Field label="Sekolah"><Input value={NAMA_SEKOLAH} readOnly /></Field>}
        {(peran === "sppg" || peran === "petugas_sekolah") && <Field label={`Kode undangan ${PERAN[peran].label}`} hint="Minta kode ini kepada pihak sekolah atau SPPG."><Input value={f.kode_undangan} onChange={set("kode_undangan")} /></Field>}
        <Field label="Nomor HP (boleh dikosongkan)"><Input inputMode="tel" value={f.kontak} onChange={set("kontak")} autoComplete="tel" /></Field>
        <Field label="Email" error={errs.email}><Input type="email" value={f.email} onChange={set("email")} autoComplete="email" error={errs.email} /></Field>
        <Field label="Kata sandi" error={errs.password} hint={firebaseAktif ? "Minimal 6 karakter." : "Mode lokal: kata sandi tidak dicek."}>
          <Input type="password" value={f.password} onChange={set("password")} autoComplete="new-password" error={errs.password} />
        </Field>
        {error && <Pesan>{error}</Pesan>}
        <Button size="block" disabled={proses}>{proses ? "Membuat akun…" : "Daftar"}</Button>
      </form>
      <p className="text-center text-sm text-muted">Sudah punya akun? <Link href="/masuk" className="font-semibold text-daun-ink underline">Masuk</Link></p>
    </div>
  );
}
