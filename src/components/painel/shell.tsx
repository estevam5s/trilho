"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  LayoutDashboard, Building2, Boxes, Repeat, CreditCard, FolderGit2, KeyRound, RefreshCw, ShieldCheck,
  Search, ChevronsUpDown, Check, LogOut, Menu, ExternalLink,
} from "lucide-react";
import { TrilhoSymbol } from "@/components/brand";

const NAV = [
  { href: "/painel", label: "Visão geral", icon: LayoutDashboard },
  { href: "/painel/contas", label: "Contas", icon: Building2 },
  { href: "/painel/produtos", label: "Produtos", icon: Boxes },
  { href: "/painel/assinaturas", label: "Assinaturas", icon: Repeat },
  { href: "/painel/pagamentos", label: "Pagamentos", icon: CreditCard },
  { section: "Sistemas" },
  { href: "/painel/projetos", label: "Projetos", icon: FolderGit2 },
  { href: "/painel/variaveis", label: "Variáveis", icon: KeyRound },
  { section: "Operação" },
  { href: "/painel/sincronizacao", label: "Sincronização", icon: RefreshCw },
  { href: "/painel/seguranca", label: "Segurança", icon: ShieldCheck },
] as const;

type Acc = { id: string; display_name: string; login: string };

export function Shell({ accounts, admin, children, logout }: {
  accounts: Acc[]; admin: { name: string; email: string }; children: React.ReactNode; logout: () => Promise<void>;
}) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const active = (href: string) => (href === "/painel" ? path === href : path.startsWith(href));

  const side = (
    <div className="flex h-full flex-col">
      <div className="px-3 pt-3"><Switcher accounts={accounts} /></div>
      <nav className="mt-4 flex-1 overflow-y-auto px-3 text-[14px]">
        {NAV.map((n, i) =>
          "section" in n ? (
            <p key={i} className="mb-1 mt-5 px-2 text-[12px] font-medium text-muted">{n.section}</p>
          ) : (
            <Link key={n.href} href={n.href}
              className={`flex items-center gap-2.5 rounded-md px-2 py-1.5 font-medium ${active(n.href) ? "text-indigo" : "text-ink-2 hover:bg-soft"}`}>
              <n.icon className="size-4" strokeWidth={active(n.href) ? 2.2 : 1.8} /> {n.label}
            </Link>
          ),
        )}
      </nav>
      <div className="border-t border-line p-3">
        <div className="flex items-center gap-2.5 px-2 py-1.5">
          <span className="grid size-7 place-items-center rounded-full bg-indigo-50 text-[12px] font-semibold text-indigo">{admin.name.charAt(0).toUpperCase()}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium">{admin.name}</p>
            <p className="truncate text-[12px] text-muted">{admin.email}</p>
          </div>
          <form action={logout}><button className="rounded p-1.5 text-muted hover:bg-soft hover:text-ink" aria-label="Sair" title="Sair"><LogOut className="size-4" /></button></form>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-white">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[232px] border-r border-line bg-white lg:block">{side}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-ink/30" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-[264px] bg-white shadow-xl">{side}</aside>
        </div>
      )}
      <div className="min-w-0 lg:pl-[232px]">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-line bg-white/95 px-4 backdrop-blur lg:px-8">
          <button className="rounded p-1.5 lg:hidden" onClick={() => setOpen(true)} aria-label="Abrir menu"><Menu className="size-5" /></button>
          <Link href="/painel" className="lg:hidden"><TrilhoSymbol className="size-6" /></Link>
          <form action="/painel/busca" className="relative w-full max-w-[420px]">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-faint" />
            <input name="q" placeholder="Buscar contas, produtos, clientes, variáveis" className="w-full rounded-md bg-soft py-1.5 pl-8 pr-3 text-[14px] outline-none ring-indigo-200 placeholder:text-faint focus:bg-white focus:ring-2" />
          </form>
          <Link href="/" className="ml-auto hidden items-center gap-1 text-[13px] text-slate hover:text-ink sm:flex">Site <ExternalLink className="size-3.5" /></Link>
        </header>
        <main className="mx-auto min-w-0 max-w-[1280px] px-4 py-7 lg:px-8">{children}</main>
      </div>
    </div>
  );
}

function Switcher({ accounts }: { accounts: Acc[] }) {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  const current = sp.get("conta");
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
    if (id) p.set("conta", id); else p.delete("conta");
    p.delete("pagina");
    const base = path.startsWith("/painel/contas/") ? "/painel" : path;
    router.push(`${base}${p.size ? `?${p}` : ""}`);
    setOpen(false);
  };
  return (
    <div ref={box} className="relative">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left hover:bg-soft" aria-expanded={open}>
        {cur ? <span className="grid size-6 place-items-center rounded bg-indigo-50 text-[11px] font-semibold text-indigo">{cur.display_name.charAt(0)}</span> : <TrilhoSymbol className="size-6" />}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14px] font-semibold">{cur ? cur.display_name : "Todas as contas"}</span>
          {!cur && <span className="block text-[11.5px] text-muted">{accounts.length} contas Stripe</span>}
        </span>
        <ChevronsUpDown className="size-4 text-muted" />
      </button>
      {open && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1 rounded-lg border border-line bg-white p-1.5 shadow-xl">
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Pesquise por nome" className="input mb-1.5 py-1.5 text-[13px]" />
          <div className="max-h-[320px] overflow-y-auto">
            <button onClick={() => go(null)} className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[13.5px] hover:bg-soft">
              <TrilhoSymbol className="size-5" /> <span className="flex-1">Todas as contas</span> {!cur && <Check className="size-4 text-indigo" />}
            </button>
            {list.map((a, i) => (
              <div key={a.id}>
              {(i === 0 || list[i - 1].login !== a.login) && <p className="mt-2 px-2 pb-1 text-[11px] font-medium uppercase tracking-wide text-faint">{a.login}</p>}
              <button onClick={() => go(a.id)} className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[13.5px] hover:bg-soft">
                <span className="grid size-5 place-items-center rounded bg-line-2 text-[10px] font-semibold text-slate">{a.display_name.charAt(0).toUpperCase()}</span>
                <span className="flex-1 truncate">{a.display_name}</span> {cur?.id === a.id && <Check className="size-4 text-indigo" />}
              </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

