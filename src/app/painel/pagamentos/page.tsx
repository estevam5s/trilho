import type { Metadata } from "next";
import { limpar, paginaDe } from "@/lib/params";
import Link from "next/link";
import { q, one } from "@/lib/db";
import { money, date, CHARGE_STATUS } from "@/lib/format";
import { PageHeader, Badge, TableWrap, Empty } from "@/components/painel/ui";
import { Pager } from "@/components/painel/pager";

export const metadata: Metadata = { title: "Pagamentos" };
const PER = 50;

export default async function Pagamentos({ searchParams }: { searchParams: Promise<{ conta?: string; status?: string; q?: string; pagina?: string }> }) {
  const { conta = "", status = "", q: term = "", pagina = "1" } = limpar(await searchParams);
  const page = paginaDe(pagina);
  const where = `($1 = '' or c.account_id = $1) and ($2 = '' or ($2 = 'reembolsado' and c.amount_refunded > 0) or c.status = $2) and ($3 = '' or c.customer_email ilike '%'||$3||'%' or c.description ilike '%'||$3||'%' or c.id = $3)`;
  const [rows, total, sums] = await Promise.all([
    q<{ id: string; amount: string; amount_refunded: string; currency: string; status: string; customer_email: string | null; description: string | null; created: string; card_brand: string | null; card_last4: string | null; failure_message: string | null; account_id: string; display_name: string; disputed: boolean }>(
      `select c.*, a.display_name from charges c join stripe_accounts a on a.id=c.account_id where ${where} order by c.created desc limit ${PER} offset $4`, [conta, status, term, (page - 1) * PER]),
    one<{ n: string }>(`select count(*) n from charges c where ${where}`, [conta, status, term]),
    q<{ currency: string; ok: string; failed: string; refunded: string }>(
      `select currency, coalesce(sum(amount) filter (where status='succeeded'),0) ok, count(*) filter (where status='failed') failed, coalesce(sum(amount_refunded),0) refunded
         from charges c where ($1 = '' or c.account_id = $1) group by currency order by 2 desc`, [conta]),
  ]);
  const chip = (s: string, l: string) => (
    <Link key={s} href={`/painel/pagamentos?${new URLSearchParams({ ...(conta ? { conta } : {}), ...(s ? { status: s } : {}) })}`}
      className={`rounded-full border px-3 py-1 text-[13px] font-medium ${status === s ? "border-indigo bg-indigo-50 text-indigo" : "border-line text-slate hover:bg-soft"}`}>{l}</Link>
  );
  return (
    <>
      <PageHeader title="Pagamentos" desc={sums.length ? sums.map((s) => `${money(s.ok, s.currency)} recebidos em ${s.currency.toUpperCase()}, ${s.failed} falhas, ${money(s.refunded, s.currency)} reembolsados`).join(" · ") + " (12 meses)" : "Cobranças dos últimos 12 meses."} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {chip("", "Todos")}{chip("succeeded", "Pagos")}{chip("failed", "Falhas")}{chip("pending", "Pendentes")}{chip("reembolsado", "Reembolsados")}
        <form className="ml-auto">{conta && <input type="hidden" name="conta" value={conta} />}{status && <input type="hidden" name="status" value={status} />}<input name="q" defaultValue={term} placeholder="E-mail, descrição ou ch_" className="input w-60 py-1.5 text-[13px]" /></form>
      </div>
      {rows.length ? (
        <>
          <TableWrap>
            <table className="tbl">
              <thead><tr><th className="num">Valor</th><th>Situação</th><th>Conta</th><th>Cliente</th><th>Meio</th><th>Data</th></tr></thead>
              <tbody>{rows.map((c) => {
                const st = CHARGE_STATUS[c.status] ?? { label: c.status, tone: "muted" as const };
                return (
                  <tr key={c.id}>
                    <td className="num font-medium">{money(c.amount, c.currency)}{Number(c.amount_refunded) > 0 && <span className="block text-[11.5px] text-warn">-{money(c.amount_refunded, c.currency)} reembolso</span>}</td>
                    <td><Badge tone={st.tone}>{st.label}</Badge>{c.disputed && <span className="ml-1.5"><Badge tone="bad">contestação</Badge></span>}{c.failure_message && <span className="block max-w-[220px] truncate text-[11.5px] text-bad">{c.failure_message}</span>}</td>
                    <td><Link href={`/painel/contas/${c.account_id}?aba=Pagamentos`} className="text-slate hover:text-indigo">{c.display_name}</Link></td>
                    <td className="max-w-[240px] truncate">{c.customer_email ?? c.description ?? "-"}</td>
                    <td className="text-slate">{c.card_brand ? `${c.card_brand} •••• ${c.card_last4}` : "-"}</td>
                    <td className="whitespace-nowrap text-slate">{date(c.created, true)}</td>
                  </tr>
                );
              })}</tbody>
            </table>
          </TableWrap>
          <Pager page={page} total={Number(total?.n)} per={PER} base="/painel/pagamentos" params={{ conta, status, q: term }} />
        </>
      ) : <Empty title="Nenhum pagamento encontrado" />}
    </>
  );
}
