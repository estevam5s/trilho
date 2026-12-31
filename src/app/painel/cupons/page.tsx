import type { Metadata } from "next";
import { q } from "@/lib/db";
import { limpar } from "@/lib/params";
import { date, money, num } from "@/lib/format";
import { alcance } from "@/lib/receita";
import { Badge, Empty, PageHeader, TableWrap } from "@/components/painel/ui";
import { Bento } from "@/components/painel/bento";
import { Alcance, LinkStripe, Numero } from "@/components/painel/extras";
import { Filtros } from "@/components/painel/listas";

export const metadata: Metadata = { title: "Cupons" };

export default async function Cupons({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const s = limpar(await searchParams), p = { conta: s.conta ?? "", ver: s.ver ?? "" };
  const [todos, custo, a] = await Promise.all([
    q<any>("select c.*, a.display_name conta from coupons c join stripe_accounts a on a.id=c.account_id where ($1='' or c.account_id=$1) order by c.valido desc, c.usos desc, c.created desc", [p.conta]),
    q<any>("select currency, sum(cheio_mes-valor_mes) v, count(*)::int n from subscriptions where status in ('active','past_due') and cheio_mes > valor_mes and ($1='' or account_id=$1) group by 1 order by 2 desc", [p.conta]), alcance("cupons", p.conta)]);
  const l = todos.filter((c) => !p.ver || (p.ver === "valido" ? c.valido : p.ver === "sempre" ? c.valido && c.duracao === "forever" : !c.usos));
  return (
    <>
      <PageHeader title="Cupons" desc="Os descontos que existem em cada conta e o quanto eles tiram da receita por mês." />
      <Bento>
        <Numero titulo="Valendo agora" valor={num(todos.filter((c) => c.valido).length)} nota={`de ${num(todos.length)} criados`} />
        <Numero titulo="Usados" valor={num(todos.reduce((t, c) => t + c.usos, 0))} nota="vezes, desde que foram criados" />
        <Numero titulo="Desconto por mês" valor={custo[0] ? money(custo[0].v, custo[0].currency) : money(0)} nota={custo[0] ? `em ${num(custo[0].n)} ${custo[0].n === 1 ? "assinatura" : "assinaturas"}${custo.slice(1).map((x) => `, mais ${money(x.v, x.currency)}`).join("")}` : "nenhuma assinatura com desconto"} />
        <Numero titulo="Sem data para acabar" valor={num(todos.filter((c) => c.valido && !c.ate && !c.maximo).length)} nota="nem limite de usos: confira se ainda fazem sentido" />
      </Bento>
      <div className="my-4"><Filtros base="/painel/cupons" params={p} chave="ver" opcoes={[["", "Todos"], ["valido", "Valendo"], ["sempre", "Desconto para sempre"], ["parado", "Nunca usados"]]} /></div>
      {l.length ? <TableWrap><table className="tbl"><thead><tr><th>Cupom</th><th>Conta</th><th className="num">Desconto</th><th>Dura</th><th className="num">Usos</th><th>Códigos</th><th>Vale até</th><th /></tr></thead><tbody>{l.map((c) => { const k: { codigo: string; ativo: boolean; usos: number }[] = Array.isArray(c.codigos) ? c.codigos : []; return <tr key={c.account_id + c.id}><td><span className="font-medium">{c.nome ?? c.id}</span>{!c.valido && <span className="ml-2"><Badge>encerrado</Badge></span>}{c.nome && <span className="block font-mono text-[11.5px] text-muted">{c.id}</span>}</td><td className="text-slate">{c.conta}</td><td className="num font-medium">{c.percent ? `${Number(c.percent).toLocaleString("pt-BR")}%` : money(c.amount, c.currency ?? "brl")}</td><td className="text-slate">{c.duracao === "forever" ? "para sempre" : c.duracao === "once" ? "uma vez" : `${c.meses} meses`}</td><td className="num">{num(c.usos)}{c.maximo ? ` de ${num(c.maximo)}` : ""}</td><td className="font-mono text-[12px]">{k.length ? k.slice(0, 4).map((x) => <span key={x.codigo} className={`mr-2 ${x.ativo ? "" : "text-muted line-through"}`} title={`${x.usos} usos`}>{x.codigo}</span>) : <span className="text-muted">sem código</span>}{k.length > 4 && ` e mais ${k.length - 4}`}</td><td className="whitespace-nowrap text-slate">{c.ate ? date(c.ate) : "sem data"}</td><td><LinkStripe conta={c.account_id} resto={`coupons/${encodeURIComponent(c.id)}`}>Stripe</LinkStripe></td></tr>; })}</tbody></table></TableWrap> : <Empty title="Nenhum cupom com esse filtro" />}
      <Alcance a={a} assunto="os cupons" permissao="Coupons e Promotion Codes" />
    </>
  );
}
