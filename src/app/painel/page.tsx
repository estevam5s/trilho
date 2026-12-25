import type { Metadata } from "next";
import Link from "next/link";
import { q, one } from "@/lib/db";
import { money, num, ago, pct, CHARGE_STATUS } from "@/lib/format";
import { issues } from "@/lib/checks";
import { requireAdmin } from "@/lib/auth";
import { SyncButton } from "@/components/painel/client";
import { Bento, Bloco, Heroi, Leque, Linha, Mais, Medidor, Partes, Tile } from "@/components/painel/bento";
import { ListaFatos, ListaPendencias } from "@/components/painel/listas";

export const metadata: Metadata = { title: "Visão geral" };

export default async function Overview({ searchParams }: { searchParams: Promise<{ conta?: string }> }) {
  const c = (await searchParams).conta || null;
  const f = (col = "account_id") => `($1::text is null or ${col} = $1)`;
  const admin = await requireAdmin();
  // moeda principal: a que mais aparece nas assinaturas e, se não houver, nos pagamentos
  const cur = (await one<{ m: string }>(`select currency m from (select currency from subscriptions where status in ('active','past_due') and currency is not null and ${f()} union all select currency from charges where status='succeeded' and ${f()}) x group by 1 order by count(*) desc limit 1`, [c]))?.m ?? "brl";
  const [mrr, subs, dias, k, contas, saldos, recentes, todas] = await Promise.all([
    q<{ currency: string; v: string }>(`select currency, sum(mrr_cents) v from subscriptions where status in ('active','past_due') and currency is not null and ${f()} group by 1`, [c]),
    q<{ status: string; n: number }>(`select status, count(*)::int n from subscriptions where ${f()} group by 1`, [c]),
    q<{ d: string; v: string; f: number }>(`select to_char(g.d,'YYYY-MM-DD') d, coalesce(sum(x.amount-x.amount_refunded) filter (where x.status='succeeded'),0) v, count(x.id) filter (where x.status='failed')::int f
        from generate_series((now() at time zone 'America/Sao_Paulo')::date - 364, (now() at time zone 'America/Sao_Paulo')::date, interval '1 day') g(d) left join charges x on (x.created at time zone 'America/Sao_Paulo')::date=g.d::date and x.currency=$2 and ${f("x.account_id")} group by 1 order by 1`, [c, cur]),
    one<Record<string, string>>(`select (select count(*) from stripe_accounts where ${f("id")}) contas, (select count(*) from stripe_accounts where key_enc is not null and ${f("id")}) com_chave, (select count(*) from stripe_accounts where charges_enabled and ${f("id")}) cobram,
        (select max(last_sync_at) from stripe_accounts where ${f("id")}) ultima, (select coalesce(sum(customers_total),0) from stripe_accounts where ${f("id")}) clientes,
        (select count(*) from charges where status='succeeded' and created > now()-interval '30 days' and ${f()}) pagos, (select count(*) from charges where status in ('succeeded','failed') and created > now()-interval '30 days' and ${f()}) tentativas,
        (select count(*) from subscriptions where created > now()-interval '30 days' and ${f()}) novas, (select count(*) from subscriptions where canceled_at > now()-interval '30 days' and ${f()}) canceladas`, [c]),
    q<{ id: string; nome: string; login: string; mrr: string; rev: string; n: number }>(`select a.id, a.display_name nome, coalesce(l.label,'Outro login') login, coalesce((select sum(mrr_cents) from subscriptions s where s.account_id=a.id and s.currency=$2 and s.status in ('active','past_due')),0) mrr,
        coalesce((select sum(amount-amount_refunded) from charges x where x.account_id=a.id and x.currency=$2 and x.status='succeeded'),0) rev, (select count(*)::int from subscriptions s where s.account_id=a.id and s.status in ('active','past_due','trialing')) n
        from stripe_accounts a left join stripe_logins l on l.email=a.dashboard_login where ${f("a.id")} order by 4 desc, 5 desc, lower(a.display_name)`, [c, cur]),
    q<{ currency: string; a: string; p: string }>(`select currency, sum(available) a, sum(pending) p from balances where ${f()} group by 1 order by (currency=$2) desc, 2 desc`, [c, cur]),
    q<any>(`select x.*, a.display_name nome from charges x join stripe_accounts a on a.id=x.account_id where ${f("x.account_id")} order by x.created desc limit 7`, [c]),
    issues(),
  ]);
  const n = (x: string) => Number(k?.[x] ?? 0), sub = (...s: string[]) => subs.filter((x) => s.includes(x.status)).reduce((t, x) => t + x.n, 0);
  const d = dias.map((x) => ({ d: x.d, v: Number(x.v), ruim: x.f > 0 })), soma = (l: typeof d) => l.reduce((s, x) => s + x.v, 0);
  const r30 = soma(d.slice(-30)), a30 = soma(d.slice(-60, -30)), var30 = pct(r30, a30);
  const M = Number(mrr.find((x) => x.currency === cur)?.v ?? 0), outras = mrr.filter((x) => x.currency !== cur && Number(x.v) > 0);
  const pend = todas.filter((i) => !c || i.account_id === c), graves = pend.filter((i) => i.level === "bad").length, avisos = pend.filter((i) => i.level === "warn").length;
  const sx = c ? `?conta=${encodeURIComponent(c)}` : "", fmt = { t: "moeda" as const, m: cur };
  const vivas = sub("active", "trialing", "past_due", "unpaid");
  return (
    <Bento>
      <Heroi nome={admin.name} frase={<>Última leitura {ago(k?.ultima)}. {n("com_chave")} de {n("contas")} contas se atualizam sozinhas.</>} rotulo={`Receita em 30 dias, ${cur.toUpperCase()}`} valor={r30} fmt={fmt}
        nota={a30 ? `${var30 >= 0 ? "+" : ""}${var30.toFixed(1).replace(".", ",")}% sobre antes` : undefined} notaBoa={a30 ? var30 >= 0 : undefined} dias={d.slice(-30)} unidade="receita por dia" acoes={<><SyncButton accountId={c ?? undefined} />{c && <Link href={`/painel/contas/${c}`} className="btn btn-ghost btn-sm">Abrir a conta</Link>}</>} />
      <Leque titulo="Contas" acao={<Mais href="/painel/contas">Todas</Mais>} itens={contas.map((x) => ({ id: x.id, nome: x.nome, final: `${x.n} assin.`, detalhe: Number(x.mrr) ? "por mês em assinaturas" : "recebido em 12 meses", valor: money(Number(x.mrr) || x.rev, cur, { compact: true }), href: `/painel/contas/${x.id}` }))} />
      <Medidor titulo="Saúde" href={`/painel/falhas${sx}`} medidas={[
        { nome: "Pagos", valor: n("pagos"), total: n("tentativas"), texto: `${n("pagos")}/${n("tentativas")}`, nota: "cobranças aprovadas em 30 dias" },
        { nome: "Em dia", valor: sub("active", "trialing"), total: vivas, texto: `${sub("active", "trialing")}/${vivas}`, nota: "assinaturas sem atraso" },
        { nome: "Contas", valor: n("cobram"), total: n("contas"), texto: `${n("cobram")}/${n("contas")}`, nota: "contas liberadas para cobrar" },
      ]} />
      <Linha titulo={`Receita líquida, ${cur.toUpperCase()}`} dias={d} fmt={fmt} periodos={[7, 30, 90, 180]} />
      <Partes titulo="Receita recorrente por mês" fmt={fmt} total={money(M, cur)} itens={contas.map((x) => ({ nome: x.nome, valor: Number(x.mrr), href: `/painel/contas/${x.id}` }))} acao={<Mais href={`/painel/assinaturas${sx}`} />} />
      <Bloco titulo="Pendências" valor={graves ? num(graves) : num(pend.length)} texto={graves ? <>graves para resolver, mais {avisos} avisos</> : <>nenhuma grave, {avisos} avisos</>} href={`/painel/pendencias${sx}`} chamada="Resolver agora" />
      <Tile titulo="Assinaturas" acao={<Mais href={`/painel/assinaturas${sx}`} />}><p className="font-mono text-[26px] font-semibold leading-none">{num(sub("active"))}</p><p className="mt-1 text-[12.5px] text-muted">ativas, e {num(sub("trialing"))} em teste</p>
        <ul className="mt-4 space-y-1.5 text-[13px]">{[["Novas em 30 dias", num(n("novas"))], ["Canceladas em 30 dias", num(n("canceladas"))], ["Por ano, no ritmo de hoje", money(M * 12, cur, { compact: true })], ["Clientes nas contas", num(n("clientes"))], ...outras.map((o) => [`Também em ${o.currency.toUpperCase()}`, `${money(o.v, o.currency)}/mês`])].map(([a, b]) => <li key={a} className="flex justify-between gap-3"><span className="text-slate">{a}</span><span className="font-mono">{b}</span></li>)}</ul></Tile>
      <Tile titulo="Saldo na Stripe" acao={<Mais href={`/painel/saldos${sx}`} />}>{saldos.length ? <ul className="space-y-3">{saldos.slice(0, 4).map((s) => <li key={s.currency}><p className="font-mono text-[20px] font-semibold tabular-nums">{money(s.a, s.currency)}</p><p className="text-[12px] text-muted">disponível, e {money(s.p, s.currency)} a liberar</p></li>)}</ul> : <p className="text-[13px] text-muted">Nenhum saldo lido ainda.</p>}</Tile>
      <Tile titulo="Precisa de atenção" className="sm:col-span-2" acao={<Mais href={`/painel/pendencias${sx}`}>{`Todas (${pend.length})`}</Mais>}><ListaPendencias itens={pend.slice(0, 6)} /></Tile>
      <Tile titulo="Últimos pagamentos" className="sm:col-span-2" acao={<Mais href={`/painel/pagamentos${sx}`} />}>
        <ListaFatos itens={recentes.map((x) => ({ at: x.created, tipo: CHARGE_STATUS[x.status]?.label ?? x.status, tom: CHARGE_STATUS[x.status]?.tone, titulo: x.customer_email ?? x.description ?? "Sem identificação", detalhe: x.failure_message ? `${x.nome}. ${x.failure_message}` : x.nome, valor: money(x.amount, x.currency), href: `/painel/contas/${x.account_id}?aba=Pagamentos` }))} />
      </Tile>
    </Bento>
  );
}
