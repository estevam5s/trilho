import type { Metadata } from "next";
import { limpar } from "@/lib/params";
import Link from "next/link";
import { q } from "@/lib/db";
import { money, num, ago } from "@/lib/format";
import { PageHeader, Badge, TableWrap, Card } from "@/components/painel/ui";
import { ProductImage } from "@/components/painel/product-image";
import { logoUrl } from "@/lib/logo";
import { ActionForm, SyncButton } from "@/components/painel/client";
import { addAccountAction } from "../actions";

export const metadata: Metadata = { title: "Contas" };

type Row = {
  id: string; display_name: string; key_kind: string | null; key_mask: string | null; source: string; last_sync_at: string | null;
  last_sync_status: string | null; products: string; active_subs: string; mrr: string; currency: string | null; customers_total: number | null;
  project: string | null; project_slug: string | null; charges_enabled: boolean | null; dashboard_login: string | null; image: string | null; has_logo: boolean;
};

export default async function Contas({ searchParams }: { searchParams: Promise<{ filtro?: string; q?: string }> }) {
  const { filtro = "todas", q: term = "" } = limpar(await searchParams);
  const rows = await q<Row>(
    `select a.id, a.display_name, a.key_kind, a.key_mask, a.source, a.last_sync_at, a.last_sync_status, a.customers_total, a.charges_enabled, a.dashboard_login,
       p.name project, p.slug project_slug, a.logo is not null has_logo,
       (select x.images->>0 from products x where x.account_id=a.id and jsonb_array_length(x.images) > 0 order by x.active desc, x.created limit 1) image,
       (select count(*) from products x where x.account_id=a.id and x.active) products,
       (select count(*) from subscriptions s where s.account_id=a.id and s.status in ('active','trialing','past_due')) active_subs,
       (select coalesce(sum(mrr_cents),0) from subscriptions s where s.account_id=a.id and s.status in ('active','past_due')) mrr,
       coalesce((select currency from subscriptions s where s.account_id=a.id and s.status in ('active','past_due') limit 1), a.default_currency) currency
     from stripe_accounts a left join projects p on p.id=a.project_id
     where ($1 = '' or a.display_name ilike '%'||$1||'%' or a.id ilike '%'||$1||'%')
     order by lower(a.display_name)`, [term]);
  const projects = await q<{ id: number; name: string }>("select id, name from projects order by lower(name)");
  const logins = await q<{ email: string; label: string; notes: string | null }>("select email, label, notes from stripe_logins order by email");
  const groups: Record<string, (r: Row) => boolean> = {
    todas: () => true,
    receita: (r) => Number(r.mrr) > 0,
    erro: (r) => r.last_sync_status === "erro",
    "sem chave": (r) => !r.key_kind,
  };
  const list = rows.filter(groups[filtro] ?? groups.todas);
  return (
    <>
      <PageHeader title="Contas Stripe" desc={`${rows.length} contas em ${new Set(rows.map((r) => r.dashboard_login ?? "outro")).size} logins da Stripe, ${rows.filter((r) => r.key_kind).length} com chave de API.`} actions={<SyncButton />} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {Object.keys(groups).map((g) => (
          <Link key={g} href={`/painel/contas?filtro=${g}`} className={`rounded-full border px-3 py-1 text-[13px] font-medium ${filtro === g ? "border-indigo bg-indigo-50 text-indigo" : "border-line text-slate hover:bg-soft"}`}>
            {g.charAt(0).toUpperCase() + g.slice(1)} <span className="text-muted">{rows.filter(groups[g]).length}</span>
          </Link>
        ))}
        <form className="ml-auto"><input name="q" defaultValue={term} placeholder="Filtrar por nome ou acct_" className="input w-56 py-1.5 text-[13px]" /></form>
      </div>
      <div className="space-y-7">
        {[...logins.map((l) => ({ key: l.email, label: l.label, sub: l.email })), { key: null as string | null, label: "Outro login", sub: "contas que nenhum login cadastrado enxerga" }].map((g) => {
          const items = list.filter((r) => (r.dashboard_login ?? null) === g.key || (g.key === null && r.dashboard_login && !logins.some((l) => l.email === r.dashboard_login)));
          if (!items.length) return null;
          const mrr = items.reduce((t, r) => t + (r.currency === "brl" ? Number(r.mrr) : 0), 0);
          return (
            <section key={g.key ?? "outro"}>
              <div className="mb-2.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h2 className="text-[16px] font-semibold">{g.label}</h2>
                <span className="text-[13px] text-muted">{g.sub}</span>
                <span className="ml-auto text-[13px] text-slate">{items.length} contas · {items.filter((r) => r.key_kind).length} com chave · MRR {money(mrr, "brl")}</span>
              </div>
              <TableWrap>
                <table className="tbl">
                  <thead><tr><th>Conta</th><th>Projeto</th><th>Chave</th><th className="num">Produtos</th><th className="num">Assinaturas</th><th className="num">MRR</th><th className="num">Clientes</th><th>Leitura</th></tr></thead>
                  <tbody>
                    {items.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <Link href={`/painel/contas/${r.id}`} className="flex items-center gap-2.5">
                            <ProductImage srcs={[r.has_logo ? logoUrl(r.id) : null, r.image]} name={r.display_name} size={28} />
                            <span className="min-w-0">
                              <span className="block font-medium hover:text-indigo">{r.display_name}</span>
                              <span className="block font-mono text-[11.5px] text-muted">{r.id}</span>
                            </span>
                          </Link>
                        </td>
                        <td>{r.project_slug ? <Link href={`/painel/projetos/${r.project_slug}`} className="text-slate hover:text-indigo">{r.project}</Link> : <span className="text-faint">-</span>}</td>
                        <td>{r.key_kind ? <span className="font-mono text-[12px] text-slate">{r.key_mask}</span> : <Badge tone="warn">{r.source === "navegador" ? "lida pelo navegador" : "sem chave"}</Badge>}</td>
                        <td className="num">{num(r.products)}</td>
                        <td className="num">{num(r.active_subs)}</td>
                        <td className="num font-medium">{Number(r.mrr) ? money(r.mrr, r.currency ?? "brl") : <span className="text-faint">-</span>}</td>
                        <td className="num">{r.customers_total ?? "-"}</td>
                        <td className="whitespace-nowrap">
                          {r.last_sync_status === "erro" ? <Badge tone="bad">erro</Badge> : r.last_sync_status === "parcial" ? <Badge tone="warn">parcial</Badge> : r.last_sync_status === "ok" ? <Badge tone="ok">ok</Badge> : <Badge>{r.key_kind ? "pendente" : "sem leitura"}</Badge>}
                          <span className="ml-2 text-[12px] text-muted">{ago(r.last_sync_at)}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableWrap>
            </section>
          );
        })}
      </div>

      <Card className="mt-6" title="Cadastrar outra conta">
        <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
          <div className="text-[14px] leading-6 text-slate">
            <p>Cole uma chave da conta que você quer acompanhar. O Trilho confere na Stripe a qual conta ela pertence, guarda a chave cifrada e faz a primeira leitura.</p>
            <p className="mt-3">Prefira uma <b className="text-ink">chave restrita</b> só de leitura. No painel da Stripe: Desenvolvedores, Chaves de API, Criar chave restrita, e marque Leitura em Products, Prices, Subscriptions, Charges, Customers, Balance, Payouts e Webhook Endpoints.</p>
          </div>
          <ActionForm action={addAccountAction} submit="Cadastrar e ler" reset>
            <div><label className="label" htmlFor="key">Chave de API (sk_live_ ou rk_live_)</label><input id="key" name="key" required autoComplete="off" spellCheck={false} className="input font-mono" /></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="label" htmlFor="name">Nome de exibição (opcional)</label><input id="name" name="name" className="input" /></div>
              <div><label className="label" htmlFor="project_id">Projeto</label>
                <select id="project_id" name="project_id" className="input"><option value="">Nenhum</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
              </div>
            </div>
          </ActionForm>
        </div>
      </Card>
    </>
  );
}
