import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, ChevronRight, KeyRound, Webhook, XCircle, CircleSlash } from "lucide-react";
import { q, one } from "@/lib/db";
import { money, num, pct, date, ago, CHARGE_STATUS } from "@/lib/format";
import { Card, PageHeader, Stat, Badge, BarList, AccountDot, Empty } from "@/components/painel/ui";
import { AreaChart } from "@/components/painel/chart";
import { SyncButton } from "@/components/painel/client";

export const metadata: Metadata = { title: "Visão geral" };

const PERIODS = { "7": 7, "30": 30, "90": 90, "365": 365 } as const;

export default async function Overview({ searchParams }: { searchParams: Promise<{ conta?: string; periodo?: string }> }) {
  const sp = await searchParams;
  const conta = sp.conta || null;
  const days = PERIODS[(sp.periodo as keyof typeof PERIODS) ?? "30"] ?? 30;
  const f = (alias: string, i: number) => `($${i}::text is null or ${alias}account_id = $${i})`;

  const cur = (await one<{ currency: string }>(
    `select currency from charges where status='succeeded' and ${f("", 1)} group by currency order by sum(amount) desc limit 1`, [conta]))?.currency ?? "brl";

  const [mrr, subs, rev, failed, balances, series, byAcc, recent, attention, accCount, customers, newSubs] = await Promise.all([
    q<{ currency: string; mrr: string }>(`select currency, sum(mrr_cents) mrr from subscriptions where ${f("", 1)} and status in ('active','past_due') group by currency order by 2 desc`, [conta]),
    q<{ status: string; n: string }>(`select status, count(*) n from subscriptions where ${f("", 1)} group by status`, [conta]),
    one<{ now: string; prev: string; refunds: string }>(
      `select coalesce(sum(amount - amount_refunded) filter (where created > now() - make_interval(days => $3)),0) now,
              coalesce(sum(amount - amount_refunded) filter (where created <= now() - make_interval(days => $3) and created > now() - make_interval(days => $3*2)),0) prev,
              coalesce(sum(amount_refunded) filter (where created > now() - make_interval(days => $3)),0) refunds
         from charges where status='succeeded' and currency=$2 and ${f("", 1)}`, [conta, cur, days]),
    one<{ n: string; total: string }>(`select count(*) n, coalesce(sum(amount),0) total from charges where status='failed' and created > now() - make_interval(days => $2) and ${f("", 1)}`, [conta, days]),
    q<{ currency: string; available: string; pending: string }>(`select currency, sum(available) available, sum(pending) pending from balances where ${f("", 1)} group by currency order by 2 desc`, [conta]),
    q<{ d: string; v: string; v2: string }>(
      `with days as (select generate_series(current_date - ($3::int - 1), current_date, interval '1 day')::date d)
       select to_char(days.d,'YYYY-MM-DD') d,
         coalesce((select sum(amount - amount_refunded) from charges c where c.status='succeeded' and c.currency=$2 and ${f("c.", 1)} and (c.created at time zone 'America/Sao_Paulo')::date = days.d),0) v,
         coalesce((select sum(amount - amount_refunded) from charges c where c.status='succeeded' and c.currency=$2 and ${f("c.", 1)} and (c.created at time zone 'America/Sao_Paulo')::date = days.d - $3::int),0) v2
       from days order by days.d`, [conta, cur, days]),
    q<{ id: string; display_name: string; mrr: string; rev: string }>(
      `select a.id, a.display_name,
         coalesce((select sum(mrr_cents) from subscriptions s where s.account_id=a.id and s.currency=$1 and s.status in ('active','past_due')),0) mrr,
         coalesce((select sum(amount-amount_refunded) from charges c where c.account_id=a.id and c.currency=$1 and c.status='succeeded' and c.created > now() - make_interval(days => $2)),0) rev
       from stripe_accounts a order by 3 desc, 4 desc`, [cur, days]),
    q<{ id: string; amount: string; currency: string; status: string; customer_email: string | null; description: string | null; created: string; display_name: string; account_id: string; failure_message: string | null }>(
      `select c.id, c.amount, c.currency, c.status, c.customer_email, c.description, c.created, a.display_name, a.id account_id, c.failure_message
         from charges c join stripe_accounts a on a.id=c.account_id where ${f("c.", 1)} order by c.created desc limit 8`, [conta]),
    q<{ id: string; display_name: string; kind: string; detail: string }>(
      `select id, display_name, 'erro' kind, coalesce(last_sync_error,'') detail from stripe_accounts where last_sync_status='erro' and ${f("", 1).replace("account_id", "id")}
       union all select id, display_name, 'sem_chave', coalesce(notes,'') from stripe_accounts where key_enc is null and ${f("", 1).replace("account_id", "id")}
       union all select a.id, a.display_name, 'webhook', w.url from webhook_endpoints w join stripe_accounts a on a.id=w.account_id where w.status <> 'enabled' and ${f("a.", 1).replace("a.account_id", "a.id")}
       union all select id, display_name, 'cobranca_off', '' from stripe_accounts where charges_enabled = false and ${f("", 1).replace("account_id", "id")}
       union all select a.id, a.display_name, 'atrasada', coalesce(s.customer_email, s.customer_id) from subscriptions s join stripe_accounts a on a.id=s.account_id where s.status in ('past_due','unpaid') and ${f("a.", 1).replace("a.account_id", "a.id")}
       limit 30`, [conta]),
    one<{ total: string; synced: string; last: string | null }>(`select count(*) total, count(*) filter (where last_sync_status in ('ok','parcial')) synced, max(last_sync_at) last from stripe_accounts where ${f("", 1).replace("account_id", "id")}`, [conta]),
    one<{ n: string }>(`select coalesce(sum(customers_total),0) n from stripe_accounts where ${f("", 1).replace("account_id", "id")}`, [conta]),
    one<{ created: string; canceled: string }>(
      `select count(*) filter (where created > now() - make_interval(days => $2)) created,
              count(*) filter (where canceled_at > now() - make_interval(days => $2)) canceled from subscriptions where ${f("", 1)}`, [conta, days]),
  ]);

  const subN = (s: string) => Number(subs.find((x) => x.status === s)?.n ?? 0);
  const mrrMain = Number(mrr.find((m) => m.currency === cur)?.mrr ?? 0);
  const otherMrr = mrr.filter((m) => m.currency !== cur && Number(m.mrr) > 0);
  const delta = pct(Number(rev?.now), Number(rev?.prev));
  const accName = conta ? byAcc.find((a) => a.id === conta)?.display_name : null;
  const fmt = (v: number) => money(v, cur, { compact: true });
  const periodHref = (p: string) => `/painel?${new URLSearchParams({ ...(conta ? { conta } : {}), periodo: p })}`;

  return (
    <>
      <PageHeader
        title={accName ? accName : "Visão geral"}
        desc={<>{num(accCount?.synced)} de {num(accCount?.total)} contas lidas pela API. Última leitura {ago(accCount?.last)}.</>}
        actions={<><SyncButton accountId={conta ?? undefined} />{conta && <Link href={`/painel/contas/${conta}`} className="btn btn-ghost btn-sm py-1.5">Abrir conta <ChevronRight className="size-3.5" /></Link>}</>}
      />

      <div className="mb-5 flex gap-1 text-[13px]">
        {Object.keys(PERIODS).map((p) => (
          <Link key={p} href={periodHref(p)} className={`rounded-md px-2.5 py-1 font-medium ${String(days) === p ? "bg-indigo-50 text-indigo" : "text-slate hover:bg-soft"}`}>
            {p === "365" ? "12 meses" : `${p} dias`}
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-x-6 gap-y-6 rounded-lg border border-line bg-white p-5 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="MRR" value={money(mrrMain, cur)} sub={otherMrr.length ? otherMrr.map((m) => money(m.mrr, m.currency)).join(" + ") : `ARR ${money(mrrMain * 12, cur, { compact: true })}`} />
        <Stat label={`Receita líquida, ${days} d`} value={money(rev?.now, cur)} sub={`${delta >= 0 ? "+" : ""}${delta.toFixed(1)}% sobre o período anterior`} tone={delta > 0 ? "up" : delta < 0 ? "down" : undefined} />
        <Stat label="Assinaturas ativas" value={num(subN("active"))} sub={`${num(subN("trialing"))} em teste`} />
        <Stat label="Atrasadas" value={num(subN("past_due") + subN("unpaid"))} sub={`${num(newSubs?.created)} novas e ${num(newSubs?.canceled)} canceladas em ${days} d`} />
        <Stat label="Clientes" value={num(customers?.n)} sub="soma de todas as contas" />
        <Stat label={`Falhas, ${days} d`} value={num(failed?.n)} sub={Number(failed?.n) ? money(failed?.total, cur) + " recusados" : "nenhuma cobrança recusada"} tone={Number(failed?.n) ? "down" : undefined} />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        <Card className="xl:col-span-2" title={`Receita por dia, em ${cur.toUpperCase()}`} action={<span className="flex items-center gap-3 text-[12px] text-muted"><span className="flex items-center gap-1.5"><span className="h-0.5 w-3 bg-indigo" />atual</span><span className="flex items-center gap-1.5"><span className="h-0.5 w-3 border-t border-dashed border-faint" />anterior</span></span>}>
          {series.some((s) => Number(s.v) || Number(s.v2)) ? (
            <AreaChart data={series.map((s) => ({ d: s.d, v: Number(s.v), v2: Number(s.v2) }))} format={(v) => money(v, cur)} />
          ) : (
            <Empty title="Sem pagamentos neste período">Quando as contas receberem, o gráfico aparece aqui.</Empty>
          )}
          {Number(rev?.refunds) > 0 && <p className="mt-3 text-[12.5px] text-muted">Reembolsos no período: {money(rev?.refunds, cur)} (já descontados).</p>}
        </Card>
        <Card title="Saldo na Stripe">
          {balances.length ? (
            <ul className="space-y-3">
              {balances.map((b) => (
                <li key={b.currency} className="flex items-baseline justify-between gap-3">
                  <span className="text-[13px] font-medium text-slate">{b.currency.toUpperCase()}</span>
                  <span className="text-right">
                    <span className="block text-[17px] font-semibold tabular">{money(b.available, b.currency)}</span>
                    <span className="block text-[12px] text-muted tabular">{money(b.pending, b.currency)} pendente</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : <p className="text-[14px] text-slate">Nenhum saldo lido ainda.</p>}
        </Card>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        {!conta && (
          <Card title={`MRR por conta (${cur.toUpperCase()})`} action={<Link href="/painel/contas" className="text-[13px] font-medium text-indigo">Todas as contas</Link>}>
            {byAcc.some((a) => Number(a.mrr) > 0) ? (
              <BarList format={(v) => fmt(v)} rows={byAcc.filter((a) => Number(a.mrr) > 0).slice(0, 10).map((a) => ({
                label: <><AccountDot name={a.display_name} /> {a.display_name}</>, value: Number(a.mrr), href: `/painel?conta=${a.id}`,
              }))} />
            ) : <Empty title="Nenhuma assinatura recorrente ativa">As contas ainda não têm assinaturas pagas em {cur.toUpperCase()}.</Empty>}
          </Card>
        )}
        <Card title="Precisa de atenção" className={conta ? "xl:col-span-2" : ""}>
          {attention.length ? (
            <ul className="divide-y divide-line-2">
              {attention.map((t, i) => {
                const meta = {
                  erro: { I: XCircle, c: "text-bad", l: "Leitura com erro" },
                  sem_chave: { I: KeyRound, c: "text-warn", l: "Sem chave de API" },
                  webhook: { I: Webhook, c: "text-warn", l: "Webhook desligado" },
                  cobranca_off: { I: CircleSlash, c: "text-bad", l: "Cobranças desativadas pela Stripe" },
                  atrasada: { I: AlertTriangle, c: "text-warn", l: "Assinatura atrasada" },
                }[t.kind as "erro"]!;
                return (
                  <li key={i}>
                    <Link href={`/painel/contas/${t.id}`} className="flex items-start gap-3 py-2.5 hover:bg-soft">
                      <meta.I className={`mt-0.5 size-4 shrink-0 ${meta.c}`} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13.5px] font-medium">{t.display_name} <span className="font-normal text-slate">· {meta.l}</span></span>
                        {t.detail && <span className="block truncate text-[12.5px] text-muted">{t.detail}</span>}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : <p className="text-[14px] text-slate">Nada pendente. Todas as contas leram sem erro.</p>}
        </Card>
      </div>

      <Card className="mt-5" pad={false} title="Últimos pagamentos" action={<Link href={`/painel/pagamentos${conta ? `?conta=${conta}` : ""}`} className="text-[13px] font-medium text-indigo">Ver todos</Link>}>
        {recent.length ? (
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead><tr><th className="num">Valor</th><th>Situação</th><th>Cliente</th><th>Conta</th><th>Data</th></tr></thead>
              <tbody>
                {recent.map((c) => {
                  const st = CHARGE_STATUS[c.status] ?? { label: c.status, tone: "muted" as const };
                  return (
                    <tr key={c.id}>
                      <td className="num font-medium">{money(c.amount, c.currency)}</td>
                      <td><Badge tone={st.tone}>{st.label}</Badge></td>
                      <td className="max-w-[260px] truncate text-slate">{c.customer_email ?? c.description ?? "—"}</td>
                      <td><Link href={`/painel/contas/${c.account_id}`} className="hover:text-indigo">{c.display_name}</Link></td>
                      <td className="whitespace-nowrap text-slate">{date(c.created, true)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : <div className="p-5"><Empty title="Nenhum pagamento nos últimos 12 meses" /></div>}
      </Card>
    </>
  );
}
