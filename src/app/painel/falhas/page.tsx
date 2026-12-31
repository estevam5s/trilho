import type { Metadata } from "next";
import { limpar } from "@/lib/params";
import Link from "next/link";
import { q } from "@/lib/db";
import { date, money, num } from "@/lib/format";
import { Card, Empty, PageHeader, TableWrap } from "@/components/painel/ui";
import { Bento, Colunas, Tile } from "@/components/painel/bento";
import { Filtros } from "@/components/painel/listas";

export const metadata: Metadata = { title: "Falhas" };

export default async function Falhas({ searchParams }: { searchParams: Promise<{ conta?: string; dias?: string }> }) {
  const { conta = "", dias = "" } = limpar(await searchParams); const d = [30, 90, 365].includes(Number(dias)) ? Number(dias) : 90;
  const w = "($1='' or c.account_id=$1) and c.created > now() - make_interval(days => $2::int)";
  const [tot, motivos, contas, recup, sem] = await Promise.all([
    q<any>(`select currency, count(*) filter (where status='failed')::int falhas, count(*) filter (where status in ('failed','succeeded'))::int tent, coalesce(sum(amount) filter (where status='failed'),0) valor from charges c where ${w} group by 1 order by 2 desc`, [conta, d]),
    q<any>(`select coalesce(nullif(failure_message,''),'A Stripe não informou o motivo') motivo, count(*)::int n, max(created) ultima from charges c where ${w} and status='failed' group by 1 order by 2 desc limit 12`, [conta, d]),
    q<any>(`select a.id, a.display_name nome, count(*) filter (where c.status='failed')::int falhas, count(*) filter (where c.status in ('failed','succeeded'))::int tent from charges c join stripe_accounts a on a.id=c.account_id where ${w} group by 1,2 having count(*) filter (where c.status='failed') > 0 order by 3 desc limit 12`, [conta, d]),
    q<any>(`select c.*, a.display_name nome, exists(select 1 from charges o where o.account_id=c.account_id and o.status='succeeded' and lower(o.customer_email)=lower(c.customer_email) and o.created > c.created) pagou from charges c join stripe_accounts a on a.id=c.account_id where ${w} and c.status='failed' order by c.created desc limit 200`, [conta, d]),
    q<{ d: string; f: number; n: number }>(`select to_char(g.d,'DD/MM') d, count(c.id) filter (where c.status='failed')::int f, count(c.id) filter (where c.status in ('failed','succeeded'))::int n from generate_series(date_trunc('week', now() at time zone 'America/Sao_Paulo') - make_interval(weeks => 12), date_trunc('week', now() at time zone 'America/Sao_Paulo'), interval '1 week') g(d) left join charges c on date_trunc('week', c.created at time zone 'America/Sao_Paulo')=g.d and ($1='' or c.account_id=$1) group by g.d order by g.d`, [conta]),
  ]);
  const F = tot.reduce((s, x) => s + x.falhas, 0), T = tot.reduce((s, x) => s + x.tent, 0), rec = recup.filter((x) => x.pagou).length;
  return (
    <>
      <PageHeader title="Falhas" desc="Cobranças recusadas, o motivo e quem ainda não voltou a pagar." actions={<Filtros base="/painel/falhas" params={{ conta, dias: String(d) }} chave="dias" opcoes={[["30", "30 dias"], ["90", "90 dias"], ["365", "12 meses"]]} />} />
      {!F ? <Empty title="Nenhuma cobrança recusada neste período" /> : <>
        <Bento>
          <Tile titulo="Recusadas"><p className="font-mono text-[28px] font-semibold leading-none">{num(F)}</p><p className="mt-2 text-[12.5px] text-muted">{((F / T) * 100).toFixed(1).replace(".", ",")}% de {num(T)} tentativas</p></Tile>
          <Tile titulo="Valor recusado"><p className="break-words font-mono text-[28px] font-semibold leading-none">{money(tot[0].valor, tot[0].currency)}</p><p className="mt-2 text-[12.5px] text-muted">{tot.slice(1).filter((x) => x.falhas).map((x) => `mais ${money(x.valor, x.currency)}`).join(", ") || "soma de todas as tentativas"}</p></Tile>
          <Tile titulo="Pagaram depois"><p className="font-mono text-[28px] font-semibold leading-none text-ok">{num(rec)}</p><p className="mt-2 text-[12.5px] text-muted">de {num(recup.length)} recusas, o mesmo e-mail pagou mais tarde</p></Tile>
          <Colunas titulo="Por semana" itens={sem.map((x) => ({ nome: x.d, valor: x.n, ruim: x.f }))} nota="tentativas e recusas" />
        </Bento>
        <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-2">
          <Card title="Motivos" pad={false}><ul className="divide-y divide-line-2">{motivos.map((m) => <li key={m.motivo} className="flex items-baseline justify-between gap-4 px-5 py-2.5 text-[13.5px]"><span className="[overflow-wrap:anywhere]">{m.motivo}</span><span className="shrink-0 font-mono text-slate">{num(m.n)}</span></li>)}</ul></Card>
          <Card title="Por conta" pad={false}><ul className="divide-y divide-line-2">{contas.map((m) => <li key={m.id}><Link href={`/painel/contas/${m.id}?aba=Pagamentos`} className="flex items-baseline justify-between gap-4 px-5 py-2.5 text-[13.5px] hover:bg-soft"><span className="truncate">{m.nome}</span><span className="shrink-0 font-mono text-slate">{num(m.falhas)} de {num(m.tent)}</span></Link></li>)}</ul></Card>
        </div>
        <h2 className="mb-2 mt-6 text-[15px] font-semibold">Ainda sem pagar depois da recusa, {num(recup.length - rec)}</h2>
        {recup.length > rec ? <TableWrap><table className="tbl"><thead><tr><th>Cliente</th><th className="num">Valor</th><th>Motivo</th><th>Conta</th><th>Data</th></tr></thead><tbody>{recup.filter((x) => !x.pagou).slice(0, 60).map((c) => <tr key={c.id}><td className="max-w-[240px] truncate font-medium">{c.customer_email ?? c.description ?? "Sem identificação"}</td><td className="num">{money(c.amount, c.currency)}</td><td className="max-w-[320px] truncate text-slate" title={c.failure_message ?? undefined}>{c.failure_message ?? "não informado"}</td><td className="text-slate">{c.nome}</td><td className="whitespace-nowrap text-slate">{date(c.created, true)}</td></tr>)}</tbody></table></TableWrap> : <Empty title="Todos voltaram a pagar" />}
      </>}
    </>
  );
}
