"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/lib/auth";
import { firebaseAktif } from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import { Field, Input, Pesan } from "@/components/ui/field";

export default function Masuk() {
  const { user, masuk } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [proses, setProses] = useState(false);

  useEffect(() => { if (user) router.replace(user.peran === "sppg" ? "/sppg" : user.peran === "petugas_sekolah" ? "/sekolah" : "/"); }, [user, router]);

  async function kirim(e: FormEvent) {
    e.preventDefault();
    if (!email.trim() || (firebaseAktif && !password)) return setError("Isi email dan kata sandi dulu ya.");
    setProses(true); setError("");
    try { await masuk(email.trim(), password); } catch (err) { setError((err as Error).message); }
    setProses(false);
  }

  return (
    <div className="mx-auto max-w-md space-y-5">
      <h1 className="text-[28px] font-semibold">Masuk</h1>
      <form onSubmit={kirim} className="space-y-4" noValidate>
        <Field label="Email"><Input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field label="Kata sandi" hint={firebaseAktif ? undefined : "Mode lokal: kata sandi tidak dicek."}>
          <Input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        {error && <Pesan>{error}</Pesan>}
        <Button size="block" disabled={proses}>{proses ? "Masuk…" : "Masuk"}</Button>
      </form>
      <p className="text-center text-sm text-muted">Belum punya akun? <Link href="/daftar" className="font-semibold text-daun-ink underline">Daftar di sini</Link></p>
    </div>
  );
}
