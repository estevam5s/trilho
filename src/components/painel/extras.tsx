import Link from "next/link";
import type { ReactNode } from "react";
import { Filtros } from "./listas";
import { Tile } from "./bento";

export function Numero({ titulo, valor, nota, tom }: { titulo: string; valor: ReactNode; nota?: ReactNode; tom?: "ok" | "warn" | "bad" }) {
  return <Tile titulo={titulo}><p className={`break-words font-mono text-[26px] font-semibold leading-none tabular-nums ${tom ? { ok: "text-ok", warn: "text-warn", bad: "text-bad" }[tom] : ""}`}>{valor}</p>{nota && <p className="mt-2 text-[12.5px] text-muted">{nota}</p>}</Tile>;
}
/** Só aparece quando há mais de uma moeda: valores de moedas diferentes nunca são somados. */
export function Moedas({ base, params, todas, cur }: { base: string; params: Record<string, string>; todas: string[]; cur: string }) {
  return todas.length > 1 ? <Filtros base={base} params={{ ...params, moeda: cur }} chave="moeda" opcoes={todas.map((m) => [m, m.toUpperCase()])} /> : null;
}
export function Alcance({ a, assunto, permissao }: { a: { ok: number; nao: number; falta: number }; assunto: string; permissao: string }) {
  if (!a.nao && !a.falta) return null;
  return <p className="mt-4 text-[12.5px] text-muted">{a.nao > 0 && <>A chave de {a.nao} {a.nao === 1 ? "conta não deixa" : "contas não deixa"} ler {assunto}: na Stripe, ligue a leitura de {permissao}. </>}{a.falta > 0 && <>{a.falta} {a.falta === 1 ? "conta ainda espera" : "contas ainda esperam"} a próxima leitura. </>}<Link href="/painel/sincronizacao" className="underline underline-offset-2 hover:text-ink">Ver as leituras</Link></p>;
}
export const naStripe = (conta: string, resto: string) => `https://dashboard.stripe.com/${conta}/${resto}`;
export function LinkStripe({ conta, resto, children = "Abrir na Stripe" }: { conta: string; resto: string; children?: ReactNode }) {
  return <a href={naStripe(conta, resto)} target="_blank" rel="noreferrer" className="whitespace-nowrap text-[12.5px] font-medium underline underline-offset-2 hover:text-ink">{children}</a>;
}
