import type { Metadata } from "next";
import Link from "next/link";
import { q } from "@/lib/db";
import { limpar } from "@/lib/params";
import { money, num } from "@/lib/format";
import { alcance, meses, nomeMes } from "@/lib/receita";
import { Empty, PageHeader, TableWrap } from "@/components/painel/ui";
import { Bento, Colunas, Partes } from "@/components/painel/bento";
import { Alcance, Moedas, Numero } from "@/components/painel/extras";

export const metadata: Metadata = { title: "Taxas" };
const TIPO: Record<string, string> = { charge: "Taxa dos pagamentos", fee: "Outras taxas da Stripe", refund: "Reembolsos", dispute: "Contestações", dispute_reversal: "Contestações ganhas", payout: "Saques", network_cost: "Custo das bandeiras" };

export default async function Taxas({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const s = limpar(await searchParams), conta = s.conta ?? "", [todas, a] = await Promise.all([q<{ m: string }>("select currency m from fees where ($1='' or account_id=$1) group by 1 order by count(*) desc", [conta]), alcance("taxas", conta)]);
  const lista = todas.map((x) => x.m), cur = s.moeda && lista.includes(s.moeda) ? s.moeda : lista[0] ?? "brl";
  // a cobrança avulsa da própria Stripe ("fee") vem como valor negativo, e não no campo da taxa
  const T = "(f.fee + case when f.tipo in ('fee','network_cost') then -f.amount else 0 end)", w = "f.currency=$2 and ($1='' or f.account_id=$1)";
  const [contas, porMes, tipos] = await Promise.all([
    q<any>(`select a.id, a.display_name nome, coalesce(sum(f.amount) filter (where f.tipo='charge'),0) bruto, coalesce(sum(${T}),0) taxa, count(*) filter (where f.tipo='charge')::int n from fees f join stripe_accounts a on a.id=f.account_id where ${w} group by 1,2 having coalesce(sum(${T}),0) <> 0 or coalesce(sum(f.amount) filter (where f.tipo='charge'),0) <> 0 order by 4 desc`, [conta, cur]),
    q<any>(`select to_char(f.created at time zone 'America/Sao_Paulo','YYYY-MM') m, sum(${T}) taxa, coalesce(sum(f.amount) filter (where f.tipo='charge'),0) bruto from fees f where ${w} group by 1`, [conta, cur]),
    q<any>(`select f.tipo, sum(${T}) taxa from fees f where ${w} group by 1 having sum(${T}) > 0 order by 2 desc`, [conta, cur])]);
  const bruto = contas.reduce((t, x) => t + Number(x.bruto), 0), taxa = contas.reduce((t, x) => t + Number(x.taxa), 0), n = contas.reduce((t, x) => t + x.n, 0), pc = (x: number, y: number) => (y > 0 ? `${((x / y) * 100).toFixed(2).replace(".", ",")}%` : "-"), pm = new Map(porMes.map((x) => [x.m, x]));
  return (
    <>
      <PageHeader title="Taxas" desc="Quanto a Stripe ficou de cada pagamento nos últimos 12 meses, e o que sobrou para você." actions={<Moedas base="/painel/taxas" params={{ conta }} todas={lista} cur={cur} />} />
      {!contas.length ? <Empty title="Nenhum movimento lido ainda">As taxas chegam na próxima leitura das contas.</Empty> : <>
        <Bento>
          <Numero titulo="Taxas em 12 meses" valor={money(taxa, cur)} nota={`de ${money(bruto, cur)} cobrados`} />
          <Numero titulo="Peso das taxas" valor={pc(taxa, bruto)} nota="de cada real cobrado, na média" />
          <Numero titulo="Por pagamento" valor={n ? money(Math.round(taxa / n), cur) : "-"} nota={n ? `média de ${num(n)} pagamentos de ${money(Math.round(bruto / n), cur)}` : "nenhum pagamento"} />
          <Partes titulo="Do que são" fmt={{ t: "moeda", m: cur }} itens={tipos.map((x) => ({ nome: TIPO[x.tipo] ?? x.tipo, valor: Number(x.taxa) }))} />
          <Colunas className="sm:col-span-2 lg:col-span-4" titulo="Taxas por mês" fmt={{ t: "moeda", m: cur }} itens={meses(12).map((m) => ({ nome: nomeMes(m), valor: Math.max(0, Number(pm.get(m)?.taxa ?? 0)) }))} />
        </Bento>
        <div className="mt-4"><TableWrap><table className="tbl"><thead><tr><th>Conta</th><th className="num">Cobrado</th><th className="num">Taxas</th><th className="num">Peso</th><th className="num">Pagamentos</th><th className="num">Valor médio</th></tr></thead><tbody>{contas.map((x) => <tr key={x.id}><td><Link href={`/painel/contas/${x.id}`} className="font-medium hover:underline">{x.nome}</Link></td><td className="num">{money(x.bruto, cur)}</td><td className="num font-medium">{money(x.taxa, cur)}</td><td className="num">{pc(Number(x.taxa), Number(x.bruto))}</td><td className="num text-slate">{num(x.n)}</td><td className="num text-slate">{x.n ? money(Math.round(Number(x.bruto) / x.n), cur) : "-"}</td></tr>)}</tbody></table></TableWrap></div>
        <p className="mt-4 text-[12.5px] text-muted">Pagamentos pequenos pesam mais, porque a Stripe soma um valor fixo à porcentagem.</p>
      </>}
      <Alcance a={a} assunto="as taxas" permissao="Balance Transactions" />
    </>
  );
}
