"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Search, ChevronsUpDown, Check, LogOut, Menu, ExternalLink, Moon, Pin, PinOff, Sun, X } from "lucide-react";
import { Paleta } from "./paleta";
import { NAV, NAVEGACAO as N, Simbolo } from "./nav";

type Acc = { id: string; display_name: string; login: string };

/** Menu do computador: encolhido em ícones, abre com o mouse ou o teclado e fecha ao sair.
    Fixo ou solto fica num cookie, para o servidor já desenhar a largura certa, sem pulo ao carregar. */
function useLateral(inicial: boolean) {
  const [fixa, setFixa] = useState(inicial);
  const [sobre, setSobre] = useState(false);
  const [presa, setPresa] = useState(false); // troca de conta aberta: o menu não fecha embaixo dela
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);
  const daqui = (v: boolean, ms: number) => { clearTimeout(espera.current); espera.current = setTimeout(() => setSobre(v), ms); };
  useEffect(() => () => clearTimeout(espera.current), []);
  const fixar = (v: boolean) => {
    setFixa(v); clearTimeout(espera.current); setSobre(false);
    document.cookie = `painel_menu=${v ? "fixo" : "solto"}; path=/; max-age=31536000; samesite=lax`;
  };
  return {
    fixa, aberta: fixa || sobre || presa, fixar, prender: setPresa,
    eventos: {
      onPointerEnter: (e: React.PointerEvent) => { if (e.pointerType !== "touch") daqui(true, 70); },
      onPointerLeave: (e: React.PointerEvent) => { if (e.pointerType !== "touch") daqui(false, 160); },
      onPointerDown: (e: React.PointerEvent) => { if (e.pointerType === "touch") daqui(true, 0); },
      onFocus: (e: React.FocusEvent) => { if ((e.target as HTMLElement).matches(":focus-visible")) daqui(true, 0); },
      onBlur: (e: React.FocusEvent) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null) && !e.currentTarget.matches(":hover")) daqui(false, 60); },
    },
  };
}

