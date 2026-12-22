const BASE = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000").replace(/\/$/, "");

let ambilToken: () => Promise<string | null> = async () => null;
export const setPengambilToken = (fn: () => Promise<string | null>) => { ambilToken = fn; };

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

type Opsi = { method?: string; json?: unknown; form?: FormData; blob?: boolean };

export async function api<T = unknown>(path: string, { method, json, form, blob }: Opsi = {}): Promise<T> {
  const headers: Record<string, string> = {};
  const token = await ambilToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (json !== undefined) headers["Content-Type"] = "application/json";
  let res: Response;
  try {
    res = await fetch(BASE + path, {
      method: method ?? (json !== undefined || form ? "POST" : "GET"), headers,
      body: form ?? (json !== undefined ? JSON.stringify(json) : undefined),
    });
  } catch {
    throw new ApiError(0, "Tidak bisa terhubung ke server. Cek sinyal internetmu lalu coba lagi.");
  }
  if (!res.ok) {
    let pesan = "Terjadi kesalahan. Coba lagi ya.";
    try {
      const d = (await res.json()).detail;
      pesan = typeof d === "string" ? d : Array.isArray(d) ? "Data belum lengkap atau kurang tepat." : pesan;
    } catch {}
    throw new ApiError(res.status, pesan);
  }
  if (res.status === 204) return undefined as T;
  return (blob ? await res.blob() : await res.json()) as T;
}
