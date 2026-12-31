import type { Metadata } from "next";
import Link from "next/link";
import { q } from "@/lib/db";
import { limpar } from "@/lib/params";
import { date, money, num } from "@/lib/format";
import { alcance } from "@/lib/receita";
import { Badge, Empty, PageHeader, TableWrap } from "@/components/painel/ui";
import { Bento } from "@/components/painel/bento";
import { Alcance, LinkStripe, Numero } from "@/components/painel/extras";
import { Filtros, Pesquisa } from "@/components/painel/listas";
import { Copiar } from "@/components/painel/copiar";

export const metadata: Metadata = { title: "Faturas abertas" };

export default async function Faturas({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const s = limpar(await searchParams), p = { conta: s.conta ?? "", ver: s.ver ?? "", q: s.q ?? "" };
  const [todas, a] = await Promise.all([q<any>("select i.*, a.display_name conta from invoices i join stripe_accounts a on a.id=i.account_id where ($1='' or i.account_id=$1) order by (i.status='open') desc, coalesce(i.vence, i.created)", [p.conta]), alcance("faturas", p.conta)]);
  const agora = Date.now(), dias = (f: any) => Math.floor((agora - new Date(f.vence ?? f.created).getTime()) / 86400_000), abertas = todas.filter((f) => f.status === "open" && Number(f.falta) > 0), moedas = [...new Set(abertas.map((f) => f.currency as string))].map((m) => ({ m, v: abertas.filter((f) => f.currency === m).reduce((t, f) => t + Number(f.falta), 0) })).sort((x, y) => y.v - x.v);
  const l = todas.filter((f) => (p.ver === "perdida" ? f.status !== "open" : f.status === "open" && (p.ver !== "velha" || dias(f) > 30)) && (!p.q || `${f.customer_email} ${f.customer_name} ${f.numero} ${f.conta}`.toLowerCase().includes(p.q.toLowerCase())));
  return (
    <>
      <PageHeader title="Faturas abertas" desc="Quem ainda deve, há quanto tempo e o link para mandar ao cliente." />
      <Bento>
        <Numero titulo="Para receber" valor={moedas[0] ? money(moedas[0].v, moedas[0].m) : money(0)} nota={moedas.slice(1).map((x) => `mais ${money(x.v, x.m)}`).join(", ") || `${num(abertas.length)} ${abertas.length === 1 ? "fatura" : "faturas"}`} />
        <Numero titulo="Há mais de 30 dias" valor={num(abertas.filter((f) => dias(f) > 30).length)} nota="quanto mais velha, mais difícil receber" />
        <Numero titulo="Sem nova tentativa" valor={num(abertas.filter((f) => !f.proxima).length)} nota="a Stripe não vai cobrar de novo sozinha" />
        <Numero titulo="Dadas como perdidas" valor={num(todas.filter((f) => f.status !== "open").length)} nota="marcadas como incobráveis na Stripe" />
      </Bento>
      <div className="my-4 flex flex-wrap items-center gap-2"><Filtros base="/painel/faturas" params={p} chave="ver" opcoes={[["", "Abertas"], ["velha", "Mais de 30 dias"], ["perdida", "Perdidas"]]} /><Pesquisa params={p} valor={p.q} dica="Cliente, conta ou número" /></div>
      {l.length ? <TableWrap><table className="tbl"><thead><tr><th>Cliente</th><th>Conta</th><th className="num">Falta</th><th>Desde</th><th className="num">Tentativas</th><th>Próxima</th><th>Cobrar</th></tr></thead><tbody>{l.map((f) => <tr key={f.id}><td className="max-w-[240px]">{f.customer_email ? <Link href={`/painel/clientes/ver?email=${encodeURIComponent(f.customer_email)}`} className="block truncate font-medium hover:underline">{f.customer_name ?? f.customer_email}</Link> : <span className="font-medium">{f.customer_name ?? "Sem identificação"}</span>}<span className="block truncate text-[12px] text-muted">{f.numero ?? f.id}</span></td><td className="text-slate">{f.conta}</td><td className="num font-medium">{money(f.falta, f.currency)}</td><td className="whitespace-nowrap">{date(f.vence ?? f.created)}{f.status === "open" ? dias(f) > 30 && <span className="ml-2"><Badge tone="bad">{dias(f)} dias</Badge></span> : <span className="ml-2"><Badge>perdida</Badge></span>}</td><td className="num">{num(f.tentativas)}</td><td className="whitespace-nowrap text-slate">{f.proxima ? date(f.proxima, true) : "não haverá"}</td><td><span className="flex items-center gap-3">{f.url && f.status === "open" && <Copiar texto={f.url} nome="Copiar link" />}<LinkStripe conta={f.account_id} resto={`invoices/${f.id}`}>Stripe</LinkStripe></span></td></tr>)}</tbody></table></TableWrap> : <Empty title="Nenhuma fatura aqui">{p.ver || p.q ? "Tente outro filtro." : "Ninguém deve nada na última leitura."}</Empty>}
      <Alcance a={a} assunto="as faturas" permissao="Invoices" />
    </>
  );
}
