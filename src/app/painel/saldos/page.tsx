import type { Metadata } from "next";
import { limpar } from "@/lib/params";
import Link from "next/link";
import { q } from "@/lib/db";
import { ago, date, money } from "@/lib/format";
import { Empty, PageHeader, TableWrap } from "@/components/painel/ui";
import { Bento, Partes, Tile } from "@/components/painel/bento";

export const metadata: Metadata = { title: "Saldos" };

export default async function Saldos({ searchParams }: { searchParams: Promise<{ conta?: string }> }) {
  const { conta = "" } = limpar(await searchParams);
  const l = await q<any>(`select b.*, a.display_name nome, a.payouts_enabled, (select min(p.arrival_date) from payouts p where p.account_id=b.account_id and p.currency=b.currency and p.status in ('pending','in_transit')) chega, (select max(p.arrival_date) from payouts p where p.account_id=b.account_id and p.currency=b.currency and p.status='paid') ultimo
      from balances b join stripe_accounts a on a.id=b.account_id where ($1='' or b.account_id=$1) order by (b.available+b.pending=0), b.currency, b.available+b.pending desc`, [conta]);
  const moedas = [...new Set(l.map((x) => x.currency as string))].map((m) => { const g = l.filter((x) => x.currency === m); return { m, a: g.reduce((s, x) => s + Number(x.available), 0), p: g.reduce((s, x) => s + Number(x.pending), 0), g }; }).sort((a, b) => b.a + b.p - a.a - a.p);
  const cheias = l.filter((x) => Number(x.available) || Number(x.pending));
  return (
    <>
      <PageHeader title="Saldos" desc={`O que está parado na Stripe em cada conta. ${cheias.length} de ${l.length} contas têm algum valor.`} />
      {!l.length ? <Empty title="Nenhum saldo lido ainda" /> : <>
        <Bento>
          {moedas.slice(0, 2).map((x) => <Tile key={x.m} titulo={`Disponível em ${x.m.toUpperCase()}`}><p className="break-words font-mono text-[28px] font-semibold leading-none">{money(x.a, x.m)}</p><p className="mt-2 text-[12.5px] text-muted">e {money(x.p, x.m)} que a Stripe ainda vai liberar</p></Tile>)}
          <Partes className="sm:col-span-2" titulo={`Onde está, em ${moedas[0].m.toUpperCase()}`} fmt={{ t: "moeda", m: moedas[0].m }} itens={moedas[0].g.map((x) => ({ nome: x.nome, valor: Number(x.available) + Number(x.pending), href: `/painel/contas/${x.account_id}` }))} />
        </Bento>
        <div className="mt-3"><TableWrap><table className="tbl"><thead><tr><th>Conta</th><th className="num">Disponível</th><th className="num">A liberar</th><th>Próximo saque</th><th>Último saque</th><th>Lido</th></tr></thead><tbody>{l.map((x) => <tr key={x.account_id + x.currency}><td className="font-medium"><Link href={`/painel/contas/${x.account_id}`} className="hover:underline">{x.nome}</Link></td><td className={`num ${Number(x.available) < 0 ? "text-bad" : Number(x.available) ? "font-medium" : "text-muted"}`}>{money(x.available, x.currency)}</td><td className="num text-slate">{money(x.pending, x.currency)}</td><td className="whitespace-nowrap text-slate">{x.chega ? date(x.chega) : x.payouts_enabled === false ? <span className="text-warn">saques desligados</span> : "-"}</td><td className="whitespace-nowrap text-slate">{date(x.ultimo)}</td><td className="whitespace-nowrap text-muted">{ago(x.updated_at)}</td></tr>)}</tbody></table></TableWrap></div>
      </>}
    </>
  );
}
