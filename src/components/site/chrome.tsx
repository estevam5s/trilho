"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronRight, Menu, X } from "lucide-react";
import { TrilhoLogo } from "@/components/brand";
import { LEGAL_LINKS } from "@/lib/legal-links";

const NAV = [
  { href: "/produto", label: "Produto" },
  { href: "/#como-funciona", label: "Como funciona" },
  { href: "/seguranca", label: "Segurança" },
  { href: "/changelog", label: "Novidades" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header className={`sticky top-0 z-40 transition-colors ${scrolled ? "bg-white/90 backdrop-blur border-b border-line" : "bg-transparent border-b border-transparent"}`}>
      <div className="mx-auto flex h-[68px] max-w-[1298px] items-center gap-8 px-5 lg:px-6">
        <Link href="/" className="shrink-0" aria-label="Trilho, página inicial"><TrilhoLogo className="h-7 w-auto" /></Link>
        <nav className="hidden items-center gap-7 text-[15px] font-medium text-ink lg:flex">
          {NAV.map((n) => <Link key={n.href} href={n.href} className="hover:text-slate">{n.label}</Link>)}
        </nav>
        <div className="ml-auto hidden items-center gap-2 lg:flex">
          <a href="/painel" className="btn btn-ghost">Painel</a>
          <a href="/login" className="btn btn-primary">Entrar <ChevronRight className="chev size-4" /></a>
        </div>
        <a href="/login" className="btn btn-primary ml-auto lg:hidden">Entrar</a>
        <button className="-ml-5 rounded-md p-2 lg:hidden" aria-label={open ? "Fechar menu" : "Abrir menu"} onClick={() => setOpen(!open)}>
          {open ? <X className="size-6" /> : <Menu className="size-6" />}
        </button>
      </div>
      {open && (
        <div className="border-t border-line bg-white px-5 pb-6 pt-2 lg:hidden">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="flex items-center justify-between border-b border-line-2 py-3.5 text-[17px] font-medium">
              {n.label} <ChevronRight className="size-4 text-faint" />
            </Link>
          ))}
          <div className="mt-5 grid grid-cols-2 gap-2">
            <a href="/painel" className="btn btn-ghost justify-center">Painel</a>
            <a href="/login" className="btn btn-primary justify-center">Entrar</a>
          </div>
        </div>
      )}
    </header>
  );
}

export function SiteFooter() {
  const cols = [
    { t: "Produto", l: [["Visão geral", "/produto"], ["Como funciona", "/#como-funciona"], ["Novidades", "/changelog"]] },
    { t: "Segurança", l: [["Como as chaves são guardadas", "/seguranca#chaves"], ["Acesso ao painel", "/seguranca#acesso"], ["Somente leitura", "/seguranca#leitura"]] },
    { t: "Acesso", l: [["Entrar", "/login"], ["Painel", "/painel"]] },
    { t: "Documentos", l: LEGAL_LINKS.map(([h, t]) => [t, h]) },
  ];
  return (
    <footer className="guides border-t border-line bg-soft">
      <div className="relative z-10 mx-auto grid max-w-[1298px] gap-10 px-5 py-16 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_0.7fr_1.4fr] lg:px-6">
        <div>
          <TrilhoLogo className="h-7 w-auto" />
          <p className="mt-4 max-w-xs text-[14px] leading-6 text-slate">
            Painel privado de um portfólio de SaaS. Não é um produto da Stripe nem tem ligação com ela: só lê os dados pela API pública, com as chaves do próprio dono das contas.
          </p>
        </div>
        {cols.map((c) => (
          <div key={c.t}>
            <h3 className="text-[13px] font-semibold text-ink">{c.t}</h3>
            <ul className="mt-3 space-y-2.5 text-[14px] text-slate">
              {c.l.map(([a, h]) => <li key={h}>{h === "/login" || h === "/painel" ? <a href={h} className="hover:text-ink">{a}</a> : <Link href={h} className="hover:text-ink">{a}</Link>}</li>)}
            </ul>
          </div>
        ))}
      </div>
      <div className="relative z-10 mx-auto flex max-w-[1298px] flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-6 text-[13px] text-muted lg:px-6">
        <span>Trilho, {new Date().getFullYear()}. Uso interno.</span>
        <span>Stripe é marca registrada da Stripe, Inc.</span>
      </div>
    </footer>
  );
}
