import "server-only";

const API = process.env.NODE_ENV !== "production" && process.env.STRIPE_FALSA || "https://api.stripe.com/v1/"; // o endereço falso só existe na prova local
const VERSION = "2024-06-20";

export class StripeError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

/** Só leitura: o Trilho nunca cria nem altera nada na Stripe. */
export async function sget<T = any>(key: string, path: string, params: Record<string, string | number> = {}): Promise<T> {
  const url = new URL(API + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.append(k, String(v));
  for (let attempt = 0; attempt < 3; attempt++) {
    let r: Response;
    try {
      r = await fetch(url, { headers: { Authorization: `Bearer ${key}`, "Stripe-Version": VERSION }, cache: "no-store", signal: AbortSignal.timeout(25_000) });
    } catch (e) {
      if (attempt === 2) throw new StripeError(0, (e as Error).name === "TimeoutError" ? "a Stripe demorou demais para responder" : "sem conexão com a Stripe");
      await new Promise((s) => setTimeout(s, 1500 * (attempt + 1))); continue;
    }
    // só leitura, então repetir é seguro
    if (r.status === 429 || (r.status >= 500 && attempt < 2)) { await new Promise((s) => setTimeout(s, 1500 * (attempt + 1))); continue; }
    const body = await r.json().catch(() => ({}));
    if (!r.ok) throw new StripeError(r.status, body?.error?.message || `HTTP ${r.status}`);
    return body as T;
  }
  throw new StripeError(429, "limite de requisições da Stripe");
}

/** Percorre uma lista paginada até `max` itens. */
export async function slist<T extends { id: string } = any>(
  key: string, path: string, params: Record<string, string | number> = {}, max = 1000,
): Promise<{ data: T[]; capped: boolean }> {
  const out: T[] = [];
  let starting_after: string | undefined;
  while (out.length < max) {
    const page = await sget<{ data: T[]; has_more: boolean }>(key, path, {
      ...params, limit: 100, ...(starting_after ? { starting_after } : {}),
    });
    out.push(...page.data);
    if (!page.has_more || page.data.length === 0) return { data: out, capped: false };
    starting_after = page.data[page.data.length - 1].id;
  }
  return { data: out.slice(0, max), capped: true };
}

export function monthlyFactor(interval?: string | null, count = 1): number {
  const c = count || 1;
  switch (interval) {
    case "day": return 365 / 12 / c;
    case "week": return 52 / 12 / c;
    case "month": return 1 / c;
    case "year": return 1 / 12 / c;
    default: return 0;
  }
}

export function keyKind(key: string): "secret" | "restricted" | null {
  if (key.startsWith("sk_")) return "secret";
  if (key.startsWith("rk_")) return "restricted";
  return null;
}
