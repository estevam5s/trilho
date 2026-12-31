import type { Metadata } from "next";
import Link from "next/link";
import { q } from "@/lib/db";
import { limpar } from "@/lib/params";
import { CLIENTES } from "@/lib/clientes";
import { CHARGE_STATUS, SUB_STATUS, date, money, num } from "@/lib/format";
import { Badge, Empty, PageHeader } from "@/components/painel/ui";
import { Bento, Tile } from "@/components/painel/bento";
import { ListaFatos, type Fato } from "@/components/painel/listas";
import { LinkStripe, Numero } from "@/components/painel/extras";
import { Copiar } from "@/components/painel/copiar";

export const metadata: Metadata = { title: "Cliente" };

export default async function Cliente({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const email = (limpar(await searchParams).email ?? "").trim().toLowerCase();
  const [k, subs, pag, fat, dev] = await Promise.all([
    q<any>(`select k.*, a.display_name conta from ${CLIENTES} k join stripe_accounts a on a.id=k.account_id where k.email=$1 order by k.total desc`, [email]),
    q<any>("select s.*, a.display_name conta, (select string_agg(distinct p.name, ', ') from jsonb_array_elements(s.items) i join products p on p.id=i->>'product') plano from subscriptions s join stripe_accounts a on a.id=s.account_id where lower(s.customer_email)=$1 order by s.created desc", [email]),
    q<any>("select c.*, a.display_name conta from charges c join stripe_accounts a on a.id=c.account_id where lower(c.customer_email)=$1 order by c.created desc limit 100", [email]),
    q<any>("select i.*, a.display_name conta from invoices i join stripe_accounts a on a.id=i.account_id where lower(i.customer_email)=$1 and i.status='open'", [email]),
    q<any>("select r.created, r.amount, r.currency, 'Reembolso' tipo, a.display_name conta from refunds r join charges c on c.id=r.charge_id join stripe_accounts a on a.id=r.account_id where lower(c.customer_email)=$1 union all select d.created, d.amount, d.currency, 'Contestação', a.display_name from disputes d join charges c on c.id=d.charge_id join stripe_accounts a on a.id=d.account_id where lower(c.customer_email)=$1", [email])]);
  if (!email || (!k.length && !subs.length && !fat.length)) return <><PageHeader title="Cliente" /><Empty title="Não achei esse cliente"><Link href="/painel/clientes" className="underline">Ver todos os clientes</Link></Empty></>;
  const nome = k.find((x) => x.nome)?.nome ?? subs.find((x) => x.customer_name)?.customer_name ?? email, moedas = [...new Set(k.map((x) => x.currency as string))].map((m) => { const g = k.filter((x) => x.currency === m); return { m, total: g.reduce((t, x) => t + Number(x.total), 0), mrr: g.reduce((t, x) => t + Number(x.mrr), 0) }; }), primeira = k.map((x) => x.primeiro).filter(Boolean).sort((a, b) => +new Date(a) - +new Date(b))[0];
  const fatos: Fato[] = [
    ...pag.map((c) => ({ at: c.created, tipo: CHARGE_STATUS[c.status]?.label ?? c.status, tom: CHARGE_STATUS[c.status]?.tone, titulo: c.description ?? "Pagamento", detalhe: [c.conta, c.card_brand && `${c.card_brand} final ${c.card_last4}`, c.failure_message].filter(Boolean).join(", "), valor: money(c.amount, c.currency), href: `/painel/contas/${c.account_id}?aba=Pagamentos` })),
    ...dev.map((x) => ({ at: x.created, tipo: x.tipo, tom: "warn" as const, titulo: x.conta, valor: `-${money(x.amount, x.currency)}` })),
    ...subs.flatMap((x) => [{ at: x.created, tipo: "Assinou", tom: "info" as const, titulo: x.plano ?? "Assinatura", detalhe: x.conta }, ...(x.status === "canceled" && (x.ended_at ?? x.canceled_at) ? [{ at: x.ended_at ?? x.canceled_at, tipo: "Saiu", tom: "muted" as const, titulo: x.plano ?? "Assinatura", detalhe: x.conta }] : [])]),
  ].filter((x) => x.at).sort((a, b) => +new Date(b.at) - +new Date(a.at));
  return (
    <>
      <PageHeader title={nome} desc={nome === email ? `Cliente desde ${date(primeira)}` : `${email}, cliente desde ${date(primeira)}`} actions={<><Copiar texto={email} nome="Copiar e-mail" /><Link href="/painel/clientes" className="btn btn-ghost btn-sm">Todos os clientes</Link></>} />
      <Bento>
        <Numero titulo="Pagou em 12 meses" valor={moedas.map((x) => money(x.total, x.m)).join(" e ") || money(0)} nota={`${num(k.reduce((t, x) => t + x.pagos, 0))} pagamentos, já sem reembolsos`} />
        <Numero titulo="Paga por mês" valor={moedas.filter((x) => x.mrr).map((x) => money(x.mrr, x.m)).join(" e ") || "-"} nota={`${num(subs.filter((x) => ["active", "trialing", "past_due"].includes(x.status)).length)} de ${num(subs.length)} assinaturas vivas`} />
        <Numero titulo="Recusas" valor={num(k.reduce((t, x) => t + x.falhas, 0))} tom={k.some((x) => x.falhas) ? "warn" : undefined} nota="cobranças que o banco não aprovou" />
        <Numero titulo="Deve" valor={fat.length ? money(fat.filter((f) => f.currency === fat[0].currency).reduce((t, f) => t + Number(f.falta), 0), fat[0].currency) : "Nada"} tom={fat.length ? "bad" : "ok"} nota={fat.length ? `${num(fat.length)} em aberto` : "nenhuma fatura aberta"} />
        <Tile titulo="Assinaturas" className="sm:col-span-2">{subs.length ? <ul className="divide-y divide-line-2">{subs.map((x) => <li key={x.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5 text-[13.5px]"><span className="min-w-0"><span className="block font-medium [overflow-wrap:anywhere]">{x.plano ?? "Assinatura"}</span><span className="block text-[12px] text-muted">{x.conta}, desde {date(x.created)}{x.cupom && `, cupom ${x.cupom}`}{x.cancel_at_period_end && x.status !== "canceled" && `, acaba em ${date(x.current_period_end)}`}</span></span><span className="flex items-center gap-3"><Badge tone={SUB_STATUS[x.status]?.tone}>{SUB_STATUS[x.status]?.label ?? x.status}</Badge><span className="font-mono">{money(x.valor_mes, x.currency)}</span><LinkStripe conta={x.account_id} resto={`subscriptions/${x.id}`}>Stripe</LinkStripe></span></li>)}</ul> : <p className="text-[13px] text-muted">Só pagamentos avulsos.</p>}</Tile>
        <Tile titulo="Linha do tempo" className="sm:col-span-2"><div className="rolagem max-h-[560px] overflow-y-auto"><ListaFatos itens={fatos} /></div></Tile>
      </Bento>
    </>
  );
}
