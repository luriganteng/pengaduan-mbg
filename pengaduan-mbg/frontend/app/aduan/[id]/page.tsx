"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, BadgeCheck, Save, Trash2, X } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { KATEGORI, MAX_ISI, STATUS, STATUS_LABEL } from "@/lib/constants";
import type { AduanDetail, Status, Tanggapan } from "@/lib/types";
import { waktuLengkap, waktuRelatif } from "@/lib/utils";
import { Avatar } from "@/components/avatar";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Field, Pesan, Select, Textarea } from "@/components/ui/field";

export default function DetailAduan() {
  const { id } = useParams<{ id: string }>();
  const { user, siap } = useAuth();
  const [a, setA] = useState<AduanDetail | null>(null);
  const [error, setError] = useState("");
  const [besar, setBesar] = useState<string | null>(null);
  const [balasan, setBalasan] = useState("");
  const [errBalas, setErrBalas] = useState("");
  const [kirimBalas, setKirimBalas] = useState(false);
  const [ubahStatus, setUbahStatus] = useState(false);
  const [modeUbah, setModeUbah] = useState(false);
  const [isiUbah, setIsiUbah] = useState("");
  const [kategoriUbah, setKategoriUbah] = useState("");

  const muat = () => api<AduanDetail>(`/aduan/${id}`).then((d) => { setA(d); setError(""); }).catch((e) => setError(e.message));
  useEffect(() => { if (siap) muat(); }, [siap, id, user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function balas(e: FormEvent) {
    e.preventDefault();
    if (!balasan.trim()) return setErrBalas("Tulis dulu balasannya.");
    setKirimBalas(true); setErrBalas("");
    try {
      const t = await api<Tanggapan>(`/aduan/${id}/tanggapan`, { json: { isi: balasan.trim() } });
      setA((x) => x && { ...x, tanggapan: [...x.tanggapan, t], jumlah_tanggapan: x.jumlah_tanggapan + 1, belum_ditanggapi: x.belum_ditanggapi && t.tipe !== "resmi" });
      setBalasan("");
    } catch (err) { setErrBalas((err as Error).message); }
    setKirimBalas(false);
  }

  async function gantiStatus(status: Status) {
    if (!window.confirm(`Ubah status laporan menjadi ${STATUS_LABEL[status]}?`)) return;
    setUbahStatus(true);
    try { await api(`/aduan/${id}/status`, { method: "PATCH", json: { status } }); await muat(); }
    catch (err) { setErrBalas((err as Error).message); }
    setUbahStatus(false);
  }

  async function simpanUbah() {
    if (!a || !window.confirm("Simpan perubahan laporan ini?")) return;
    try {
      const d = await api<Partial<AduanDetail>>(`/aduan/${id}`, { method: "PATCH", json: { isi: isiUbah, kategori: kategoriUbah } });
      setA((lama) => lama && { ...lama, ...d }); setModeUbah(false);
    } catch (err) { setErrBalas((err as Error).message); }
  }

  async function batalkanAduan() {
    if (!window.confirm("Batalkan dan hapus laporan ini? Tindakan ini tidak dapat dibatalkan.")) return;
    try { await api(`/aduan/${id}`, { method: "DELETE" }); window.location.assign("/"); }
    catch (err) { setErrBalas((err as Error).message); }
  }

  if (error) return <div className="space-y-3"><Pesan>{error}</Pesan><Link href="/" className="text-sm font-semibold underline">Kembali ke beranda</Link></div>;
  if (!a) return <p className="py-16 text-center text-muted">Memuat aduan…</p>;

  return (
    <div className="space-y-6">
      <Link href={user?.peran === "sppg" ? "/sppg" : "/"} className="inline-flex items-center gap-1 text-sm font-semibold text-muted"><ArrowLeft className="size-4" aria-hidden />Kembali</Link>

      <article className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={a.status} />
          <span className="rounded-full bg-bg px-2.5 py-1 text-xs font-semibold text-muted">{KATEGORI[a.kategori]}</span>
        </div>
        <p className="whitespace-pre-line text-[17px] leading-relaxed">{a.isi}</p>
        <p className="text-sm text-muted">{a.sekolah.nama}, {a.sekolah.wilayah} · {waktuLengkap(a.dibuat_pada)}</p>
        <div className="flex items-center gap-2 text-sm">
          <Avatar nama={a.pelapor.nama} foto={a.pelapor.foto_profil} />
          <span className="font-semibold">{a.pelapor.nama}</span>
        </div>
        {a.foto.length > 0 && (
          <ul className="grid grid-cols-3 gap-2">
            {a.foto.map((u) => (
              <li key={u}>
                <button onClick={() => setBesar(u)} className="block aspect-square w-full overflow-hidden rounded-xl bg-bg" aria-label="Perbesar foto bukti">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={u} alt="Foto bukti aduan" className="size-full object-cover" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </article>

      {a.milik_saya && (
        <section className="space-y-3 rounded-2xl border border-line bg-surface p-4">
          <h2 className="font-semibold">Kelola laporan</h2>
          {!modeUbah ? <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => { setIsiUbah(a.isi); setKategoriUbah(a.kategori); setModeUbah(true); }}>Ubah laporan</Button>
            <Button variant="ghost" className="text-sambal-ink" onClick={batalkanAduan}><Trash2 className="size-4" aria-hidden />Batalkan laporan</Button>
          </div> : <div className="space-y-3">
            <Field label="Deskripsi"><Textarea value={isiUbah} maxLength={MAX_ISI} onChange={(e) => setIsiUbah(e.target.value)} /></Field>
            <Field label="Kategori"><Select value={kategoriUbah} onChange={(e) => setKategoriUbah(e.target.value)}>{Object.entries(KATEGORI).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</Select></Field>
            {errBalas && <Pesan>{errBalas}</Pesan>}
            <div className="flex gap-2"><Button onClick={simpanUbah}><Save className="size-4" aria-hidden />Simpan perubahan</Button><Button variant="outline" onClick={() => setModeUbah(false)}>Batal</Button></div>
          </div>}
        </section>
      )}

      {a.bisa_ubah_status && (
        <section className="rounded-2xl border border-line bg-surface p-4">
          <h2 className="mb-2 text-lg font-semibold">Status penanganan</h2>
          <div className="flex flex-wrap gap-2">
            {STATUS.map((s) => <Button key={s} variant={a.status === s ? "primary" : "outline"} disabled={ubahStatus || a.status === s} onClick={() => gantiStatus(s)}>{STATUS_LABEL[s]}</Button>)}
          </div>
        </section>
      )}

      {a.riwayat_status.length > 0 && (
        <section>
          <h2 className="mb-2 text-lg font-semibold">Riwayat status</h2>
          <ul className="space-y-1.5 border-l-2 border-line pl-4 text-sm">
            {a.riwayat_status.map((r, i) => (
              <li key={i}>Menjadi <b>{STATUS_LABEL[r.status_baru]}</b> oleh {r.diubah_oleh} <span className="text-muted">· {waktuRelatif(r.diubah_pada)}</span></li>
            ))}
          </ul>
        </section>
      )}

      <section id="diskusi" className="scroll-mt-20">
        <h2 className="mb-3 text-lg font-semibold">Tanggapan ({a.tanggapan.length})</h2>
        {a.tanggapan.length === 0 ? (
          <p className="rounded-xl bg-bg px-4 py-3 text-sm text-muted">Belum ada tanggapan. Balasan dari SPPG akan muncul di sini.</p>
        ) : (
          <ul className="space-y-3">
            {a.tanggapan.map((t) => (
              <li key={t.id} className={`flex gap-3 rounded-2xl p-3 ${t.tipe === "resmi" ? "bg-daun-soft" : "border border-line bg-surface"}`}>
                <Avatar nama={t.penulis.nama} foto={t.penulis.foto_profil} />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-x-2 text-sm">
                    <b>{t.penulis.nama}</b>
                    {t.tipe === "resmi" && <span className="inline-flex items-center gap-1 text-xs font-bold text-daun-ink"><BadgeCheck className="size-3.5" aria-hidden />SPPG</span>}
                    <span className="text-muted">{waktuRelatif(t.dibuat_pada)}</span>
                  </p>
                  <p className="mt-1 whitespace-pre-line text-[15px]">{t.isi}</p>
                </div>
              </li>
            ))}
          </ul>
        )}

        {user?.peran === "sppg" ? (
          <form onSubmit={balas} className="mt-4 space-y-2" noValidate>
            <Textarea aria-label="Tulis balasan" className="min-h-20" maxLength={MAX_ISI} placeholder="Tulis balasan…" value={balasan} onChange={(e) => setBalasan(e.target.value)} error={errBalas} />
            {errBalas && <Pesan>{errBalas}</Pesan>}
            <Button disabled={kirimBalas}>{kirimBalas ? "Mengirim…" : "Kirim balasan"}</Button>
          </form>
        ) : (
          <p className="mt-4 text-sm text-muted">Tanggapan ditulis oleh Petugas SPPG yang menangani laporan.</p>
        )}
      </section>

      {besar && (
        <div role="dialog" aria-modal="true" aria-label="Foto bukti" onClick={() => setBesar(null)} className="fixed inset-0 z-50 grid place-items-center bg-ink/90 p-4">
          <button aria-label="Tutup" className="absolute right-4 top-4 grid size-11 place-items-center rounded-full bg-white/15 text-white"><X aria-hidden /></button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={besar} alt="Foto bukti diperbesar" className="max-h-full max-w-full rounded-lg object-contain" />
        </div>
      )}
    </div>
  );
}
