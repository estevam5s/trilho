import type { Metadata } from "next";
import { limpar } from "@/lib/params";
import Link from "next/link";
import { q } from "@/lib/db";
import { money, INTERVAL } from "@/lib/format";
import { PageHeader, Badge, Empty } from "@/components/painel/ui";
import { ProductImage, CoverImage } from "@/components/painel/product-image";
import { logoUrl } from "@/lib/logo";

export const metadata: Metadata = { title: "Produtos" };

export default async function Produtos({ searchParams }: { searchParams: Promise<{ conta?: string; q?: string; status?: string; login?: string; ver?: string }> }) {
  const { conta = "", q: term = "", status = "ativos", login = "", ver = "grade" } = limpar(await searchParams);
  const rows = await q<{ id: string; name: string; active: boolean; source: string; account_id: string; display_name: string; image: string | null; fallback: string | null; login: string | null; has_logo: boolean; prices: { amount: number | null; currency: string; interval: string | null; count: number | null; trial: number | null; active: boolean }[] | null }>(
    `select p.id, p.name, p.active, p.source, p.account_id, a.display_name, a.dashboard_login login, p.images->>0 image, a.logo is not null has_logo,
       (select x.images->>0 from products x where x.account_id = p.account_id and jsonb_array_length(x.images) > 0 order by x.active desc, x.created limit 1) fallback,
       (select json_agg(json_build_object('amount', x.unit_amount, 'currency', x.currency, 'interval', x.recurring_interval, 'count', x.interval_count, 'trial', x.trial_days, 'active', x.active) order by x.unit_amount nulls last)
          from prices x where x.product_id = p.id) prices
     from products p join stripe_accounts a on a.id = p.account_id
     where ($1 = '' or p.account_id = $1) and ($2 = '' or p.name ilike '%'||$2||'%' or a.display_name ilike '%'||$2||'%')
       and ($3 = 'todos' or ($3 = 'ativos' and p.active) or ($3 = 'arquivados' and not p.active))
       and ($4 = '' or coalesce(a.dashboard_login, 'nenhum') = $4)
     order by lower(a.display_name), p.active desc, p.name`, [conta, term, status, login]);
  const logins = await q<{ email: string; label: string }>("select email, label from stripe_logins order by email");
  const qs = (o: Record<string, string>) => `/painel/produtos?${new URLSearchParams(Object.entries({ conta, q: term, status, login, ver, ...o }).filter(([, v]) => v) as [string, string][])}`;
  const groups = new Map<string, typeof rows>();
  for (const r of rows) { const k = r.account_id; groups.set(k, [...(groups.get(k) ?? []), r]); }
  return (
    <>
      <PageHeader title="Catálogo de produtos" desc={`${rows.length} produtos ${conta ? "nesta conta" : `em ${new Set(rows.map((r) => r.account_id)).size} contas`}.`} />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {["ativos", "arquivados", "todos"].map((x) => (
          <Link key={x} href={qs({ status: x })} className={`rounded-full border px-3 py-1 text-[13px] font-medium ${status === x ? "border-indigo bg-indigo-50 text-indigo" : "border-line text-slate hover:bg-soft"}`}>{x.charAt(0).toUpperCase() + x.slice(1)}</Link>
        ))}
        <span className="mx-1 h-5 w-px bg-line" />
        <Link href={qs({ login: "" })} className={`rounded-full border px-3 py-1 text-[13px] font-medium ${!login ? "border-indigo bg-indigo-50 text-indigo" : "border-line text-slate hover:bg-soft"}`}>Todos os logins</Link>
        {[...logins.map((l) => ({ k: l.email, l: l.label })), { k: "nenhum", l: "Outro login" }].map((l) => (
          <Link key={l.k} href={qs({ login: l.k })} className={`rounded-full border px-3 py-1 text-[13px] font-medium ${login === l.k ? "border-indigo bg-indigo-50 text-indigo" : "border-line text-slate hover:bg-soft"}`}>{l.l}</Link>
        ))}
        <span className="ml-auto flex items-center gap-2">
          <span className="flex rounded-md border border-line p-0.5 text-[12.5px]">
            {[["grade", "Grade"], ["lista", "Lista"]].map(([k, l]) => (
              <Link key={k} href={qs({ ver: k })} className={`rounded px-2 py-0.5 font-medium ${ver === k ? "bg-indigo-50 text-indigo" : "text-slate"}`}>{l}</Link>
            ))}
          </span>
          <form>{conta && <input type="hidden" name="conta" value={conta} />}<input type="hidden" name="status" value={status} />{login && <input type="hidden" name="login" value={login} />}<input type="hidden" name="ver" value={ver} /><input name="q" defaultValue={term} placeholder="Pesquisar produtos" className="input w-56 py-1.5 text-[13px]" /></form>
        </span>
      </div>
      {!rows.length ? <Empty title="Nenhum produto encontrado" /> : ver === "lista" ? (
        <div className="overflow-x-auto rounded-[22px] border border-line bg-white">
          <table className="tbl">
            <thead><tr><th>Produto</th><th>Conta</th><th>Preços</th><th>Situação</th></tr></thead>
            <tbody>{rows.map((p) => (
              <tr key={p.id}>
                <td><span className="flex items-center gap-3"><ProductImage srcs={[p.image, p.has_logo ? logoUrl(p.account_id) : null, p.fallback]} name={p.name} size={36} /><span className="font-medium">{p.name}</span></span></td>
                <td><Link href={`/painel/contas/${p.account_id}?aba=Produtos`} className="text-slate hover:text-indigo">{p.display_name}</Link></td>
                <td><Prices p={p} /></td>
                <td>{p.active ? <Badge tone="ok">ativo</Badge> : <Badge>arquivado</Badge>}{p.source === "navegador" && <span className="ml-1.5"><Badge tone="warn">navegador</Badge></span>}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      ) : (
        <div className="space-y-6">
          {[...groups.entries()].map(([acc, items]) => (
            <section key={acc}>
              <div className="mb-2.5 flex items-center gap-2.5">
                <ProductImage srcs={[items[0].has_logo ? logoUrl(acc) : null, items[0].fallback]} name={items[0].display_name} size={28} />
                <Link href={`/painel/contas/${acc}?aba=Produtos`} className="text-[15px] font-semibold hover:text-indigo">{items[0].display_name}</Link>
                <span className="text-[12.5px] text-muted">{items.length} produto(s)</span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {items.map((p) => (
                  <article key={p.id} className={`overflow-hidden rounded-lg border bg-white ${p.active ? "border-line" : "border-dashed border-line opacity-75"}`}>
                    <div className="grid aspect-[16/9] place-items-center border-b border-line-2 bg-soft">
                      <CoverImage srcs={[p.image, p.has_logo ? logoUrl(p.account_id) : null, p.fallback]} name={p.name} />
                    </div>
                    <div className="p-3.5">
                      <div className="flex items-start gap-2">
                        <h3 className="min-w-0 flex-1 text-[14px] font-medium leading-5">{p.name}</h3>
                        {!p.active && <Badge>arquivado</Badge>}
                      </div>
                      <div className="mt-2"><Prices p={p} /></div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </>
  );
}

function Prices({ p }: { p: { source: string; prices: { amount: number | null; currency: string; interval: string | null; active: boolean }[] | null } }) {
  const list = (p.prices ?? []).filter((x) => x.active);
  if (p.source === "navegador") return <span className="text-[12.5px] text-muted">preços não lidos (sem chave)</span>;
  if (!list.length) return <span className="text-[12.5px] text-muted">sem preço ativo</span>;
  return (
    <span className="flex flex-wrap gap-1.5">
      {list.map((x, i) => (
        <span key={i} className="rounded border border-line px-1.5 py-0.5 text-[12.5px] tabular">
          {x.amount === null ? "livre" : money(x.amount, x.currency)}<span className="text-muted">{x.interval ? `/${INTERVAL[x.interval]}` : ""}</span>
        </span>
      ))}
    </span>
  );
}
