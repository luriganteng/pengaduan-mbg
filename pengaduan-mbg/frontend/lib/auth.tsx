"use client";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { createUserWithEmailAndPassword, onAuthStateChanged, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { api, ApiError, setPengambilToken } from "./api";
import { firebaseAktif, firebaseAuth } from "./firebase";
import type { Peran, Profil } from "./types";

const KUNCI_DEV = "mbg_dev_token";
export type DataDaftar = { email: string; password: string; nama: string; kontak: string; peran: Peran; sekolah_instansi_id: string; kode_undangan?: string };
type Ctx = {
  user: Profil | null; siap: boolean;
  masuk: (email: string, password: string) => Promise<void>;
  daftar: (d: DataDaftar) => Promise<void>;
  keluar: () => Promise<void>;
  muatUlang: () => Promise<void>;
  setUser: (u: Profil) => void;
};
const AuthCtx = createContext<Ctx>(null!);
export const useAuth = () => useContext(AuthCtx);

setPengambilToken(async () => {
  if (typeof window === "undefined") return null;
  if (!firebaseAktif) return localStorage.getItem(KUNCI_DEV);
  return (await firebaseAuth().currentUser?.getIdToken()) ?? null;
});

function pesanFirebase(e: unknown): string {
  const kode = (e as { code?: string })?.code ?? "";
  if (kode.includes("email-already-in-use")) return "Email ini sudah terdaftar. Coba masuk saja.";
  if (kode.includes("weak-password")) return "Kata sandi terlalu pendek (minimal 6 karakter).";
  if (kode.includes("invalid-email")) return "Format email belum benar.";
  if (kode.includes("invalid-credential") || kode.includes("wrong-password") || kode.includes("user-not-found")) return "Email atau kata sandi salah.";
  if (kode.includes("too-many-requests")) return "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.";
  return e instanceof Error ? e.message : "Terjadi kesalahan. Coba lagi ya.";
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Profil | null>(null);
  const [siap, setSiap] = useState(false);

  const ambilProfil = useCallback(async () => {
    try { setUser(await api<Profil>("/me")); }
    catch (e) { if (e instanceof ApiError && e.status !== 0) setUser(null); }
  }, []);

  useEffect(() => {
    if (firebaseAktif) {
      return onAuthStateChanged(firebaseAuth(), async (fu) => {
        if (fu) await ambilProfil(); else setUser(null);
        setSiap(true);
      });
    }
    (async () => { if (localStorage.getItem(KUNCI_DEV)) await ambilProfil(); setSiap(true); })();
  }, [ambilProfil]);

  const loginDev = async (email: string) => {
    const { token } = await api<{ token: string }>("/dev/masuk", { json: { email } });
    localStorage.setItem(KUNCI_DEV, token);
  };

  const masuk: Ctx["masuk"] = async (email, password) => {
    try {
      if (firebaseAktif) await signInWithEmailAndPassword(firebaseAuth(), email, password);
      else await loginDev(email);
      setUser(await api<Profil>("/me"));
    } catch (e) {
      if (!firebaseAktif) localStorage.removeItem(KUNCI_DEV);
      if (e instanceof ApiError && e.status === 404) {
        if (firebaseAktif) await signOut(firebaseAuth());
        throw new Error("Akun ini belum terdaftar. Silakan daftar dulu.");
      }
      throw new Error(e instanceof ApiError ? e.message : pesanFirebase(e));
    }
  };

  const daftar: Ctx["daftar"] = async ({ email, password, ...profil }) => {
    try {
      if (firebaseAktif) await createUserWithEmailAndPassword(firebaseAuth(), email, password);
      else await loginDev(email);
    } catch (e) { throw new Error(pesanFirebase(e)); }
    try {
      setUser(await api<Profil>("/me", { json: profil }));
    } catch (e) {
      if (firebaseAktif) await firebaseAuth().currentUser?.delete().catch(() => signOut(firebaseAuth())); else localStorage.removeItem(KUNCI_DEV);
      throw e;
    }
  };

  const keluar = async () => {
    if (firebaseAktif) await signOut(firebaseAuth()); else localStorage.removeItem(KUNCI_DEV);
    setUser(null);
  };

  return <AuthCtx.Provider value={{ user, siap, masuk, daftar, keluar, muatUlang: ambilProfil, setUser }}>{children}</AuthCtx.Provider>;
}
