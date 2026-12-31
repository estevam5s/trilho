/** O endereço é texto livre: "?conta=a&conta=b" chega como lista e "?pagina=1.003" quebrava a consulta. */
export function limpar<T extends object>(s: T): T {
  return Object.fromEntries(Object.entries(s).map(([k, v]) => { const x = Array.isArray(v) ? v[0] : v; return [k, typeof x === "string" ? x.replaceAll("\0", "").slice(0, 200) : x]; })) as T;
}
export const paginaDe = (v?: string) => Math.min(100_000, Math.max(1, Math.floor(Number(v)) || 1));
