import type { Metadata } from "next";
import { limpar, paginaDe } from "@/lib/params";
import Link from "next/link";
import { q, one } from "@/lib/db";
import { money, date, num, SUB_STATUS } from "@/lib/format";
import { PageHeader, Badge, TableWrap, Empty } from "@/components/painel/ui";
import { Pager } from "@/components/painel/pager";

export const metadata: Metadata = { title: "Assinaturas" };
const PER = 50;

export default async function Assinaturas({ searchParams }: { searchParams: Promise<{ conta?: string; status?: string; q?: string; pagina?: string }> }) {
  const { conta = "", status = "", q: term = "", pagina = "1" } = limpar(await searchParams);
  const page = paginaDe(pagina);
  const where = `($1 = '' or s.account_id = $1) and ($2 = '' or s.status = $2) and ($3 = '' or s.customer_email ilike '%'||$3||'%' or s.customer_name ilike '%'||$3||'%')`;
  const [rows, total, byStatus] = await Promise.all([
    q<{ id: string; customer_email: string | null; customer_name: string | null; status: string; mrr_cents: string; currency: string; current_period_end: string | null; trial_end: string | null; cancel_at_period_end: boolean; created: string; account_id: string; display_name: string; items: { amount: number; interval: string }[] }>(
      `select s.*, a.display_name from subscriptions s join stripe_accounts a on a.id=s.account_id where ${where} order by s.created desc limit ${PER} offset $4`, [conta, status, term, (page - 1) * PER]),
    one<{ n: string }>(`select count(*) n from subscriptions s where ${where}`, [conta, status, term]),
    q<{ status: string; n: string }>(`select status, count(*) n from subscriptions s where ($1 = '' or s.account_id = $1) group by status order by 2 desc`, [conta]),
  ]);
  const link = (s: string) => `/painel/assinaturas?${new URLSearchParams({ ...(conta ? { conta } : {}), ...(s ? { status: s } : {}) })}`;
  return (
    <>
      <PageHeader title="Assinaturas" desc="Todas as assinaturas de todas as contas, das mais novas para as mais antigas." />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Link href={link("")} className={`rounded-full border px-3 py-1 text-[13px] font-medium ${!status ? "border-indigo bg-indigo-50 text-indigo" : "border-line text-slate"}`}>Todas</Link>
        {byStatus.map((b) => (
          <Link key={b.status} href={link(b.status)} className={`rounded-full border px-3 py-1 text-[13px] font-medium ${status === b.status ? "border-indigo bg-indigo-50 text-indigo" : "border-line text-slate hover:bg-soft"}`}>
            {SUB_STATUS[b.status]?.label ?? b.status} <span className="text-muted">{num(b.n)}</span>
          </Link>
        ))}
        <form className="ml-auto">{conta && <input type="hidden" name="conta" value={conta} />}{status && <input type="hidden" name="status" value={status} />}<input name="q" defaultValue={term} placeholder="E-mail ou nome do cliente" className="input w-60 py-1.5 text-[13px]" /></form>
      </div>
      {rows.length ? (
        <>
          <TableWrap>
            <table className="tbl">
              <thead><tr><th>Cliente</th><th>Conta</th><th>Situação</th><th className="num">MRR</th><th>Próxima cobrança</th><th>Criada</th></tr></thead>
              <tbody>{rows.map((s) => {
                const st = SUB_STATUS[s.status] ?? { label: s.status, tone: "muted" as const };
                return (
                  <tr key={s.id}>
                    <td><span className="block">{s.customer_name ?? s.customer_email ?? "-"}</span>{s.customer_name && <span className="text-[12px] text-muted">{s.customer_email}</span>}</td>
                    <td><Link href={`/painel/contas/${s.account_id}?aba=Assinaturas`} className="text-slate hover:text-indigo">{s.display_name}</Link></td>
                    <td><Badge tone={st.tone}>{st.label}</Badge>{s.cancel_at_period_end && <span className="ml-1.5 text-[12px] text-warn">cancela no fim</span>}</td>
                    <td className="num">{Number(s.mrr_cents) ? money(s.mrr_cents, s.currency) : "-"}</td>
                    <td className="whitespace-nowrap">{s.status === "trialing" ? `fim do teste ${date(s.trial_end)}` : ["canceled", "incomplete_expired"].includes(s.status) ? "-" : date(s.current_period_end)}</td>
                    <td className="whitespace-nowrap text-slate">{date(s.created)}</td>
                  </tr>
                );
              })}</tbody>
            </table>
          </TableWrap>
          <Pager page={page} total={Number(total?.n)} per={PER} base="/painel/assinaturas" params={{ conta, status, q: term }} />
        </>
      ) : <Empty title="Nenhuma assinatura encontrada">Quando um cliente assinar um plano em qualquer conta, ele aparece aqui.</Empty>}
    </>
  );
}
