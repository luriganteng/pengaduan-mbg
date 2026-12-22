"use client";
import { useRef, useState } from "react";
import { Camera, ImagePlus, X } from "lucide-react";
import { kompres } from "@/lib/compress";
import { MAX_FOTO } from "@/lib/constants";
import { Button } from "./ui/button";

export type FotoItem = { id: string; file: File; url: string };

export function FotoUploader({ foto, onChange }: { foto: FotoItem[]; onChange: (f: FotoItem[]) => void }) {
  const kamera = useRef<HTMLInputElement>(null);
  const galeri = useRef<HTMLInputElement>(null);
  const [info, setInfo] = useState("");

  async function tambah(files: FileList | null) {
    if (!files?.length) return;
    setInfo("");
    const sisa = MAX_FOTO - foto.length;
    if (files.length > sisa) setInfo(`Maksimal ${MAX_FOTO} foto. ${sisa > 0 ? `Hanya ${sisa} foto pertama yang dipakai.` : "Hapus salah satu dulu untuk menambah."}`);
    try {
      const baru = await Promise.all(Array.from(files).slice(0, Math.max(sisa, 0)).map(async (f) => {
        const k = await kompres(f);
        return { id: crypto.randomUUID(), file: k, url: URL.createObjectURL(k) };
      }));
      onChange([...foto, ...baru]);
    } catch (e) { setInfo((e as Error).message); }
    if (kamera.current) kamera.current.value = "";
    if (galeri.current) galeri.current.value = "";
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <input ref={kamera} type="file" accept="image/*" capture="environment" hidden onChange={(e) => tambah(e.target.files)} />
        <input ref={galeri} type="file" accept="image/*" multiple hidden onChange={(e) => tambah(e.target.files)} />
        <Button type="button" variant="outline" onClick={() => kamera.current?.click()}><Camera className="size-4" aria-hidden />Ambil foto</Button>
        <Button type="button" variant="outline" onClick={() => galeri.current?.click()}><ImagePlus className="size-4" aria-hidden />Dari galeri</Button>
      </div>
      {info && <p role="status" className="mt-2 text-[13px] font-medium text-kunyit-ink">{info}</p>}
      {foto.length > 0 && (
        <ul className="mt-3 grid grid-cols-3 gap-2">
          {foto.map((f) => (
            <li key={f.id} className="relative aspect-square overflow-hidden rounded-xl bg-bg">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={f.url} alt="Pratinjau foto bukti" className="size-full object-cover" />
              <button type="button" aria-label="Hapus foto" onClick={() => onChange(foto.filter((x) => x.id !== f.id))}
                className="absolute right-1 top-1 grid size-8 place-items-center rounded-full bg-ink/75 text-white"><X className="size-4" aria-hidden /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
