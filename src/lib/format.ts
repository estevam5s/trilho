const ZERO_DECIMAL = new Set(["bif","clp","djf","gnf","jpy","kmf","krw","mga","pyg","rwf","ugx","vnd","vuv","xaf","xof","xpf"]);

export const semCentavos = (m: string) => ZERO_DECIMAL.has(m.toLowerCase());

export function money(cents: number | string | null | undefined, currency = "brl", opts: { compact?: boolean } = {}) {
  const v = Number(cents ?? 0) / (ZERO_DECIMAL.has(currency.toLowerCase()) ? 1 : 100);
  return new Intl.NumberFormat("pt-BR", {
    style: "currency", currency: currency.toUpperCase(),
    notation: opts.compact && Math.abs(v) >= 10000 ? "compact" : "standard",
    maximumFractionDigits: opts.compact && Math.abs(v) >= 10000 ? 1 : 2,
  }).format(v);
}
export const num = (n: number | string | null | undefined) => new Intl.NumberFormat("pt-BR").format(Number(n ?? 0));
export function date(d: Date | string | null | undefined, withTime = false) {
  if (!d) return "-";
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", year: "numeric", ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}), timeZone: "America/Sao_Paulo" }).format(new Date(d));
}
export function ago(d: Date | string | null | undefined) {
  if (!d) return "nunca";
  const s = (Date.now() - new Date(d).getTime()) / 1000;
  if (s < 60) return "agora";
  if (s < 3600) return `há ${Math.floor(s / 60)} min`;
  if (s < 86400) return `há ${Math.floor(s / 3600)} h`;
  return `há ${Math.floor(s / 86400)} d`;
}
export const pct = (a: number, b: number) => (b ? ((a - b) / b) * 100 : a ? 100 : 0);
export const INTERVAL: Record<string, string> = { day: "dia", week: "semana", month: "mês", year: "ano" };
export const SUB_STATUS: Record<string, { label: string; tone: "ok" | "warn" | "bad" | "info" | "muted" }> = {
  active: { label: "Ativa", tone: "ok" }, trialing: { label: "Em teste", tone: "info" }, past_due: { label: "Atrasada", tone: "warn" },
  unpaid: { label: "Não paga", tone: "bad" }, canceled: { label: "Cancelada", tone: "muted" }, incomplete: { label: "Incompleta", tone: "warn" },
  incomplete_expired: { label: "Expirada", tone: "muted" }, paused: { label: "Pausada", tone: "muted" },
};
export const CHARGE_STATUS: Record<string, { label: string; tone: "ok" | "warn" | "bad" | "info" | "muted" }> = {
  succeeded: { label: "Pago", tone: "ok" }, pending: { label: "Pendente", tone: "info" }, failed: { label: "Falhou", tone: "bad" },
};
