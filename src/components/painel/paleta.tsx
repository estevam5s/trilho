"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CornerDownLeft, Search, SunMoon, ExternalLink } from "lucide-react";
import { NAV, NAVEGACAO as N, Simbolo } from "./nav";

/** Ir para qualquer tela ou conta pelo teclado (⌘K). Igual no Ápice, no Nimbo e no Trilho. */
type Alvo = { k: string; nome: string; grupo: string; icone: React.ReactNode; href?: string; fazer?: () => void };
const limpo = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export function Paleta({ aberta, fechar, accounts, leva, tema, trocarTema }: {
  aberta: boolean; fechar: () => void; accounts: { id: string; display_name: string; login: string }[]; leva: (h: string) => string; tema: string; trocarTema: () => void;
}) {
  const router = useRouter();
  const caixa = useRef<HTMLDialogElement>(null), lista = useRef<HTMLUListElement>(null);
  const [q, setQ] = useState(""); const [sel, setSel] = useState(0);
  useEffect(() => { const d = caixa.current; if (!d) return; if (aberta && !d.open) { setQ(""); setSel(0); d.showModal(); } if (!aberta && d.open) d.close(); }, [aberta]);
  const itens = useMemo<Alvo[]>(() => {
    const t = limpo(q.trim());
    const telas: Alvo[] = NAV.flatMap((n) => ("section" in n ? [] : [{ k: n.href, nome: n.label, grupo: "Tela", icone: <n.icon className="size-4" />, href: leva(n.href) }]));
    const contas: Alvo[] = accounts.map((a) => ({ k: a.id, nome: a.display_name, grupo: a.login, icone: <span className="grid size-4 place-items-center rounded bg-line text-[10px] font-semibold">{a.display_name.charAt(0).toUpperCase()}</span>, href: `/painel?${N.param}=${encodeURIComponent(a.id)}` }));
    const acoes: Alvo[] = [
      { k: "todos", nome: N.todos, grupo: "Conta", icone: <Simbolo className="size-4" />, href: "/painel" },
      { k: "tema", nome: tema === "claro" ? "Usar tema escuro" : "Usar tema claro", grupo: "Ação", icone: <SunMoon className="size-4" />, fazer: trocarTema },
      { k: "site", nome: "Abrir o site", grupo: "Ação", icone: <ExternalLink className="size-4" />, href: "/" },
    ];
    const achados = [...telas, ...contas, ...acoes].filter((x) => !t || limpo(`${x.nome} ${x.grupo}`).includes(t)).slice(0, 60);
    if (t) achados.push({ k: "buscar", nome: `Buscar "${q.trim()}" nos dados`, grupo: "Busca", icone: <Search className="size-4" />, href: `/painel/busca?q=${encodeURIComponent(q.trim())}` });
    return achados;
  }, [q, accounts, leva, tema, trocarTema]);
  const ir = (x?: Alvo) => { if (!x) return; fechar(); if (x.fazer) x.fazer(); else router.push(x.href!); };
  const mover = (n: number) => { setSel(n); lista.current?.children[n]?.scrollIntoView({ block: "nearest" }); };
  return (
    <dialog ref={caixa} onClose={fechar} onClick={(e) => { if (e.target === caixa.current) fechar(); }} aria-label="Ir para"
      className="paleta m-auto mt-[11vh] w-[min(600px,calc(100vw-24px))] rounded-[26px] border border-line bg-white p-0 shadow-2xl backdrop:bg-black/55 backdrop:backdrop-blur-[2px]">
      <div className="flex items-center gap-3 border-b border-line px-5">
        <Search className="size-4 shrink-0 text-muted" />
        <input value={q} onChange={(e) => { setQ(e.target.value); setSel(0); }} placeholder="Tela, conta ou ação" aria-label="Ir para" role="combobox" aria-expanded="true" aria-controls="paleta-lista" aria-activedescendant={itens[sel] ? `p-${sel}` : undefined}
          className="h-14 min-w-0 flex-1 bg-transparent text-[15.5px] outline-none placeholder:text-faint"
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); mover(Math.min(itens.length - 1, sel + 1)); }
            if (e.key === "ArrowUp") { e.preventDefault(); mover(Math.max(0, sel - 1)); }
            if (e.key === "Enter") { e.preventDefault(); ir(itens[sel]); }
          }} />
        <kbd className="rounded border border-line px-1.5 font-mono text-[11px] text-faint">esc</kbd>
      </div>
      <ul ref={lista} id="paleta-lista" role="listbox" className="rolagem max-h-[52vh] overflow-y-auto p-2">
        {itens.map((x, i) => (
          <li key={x.k} id={`p-${i}`} role="option" aria-selected={i === sel}>
            <button type="button" tabIndex={-1} onClick={() => ir(x)} onPointerMove={() => setSel(i)} className={`flex w-full items-center gap-3 rounded-[16px] px-3 py-2.5 text-left text-[14px] ${i === sel ? "bg-soft text-ink" : "text-slate"}`}>
              <span className="shrink-0">{x.icone}</span><span className="min-w-0 flex-1 truncate font-medium">{x.nome}</span><span className="max-w-[40%] shrink-0 truncate text-[12px] text-muted">{x.grupo}</span>{i === sel && <CornerDownLeft className="size-3.5 shrink-0 text-muted" />}
            </button>
          </li>
        ))}
      </ul>
    </dialog>
  );
}
