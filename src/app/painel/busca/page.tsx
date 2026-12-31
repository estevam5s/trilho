import type { Metadata } from "next";
import { limpar } from "@/lib/params";
import Link from "next/link";
import { q } from "@/lib/db";
import { PageHeader, Card, Empty } from "@/components/painel/ui";

export const metadata: Metadata = { title: "Busca" };

export default async function Busca({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q: term = "" } = limpar(await searchParams);
  const t = term.trim();
  if (!t) return <PageHeader title="Busca" desc="Digite algo na barra de busca." />;
  const [accs, prods, projs, envs, custs] = await Promise.all([
    q<{ id: string; display_name: string }>("select id, display_name from stripe_accounts where display_name ilike '%'||$1||'%' or id ilike '%'||$1||'%' or email ilike '%'||$1||'%' limit 10", [t]),
    q<{ id: string; name: string; account_id: string; display_name: string }>("select p.id, p.name, p.account_id, a.display_name from products p join stripe_accounts a on a.id=p.account_id where p.name ilike '%'||$1||'%' or p.id = $1 limit 15", [t]),
    q<{ slug: string; name: string }>("select slug, name from projects where name ilike '%'||$1||'%' or slug ilike '%'||$1||'%' or site_url ilike '%'||$1||'%' or repo_url ilike '%'||$1||'%' limit 10", [t]),
    q<{ name: string; slug: string | null; project: string | null }>("select distinct v.name, p.slug, p.name project from env_vars v left join projects p on p.id=v.project_id where v.name ilike '%'||$1||'%' limit 15", [t]),
    q<{ email: string; account_id: string; display_name: string }>(
      `select distinct x.email, x.account_id, a.display_name from (
         select customer_email email, account_id from subscriptions where customer_email ilike '%'||$1||'%'
         union select customer_email, account_id from charges where customer_email ilike '%'||$1||'%') x join stripe_accounts a on a.id=x.account_id limit 15`, [t]),
  ]);
  const total = accs.length + prods.length + projs.length + envs.length + custs.length;
  const section = (title: string, items: { href: string; label: string; sub?: string }[]) => items.length > 0 && (
    <Card title={title} pad={false}>
      <ul className="divide-y divide-line-2">{items.map((i, k) => (
        <li key={k}><Link href={i.href} className="flex items-center justify-between gap-3 px-5 py-2.5 text-[14px] hover:bg-soft"><span className="font-medium">{i.label}</span>{i.sub && <span className="truncate text-[12.5px] text-muted">{i.sub}</span>}</Link></li>
      ))}</ul>
    </Card>
  );
  return (
    <>
      <PageHeader title={`Resultados para "${t}"`} desc={`${total} resultado(s).`} />
      {total === 0 ? <Empty title="Nada encontrado" /> : (
        <div className="grid gap-5 lg:grid-cols-2">
          {section("Contas", accs.map((a) => ({ href: `/painel/contas/${a.id}`, label: a.display_name, sub: a.id })))}
          {section("Projetos", projs.map((p) => ({ href: `/painel/projetos/${p.slug}`, label: p.name, sub: p.slug })))}
          {section("Produtos", prods.map((p) => ({ href: `/painel/contas/${p.account_id}?aba=Produtos`, label: p.name, sub: p.display_name })))}
          {section("Clientes", custs.map((c) => ({ href: `/painel/clientes/ver?email=${encodeURIComponent(c.email)}`, label: c.email, sub: c.display_name })))}
          {section("Variáveis", envs.map((v) => ({ href: v.slug ? `/painel/projetos/${v.slug}` : `/painel/variaveis?q=${v.name}`, label: v.name, sub: v.project ?? "" })))}
        </div>
      )}
    </>
  );
}
