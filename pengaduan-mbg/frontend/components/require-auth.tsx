"use client";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useAuth } from "@/lib/auth";
import type { Peran } from "@/lib/types";

/** Bungkus halaman yang butuh akun. `peran`: batasi hanya untuk peran tertentu. */
export function RequireAuth({ children, hanya, kecuali }: { children: ReactNode; hanya?: Peran | Peran[]; kecuali?: Peran | Peran[] }) {
  const { user, siap } = useAuth();
  const router = useRouter();
  const daftarHanya = hanya ? (Array.isArray(hanya) ? hanya : [hanya]) : null;
  const daftarKecuali = kecuali ? (Array.isArray(kecuali) ? kecuali : [kecuali]) : [];
  const ditolak = !!user && ((daftarHanya && !daftarHanya.includes(user.peran)) || daftarKecuali.includes(user.peran));
  useEffect(() => {
    if (!siap) return;
    if (!user) router.replace("/masuk");
    else if (ditolak) router.replace(user.peran === "sppg" ? "/sppg" : user.peran === "petugas_sekolah" ? "/sekolah" : "/");
  }, [siap, user, ditolak, router]);
  if (!siap || !user || ditolak) return <p className="py-16 text-center text-muted">Memuat…</p>;
  return <>{children}</>;
}
