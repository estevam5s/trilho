import type { Metadata } from "next";
import { limpar, paginaDe } from "@/lib/params";
import Link from "next/link";
import { q, one } from "@/lib/db";
import { ago, date, money, num, SUB_STATUS } from "@/lib/format";
import { CLIENTES } from "@/lib/clientes";
import { Badge, Empty, PageHeader, TableWrap } from "@/components/painel/ui";
import { Pager } from "@/components/painel/pager";
import { Bento, Partes, Tile } from "@/components/painel/bento";
import { Filtros, Pesquisa } from "@/components/painel/listas";

export const metadata: Metadata = { title: "Clientes" };
const PER = 50;
const ORDEM: Record<string, string> = { "": "k.total desc", mrr: "k.mrr desc, k.total desc", recente: "coalesce(k.ultimo,k.primeiro) desc nulls last", antigo: "k.primeiro nulls last" };

export default async function Clientes({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const s = limpar(await searchParams); const p = { conta: s.conta ?? "", tipo: s.tipo ?? "", ordem: Object.hasOwn(ORDEM, s.ordem ?? "") ? s.ordem ?? "" : "", q: s.q ?? "" }; const pag = paginaDe(s.pagina);
  const w = `($1='' or k.account_id=$1) and ($2='' or ($2='assinante' and k.situacao in ('active','trialing','past_due')) or ($2='avulso' and k.situacao is null) or ($2='perdido' and k.situacao='canceled') or ($2='falha' and k.falhas>0)) and ($3='' or k.email ilike '%'||$3||'%' or k.nome ilike '%'||$3||'%')`;
  const v = [p.conta, p.tipo, p.q];
  const [l, t, moedas] = await Promise.all([
    q<any>(`select k.*, a.display_name conta from ${CLIENTES} k join stripe_accounts a on a.id=k.account_id where ${w} order by ${ORDEM[p.ordem]} limit ${PER} offset $4`, [...v, (pag - 1) * PER]),
    one<Record<string, string>>(`select count(*) n, count(*) filter (where k.situacao in ('active','trialing','past_due')) assinantes, count(*) filter (where k.pagos > 1) voltaram, count(*) filter (where k.pagos > 0) pagantes from ${CLIENTES} k where ${w}`, v),
    q<{ currency: string; medio: string; n: number; topo: string; total: string }>(`select currency, avg(total) medio, count(*)::int n, sum(total) total, sum(total) filter (where r<=5) topo from (select k.*, row_number() over (partition by currency order by total desc) r from ${CLIENTES} k where ${w} and k.total > 0) z group by 1 order by 3 desc`, v),
  ]);
  const m = moedas[0], n = (x: string) => Number(t?.[x] ?? 0);
  return (
    <>
      <PageHeader title="Clientes" desc="Quem pagou ou assinou em cada conta, juntando pagamentos dos últimos 12 meses e assinaturas." />
      <Bento>
        <Tile titulo="Clientes"><p className="font-mono text-[28px] font-semibold leading-none">{num(n("n"))}</p><p className="mt-2 text-[12.5px] text-muted">{num(n("assinantes"))} com assinatura viva</p></Tile>
        <Tile titulo="Cada cliente deixa, em média"><p className="font-mono text-[28px] font-semibold leading-none">{m ? money(m.medio, m.currency) : "-"}</p><p className="mt-2 text-[12.5px] text-muted">{moedas.slice(1).map((x) => `${money(x.medio, x.currency)} em ${x.currency.toUpperCase()}`).join(", ") || "em 12 meses, já sem reembolsos"}</p></Tile>
        <Tile titulo="Pagaram mais de uma vez"><p className="font-mono text-[28px] font-semibold leading-none">{n("pagantes") ? `${Math.round((n("voltaram") / n("pagantes")) * 100)}%` : "-"}</p><p className="mt-2 text-[12.5px] text-muted">{num(n("voltaram"))} de {num(n("pagantes"))} pagantes</p></Tile>
        {m ? <Partes titulo="Peso dos cinco maiores" fmt={{ t: "moeda", m: m.currency }} itens={[{ nome: "Cinco maiores", valor: Number(m.topo) }, { nome: "Todos os outros", valor: Number(m.total) - Number(m.topo) }]} /> : <Tile titulo="Peso dos cinco maiores"><p className="text-[13px] text-muted">Sem pagamentos ainda.</p></Tile>}
      </Bento>
      <div className="mb-3 mt-4 flex flex-wrap items-center gap-2"><Filtros base="/painel/clientes" params={p} chave="tipo" opcoes={[["", "Todos"], ["assinante", "Assinantes"], ["avulso", "Só pagamento avulso"], ["perdido", "Cancelaram"], ["falha", "Com cobrança recusada"]]} /><Pesquisa params={p} valor={p.q} dica="E-mail ou nome" /></div>
      <div className="mb-4"><Filtros base="/painel/clientes" params={p} chave="ordem" opcoes={[["", "Quem mais pagou"], ["mrr", "Maior mensalidade"], ["recente", "Mais recentes"], ["antigo", "Mais antigos"]]} /></div>
      {l.length ? <><TableWrap><table className="tbl"><thead><tr><th>Cliente</th><th>Conta</th><th className="num">Total em 12 meses</th><th className="num">Por mês</th><th className="num">Pagamentos</th><th>Assinatura</th><th>Desde</th><th>Último</th></tr></thead>
        <tbody>{l.map((k) => <tr key={k.account_id + k.email + k.currency}><td className="max-w-[260px]"><Link href={`/painel/clientes/ver?${new URLSearchParams({ email: k.email })}`} className="block truncate font-medium hover:underline">{k.nome ?? k.email}</Link>{k.nome && <span className="block truncate text-[12px] text-muted">{k.email}</span>}</td><td><Link href={`/painel/contas/${k.account_id}`} className="text-slate hover:text-ink">{k.conta}</Link></td><td className="num font-medium">{money(k.total, k.currency)}</td><td className="num">{Number(k.mrr) ? money(k.mrr, k.currency) : "-"}</td><td className="num">{num(k.pagos)}{k.falhas > 0 && <span className="block text-[11.5px] text-bad">{num(k.falhas)} recusados</span>}</td><td>{k.situacao ? <Badge tone={SUB_STATUS[k.situacao]?.tone}>{SUB_STATUS[k.situacao]?.label ?? k.situacao}</Badge> : <span className="text-muted">não assina</span>}</td><td className="whitespace-nowrap text-slate">{date(k.primeiro)}</td><td className="whitespace-nowrap text-slate">{k.ultimo ? ago(k.ultimo) : "-"}</td></tr>)}</tbody></table></TableWrap>
        <Pager page={pag} total={n("n")} per={PER} base="/painel/clientes" params={p} /></> : <Empty title="Nenhum cliente com esse filtro" />}
    </>
  );
}
