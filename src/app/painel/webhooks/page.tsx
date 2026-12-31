import type { Metadata } from "next";
import { limpar } from "@/lib/params";
import Link from "next/link";
import { q } from "@/lib/db";
import { date, num } from "@/lib/format";
import { Badge, Card, Empty, PageHeader, TableWrap } from "@/components/painel/ui";
import { Bento, Tile } from "@/components/painel/bento";
import { Filtros, Pesquisa } from "@/components/painel/listas";

export const metadata: Metadata = { title: "Webhooks" };
/** Sem estes quatro, a assinatura muda na Stripe e o sistema não fica sabendo. */
const PRECISA = ["checkout.session.completed", "customer.subscription.updated", "customer.subscription.deleted", "invoice.payment_failed"];
const NOME: Record<string, string> = { "checkout.session.completed": "compra concluída", "customer.subscription.updated": "assinatura alterada", "customer.subscription.deleted": "assinatura cancelada", "invoice.payment_failed": "cobrança recusada" };
const host = (u: string) => { try { return new URL(u).hostname; } catch { return u; } };

export default async function Webhooks({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const s = limpar(await searchParams); const p = { conta: s.conta ?? "", ver: s.ver ?? "", q: s.q ?? "" };
  const [cru, sem] = await Promise.all([
    q<any>("select w.*, a.display_name nome from webhook_endpoints w join stripe_accounts a on a.id=w.account_id where ($1='' or w.account_id=$1) order by lower(a.display_name), w.url", [p.conta]),
    q<any>("select a.id, a.display_name nome, (select count(*)::int from subscriptions x where x.account_id=a.id and x.status in ('active','trialing','past_due')) subs from stripe_accounts a where a.key_enc is not null and ($1='' or a.id=$1) and not exists (select 1 from webhook_endpoints w where w.account_id=a.id and w.status='enabled') order by 3 desc, 2", [p.conta]),
  ]);
  const todos = cru.map((w) => { const e: string[] = Array.isArray(w.enabled_events) ? w.enabled_events : []; return { ...w, e, falta: e.includes("*") ? [] : PRECISA.filter((x) => !e.includes(x)) }; });
  const rep = new Map<string, number>(); for (const w of todos) rep.set(`${w.account_id} ${w.url}`, (rep.get(`${w.account_id} ${w.url}`) ?? 0) + 1);
  const dup = (w: any) => rep.get(`${w.account_id} ${w.url}`)! > 1;
  const l = todos.filter((w) => (!p.q || `${w.url} ${w.nome}`.toLowerCase().includes(p.q.toLowerCase())) && (!p.ver || (p.ver === "off" && w.status !== "enabled") || (p.ver === "falta" && w.falta.length > 0) || (p.ver === "dup" && dup(w))));
  const n = (f: (w: any) => boolean) => todos.filter(f).length;
  return (
    <>
      <PageHeader title="Webhooks" desc="Para onde a Stripe avisa cada sistema, e o que falta ouvir." />
      <Bento>{([["Endereços", todos.length, "em todas as contas"], ["Ligados", n((w) => w.status === "enabled"), "recebendo avisos"], ["Ouvindo pouco", n((w) => w.falta.length > 0), "sem algum aviso essencial"], ["Contas sem webhook", sem.length, "com chave e nenhum endereço ligado"]] as const).map(([a, b, c]) => <Tile key={a} titulo={a}><p className="font-mono text-[28px] font-semibold leading-none">{num(b)}</p><p className="mt-2 text-[12.5px] text-muted">{c}</p></Tile>)}</Bento>
      <div className="my-4 flex flex-wrap items-center gap-2"><Filtros base="/painel/webhooks" params={p} chave="ver" opcoes={[["", "Todos"], ["off", "Desligados"], ["falta", "Ouvindo pouco"], ["dup", `Repetidos ${n(dup)}`]]} /><Pesquisa params={p} valor={p.q} dica="Endereço ou conta" /></div>
      {l.length ? <TableWrap><table className="tbl"><thead><tr><th>Endereço</th><th>Conta</th><th>Situação</th><th className="num">Avisos</th><th>Falta ouvir</th><th>Versão da API</th><th>Criado em</th></tr></thead><tbody>{l.map((w) => <tr key={w.id}><td className="max-w-[340px]"><span className="block truncate font-medium">{host(w.url)}</span><span className="block truncate font-mono text-[11.5px] text-muted" title={w.url}>{w.url}</span></td><td><Link href={`/painel/contas/${w.account_id}`} className="text-slate hover:text-ink">{w.nome}</Link></td><td><Badge tone={w.status === "enabled" ? "ok" : "bad"}>{w.status === "enabled" ? "ligado" : "desligado"}</Badge>{dup(w) && <span className="ml-1.5"><Badge tone="warn">repetido</Badge></span>}</td><td className="num">{w.e.includes("*") ? "todos" : num(w.e.length)}</td><td className="text-[12.5px] text-slate">{w.falta.length ? w.falta.map((x: string) => NOME[x]).join(", ") : "nada"}</td><td className="font-mono text-[12px] text-muted">{w.api_version ?? "padrão"}</td><td className="whitespace-nowrap text-slate">{date(w.created)}</td></tr>)}</tbody></table></TableWrap> : <Empty title="Nenhum webhook com esse filtro" />}
      {sem.length > 0 && <Card className="mt-4" title="Contas com chave e sem webhook ligado"><ul className="grid grid-cols-1 gap-x-8 gap-y-1.5 text-[13.5px] sm:grid-cols-2">{sem.map((a) => <li key={a.id} className="flex justify-between gap-3"><Link href={`/painel/contas/${a.id}`} className="truncate hover:underline">{a.nome}</Link><span className={`shrink-0 ${a.subs ? "text-warn" : "text-muted"}`}>{a.subs ? `${a.subs} assinatura(s)` : "sem assinaturas"}</span></li>)}</ul></Card>}
    </>
  );
}
