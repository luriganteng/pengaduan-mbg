/** Kecilkan foto di sisi klien agar maksimal sekitar 500 KB untuk unggahan hemat kuota. */
export async function kompres(file: File, sisiMaks = 1280, mutu = 0.75, batasByte = 500 * 1024): Promise<File> {
  if (!file.type.startsWith("image/")) throw new Error("Berkas harus berupa foto.");
  const bmp = await createImageBitmap(file);
  const c = document.createElement("canvas");
  let skala = Math.min(1, sisiMaks / Math.max(bmp.width, bmp.height));
  let kualitas = mutu;
  let blob: Blob | null = null;
  for (let percobaan = 0; percobaan < 10; percobaan++) {
    c.width = Math.max(1, Math.round(bmp.width * skala));
    c.height = Math.max(1, Math.round(bmp.height * skala));
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    blob = await new Promise((ok) => c.toBlob(ok, "image/jpeg", kualitas));
    if (!blob) throw new Error("Gagal memproses foto.");
    if (blob.size <= batasByte) break;
    if (kualitas > 0.5) kualitas = Math.max(0.45, kualitas - 0.12);
    else skala *= 0.82;
  }
  if (!blob) throw new Error("Gagal memproses foto.");
  return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
}
