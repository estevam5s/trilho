import type { Metadata } from "next";
import Link from "next/link";
import { q } from "@/lib/db";
import { limpar } from "@/lib/params";
import { date, money, num } from "@/lib/format";
import { alcance } from "@/lib/receita";
import { Badge, Empty, PageHeader, TableWrap } from "@/components/painel/ui";
import { Bento } from "@/components/painel/bento";
import { Alcance, LinkStripe, Numero } from "@/components/painel/extras";
import { Filtros } from "@/components/painel/listas";

export const metadata: Metadata = { title: "Contestações" };
const ST: Record<string, { l: string; t: "ok" | "warn" | "bad" | "info" | "muted" }> = { needs_response: { l: "Responder", t: "bad" }, warning_needs_response: { l: "Responder ao aviso", t: "warn" }, under_review: { l: "Banco analisando", t: "info" }, warning_under_review: { l: "Aviso em análise", t: "info" }, won: { l: "Você ganhou", t: "ok" }, lost: { l: "Você perdeu", t: "muted" }, warning_closed: { l: "Aviso encerrado", t: "muted" }, prevented: { l: "Evitada", t: "ok" } };
const MOTIVO: Record<string, string> = { fraudulent: "não reconhece a compra", duplicate: "cobrança repetida", product_not_received: "não recebeu", product_unacceptable: "diferente do prometido", subscription_canceled: "já tinha cancelado", unrecognized: "não reconheceu o nome", credit_not_processed: "reembolso não chegou", general: "sem motivo certo", requested_by_customer: "pedido do cliente", expired_uncaptured_charge: "reserva vencida" };

