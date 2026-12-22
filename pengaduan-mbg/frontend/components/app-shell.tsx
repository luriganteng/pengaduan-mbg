"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { BarChart3, Bell, Home, Inbox, PenLine, UserRound, type LucideIcon } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { tombolClass } from "./ui/button";

type Menu = { href: string; label: string; Icon: LucideIcon; badge?: boolean };

function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 font-display text-lg font-semibold">
      <svg width="28" height="22" viewBox="0 0 28 22" aria-hidden>
        <rect x="1" y="1" width="26" height="20" rx="6" fill="none" stroke="var(--color-daun)" strokeWidth="2" />
        <rect x="4" y="4" width="8" height="14" rx="3" fill="var(--color-sambal)" />
        <rect x="14" y="4" width="4.5" height="6" rx="2" fill="var(--color-kunyit)" />
        <rect x="14" y="12" width="4.5" height="6" rx="2" fill="var(--color-daun)" />
        <rect x="20.5" y="4" width="3.5" height="14" rx="1.75" fill="var(--color-daun-soft)" />
      </svg>
      Aduan MBG
    </Link>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const path = usePathname();
  const [belumDibaca, setBelumDibaca] = useState(0);

  useEffect(() => {
    if (!user || user.peran === "sppg" || user.peran === "petugas_sekolah") { setBelumDibaca(0); return; }
    const muat = () => api<{ belum_dibaca: number }>("/notifikasi").then((d) => setBelumDibaca(d.belum_dibaca)).catch(() => {});
    muat();
    const t = setInterval(muat, 30000);
    return () => clearInterval(t);
  }, [user, path]);

  const menu: Menu[] = !user ? [] : user.peran === "sppg"
    ? [{ href: "/sppg", label: "Aduan", Icon: Inbox }, { href: "/sppg/statistik", label: "Rekap", Icon: BarChart3 }, { href: "/profil", label: "Profil", Icon: UserRound }]
    : user.peran === "petugas_sekolah"
      ? [{ href: "/sekolah", label: "Rekap", Icon: BarChart3 }, { href: "/profil", label: "Profil", Icon: UserRound }]
      : [{ href: "/", label: "Beranda", Icon: Home }, { href: "/aduan/baru", label: "Tulis", Icon: PenLine }, { href: "/notifikasi", label: "Notifikasi", Icon: Bell, badge: true }, { href: "/profil", label: "Profil", Icon: UserRound }];
  const aktif = (h: string) => (h === "/" ? path === "/" : path.startsWith(h) && !(h === "/sppg" && path.startsWith("/sppg/statistik")));

  return (
    <div className="mx-auto min-h-dvh max-w-2xl pb-24 md:pb-10">
      <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-line bg-bg/95 px-4 py-3 backdrop-blur">
        <Logo />
        {user ? (
          <nav className="hidden items-center gap-1 md:flex" aria-label="Menu utama">
            {menu.map(({ href, label }) => (
              <Link key={href} href={href} className={cn("rounded-lg px-3 py-2 text-sm font-semibold", aktif(href) ? "bg-daun-soft text-daun-ink" : "text-muted hover:text-ink")}>{label}</Link>
            ))}
          </nav>
        ) : (
          <div className="flex gap-2">
            <Link href="/masuk" className={tombolClass("ghost", "sm")}>Masuk</Link>
            <Link href="/daftar" className={tombolClass("primary", "sm")}>Daftar</Link>
          </div>
        )}
      </header>
      <main className="px-4 py-5">{children}</main>
      {user && (
        <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface md:hidden" aria-label="Menu utama" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
          <ul className="mx-auto flex max-w-2xl">
            {menu.map(({ href, label, Icon, badge }) => (
              <li key={href} className="flex-1">
                <Link href={href} aria-current={aktif(href) ? "page" : undefined} className={cn("relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold", aktif(href) ? "text-daun-ink" : "text-muted")}>
                  <span className={cn("relative grid h-7 w-12 place-items-center rounded-full", aktif(href) && "bg-daun-soft")}>
                    <Icon className="size-5" aria-hidden />
                    {badge && belumDibaca > 0 && <span className="absolute right-2 top-0 grid min-w-4 place-items-center rounded-full bg-sambal px-1 text-[10px] font-bold leading-4 text-white">{belumDibaca}</span>}
                  </span>
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}
