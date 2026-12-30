"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Search, ChevronsUpDown, Check, LogOut, Menu, ExternalLink, Moon, Sun, X } from "lucide-react";
import { Paleta } from "./paleta";
import { NAV, NAVEGACAO as N, Simbolo } from "./nav";

type Acc = { id: string; display_name: string; login: string };

export function Shell({ accounts, admin, children, logout, tema: inicial }: {
  accounts: Acc[]; admin: { name: string; email: string }; children: React.ReactNode; logout: () => Promise<void>; tema: "claro" | "escuro";
}) {
  const path = usePathname();
  const sp = useSearchParams();
  const [open, setOpen] = useState(false);
  const [tema, setTema] = useState(inicial);
  const [paleta, setPaleta] = useState(false);
  const busca = useRef<HTMLInputElement>(null);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); setPaleta((v) => !v); }
      if ((e.key === "/" && !/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && !el.isContentEditable)) { e.preventDefault(); busca.current?.focus(); }
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", on); return () => document.removeEventListener("keydown", on);
  }, []);
  const trocar = () => { const t = tema === "claro" ? "escuro" : "claro"; setTema(t); document.cookie = `painel_tema=${t}; path=/; max-age=31536000; samesite=lax`; };
  const active = (href: string) => (href === "/painel" ? path === href : path === href || path.startsWith(`${href}/`));
  const conta = sp.get(N.param);
  const leva = (href: string) => (conta && N.levaConta(href) ? `${href}?${N.param}=${encodeURIComponent(conta)}` : href);

  const side = (
    <div className="flex h-full flex-col p-3">
      <Switcher accounts={accounts} />
      <nav className="rolagem mt-3 flex-1 overflow-y-auto pr-1 text-[13.5px]" aria-label="Painel">
        {NAV.map((n, i) => "section" in n
          ? <p key={i} className="mb-1 mt-5 px-3 text-[11.5px] font-medium text-faint">{n.section}</p>
          : <Link key={n.href} href={leva(n.href)} aria-current={active(n.href) ? "page" : undefined}
              className={`mb-0.5 flex items-center gap-2.5 rounded-full px-3 py-[7px] font-medium transition-colors ${active(n.href) ? "bg-ink text-white" : "text-slate hover:bg-soft hover:text-ink"}`}>
              <n.icon className="size-4 shrink-0" strokeWidth={active(n.href) ? 2.2 : 1.8} /> {n.label}
            </Link>)}
      </nav>
      <div className="mt-3 flex items-center gap-2.5 rounded-[18px] border border-line p-2">
        <span className="grid size-8 shrink-0 place-items-center rounded-full text-[13px] font-semibold" style={{ background: "var(--acento)", color: "var(--sobre)" }}>{admin.name.charAt(0).toUpperCase()}</span>
        <div className="min-w-0 flex-1"><p className="truncate text-[13px] font-medium">{admin.name}</p><p className="truncate text-[11.5px] text-muted">{admin.email}</p></div>
        <form action={logout}><button className="rounded-full p-2 text-muted hover:bg-soft hover:text-ink" aria-label="Sair" title="Sair"><LogOut className="size-4" /></button></form>
      </div>
    </div>
  );

  return (
    <div className="painel" data-marca={N.marca} data-tema={tema}>
      <Paleta aberta={paleta} fechar={() => setPaleta(false)} accounts={accounts} leva={leva} trocarTema={trocar} tema={tema} />
      <aside className="fixed inset-y-3 left-3 z-30 hidden w-[244px] rounded-[26px] border border-line bg-white lg:block">{side}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-2 left-2 w-[272px] rounded-[26px] border border-line bg-white shadow-2xl">{side}</aside>
          <button onClick={() => setOpen(false)} aria-label="Fechar menu" className="absolute left-[284px] top-4 grid size-10 place-items-center rounded-full bg-white"><X className="size-5" /></button>
        </div>
      )}
      <div className="min-w-0 lg:pl-[268px]">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-2 px-3 backdrop-blur-md sm:gap-3 sm:px-5" style={{ background: "color-mix(in oklch, var(--fundo) 85%, transparent)" }}>
          <button className="grid size-10 shrink-0 place-items-center rounded-full border border-line bg-white lg:hidden" onClick={() => setOpen(true)} aria-label="Abrir menu"><Menu className="size-5" /></button>
          <form action="/painel/busca" className="relative w-full max-w-[460px]">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-faint" />
            <input ref={busca} name="q" aria-label={N.busca} placeholder={N.busca} className="h-10 w-full rounded-full border border-line bg-white pl-10 pr-10 text-[13.5px] placeholder:text-faint" />
            <kbd className="pointer-events-none absolute right-3.5 top-1/2 hidden -translate-y-1/2 rounded border border-line px-1.5 font-mono text-[11px] text-faint sm:block">/</kbd>
          </form>
          <button onClick={() => setPaleta(true)} className="ml-auto hidden h-10 shrink-0 items-center gap-2 rounded-full border border-line bg-white px-4 text-[13px] text-slate hover:text-ink md:flex">Ir para <kbd className="font-mono text-[11px] text-faint">⌘K</kbd></button>
          <button onClick={trocar} className="grid max-md:ml-auto size-10 shrink-0 place-items-center rounded-full border border-line bg-white text-slate hover:text-ink" aria-label={tema === "claro" ? "Usar tema escuro" : "Usar tema claro"} title={tema === "claro" ? "Tema escuro" : "Tema claro"}>{tema === "claro" ? <Moon className="size-4" /> : <Sun className="size-4" />}</button>
          <Link href="/" className="hidden h-10 shrink-0 items-center gap-1.5 rounded-full border border-line bg-white px-4 text-[13px] text-slate hover:text-ink sm:flex">Site <ExternalLink className="size-3.5" /></Link>
        </header>
        <main className="w-full min-w-0 px-3 pb-12 pt-2 sm:px-5">{children}</main>
      </div>
    </div>
  );
}

