import type { Metadata } from "next";
import Link from "next/link";
import { q } from "@/lib/db";
import { money, INTERVAL } from "@/lib/format";
import { PageHeader, Badge, TableWrap, Empty, AccountDot } from "@/components/painel/ui";

export const metadata: Metadata = { title: "Produtos" };

export default async function Produtos({ searchParams }: { searchParams: Promise<{ conta?: string; q?: string; status?: string }> }) {
  const { conta = "", q: term = "", status = "ativos" } = await searchParams;
  const rows = await q<{ id: string; name: string; active: boolean; source: string; account_id: string; display_name: string; prices: { amount: number | null; currency: string; interval: string | null; count: number | null; trial: number | null; active: boolean }[] | null }>(
    `select p.id, p.name, p.active, p.source, p.account_id, a.display_name,
       (select json_agg(json_build_object('amount', x.unit_amount, 'currency', x.currency, 'interval', x.recurring_interval, 'count', x.interval_count, 'trial', x.trial_days, 'active', x.active) order by x.unit_amount nulls last)
          from prices x where x.product_id = p.id) prices
     from products p join stripe_accounts a on a.id = p.account_id
     where ($1 = '' or p.account_id = $1) and ($2 = '' or p.name ilike '%'||$2||'%' or a.display_name ilike '%'||$2||'%')
       and ($3 = 'todos' or ($3 = 'ativos' and p.active) or ($3 = 'arquivados' and not p.active))
     order by lower(a.display_name), p.name`, [conta, term, status]);
  const qs = (s: string) => `/painel/produtos?${new URLSearchParams({ ...(conta ? { conta } : {}), ...(term ? { q: term } : {}), status: s })}`;
  return (
    <>
      <PageHeader title="Catálogo de produtos" desc={`${rows.length} produtos ${conta ? "nesta conta" : `em ${new Set(rows.map((r) => r.account_id)).size} contas`}.`} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {["ativos", "arquivados", "todos"].map((s) => (
          <Link key={s} href={qs(s)} className={`rounded-full border px-3 py-1 text-[13px] font-medium ${status === s ? "border-indigo bg-indigo-50 text-indigo" : "border-line text-slate hover:bg-soft"}`}>{s.charAt(0).toUpperCase() + s.slice(1)}</Link>
        ))}
        <form className="ml-auto">{conta && <input type="hidden" name="conta" value={conta} />}<input type="hidden" name="status" value={status} /><input name="q" defaultValue={term} placeholder="Pesquisar produtos" className="input w-60 py-1.5 text-[13px]" /></form>
      </div>
      {rows.length ? (
        <TableWrap>
          <table className="tbl">
            <thead><tr><th>Produto</th><th>Conta</th><th>Preços</th><th>Situação</th></tr></thead>
            <tbody>{rows.map((p) => (
              <tr key={p.id}>
                <td><span className="flex items-center gap-2.5"><AccountDot name={p.name} /><span className="font-medium">{p.name}</span></span></td>
                <td><Link href={`/painel/contas/${p.account_id}?aba=Produtos`} className="text-slate hover:text-indigo">{p.display_name}</Link></td>
                <td>
                  <span className="flex flex-wrap gap-1.5">
                    {(p.prices ?? []).filter((x) => x.active).map((x, i) => (
                      <span key={i} className="rounded border border-line px-1.5 py-0.5 text-[12.5px] tabular">
                        {x.amount === null ? "livre" : money(x.amount, x.currency)}<span className="text-muted">{x.interval ? `/${INTERVAL[x.interval]}` : ""}</span>
                      </span>
                    ))}
                    {p.source === "navegador" && <span className="text-[12.5px] text-muted">preços não lidos</span>}
                  </span>
                </td>
                <td>{p.active ? <Badge tone="ok">ativo</Badge> : <Badge>arquivado</Badge>}{p.source === "navegador" && <span className="ml-1.5"><Badge tone="warn">navegador</Badge></span>}</td>
              </tr>
            ))}</tbody>
          </table>
        </TableWrap>
      ) : <Empty title="Nenhum produto encontrado" />}
    </>
  );
}
