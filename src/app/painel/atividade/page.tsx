import type { Metadata } from "next";
import { limpar, paginaDe } from "@/lib/params";
import { q, one } from "@/lib/db";
import { num } from "@/lib/format";
import { PageHeader } from "@/components/painel/ui";
import { Pager } from "@/components/painel/pager";
import { Bento, Colunas, Tile } from "@/components/painel/bento";
import { Filtros, ListaFatos, Pesquisa, type Fato } from "@/components/painel/listas";

export const metadata: Metadata = { title: "Atividade" };
const PER = 40;
/** Os nomes internos viram frase: "conta_editada" aparece como "Conta editada". */
const frase = (s: string) => { const t = s.replaceAll("_", " "); return t.charAt(0).toUpperCase() + t.slice(1); };

export default async function Atividade({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const s = limpar(await searchParams); const p = { tipo: s.tipo ?? "", q: s.q ?? "" }; const pag = paginaDe(s.pagina);
  const tudo = `(
    select l.at, 'acao' tipo, l.action titulo, l.target alvo, coalesce(a.name,'sistema') || coalesce(', ' || l.ip,'') detalhe, 'info' tom from audit_log l left join admins a on a.id=l.admin_id
    union all select r.started_at, 'leitura', 'Leitura ' || coalesce(r.status,'em andamento'), coalesce(c.display_name, 'todas'), coalesce(r.error, 'origem: ' || r.trigger), case r.status when 'ok' then 'ok' when 'erro' then 'bad' else 'warn' end from sync_runs r left join stripe_accounts c on c.id=r.account_id
    union all select t.at, 'login', case when t.ok then 'Login aceito' else 'Login recusado' end, t.email, coalesce(t.ip,''), case when t.ok then 'ok' else 'bad' end from login_attempts t
  ) x`;
  const onde = "($1 = '' or x.tipo = $1) and ($2 = '' or x.titulo ilike '%'||$2||'%' or x.alvo ilike '%'||$2||'%' or x.detalhe ilike '%'||$2||'%')";
  const [l, total, dias] = await Promise.all([
    q<any>(`select * from ${tudo} where ${onde} order by at desc limit ${PER} offset $3`, [p.tipo, p.q, (pag - 1) * PER]),
    one<{ n: string }>(`select count(*) n from ${tudo} where ${onde}`, [p.tipo, p.q]),
    q<{ d: string; n: number; e: number }>(`select to_char(g.d,'DD/MM') d, count(x.at)::int n, count(x.at) filter (where x.tom='bad')::int e from generate_series((now() at time zone 'America/Sao_Paulo')::date - 29, (now() at time zone 'America/Sao_Paulo')::date, interval '1 day') g(d) left join ${tudo} on (x.at at time zone 'America/Sao_Paulo')::date = g.d::date group by g.d order by g.d`),
  ]);
  const itens: Fato[] = l.map((x) => ({ at: x.at, tipo: { acao: "Ação", leitura: "Leitura", login: "Login" }[x.tipo as "acao"], tom: x.tom, titulo: <>{x.tipo === "acao" ? frase(x.titulo) : x.titulo}{x.alvo && <span className="font-normal text-slate">, {x.alvo}</span>}</>, detalhe: x.detalhe }));
  const semana = dias.slice(-7), soma = (k: "n" | "e") => semana.reduce((t, x) => t + x[k], 0);
  return (
    <>
      <PageHeader title="Atividade" desc="O que foi feito no painel, as leituras automáticas e as tentativas de entrar." />
      <Bento>
        <Colunas className="sm:col-span-2" titulo="Últimos 30 dias" itens={dias.map((x) => ({ nome: x.d, valor: x.n, ruim: x.e }))} nota="registros por dia" />
        <Tile titulo="Nesta semana"><p className="font-mono text-[28px] font-semibold leading-none">{num(soma("n"))}</p><p className="mt-2 text-[12.5px] text-muted">registros em sete dias</p></Tile>
        <Tile titulo="Erros e recusas"><p className={`font-mono text-[28px] font-semibold leading-none ${soma("e") ? "text-bad" : "text-ok"}`}>{num(soma("e"))}</p><p className="mt-2 text-[12.5px] text-muted">leituras com erro e logins recusados na semana</p></Tile>
      </Bento>
      <div className="my-4 flex flex-wrap items-center gap-2"><Filtros base="/painel/atividade" params={p} chave="tipo" opcoes={[["", "Tudo"], ["acao", "Ações"], ["leitura", "Leituras"], ["login", "Logins"]]} /><Pesquisa params={p} valor={p.q} dica="Filtrar por texto" /></div>
      <Tile><ListaFatos itens={itens} /></Tile>
      <Pager page={pag} total={Number(total?.n)} per={PER} base="/painel/atividade" params={p} />
    </>
  );
}
