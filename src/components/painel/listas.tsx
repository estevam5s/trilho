import Link from "next/link";
import { AlertTriangle, ChevronRight, Info, XCircle } from "lucide-react";
import type { ReactNode } from "react";
import { ago, date } from "@/lib/format";
import { Badge, Empty } from "./ui";

export type Pendencia = { level: "bad" | "warn" | "info"; kind: string; title: string; detail: string; href: string };
const ICONE = { bad: XCircle, warn: AlertTriangle, info: Info } as const;
const TOM = { bad: "text-bad", warn: "text-warn", info: "text-muted" } as const;

export function ListaPendencias({ itens, vazio = "Tudo certo na última leitura." }: { itens: Pendencia[]; vazio?: ReactNode }) {
  if (!itens.length) return <Empty title="Nada pendente">{vazio}</Empty>;
  return (
    <ul className="divide-y divide-line-2">
      {itens.map((i, k) => { const I = ICONE[i.level]; return (
        <li key={k}><Link href={i.href} className="group -mx-2 flex gap-3 rounded-xl px-2 py-2.5 hover:bg-soft">
          <I className={`mt-0.5 size-4 shrink-0 ${TOM[i.level]}`} aria-label={{ bad: "Grave", warn: "Aviso", info: "Nota" }[i.level]} />
          <span className="min-w-0 flex-1"><span className="block text-[13.5px] font-medium [overflow-wrap:anywhere]">{i.title}</span>{i.detail && <span className="block text-[12.5px] text-slate [overflow-wrap:anywhere]">{i.detail}</span>}</span>
          <ChevronRight className="mt-0.5 size-4 shrink-0 text-faint group-hover:text-ink" />
        </Link></li>
      ); })}
    </ul>
  );
}

export type Fato = { at: string; tipo: string; tom?: "ok" | "warn" | "bad" | "info" | "muted"; titulo: ReactNode; detalhe?: ReactNode; href?: string; valor?: ReactNode };
export function ListaFatos({ itens }: { itens: Fato[] }) {
  if (!itens.length) return <Empty title="Nada registrado ainda" />;
  return (
    <ul className="divide-y divide-line-2">
      {itens.map((x, i) => { const dentro = <>
        <span className="min-w-0 flex-1"><span className="flex min-w-0 items-center gap-2"><Badge tone={x.tom ?? "muted"}>{x.tipo}</Badge><span className="truncate text-[13.5px] font-medium">{x.titulo}</span></span>{x.detalhe && <span className="mt-0.5 block truncate text-[12px] text-muted">{x.detalhe}</span>}</span>
        <span className="shrink-0 text-right">{x.valor && <span className="block font-mono text-[13px] font-medium">{x.valor}</span>}<time dateTime={new Date(x.at).toISOString()} title={date(x.at, true)} className="block text-[11.5px] text-muted">{ago(x.at)}</time></span></>;
        return <li key={i}>{x.href ? <Link href={x.href} className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-2.5 hover:bg-soft">{dentro}</Link> : <span className="flex items-center gap-3 py-2.5">{dentro}</span>}</li>; })}
    </ul>
  );
}

/** Filtros em pílula que mantêm os outros parâmetros da página. */
export function Filtros({ base, params, chave, opcoes }: { base: string; params: Record<string, string>; chave: string; opcoes: [string, string][] }) {
  return (
    <span className="flex flex-wrap gap-1.5">
      {opcoes.map(([v, l]) => {
        const p = new URLSearchParams(Object.entries({ ...params, [chave]: v, pagina: "" }).filter(([, x]) => x));
        return <Link key={v} href={`${base}${p.size ? `?${p}` : ""}`} aria-current={(params[chave] ?? "") === v ? "true" : undefined}
          className={`rounded-full border px-3 py-1 text-[12.5px] font-medium ${(params[chave] ?? "") === v ? "border-ink bg-ink text-white" : "border-line text-slate hover:bg-soft"}`}>{l}</Link>;
      })}
    </span>
  );
}

export function Pesquisa({ params, valor, dica }: { params: Record<string, string>; valor: string; dica: string }) {
  return <form className="ml-auto w-full sm:w-auto">{Object.entries(params).filter(([k, v]) => v && k !== "q" && k !== "pagina").map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}<input name="q" defaultValue={valor} placeholder={dica} aria-label={dica} className="input py-1.5 text-[13px] sm:w-64" /></form>;
}
