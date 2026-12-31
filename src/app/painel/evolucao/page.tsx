import type { Metadata } from "next";
import Link from "next/link";
import { q } from "@/lib/db";
import { limpar } from "@/lib/params";
import { date, money, num } from "@/lib/format";
import { meses, moedaPrincipal, nomeMes, somaMes, vidas } from "@/lib/receita";
import { Card, Empty, PageHeader, TableWrap } from "@/components/painel/ui";
import { Bento, Colunas } from "@/components/painel/bento";
import { Moedas, Numero } from "@/components/painel/extras";

export const metadata: Metadata = { title: "Evolução" };

export default async function Evolucao({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const s = limpar(await searchParams), conta = s.conta ?? "", { cur, todas } = await moedaPrincipal(conta, s.moeda);
  const [v, fotos] = await Promise.all([vidas(conta, cur), q<{ dia: string; v: string }>("select to_char(dia,'YYYY-MM-DD') dia, sum(mrr) v from mrr_dias where currency=$2 and ($1='' or account_id=$1) and dia > current_date - 60 group by 1 order by 1", [conta, cur])]);
  // meia-noite de São Paulo no primeiro dia de cada mês
  const corte = (m: string) => new Date(`${m}-01T00:00:00-03:00`);
  const linhas = meses(12).map((m) => {
    const a = corte(m), b = corte(somaMes(m, 1)), em = (d: Date) => v.filter((x) => x.ini < d && (!x.fim || x.fim >= d));
    const novas = v.filter((x) => x.ini >= a && x.ini < b), foram = v.filter((x) => x.fim && x.fim >= a && x.fim < b), soma = (l: typeof v) => l.reduce((t, x) => t + x.valor, 0), abre = em(a);
    return { m, abre: soma(abre), n: abre.length, novo: soma(novas), novas: novas.length, perdido: soma(foram), foram: foram.length, fecha: soma(em(b)), saiuDaBase: foram.filter((x) => x.ini < a).length };
  });
  const hoje = linhas[11], ant = linhas[10], ano = linhas.reduce((t, x) => ({ novo: t.novo + x.novo, perdido: t.perdido + x.perdido }), { novo: 0, perdido: 0 }), base = linhas.reduce((t, x) => t + x.n, 0), sairam = linhas.reduce((t, x) => t + x.saiuDaBase, 0), vivas = v.filter((x) => !x.fim).length;
  const contas = [...new Set(v.map((x) => x.account_id))].map((id) => { const l = v.filter((x) => x.account_id === id), a = corte(linhas[9].m), val = (d: Date) => l.filter((x) => x.ini < d && (!x.fim || x.fim >= d)).reduce((t, x) => t + x.valor, 0); return { id, nome: l[0].conta, agora: val(new Date()), antes: val(a) }; }).sort((a, b) => b.agora - b.antes - (a.agora - a.antes)).filter((x) => x.agora || x.antes);
  return (
    <>
      <PageHeader title="Evolução" desc="Como a receita recorrente entrou e saiu, mês a mês." actions={<Moedas base="/painel/evolucao" params={{ conta }} todas={todas} cur={cur} />} />
      {!v.length ? <Empty title="Nenhuma assinatura paga ainda">Quando houver, aqui aparece quanto entrou, quanto saiu e o que sobrou em cada mês.</Empty> : <>
        <Bento>
          <Numero titulo="Por mês, agora" valor={money(hoje.fecha, cur)} nota={`${num(vivas)} ${vivas === 1 ? "assinatura paga" : "assinaturas pagas"}. No mês passado, ${money(ant.fecha, cur)}.`} tom={hoje.fecha >= ant.fecha ? "ok" : "warn"} />
          <Numero titulo="Entrou em 12 meses" valor={money(ano.novo, cur)} nota="por mês, de assinaturas novas" />
          <Numero titulo="Saiu em 12 meses" valor={money(ano.perdido, cur)} nota="por mês, de cancelamentos" />
          <Numero titulo="Saída média por mês" valor={base ? `${((sairam / base) * 100).toFixed(1).replace(".", ",")}%` : "-"} nota={base ? "dos assinantes que começaram cada mês" : "faltam meses com assinantes"} />
          <Colunas className="sm:col-span-2 lg:col-span-4" titulo={`Receita recorrente no fim de cada mês, ${cur.toUpperCase()}`} fmt={{ t: "moeda", m: cur }} itens={linhas.map((x) => ({ nome: nomeMes(x.m), valor: x.fecha }))} />
          {fotos.length > 2 && <Colunas className="sm:col-span-2 lg:col-span-4" titulo="Foto de cada dia" fmt={{ t: "moeda", m: cur }} itens={fotos.map((x) => ({ nome: date(`${x.dia}T12:00:00Z`), valor: Number(x.v) }))} />}
        </Bento>
        <h2 className="mb-2 mt-6 text-[15px] font-semibold">Mês a mês</h2>
        <TableWrap><table className="tbl"><thead><tr><th>Mês</th><th className="num">Começou com</th><th className="num">Entrou</th><th className="num">Saiu</th><th className="num">Terminou com</th><th className="num">Mudança</th></tr></thead><tbody>{[...linhas].reverse().map((x, i) => <tr key={x.m}><td className="font-medium">{nomeMes(x.m, true)}{!i && <span className="ml-2 text-[12px] font-normal text-muted">até hoje</span>}</td><td className="num text-slate">{money(x.abre, cur)}</td><td className="num">{x.novas ? <span className="text-ok">+{money(x.novo, cur)}<span className="block text-[11.5px] text-muted">{num(x.novas)} {x.novas === 1 ? "nova" : "novas"}</span></span> : "-"}</td><td className="num">{x.foram ? <span className="text-bad">-{money(x.perdido, cur)}<span className="block text-[11.5px] text-muted">{num(x.foram)} {x.foram === 1 ? "saiu" : "saíram"}</span></span> : "-"}</td><td className="num font-medium">{money(x.fecha, cur)}</td><td className={`num ${x.fecha > x.abre ? "text-ok" : x.fecha < x.abre ? "text-bad" : "text-muted"}`}>{x.abre ? `${x.fecha >= x.abre ? "+" : ""}${(((x.fecha - x.abre) / x.abre) * 100).toFixed(1).replace(".", ",")}%` : x.fecha ? "começou" : "-"}</td></tr>)}</tbody></table></TableWrap>
        {!conta && contas.length > 1 && <Card className="mt-4" title="Quem mudou desde o começo de dois meses atrás" pad={false}><ul className="divide-y divide-line-2">{contas.map((x) => <li key={x.id}><Link href={`/painel/evolucao?conta=${x.id}`} className="flex items-baseline justify-between gap-4 px-5 py-2.5 text-[13.5px] hover:bg-soft"><span className="truncate">{x.nome}</span><span className="shrink-0 font-mono text-slate">{money(x.antes, cur)} para {money(x.agora, cur)}</span></Link></li>)}</ul></Card>}
        <p className="mt-4 text-[12.5px] text-muted">A Stripe não guarda o valor antigo de cada assinatura. O histórico usa o preço de hoje, então uma troca de plano no passado não aparece. A foto diária guarda o valor certo daqui para a frente.</p>
      </>}
    </>
  );
}
