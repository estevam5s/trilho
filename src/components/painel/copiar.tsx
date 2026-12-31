"use client";
import { useState } from "react";
import { Check, Copy } from "lucide-react";
export function Copiar({ texto, nome }: { texto: string; nome: string }) {
  const [e, set] = useState<"" | "ok" | "erro">("");
  return <button type="button" className="btn btn-ghost btn-sm whitespace-nowrap" onClick={async () => { try { await navigator.clipboard.writeText(texto); set("ok"); } catch { set("erro"); } setTimeout(() => set(""), 1600); }}>{e === "ok" ? <Check className="size-3.5 text-ok" /> : <Copy className="size-3.5" />} {e === "ok" ? "Copiado" : e === "erro" ? "Não copiou" : nome}</button>;
}
