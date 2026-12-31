import type { Metadata } from "next";
import { limpar, paginaDe } from "@/lib/params";
import Link from "next/link";
import { q, one } from "@/lib/db";
import { date, money, num } from "@/lib/format";
import { Badge, Empty, PageHeader, TableWrap } from "@/components/painel/ui";
import { Pager } from "@/components/painel/pager";
import { Bento, Tile } from "@/components/painel/bento";
import { Filtros } from "@/components/painel/listas";

export const metadata: Metadata = { title: "Saques" };
const PER = 50;
const ST: Record<string, { l: string; t: "ok" | "info" | "bad" | "muted" }> = { paid: { l: "No banco", t: "ok" }, pending: { l: "Agendado", t: "info" }, in_transit: { l: "A caminho", t: "info" }, failed: { l: "Falhou", t: "bad" }, canceled: { l: "Cancelado", t: "muted" } };

export default async function Saques({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const s = limpar(await searchParams); const p = { conta: s.conta ?? "", estado: s.estado ?? "" }; const pag = paginaDe(s.pagina);
  const w = "($1='' or p.account_id=$1) and ($2='' or p.status=$2 or ($2='caminho' and p.status in ('pending','in_transit')))";
  const [l, t, m] = await Promise.all([
    q<any>(`select p.*, a.display_name nome from payouts p join stripe_accounts a on a.id=p.account_id where ${w} order by coalesce(p.arrival_date,p.created) desc limit ${PER} offset $3`, [p.conta, p.estado, (pag - 1) * PER]),
    one<{ n: string }>(`select count(*) n from payouts p where ${w}`, [p.conta, p.estado]),
    q<any>(`select currency, coalesce(sum(amount) filter (where status='paid'),0) pago, coalesce(sum(amount) filter (where status in ('pending','in_transit')),0) vem, count(*) filter (where status='failed')::int falhas, max(arrival_date) filter (where status='paid') ultimo from payouts p where ($1='' or p.account_id=$1) group by 1 order by 2 desc`, [p.conta]),
  ]);
  return (
    <>
      <PageHeader title="Saques" desc="O dinheiro que saiu da Stripe para o banco, em todas as contas." />
      {m.length > 0 && <Bento>{m.slice(0, 4).map((x) => <Tile key={x.currency} titulo={`Em ${x.currency.toUpperCase()}`}><p className="break-words font-mono text-[26px] font-semibold leading-none">{money(x.pago, x.currency)}</p><p className="mt-2 text-[12.5px] text-muted">já no banco. {Number(x.vem) ? `${money(x.vem, x.currency)} a caminho.` : "Nada a caminho."}{x.falhas ? ` ${num(x.falhas)} falharam.` : ""}</p><p className="mt-1 text-[12.5px] text-muted">Último em {date(x.ultimo)}</p></Tile>)}</Bento>}
      <div className="my-4"><Filtros base="/painel/saques" params={p} chave="estado" opcoes={[["", "Todos"], ["paid", "No banco"], ["caminho", "A caminho"], ["failed", "Falharam"], ["canceled", "Cancelados"]]} /></div>
      {l.length ? <><TableWrap><table className="tbl"><thead><tr><th className="num">Valor</th><th>Situação</th><th>Conta</th><th>Chega em</th><th>Pedido em</th><th>Código</th></tr></thead><tbody>{l.map((x) => { const e = ST[x.status] ?? { l: x.status, t: "muted" as const }; return <tr key={x.id}><td className="num font-medium">{money(x.amount, x.currency)}</td><td><Badge tone={e.t}>{e.l}</Badge></td><td><Link href={`/painel/contas/${x.account_id}`} className="text-slate hover:text-ink">{x.nome}</Link></td><td className="whitespace-nowrap text-slate">{date(x.arrival_date)}</td><td className="whitespace-nowrap text-slate">{date(x.created, true)}</td><td className="font-mono text-[12px] text-muted">{x.id}</td></tr>; })}</tbody></table></TableWrap><Pager page={pag} total={Number(t?.n)} per={PER} base="/painel/saques" params={p} /></> : <Empty title="Nenhum saque lido">Contas sem saldo ou sem chave de API não têm saques aqui.</Empty>}
    </>
  );
}