export default async function Contestacoes({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const s = limpar(await searchParams), p = { conta: s.conta ?? "", ver: s.ver === "reembolsos" ? "reembolsos" : "" };
  const [d, r, t, a] = await Promise.all([
    q<any>("select d.*, a.display_name conta, c.customer_email email from disputes d join stripe_accounts a on a.id=d.account_id left join charges c on c.id=d.charge_id where ($1='' or d.account_id=$1) order by (d.status in ('needs_response','warning_needs_response')) desc, d.due_by nulls last, d.created desc", [p.conta]),
    q<any>("select r.*, a.display_name conta, c.customer_email email, c.created pago from refunds r join stripe_accounts a on a.id=r.account_id left join charges c on c.id=r.charge_id where ($1='' or r.account_id=$1) order by r.created desc limit 200", [p.conta]),
    q<any>("select currency, count(*) filter (where status='succeeded')::int pagos, coalesce(sum(amount) filter (where status='succeeded'),0) bruto, coalesce(sum(amount_refunded),0) devolvido from charges where ($1='' or account_id=$1) group by 1 order by 2 desc", [p.conta]), alcance(p.ver ? "reembolsos" : "contestacoes", p.conta)]);
  const responder = d.filter((x) => x.status.endsWith("needs_response")), fim = d.filter((x) => ["won", "lost"].includes(x.status)), ganhas = fim.filter((x) => x.status === "won").length, ano = d.filter((x) => new Date(x.created).getTime() > Date.now() - 365 * 86400_000).length, pagos = t.reduce((n, x) => n + x.pagos, 0), pc = pagos ? (ano / pagos) * 100 : 0, m = t[0];
  const prazo = (x: any) => { if (!x.due_by || !x.status.endsWith("needs_response")) return "-"; const h = (new Date(x.due_by).getTime() - Date.now()) / 3600_000; return <span className={h < 72 ? "text-bad" : ""}>{date(x.due_by, true)}<span className="block text-[11.5px]">{h < 0 ? "prazo vencido" : h < 48 ? `faltam ${Math.floor(h)} h` : `faltam ${Math.floor(h / 24)} dias`}</span></span>; };
  return (
    <>
      <PageHeader title="Contestações" desc="Quando o cliente pede o dinheiro de volta ao banco, e o que você mesmo devolveu." />
      <Bento>
        <Numero titulo="Para responder" valor={num(responder.length)} tom={responder.length ? "bad" : "ok"} nota={responder.length ? "sem resposta no prazo, o banco devolve ao cliente" : "nada esperando você"} />
        <Numero titulo="Em 12 meses" valor={pagos ? `${pc.toFixed(2).replace(".", ",")}%` : "-"} tom={pc >= 0.75 ? "bad" : undefined} nota={`${num(ano)} em ${num(pagos)} pagamentos. Perto de 0,75% as bandeiras começam a vigiar a conta.`} />
        <Numero titulo="Ganhas" valor={fim.length ? `${ganhas} de ${fim.length}` : "-"} nota={fim.length ? "das que já terminaram" : "nenhuma terminou ainda"} />
        <Numero titulo="Devolvido em 12 meses" valor={m ? money(m.devolvido, m.currency) : "-"} nota={m && Number(m.bruto) ? `${((Number(m.devolvido) / Number(m.bruto)) * 100).toFixed(1).replace(".", ",")}% do que entrou em ${m.currency.toUpperCase()}` : "nenhum pagamento"} />
      </Bento>
      <div className="my-4"><Filtros base="/painel/contestacoes" params={p} chave="ver" opcoes={[["", `Contestações ${d.length}`], ["reembolsos", `Reembolsos ${r.length}`]]} /></div>
      {!p.ver ? d.length ? <TableWrap><table className="tbl"><thead><tr><th>Situação</th><th className="num">Valor</th><th>Cliente</th><th>Motivo</th><th>Conta</th><th>Responder até</th><th>Aberta em</th><th /></tr></thead><tbody>{d.map((x) => <tr key={x.id}><td><Badge tone={ST[x.status]?.t}>{ST[x.status]?.l ?? x.status}</Badge>{x.enviada && <span className="block text-[11.5px] text-muted">resposta enviada</span>}</td><td className="num font-medium">{money(x.amount, x.currency)}</td><td className="max-w-[220px] truncate">{x.email ? <Link href={`/painel/clientes/ver?email=${encodeURIComponent(x.email)}`} className="hover:underline">{x.email}</Link> : "Sem identificação"}</td><td className="text-slate">{MOTIVO[x.reason] ?? x.reason ?? "não informado"}</td><td className="text-slate">{x.conta}</td><td className="whitespace-nowrap">{prazo(x)}</td><td className="whitespace-nowrap text-slate">{date(x.created)}</td><td><LinkStripe conta={x.account_id} resto={`disputes/${x.id}`}>{x.status.endsWith("needs_response") ? "Responder" : "Ver"}</LinkStripe></td></tr>)}</tbody></table></TableWrap> : <Empty title="Nenhuma contestação lida" />
        : r.length ? <TableWrap><table className="tbl"><thead><tr><th className="num">Valor</th><th>Situação</th><th>Cliente</th><th>Motivo</th><th>Conta</th><th>Pagou em</th><th>Devolvido em</th></tr></thead><tbody>{r.map((x) => <tr key={x.id}><td className="num font-medium">{money(x.amount, x.currency)}</td><td><Badge tone={x.status === "succeeded" ? "ok" : x.status === "failed" ? "bad" : "info"}>{{ succeeded: "Devolvido", pending: "A caminho", failed: "Falhou", canceled: "Cancelado", requires_action: "Precisa de ação" }[x.status as string] ?? x.status}</Badge></td><td className="max-w-[220px] truncate">{x.email ? <Link href={`/painel/clientes/ver?email=${encodeURIComponent(x.email)}`} className="hover:underline">{x.email}</Link> : "Sem identificação"}</td><td className="text-slate">{x.falha ? `falhou: ${x.falha}` : MOTIVO[x.reason] ?? "não informado"}</td><td className="text-slate">{x.conta}</td><td className="whitespace-nowrap text-slate">{date(x.pago)}</td><td className="whitespace-nowrap text-slate">{date(x.created)}</td></tr>)}</tbody></table></TableWrap> : <Empty title="Nenhum reembolso em 12 meses" />}
      <Alcance a={a} assunto={p.ver ? "os reembolsos" : "as contestações"} permissao={p.ver ? "Charges and Refunds" : "Disputes"} />
    </>
  );
}
