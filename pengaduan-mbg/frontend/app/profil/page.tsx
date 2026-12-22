"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Camera, LogOut, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { NAMA_SEKOLAH, PERAN, SEKOLAH_ID } from "@/lib/constants";
import { kompres } from "@/lib/compress";
import type { Profil, Sekolah } from "@/lib/types";
import { Avatar } from "@/components/avatar";
import { RequireAuth } from "@/components/require-auth";
import { Button } from "@/components/ui/button";
import { Field, Input, Pesan, Select } from "@/components/ui/field";

function Isi() {
  const { user, setUser, keluar } = useAuth();
  const router = useRouter();
  const berkas = useRef<HTMLInputElement>(null);
  const [nama, setNama] = useState(user?.nama ?? "");
  const [kontak, setKontak] = useState(user?.kontak ?? "");
  const [instansi, setInstansi] = useState(user?.sekolah?.id ?? "");
  const [daftar, setDaftar] = useState<Sekolah[]>([]);
  const [info, setInfo] = useState<{ ok: boolean; t: string } | null>(null);
  const [proses, setProses] = useState(false);
  const [konfirmasiHapus, setKonfirmasiHapus] = useState(false);

  useEffect(() => {
    if (user) api<Sekolah[]>(`/sekolah?tipe=${user.peran === "sppg" ? "sppg" : "sekolah"}`).then(setDaftar).catch(() => {});
  }, [user?.peran]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!user) return null;

  async function simpan(e: FormEvent) {
    e.preventDefault();
    if (nama.trim().length < 2) return setInfo({ ok: false, t: "Nama minimal 2 huruf." });
    if (!window.confirm("Simpan perubahan profil?")) return;
    setProses(true);
    try {
      setUser(await api<Profil>("/me", { method: "PATCH", json: { nama, kontak, sekolah_instansi_id: user.peran === "sppg" ? instansi || undefined : SEKOLAH_ID } }));
      setInfo({ ok: true, t: "Perubahan tersimpan." });
    } catch (err) { setInfo({ ok: false, t: (err as Error).message }); }
    setProses(false);
  }

  async function gantiFoto(f: File | undefined) {
    if (!f) return;
    try {
      const fd = new FormData();
      fd.set("foto", await kompres(f, 480));
      setUser(await api<Profil>("/me/foto", { form: fd }));
      setInfo({ ok: true, t: "Foto profil diperbarui." });
    } catch (err) { setInfo({ ok: false, t: (err as Error).message }); }
    if (berkas.current) berkas.current.value = "";
  }
  async function hapusFoto() {
    try { setUser(await api<Profil>("/me/foto", { method: "DELETE" })); } catch (err) { setInfo({ ok: false, t: (err as Error).message }); }
  }
  async function hapusAkun() {
    try { await api("/me", { method: "DELETE" }); await keluar(); router.replace("/masuk"); }
    catch (err) { setInfo({ ok: false, t: (err as Error).message }); }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-[28px] font-semibold">Profil & pengaturan</h1>

      <section className="flex items-center gap-4">
        <Avatar nama={user.nama} foto={user.foto_profil} className="size-20 text-2xl" />
        <div className="space-y-2">
        <p className="font-semibold">{PERAN[user.peran]?.label ?? "Pelapor"}</p>
          <input ref={berkas} type="file" accept="image/*" hidden onChange={(e) => gantiFoto(e.target.files?.[0])} />
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => berkas.current?.click()}><Camera className="size-4" aria-hidden />Ganti foto</Button>
            {user.foto_profil && <Button size="sm" variant="ghost" onClick={hapusFoto}>Hapus foto</Button>}
          </div>
        </div>
      </section>

      <form onSubmit={simpan} className="space-y-4" noValidate>
        <Field label="Nama"><Input value={nama} onChange={(e) => setNama(e.target.value)} /></Field>
        <Field label="Nomor HP atau kontak lain"><Input value={kontak} onChange={(e) => setKontak(e.target.value)} /></Field>
        {user.peran === "sppg" ? <Field label="SPPG">
          <Select value={instansi} onChange={(e) => setInstansi(e.target.value)}>
            <option value="">Pilih…</option>
            {daftar.map((s) => <option key={s.id} value={s.id}>{s.nama} ({s.wilayah})</option>)}
          </Select>
        </Field> : <Field label="Sekolah"><Input value={NAMA_SEKOLAH} readOnly /></Field>}
        <p className="text-sm text-muted">Email: {user.email}</p>
        {info && <Pesan tone={info.ok ? "ok" : "error"}>{info.t}</Pesan>}
        <Button size="block" disabled={proses}>{proses ? "Menyimpan…" : "Simpan perubahan"}</Button>
      </form>

      <section className="space-y-3 border-t border-line pt-5">
        <Button variant="outline" size="block" onClick={async () => { await keluar(); router.replace("/masuk"); }}><LogOut className="size-4" aria-hidden />Keluar</Button>
        {!konfirmasiHapus ? (
          <Button variant="ghost" size="block" className="text-sambal-ink hover:bg-sambal-soft hover:text-sambal-ink" onClick={() => setKonfirmasiHapus(true)}><Trash2 className="size-4" aria-hidden />Hapus akun</Button>
        ) : (
          <div className="space-y-3 rounded-2xl border-2 border-sambal bg-sambal-soft p-4">
            <p className="font-semibold text-sambal-ink">Yakin mau menghapus akun?</p>
            <p className="text-sm text-sambal-ink">Akunmu, foto profil, dan notifikasimu akan hilang dan tidak bisa dikembalikan. Aduan yang pernah kamu kirim tetap tersimpan sebagai arsip, tanpa namamu.</p>
            <div className="flex gap-2">
              <Button variant="danger" onClick={hapusAkun}>Ya, hapus akun</Button>
              <Button variant="outline" onClick={() => setKonfirmasiHapus(false)}>Batal</Button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

export default function HalamanProfil() {
  return <RequireAuth><Isi /></RequireAuth>;
}
