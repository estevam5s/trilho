import "server-only";

/** Texto para CSV: separador ponto e vírgula (o Excel em português abre certo) e sem fórmula executável. */
function celula(v: unknown): string {
  if (v === null || v === undefined) return "";
  let s = v instanceof Date ? v.toISOString() : Array.isArray(v) ? v.join(", ") : typeof v === "object" ? JSON.stringify(v) : String(v);
  if (typeof v !== "number" && /^[=+\-@\t\r]/.test(s) && !/^-?\d+([.,]\d+)?$/.test(s)) s = `'${s}`;
  return /[;"\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}
export function csv(linhas: Record<string, unknown>[]): string {
  if (!linhas.length) return "\uFEFF";
  const cols = Object.keys(linhas[0]);
  return "\uFEFF" + [cols.join(";"), ...linhas.map((l) => cols.map((c) => celula(l[c])).join(";"))].join("\r\n") + "\r\n";
}
export function baixar(nome: string, linhas: Record<string, unknown>[], formato: string) {
  const json = formato === "json", dia = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(new Date());
  return new Response(json ? JSON.stringify(linhas, null, 2) : csv(linhas), { headers: {
    "content-type": json ? "application/json; charset=utf-8" : "text/csv; charset=utf-8", "cache-control": "no-store",
    "content-disposition": `attachment; filename="${nome}-${dia}.${json ? "json" : "csv"}"` } });
}
