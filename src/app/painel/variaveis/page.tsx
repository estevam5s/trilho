import type { Metadata } from "next";
import { limpar, paginaDe } from "@/lib/params";
import Link from "next/link";
import { q, one } from "@/lib/db";
import { PageHeader, Badge, TableWrap, Empty } from "@/components/painel/ui";
import { Secret } from "@/components/painel/client";
import { Pager } from "@/components/painel/pager";

export const metadata: Metadata = { title: "Variáveis" };
const PER = 100;
const KINDS = ["stripe_secreta", "stripe_publica", "stripe_webhook", "stripe_config", "supabase", "banco", "segredo", "config"];

export default async function Variaveis({ searchParams }: { searchParams: Promise<{ tipo?: string; q?: string; conta?: string; pagina?: string }> }) {
  const { tipo = "", q: term = "", conta = "", pagina = "1" } = limpar(await searchParams);
  const page = paginaDe(pagina);
  const where = `($1 = '' or v.kind = $1) and ($2 = '' or v.name ilike '%'||$2||'%' or p.name ilike '%'||$2||'%') and ($3 = '' or v.account_id = $3)`;
  const [rows, total, counts, dupes] = await Promise.all([
    q<{ id: number; name: string; value_mask: string; kind: string; project: string | null; slug: string | null; account: string | null; account_id: string | null }>(
      `select v.id, v.name, v.value_mask, v.kind, p.name project, p.slug, a.display_name account, v.account_id from env_vars v
         left join projects p on p.id=v.project_id left join stripe_accounts a on a.id=v.account_id
       where ${where} order by lower(coalesce(p.name, a.display_name)), v.name limit ${PER} offset $4`, [tipo, term, conta, (page - 1) * PER]),
    one<{ n: string }>(`select count(*) n from env_vars v left join projects p on p.id=v.project_id where ${where}`, [tipo, term, conta]),
    q<{ kind: string; n: string }>("select kind, count(*) n from env_vars group by kind"),
    q<{ value_mask: string; name: string; n: string }>(
      `select value_mask, min(name) name, count(distinct project_id) n from env_vars where kind='stripe_secreta' group by value_mask having count(distinct project_id) > 1`),
  ]);
  const chip = (k: string, l: string, n?: string) => (
    <Link key={k} href={`/painel/variaveis?${new URLSearchParams({ ...(k ? { tipo: k } : {}), ...(term ? { q: term } : {}) })}`}
      className={`rounded-full border px-3 py-1 text-[13px] font-medium ${tipo === k ? "border-indigo bg-indigo-50 text-indigo" : "border-line text-slate hover:bg-soft"}`}>{l} {n && <span className="text-muted">{n}</span>}</Link>
  );
  return (
    <>
      <PageHeader title="Variáveis de ambiente" desc="Todas as variáveis de todos os projetos, cifradas no banco. Revelar ou copiar fica registrado na auditoria." />
      {dupes.length > 0 && (
        <p className="mb-4 rounded-md bg-warn-bg px-4 py-3 text-[13.5px] text-warn">
          {dupes.length} chave(s) secreta(s) da Stripe aparecem em mais de um projeto ({dupes.map((d) => d.value_mask).join(", ")}). Vale conferir se cada SaaS usa a conta certa.
        </p>
      )}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {chip("", "Todas")}
        {KINDS.map((k) => chip(k, k.replace("stripe_", "Stripe ").replace(/^./, (c) => c.toUpperCase()), counts.find((c) => c.kind === k)?.n))}
        <form className="ml-auto">{tipo && <input type="hidden" name="tipo" value={tipo} />}<input name="q" defaultValue={term} placeholder="Nome da variável ou projeto" className="input w-60 py-1.5 text-[13px]" /></form>
      </div>
      {rows.length ? (
        <>
          <TableWrap>
            <table className="tbl">
              <thead><tr><th>Nome</th><th>Valor</th><th>Tipo</th><th>Projeto</th><th>Conta</th></tr></thead>
              <tbody>{rows.map((v) => (
                <tr key={v.id}>
                  <td className="font-mono text-[12.5px]">{v.name}</td>
                  <td className="max-w-[340px]"><Secret kind="env" id={v.id} masked={v.value_mask} /></td>
                  <td><Badge tone={v.kind.startsWith("stripe") ? "info" : "muted"}>{v.kind.replace("_", " ")}</Badge></td>
                  <td>{v.slug ? <Link href={`/painel/projetos/${v.slug}`} className="text-slate hover:text-indigo">{v.project}</Link> : <span className="text-faint">-</span>}</td>
                  <td>{v.account_id ? <Link href={`/painel/contas/${v.account_id}`} className="text-slate hover:text-indigo">{v.account}</Link> : "-"}</td>
                </tr>
              ))}</tbody>
            </table>
          </TableWrap>
          <Pager page={page} total={Number(total?.n)} per={PER} base="/painel/variaveis" params={{ tipo, q: term, conta }} />
        </>
      ) : <Empty title="Nenhuma variável encontrada" />}
    </>
  );
}
