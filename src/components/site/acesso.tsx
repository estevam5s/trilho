"use client";
import { useEffect, useState, type ReactNode } from "react";

let pedido: Promise<boolean> | undefined;
const perguntar = () => (pedido ??= fetch("/api/sessao", { cache: "no-store" }).then(async (r) => r.ok && (await r.json()).dentro === true).catch(() => false));

/** Um botão só: "Entrar" para quem está de fora e "Painel" para quem já tem a sessão aberta. */
export function Acesso({ className, longo, children }: { className?: string; longo?: boolean; children?: ReactNode }) {
  const [dentro, setDentro] = useState(false);
  useEffect(() => { let vivo = true; void perguntar().then((d) => { if (vivo) setDentro(d); }); return () => { vivo = false; }; }, []);
  return <a href={dentro ? "/painel" : "/login"} className={className}>{dentro ? (longo ? "Abrir o painel" : "Painel") : longo ? "Entrar no painel" : "Entrar"}{children}</a>;
}
