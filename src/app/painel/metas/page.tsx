import type { Metadata } from "next";
import { q } from "@/lib/db";
import { limpar } from "@/lib/params";
import { money, semCentavos } from "@/lib/format";
import { aprovacao, mesDe, meses, moedaPrincipal, nomeMes, previstas, somaMes } from "@/lib/receita";
import { Badge, Card, PageHeader, TableWrap } from "@/components/painel/ui";
import { ActionForm } from "@/components/painel/client";
import { Bento, Medidor } from "@/components/painel/bento";
import { Moedas, Numero } from "@/components/painel/extras";
import { salvarMetaAction } from "../actions";

export const metadata: Metadata = { title: "Metas" };

export default async function Metas({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const s = limpar(await searchParams), conta = s.conta ?? "", { cur, todas } = await moedaPrincipal(conta, s.moeda);
  const mes = mesDe(new Date()), fim = new Date(`${somaMes(mes, 1)}-01T00:00:00-03:00`), ini = new Date(`${mes}-01T00:00:00-03:00`), l12 = meses(12);
  const [rec, metas, prox, ap] = await Promise.all([
    q<{ m: string; v: string }>("select to_char(created at time zone 'America/Sao_Paulo','YYYY-MM') m, sum(amount-amount_refunded) v from charges where status='succeeded' and currency=$2 and ($1='' or account_id=$1) group by 1", [conta, cur]),
    q<{ m: string; valor: string }>("select to_char(mes,'YYYY-MM') m, valor from metas where currency=$1", [cur]), previstas(conta, cur, fim), aprovacao(conta, cur)]);
  const r = new Map(rec.map((x) => [x.m, Number(x.v)])), g = new Map(metas.map((x) => [x.m, Number(x.valor)])), feito = r.get(mes) ?? 0, meta = g.get(mes) ?? 0;
  const falta = Math.max(0, meta - feito), restam = Math.max(1, Math.ceil((fim.getTime() - Date.now()) / 86400_000)), marcado = Math.round(prox.reduce((t, x) => t + x.valor, 0) * (ap?.taxa ?? 1)), deve = feito + marcado, passou = (Date.now() - ini.getTime()) / (fim.getTime() - ini.getTime());
  const lista = [...new Set([...l12, ...g.keys()])].sort().reverse().filter((m) => g.has(m) || r.get(m) || m === mes), campo = (v: number) => (v / (semCentavos(cur) ? 1 : 100)).toLocaleString("pt-BR", { minimumFractionDigits: semCentavos(cur) ? 0 : 2 });
  return (
    <>
      <PageHeader title="Metas" desc={conta ? "A meta vale para todas as contas juntas. Com uma conta escolhida, o recebido é só dela." : "Quanto você quer receber em cada mês, já sem os reembolsos."} actions={<Moedas base="/painel/metas" params={{ conta }} todas={todas} cur={cur} />} />
      <Bento>
        {meta ? <Medidor titulo={nomeMes(mes, true)} medidas={[{ nome: "Recebido", valor: feito, total: meta, texto: `${Math.round((feito / meta) * 100)}%`, nota: `${money(feito, cur)} de ${money(meta, cur)}` }, { nome: "Com o marcado", valor: deve, total: meta, texto: `${Math.round((deve / meta) * 100)}%`, nota: `${money(deve, cur)} até o fim do mês` }]} /> : <Numero titulo={`Recebido em ${nomeMes(mes, true)}`} valor={money(feito, cur)} nota="Sem meta para este mês. Escreva uma ao lado." />}
        <Numero titulo={meta && !falta ? "Passou da meta em" : "Falta para a meta"} valor={meta ? money(falta || feito - meta, cur) : "-"} tom={meta && !falta ? "ok" : undefined} nota={meta ? falta ? `${money(Math.round(falta / restam), cur)} por dia, em ${restam} ${restam === 1 ? "dia" : "dias"}` : "meta batida" : "defina a meta do mês"} />
        <Numero titulo="Já marcado até o fim do mês" valor={money(marcado, cur)} nota={ap ? `cobranças de assinatura, contando que ${Math.round(ap.taxa * 100)}% passem` : "cobranças de assinatura"} />
        <Numero titulo="Ritmo" valor={meta ? (feito >= meta * passou ? "Em dia" : "Atrás") : "-"} tom={meta ? (feito >= meta * passou ? "ok" : "warn") : undefined} nota={`${Math.round(passou * 100)}% do mês já passou`} />
      </Bento>
      <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-[340px_1fr]">
        <Card title="Definir meta"><ActionForm key={cur} action={salvarMetaAction} submit="Salvar meta"><input type="hidden" name="moeda" value={cur} />
          <label className="block text-[13px] font-medium">Mês<input type="month" name="mes" defaultValue={mes} required className="input mt-1" /></label>
          <label className="block text-[13px] font-medium">Valor em {cur.toUpperCase()}<input name="valor" inputMode="decimal" defaultValue={meta ? campo(meta) : ""} placeholder="1.500,00" className="input mt-1" /></label>
          <p className="text-[12.5px] text-muted">Deixe o valor vazio para tirar a meta do mês.</p></ActionForm></Card>
        <TableWrap><table className="tbl"><thead><tr><th>Mês</th><th className="num">Meta</th><th className="num">Recebido</th><th className="num">Chegou a</th><th>Resultado</th></tr></thead><tbody>{lista.map((m) => { const a = g.get(m) ?? 0, b = r.get(m) ?? 0; return <tr key={m}><td className="font-medium">{nomeMes(m, true)}</td><td className="num text-slate">{a ? money(a, cur) : "-"}</td><td className="num">{m > mes ? "-" : money(b, cur)}</td><td className="num">{a && m <= mes ? `${Math.round((b / a) * 100)}%` : "-"}</td><td>{!a ? <span className="text-muted">sem meta</span> : m > mes ? <Badge>ainda vem</Badge> : b >= a ? <Badge tone="ok">bateu</Badge> : m === mes ? <Badge tone="info">em andamento</Badge> : <Badge tone="warn">não bateu</Badge>}</td></tr>; })}</tbody></table></TableWrap>
      </div>
    </>
  );
}
