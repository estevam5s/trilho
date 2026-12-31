import type { Metadata } from "next";
import { limpar } from "@/lib/params";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { q, one } from "@/lib/db";
import { money, ago, date } from "@/lib/format";
import { PageHeader, Card, Badge, AccountDot, Empty } from "@/components/painel/ui";
import { ActionForm, Secret, ConfirmButton, ExportEnv } from "@/components/painel/client";
import { ProjectForm } from "@/components/painel/project-form";
import { addEnvAction, deleteEnvAction, deleteProjectAction } from "../../actions";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = await one<{ name: string }>("select name from projects where slug=$1", [slug]);
  return { title: p?.name ?? "Projeto" };
}

const KIND_LABEL: Record<string, string> = {
  stripe_secreta: "Stripe secreta", stripe_publica: "Stripe pública", stripe_webhook: "Stripe webhook", stripe_config: "Stripe config",
  supabase: "Supabase", banco: "Banco", segredo: "Segredo", config: "Configuração", outra: "Outra",
};

export default async function Projeto({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ editar?: string; tipo?: string }> }) {
  const { slug } = await params;
  const { editar, tipo = "" } = limpar(await searchParams);
  const p = await one<{ id: number; slug: string; name: string; description: string | null; site_url: string | null; repo_url: string | null; local_path: string | null; deploy: string | null; stack: string | null; status: string; notes: string | null; updated_at: string }>(
    "select * from projects where slug=$1", [slug]);
  if (!p) notFound();
  const [accounts, envs] = await Promise.all([
    q<{ id: string; display_name: string; key_mask: string | null; last_sync_at: string | null; last_sync_status: string | null; mrr: string; products: string }>(
      `select a.id, a.display_name, a.key_mask, a.last_sync_at, a.last_sync_status,
         (select coalesce(sum(mrr_cents),0) from subscriptions s where s.account_id=a.id and s.status in ('active','past_due')) mrr,
         (select count(*) from products x where x.account_id=a.id and x.active) products
       from stripe_accounts a where a.project_id=$1 order by a.display_name`, [p.id]),
    q<{ id: number; name: string; value_mask: string; kind: string; source_file: string | null; updated_at: string }>(
      "select id, name, value_mask, kind, source_file, updated_at from env_vars where project_id=$1 order by kind, name", [p.id]),
  ]);
  const kinds = [...new Set(envs.map((e) => e.kind))];
  const shown = tipo ? envs.filter((e) => e.kind === tipo) : envs;
  return (
    <>
      <div className="mb-3 text-[13px] text-muted"><Link href="/painel/projetos" className="hover:text-ink">Projetos</Link> / {p.name}</div>
      <PageHeader title={p.name}
        desc={<span className="flex flex-wrap items-center gap-x-3 gap-y-1"><Badge tone={p.status === "ativo" ? "ok" : "warn"}>{p.status}</Badge>{p.stack && <span>{p.stack}</span>}<span>atualizado {date(p.updated_at)}</span></span>}
        actions={<>
          {p.site_url && <a href={p.site_url} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm py-1.5">Site <ExternalLink className="size-3.5" /></a>}
          {p.repo_url && <a href={p.repo_url} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm py-1.5">Repositório <ExternalLink className="size-3.5" /></a>}
          <Link href={`/painel/projetos/${p.slug}${editar ? "" : "?editar=1"}`} className="btn btn-ghost btn-sm py-1.5">{editar ? "Fechar edição" : "Editar"}</Link>
        </>}
      />
      {editar && (
        <Card className="mb-5" title="Editar projeto" action={<ConfirmButton action={deleteProjectAction.bind(null, p.id)} label="Apagar projeto" />}>
          <ProjectForm p={p} />
        </Card>
      )}
      <div className="grid gap-5 lg:grid-cols-3">
        <Card title="Onde fica">
          <dl className="space-y-2.5 text-[13.5px]">
            {[["Pasta no HD", p.local_path], ["Deploy", p.deploy], ["Site", p.site_url], ["Repositório", p.repo_url]].map(([k, v]) => (
              <div key={k}><dt className="text-[12px] text-muted">{k}</dt><dd className="break-all font-mono text-[12.5px]">{v || "-"}</dd></div>
            ))}
          </dl>
          {p.description && <p className="mt-4 border-t border-line-2 pt-4 text-[13.5px] text-slate">{p.description}</p>}
          {p.notes && <p className="mt-3 whitespace-pre-wrap text-[13px] text-slate">{p.notes}</p>}
        </Card>
        <Card className="lg:col-span-2" title="Contas Stripe deste projeto">
          {accounts.length ? (
            <ul className="divide-y divide-line-2">
              {accounts.map((a) => (
                <li key={a.id}>
                  <Link href={`/painel/contas/${a.id}`} className="flex items-center gap-3 py-2.5 hover:bg-soft">
                    <AccountDot name={a.display_name} />
                    <span className="min-w-0 flex-1"><span className="block font-medium">{a.display_name}</span><span className="font-mono text-[11.5px] text-muted">{a.id} · {a.key_mask ?? "sem chave"}</span></span>
                    <span className="text-right text-[13px]"><span className="block font-medium tabular">{money(a.mrr, "brl")}</span><span className="text-muted">{a.products} produtos · {ago(a.last_sync_at)}</span></span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <Empty title="Nenhuma conta ligada">Abra uma conta em Contas, aba Configurações, e escolha este projeto.</Empty>}
        </Card>
      </div>

      <Card className="mt-5" pad={false} title={`Variáveis de ambiente (${envs.length})`} action={envs.length ? <ExportEnv projectId={p.id} slug={p.slug} /> : null}>
        {envs.length > 0 && (
          <div className="flex flex-wrap gap-1.5 border-b border-line-2 px-5 py-3">
            <Link href={`/painel/projetos/${p.slug}`} className={`rounded-full border px-2.5 py-0.5 text-[12.5px] ${!tipo ? "border-indigo bg-indigo-50 text-indigo" : "border-line text-slate"}`}>Todas</Link>
            {kinds.map((k) => (
              <Link key={k} href={`/painel/projetos/${p.slug}?tipo=${k}`} className={`rounded-full border px-2.5 py-0.5 text-[12.5px] ${tipo === k ? "border-indigo bg-indigo-50 text-indigo" : "border-line text-slate"}`}>
                {KIND_LABEL[k] ?? k} {envs.filter((e) => e.kind === k).length}
              </Link>
            ))}
          </div>
        )}
        {shown.length ? (
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead><tr><th>Nome</th><th>Valor</th><th>Tipo</th><th>Origem</th><th></th></tr></thead>
              <tbody>{shown.map((v) => (
                <tr key={v.id}>
                  <td className="font-mono text-[12.5px]">{v.name}</td>
                  <td className="max-w-[380px]"><Secret kind="env" id={v.id} masked={v.value_mask} /></td>
                  <td><Badge tone={v.kind.startsWith("stripe") ? "info" : "muted"}>{KIND_LABEL[v.kind] ?? v.kind}</Badge></td>
                  <td className="max-w-[220px] truncate text-[12px] text-muted">{v.source_file?.split("/").slice(-1)[0]}</td>
                  <td className="text-right"><ConfirmButton action={deleteEnvAction.bind(null, v.id)} label="" confirmLabel="Apagar" /></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <div className="p-5"><Empty title="Nenhuma variável guardada" /></div>}
        <div className="border-t border-line-2 p-5">
          <p className="mb-2 text-[13px] font-medium">Colar variáveis (formato .env; nomes iguais são substituídos)</p>
          <ActionForm action={addEnvAction} submit="Salvar variáveis" reset>
            <input type="hidden" name="project_id" value={p.id} />
            <input type="hidden" name="account_id" value={accounts[0]?.id ?? ""} />
            <textarea name="bulk" rows={4} spellCheck={false} placeholder={"NOME=valor\nOUTRA=valor"} className="input font-mono text-[12.5px]" />
          </ActionForm>
        </div>
      </Card>
    </>
  );
}
