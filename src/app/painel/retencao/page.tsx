import type { Metadata } from "next";
import { limpar } from "@/lib/params";
import { money, num } from "@/lib/format";
import { mesDe, meses, moedaPrincipal, nomeMes, somaMes, vidas } from "@/lib/receita";
import { Empty, PageHeader, TableWrap } from "@/components/painel/ui";
import { Bento } from "@/components/painel/bento";
import { Moedas, Numero } from "@/components/painel/extras";

export const metadata: Metadata = { title: "Retenção" };
const MES = 30.4375 * 86400_000;

export default async function Retencao({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const s = limpar(await searchParams), conta = s.conta ?? "", { cur, todas } = await moedaPrincipal(conta, s.moeda), v = await vidas(conta, cur), agora = Date.now();
  const turmas = meses(12).map((m) => {
    const l = v.filter((x) => mesDe(x.ini) === m), fim = new Date(`${somaMes(m, 1)}-01T00:00:00-03:00`).getTime();
    // só mostra o mês n quando a turma inteira já teve tempo de chegar nele
    return { m, n: l.length, ficou: Array.from({ length: 12 }, (_, i) => (i && fim + i * MES > agora ? null : l.filter((x) => (x.fim?.getTime() ?? Infinity) >= x.ini.getTime() + i * MES).length / Math.max(1, l.length))) };
  }).filter((x) => x.n);
  const sairam = v.filter((x) => x.fim), dura = sairam.map((x) => (x.fim!.getTime() - x.ini.getTime()) / MES).sort((a, b) => a - b), meio = dura[Math.floor(dura.length / 2)];
  const depois = (n: number) => { const pode = v.filter((x) => x.ini.getTime() + n * MES <= agora); return pode.length ? { t: pode.filter((x) => (x.fim?.getTime() ?? Infinity) >= x.ini.getTime() + n * MES).length / pode.length, n: pode.length } : null; }, r1 = depois(1), r3 = depois(3), r12 = depois(12), pc = (x: { t: number } | null) => (x ? `${Math.round(x.t * 100)}%` : "-");
  const cols = Math.max(1, ...turmas.map((t) => t.ficou.filter((x) => x !== null).length));
  return (
    <>
      <PageHeader title="Retenção" desc="De quem começou a pagar em cada mês, quantos continuam." actions={<Moedas base="/painel/retencao" params={{ conta }} todas={todas} cur={cur} />} />
      {!v.length ? <Empty title="Nenhuma assinatura paga ainda">A retenção aparece quando houver clientes pagando.</Empty> : <>
        <Bento>
          <Numero titulo="Ficam mais de 1 mês" valor={pc(r1)} nota={r1 ? `de ${num(r1.n)} que tiveram tempo` : "ainda sem um mês completo"} />
          <Numero titulo="Ficam mais de 3 meses" valor={pc(r3)} nota={r3 ? `de ${num(r3.n)} que tiveram tempo` : "ainda sem três meses completos"} />
          <Numero titulo="Ficam mais de 1 ano" valor={pc(r12)} nota={r12 ? `de ${num(r12.n)} que tiveram tempo` : "ainda sem um ano completo"} />
          <Numero titulo="Quem saiu ficou" valor={meio !== undefined ? `${meio.toFixed(1).replace(".", ",")} ${meio >= 2 ? "meses" : "mês"}` : "-"} nota={sairam.length ? `no meio da lista de ${num(sairam.length)}. Pagavam ${money(sairam.reduce((t, x) => t + x.valor, 0) / sairam.length, cur)} por mês, em média.` : "ninguém saiu ainda"} />
        </Bento>
        {turmas.length ? <div className="mt-4"><TableWrap><table className="tbl"><thead><tr><th>Começaram em</th><th className="num">Pessoas</th>{Array.from({ length: cols }, (_, i) => <th key={i} className="num">{i ? `mês ${i}` : "início"}</th>)}</tr></thead><tbody>{turmas.map((t) => <tr key={t.m}><td className="whitespace-nowrap font-medium">{nomeMes(t.m, true)}</td><td className="num">{num(t.n)}</td>{t.ficou.slice(0, cols).map((x, i) => <td key={i} className="num">{x === null ? "" : <span className="inline-block min-w-[52px] rounded-lg px-2 py-1 text-center font-mono text-[12.5px]" style={{ background: `color-mix(in oklch, var(--acento) ${Math.round(x * 42)}%, transparent)` }}>{Math.round(x * 100)}%</span>}</td>)}</tr>)}</tbody></table></TableWrap></div> : <p className="mt-4 text-[13px] text-muted">Nenhuma assinatura começou nos últimos 12 meses.</p>}
        <p className="mt-4 text-[12.5px] text-muted">Conta do primeiro dia pago, depois do teste grátis. Com poucas pessoas num mês, uma saída muda muito a porcentagem.</p>
      </>}
    </>
  );
}