function Switcher({ accounts }: { accounts: Acc[] }) {
  const router = useRouter(), path = usePathname(), sp = useSearchParams();
  const current = sp.get(N.param);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const on = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", on); return () => document.removeEventListener("mousedown", on);
  }, []);
  const cur = accounts.find((a) => a.id === current);
  const list = useMemo(() => accounts.filter((a) => a.display_name.toLowerCase().includes(q.toLowerCase())), [accounts, q]);
  const go = (id: string | null) => {
    const p = new URLSearchParams(sp.toString());
    if (id) p.set(N.param, id); else p.delete(N.param);
    p.delete("pagina");
    router.push(`${N.detalhe.some((d) => path.startsWith(d)) ? "/painel" : path}${p.size ? `?${p}` : ""}`);
    setOpen(false);
  };
  return (
    <div ref={box} className="relative">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center gap-2.5 rounded-[18px] border border-line px-3 py-2.5 text-left hover:bg-soft" aria-expanded={open}>
        {cur ? <span className="grid size-7 place-items-center rounded-lg bg-brand-50 text-[12px] font-semibold text-brand">{cur.display_name.charAt(0)}</span> : <Simbolo className="size-7" />}
        <span className="min-w-0 flex-1"><span className="block truncate text-[13.5px] font-semibold">{cur ? cur.display_name : N.todos}</span><span className="block truncate text-[11.5px] text-muted">{cur ? cur.login : `${accounts.length} ${accounts.length === 1 ? N.um : N.varios}`}</span></span>
        <ChevronsUpDown className="size-4 shrink-0 text-muted" />
      </button>
      {open && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1.5 rounded-[18px] border border-line bg-white p-1.5 shadow-2xl">
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Pesquise por nome" aria-label="Pesquise por nome" className="input mb-1.5 py-1.5 text-[13px]" />
          <div className="rolagem max-h-[340px] overflow-y-auto">
            <button onClick={() => go(null)} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[13.5px] hover:bg-soft"><Simbolo className="size-5" /> <span className="flex-1">{N.todos}</span> {!cur && <Check className="size-4 text-brand" />}</button>
            {list.map((a, i) => (
              <div key={a.id}>
                {(i === 0 || list[i - 1].login !== a.login) && <p className="mt-2 truncate px-2 pb-1 text-[11px] font-medium text-faint">{a.login}</p>}
                <button onClick={() => go(a.id)} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[13.5px] hover:bg-soft">
                  <span className="grid size-5 shrink-0 place-items-center rounded bg-line-2 text-[10px] font-semibold text-slate">{a.display_name.charAt(0).toUpperCase()}</span>
                  <span className="flex-1 truncate">{a.display_name}</span> {cur?.id === a.id && <Check className="size-4 text-brand" />}
                </button>
              </div>
            ))}
            {!list.length && <p className="px-2 py-3 text-[13px] text-muted">Nenhum nome parecido.</p>}
          </div>
        </div>
      )}
    </div>
  );
}
