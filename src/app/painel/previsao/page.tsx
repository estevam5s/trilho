import type { Metadata } from "next";
import Link from "next/link";
import { limpar } from "@/lib/params";
import { date, money, num } from "@/lib/format";
import { aprovacao, mesDe, moedaPrincipal, nomeMes, previstas } from "@/lib/receita";
import { Badge, Empty, PageHeader, TableWrap } from "@/components/painel/ui";
import { Bento, Colunas, Partes } from "@/components/painel/bento";
import { Filtros } from "@/components/painel/listas";
import { Moedas, Numero } from "@/components/painel/extras";

export const metadata: Metadata = { title: "Previsão" };
const DIA = 86400_000;

export default async function Previsao({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const s = limpar(await searchParams), conta = s.conta ?? "", dias = [30, 90, 365].includes(Number(s.dias)) ? Number(s.dias) : 90, { cur, todas } = await moedaPrincipal(conta, s.moeda);
  const agora = new Date(), [l, ap] = await Promise.all([previstas(conta, cur, new Date(agora.getTime() + dias * DIA)), aprovacao(conta, cur)]);
  const soma = (x: typeof l) => x.reduce((t, c) => t + c.valor, 0), total = soma(l), semana = l.filter((x) => x.quando.getTime() < agora.getTime() + 7 * DIA), novos = l.filter((x) => x.primeira);
  const grupos = dias === 30 ? Array.from({ length: 30 }, (_, i) => { const d = new Date(agora.getTime() + i * DIA), k = date(d); return { nome: k, valor: soma(l.filter((x) => date(x.quando) === k)) }; })
    : dias === 90 ? Array.from({ length: 13 }, (_, i) => { const a = agora.getTime() + i * 7 * DIA; return { nome: `semana de ${date(new Date(a))}`, valor: soma(l.filter((x) => x.quando.getTime() >= a && x.quando.getTime() < a + 7 * DIA)) }; })
    : [...new Set(l.map((x) => mesDe(x.quando)))].map((m) => ({ nome: nomeMes(m), valor: soma(l.filter((x) => mesDe(x.quando) === m)) }));
  const contas = [...new Set(l.map((x) => x.account_id))].map((id) => { const g = l.filter((x) => x.account_id === id); return { nome: g[0].conta, valor: soma(g), href: `/painel/previsao?conta=${id}&dias=${dias}` }; });
  return (
    <>
      <PageHeader title="Previsão" desc="As cobranças que as assinaturas de hoje vão gerar. Quem já pediu para cancelar não entra." actions={<><Moedas base="/painel/previsao" params={{ conta, dias: String(dias) }} todas={todas} cur={cur} /><Filtros base="/painel/previsao" params={{ conta, dias: String(dias), moeda: s.moeda ?? "" }} chave="dias" opcoes={[["30", "30 dias"], ["90", "90 dias"], ["365", "12 meses"]]} /></>} />
      {!l.length ? <Empty title="Nenhuma cobrança marcada neste período">As próximas cobranças aparecem quando houver assinatura viva com preço fixo.</Empty> : <>
        <Bento>
          <Numero titulo={`Marcado em ${dias === 365 ? "12 meses" : `${dias} dias`}`} valor={money(total, cur)} nota={`${num(l.length)} ${l.length === 1 ? "cobrança" : "cobranças"}`} />
          <Numero titulo="Deve entrar" valor={ap ? money(Math.round(total * ap.taxa), cur) : "-"} nota={ap ? `se ${Math.round(ap.taxa * 100)}% passarem, como nos últimos 90 dias (${num(ap.n)} tentativas)` : "sem cobranças recentes para comparar"} />
          <Numero titulo="Nos próximos 7 dias" valor={money(soma(semana), cur)} nota={`${num(semana.length)} ${semana.length === 1 ? "cobrança" : "cobranças"}`} />
          <Numero titulo="Primeira cobrança" valor={num(novos.length)} nota={novos.length ? `${money(soma(novos), cur)} de quem está em teste e ainda pode desistir` : "ninguém saindo do teste neste período"} />
          <Colunas className="sm:col-span-2 lg:col-span-3" titulo={dias === 30 ? "Por dia" : dias === 90 ? "Por semana" : "Por mês"} fmt={{ t: "moeda", m: cur }} itens={grupos} />
          <Partes titulo="Por conta" fmt={{ t: "moeda", m: cur }} itens={contas} />
        </Bento>
        <h2 className="mb-2 mt-6 text-[15px] font-semibold">Próximas cobranças</h2>
        <TableWrap><table className="tbl"><thead><tr><th>Quando</th><th>Cliente</th><th>Conta</th><th className="num">Valor</th></tr></thead><tbody>{l.slice(0, 60).map((x, i) => <tr key={i}><td className="whitespace-nowrap">{date(x.quando, true)}</td><td className="max-w-[260px] truncate">{x.email ? <Link href={`/painel/clientes/ver?email=${encodeURIComponent(x.email)}`} className="font-medium hover:underline">{x.cliente}</Link> : x.cliente}{x.primeira && <span className="ml-2"><Badge tone="info">fim do teste</Badge></span>}</td><td className="text-slate">{x.conta}</td><td className="num font-medium">{money(x.valor, cur)}</td></tr>)}</tbody></table></TableWrap>
        {l.length > 60 && <p className="mt-3 text-[12.5px] text-muted">Mostrando as 60 primeiras de {num(l.length)}.</p>}
      </>}
    </>
  );
}
