import type { Metadata } from "next";
import { limpar } from "@/lib/params";
import Link from "next/link";
import { ExternalLink, Plus } from "lucide-react";
import { q } from "@/lib/db";
import { money } from "@/lib/format";
import { PageHeader, Badge } from "@/components/painel/ui";
import { ProductImage } from "@/components/painel/product-image";
import { logoUrl } from "@/lib/logo";

export const metadata: Metadata = { title: "Projetos" };

export default async function Projetos({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  const { q: term = "", status = "" } = limpar(await searchParams);
  const rows = await q<{ id: number; slug: string; name: string; site_url: string | null; repo_url: string | null; local_path: string | null; stack: string | null; status: string; envs: string; accounts: { id: string; name: string }[] | null; mrr: string; logo_acc: string | null }>(
    `select p.*, (select count(*) from env_vars v where v.project_id=p.id) envs,
       (select a.id from stripe_accounts a where a.project_id=p.id and a.logo is not null limit 1) logo_acc,
       (select json_agg(json_build_object('id', a.id, 'name', a.display_name)) from stripe_accounts a where a.project_id=p.id) accounts,
       (select coalesce(sum(s.mrr_cents),0) from subscriptions s join stripe_accounts a on a.id=s.account_id where a.project_id=p.id and s.status in ('active','past_due') and s.currency='brl') mrr
     from projects p where ($1 = '' or p.name ilike '%'||$1||'%' or p.slug ilike '%'||$1||'%') and ($2 = '' or p.status = $2) order by lower(p.name)`, [term, status]);
  return (
    <>
      <PageHeader title="Projetos" desc={`${rows.length} sistemas, cada um com pasta, repositório, site, conta Stripe e variáveis.`}
        actions={<Link href="/painel/projetos/novo" className="btn btn-primary btn-sm py-1.5"><Plus className="size-3.5" /> Novo projeto</Link>} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {["", "ativo", "parado", "em construção", "arquivado"].map((s) => (
          <Link key={s} href={`/painel/projetos${s ? `?status=${encodeURIComponent(s)}` : ""}`} className={`rounded-full border px-3 py-1 text-[13px] font-medium ${status === s ? "border-indigo bg-indigo-50 text-indigo" : "border-line text-slate hover:bg-soft"}`}>{s ? s.charAt(0).toUpperCase() + s.slice(1) : "Todos"}</Link>
        ))}
        <form className="w-full sm:ml-auto sm:w-auto"><input name="q" defaultValue={term} placeholder="Filtrar projetos" className="input w-full py-1.5 text-[13px] sm:w-56" /></form>
      </div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {rows.map((p) => (
          <Link key={p.id} href={`/painel/projetos/${p.slug}`} className="group min-w-0 rounded-[22px] border border-line bg-white p-4 transition hover:border-indigo-200 hover:shadow-[0_8px_24px_-12px_rgba(83,58,253,.35)]">
            <div className="flex items-center gap-2.5">
              <ProductImage srcs={[p.logo_acc ? logoUrl(p.logo_acc) : null]} name={p.name} size={32} />
              <h2 className="min-w-0 flex-1 truncate font-semibold group-hover:text-indigo">{p.name}</h2>
              <Badge tone={p.status === "ativo" ? "ok" : p.status === "arquivado" ? "muted" : "warn"}>{p.status}</Badge>
            </div>
            <p className="mt-2 truncate font-mono text-[11.5px] text-muted">{p.local_path?.replace("/Volumes/Sistemas/", "") ?? p.slug}</p>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-slate">
              <span>{(p.accounts ?? []).length} conta(s) Stripe</span>
              <span>{p.envs} variáveis</span>
              {Number(p.mrr) > 0 && <span className="font-medium text-ink">{money(p.mrr, "brl")} MRR</span>}
            </div>
            {p.site_url && <p className="mt-2 flex items-center gap-1 truncate text-[12.5px] text-indigo">{p.site_url.replace(/^https?:\/\//, "")} <ExternalLink className="size-3" /></p>}
          </Link>
        ))}
      </div>
    </>
  );
}