export function Shell({ accounts, admin, children, logout, tema: inicial, menuFixo }: {
  accounts: Acc[]; admin: { name: string; email: string }; children: React.ReactNode; logout: () => Promise<void>; tema: "claro" | "escuro"; menuFixo: boolean;
}) {
  const path = usePathname();
  const sp = useSearchParams();
  const [open, setOpen] = useState(false);
  const [tema, setTema] = useState(inicial);
  const [paleta, setPaleta] = useState(false);
  const { fixa, aberta, fixar, prender, eventos } = useLateral(menuFixo);
  const atalho = useRef(() => {});
  atalho.current = () => fixar(!fixa);
  const busca = useRef<HTMLInputElement>(null);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); setPaleta((v) => !v); }
      if (e.key === "b" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); atalho.current(); }
      if ((e.key === "/" && !/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && !el.isContentEditable)) { e.preventDefault(); busca.current?.focus(); }
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", on); return () => document.removeEventListener("keydown", on);
  }, []);
  const trocar = () => { const t = tema === "claro" ? "escuro" : "claro"; setTema(t); document.cookie = `painel_tema=${t}; path=/; max-age=31536000; samesite=lax`; };
  const active = (href: string) => (href === "/painel" ? path === href : path === href || path.startsWith(`${href}/`));
  const conta = sp.get(N.param);
  const leva = (href: string) => (conta && N.levaConta(href) ? `${href}?${N.param}=${encodeURIComponent(conta)}` : href);

  const side = (celular: boolean) => (
    <div className="flex h-full flex-col p-2.5">
      <Switcher accounts={accounts} aoAbrir={celular ? undefined : prender} recolhido={!celular && !aberta} />
      <nav className="rolagem -mr-1 mt-3 min-h-0 flex-1 overflow-y-auto overflow-x-hidden pr-1 text-[13.5px]" aria-label="Painel">
        {NAV.map((n, i) => "section" in n
          ? <p key={i} className="lat-grupo"><span className="lat-rot">{n.section}</span></p>
          : <Link key={n.href} href={leva(n.href)} aria-current={active(n.href) ? "page" : undefined} title={celular || aberta ? undefined : n.label} className="lat-item">
              <n.icon className="size-[18px] shrink-0" strokeWidth={active(n.href) ? 2.2 : 1.8} aria-hidden="true" /><span className="lat-rot flex-1 truncate">{n.label}</span>
            </Link>)}
      </nav>
      {!celular && (
        <button type="button" onClick={() => fixar(!fixa)} aria-pressed={fixa} title={fixa ? "Soltar o menu (⌘B)" : "Fixar o menu aberto (⌘B)"} className="lat-item mt-2 w-full shrink-0">
          {fixa ? <PinOff className="size-[18px] shrink-0" strokeWidth={1.8} aria-hidden="true" /> : <Pin className="size-[18px] shrink-0" strokeWidth={1.8} aria-hidden="true" />}
          <span className="lat-rot flex-1 text-left">{fixa ? "Soltar o menu" : "Fixar aberto"}</span><kbd className="lat-rot font-mono text-[11px] text-faint">⌘B</kbd>
        </button>
      )}
      <div className="mt-2 flex h-[50px] shrink-0 items-center gap-2.5 overflow-hidden rounded-[16px] border border-line pl-[7px] pr-1.5">
        <span className="grid size-8 shrink-0 place-items-center rounded-full text-[13px] font-semibold" style={{ background: "var(--acento)", color: "var(--sobre)" }} title={admin.name}>{admin.name.charAt(0).toUpperCase()}</span>
        <div className="lat-rot min-w-0 flex-1"><p className="truncate text-[13px] font-medium">{admin.name}</p><p className="truncate text-[11.5px] text-muted">{admin.email}</p></div>
        <form action={logout} className="lat-rot"><button tabIndex={celular || aberta ? 0 : -1} className="rounded-full p-2 text-muted hover:bg-soft hover:text-ink" aria-label="Sair" title="Sair"><LogOut className="size-4" /></button></form>
      </div>
    </div>
  );

  return (
    <div className="painel" data-marca={N.marca} data-tema={tema} data-menu={aberta ? "aberto" : "fechado"}>
      <Paleta aberta={paleta} fechar={() => setPaleta(false)} accounts={accounts} leva={leva} trocarTema={trocar} tema={tema} />
      <aside {...eventos} className="lateral fixed inset-y-3 left-3 z-30 hidden rounded-[24px] border border-line bg-white lg:block">{side(false)}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-2 left-2 w-[272px] rounded-[26px] border border-line bg-white shadow-2xl">{side(true)}</aside>
          <button onClick={() => setOpen(false)} aria-label="Fechar menu" className="absolute left-[284px] top-4 grid size-10 place-items-center rounded-full bg-white"><X className="size-5" /></button>
        </div>
      )}
      <div className="corpo min-w-0">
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

function Switcher({ accounts, aoAbrir, recolhido }: { accounts: Acc[]; aoAbrir?: (v: boolean) => void; recolhido: boolean }) {
  const router = useRouter(), path = usePathname(), sp = useSearchParams();
  const current = sp.get(N.param);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const on = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", on); return () => document.removeEventListener("mousedown", on);
  }, []);
  useEffect(() => { aoAbrir?.(open); }, [open, aoAbrir]);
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
      <button onClick={() => setOpen(!open)} className="flex h-[54px] w-full items-center gap-2.5 overflow-hidden rounded-[16px] border border-line px-[9px] text-left hover:bg-soft" aria-expanded={open} aria-label={recolhido ? `Trocar de conta: ${cur ? cur.display_name : N.todos}` : undefined}>
        {cur ? <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-brand-50 text-[12px] font-semibold text-brand">{cur.display_name.charAt(0)}</span> : <Simbolo className="size-7 shrink-0" />}
        <span className="lat-rot min-w-0 flex-1"><span className="block truncate text-[13.5px] font-semibold">{cur ? cur.display_name : N.todos}</span><span className="block truncate text-[11.5px] text-muted">{cur ? cur.login : `${accounts.length} ${accounts.length === 1 ? N.um : N.varios}`}</span></span>
        <ChevronsUpDown className="lat-rot size-4 shrink-0 text-muted" />
      </button>
      {open && (
        <div className="absolute left-0 top-full z-50 mt-1.5 w-full min-w-[222px] rounded-[18px] border border-line bg-white p-1.5 shadow-2xl">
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
