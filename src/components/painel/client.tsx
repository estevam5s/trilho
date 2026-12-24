"use client";
import { useActionState, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, Eye, EyeOff, Loader2, RefreshCw, Trash2, Download } from "lucide-react";
import { revealAction, syncOneAction, syncAllAction, exportEnvAction, type Res } from "@/app/painel/actions";
import { comConfirmacao } from "@/components/seguranca/confirmar";

export function SyncButton({ accountId, small }: { accountId?: string; small?: boolean }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<Res>();
  const router = useRouter();
  return (
    <span className="inline-flex items-center gap-2">
      <button
        disabled={pending}
        onClick={() => start(async () => { const r = accountId ? await syncOneAction(accountId) : await syncAllAction(); setMsg(r); router.refresh(); })}
        className={`btn btn-ghost ${small ? "btn-sm" : "btn-sm py-1.5"}`}
      >
        <RefreshCw className={`size-3.5 ${pending ? "animate-spin" : ""}`} /> {accountId ? "Sincronizar" : "Sincronizar todas"}
      </button>
      {msg && !pending && <span className={`text-[12.5px] ${msg.error ? "text-bad" : "text-ok"}`}>{msg.error ?? msg.message}</span>}
    </span>
  );
}

export function Secret({ kind, id, masked }: { kind: "env" | "key"; id: string | number; masked: string }) {
  const [value, setValue] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  const fetchValue = async () => {
    const r = await comConfirmacao(() => revealAction(kind, String(id)));
    return r.value ?? null;
  };
  return (
    <span className="inline-flex max-w-full items-center gap-1.5 font-mono text-[12.5px]">
      <span className="min-w-0 truncate" title={value ? undefined : "Valor cifrado"}>{value ?? masked}</span>
      <button className="rounded p-1 text-muted hover:bg-line-2 hover:text-ink" aria-label={value ? "Esconder" : "Revelar"}
        onClick={() => (value ? setValue(null) : start(async () => setValue(await fetchValue())))}>
        {pending ? <Loader2 className="size-3.5 animate-spin" /> : value ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
      </button>
      <button className="rounded p-1 text-muted hover:bg-line-2 hover:text-ink" aria-label="Copiar"
        onClick={() => start(async () => {
          const v = value ?? (await fetchValue());
          if (v) { await navigator.clipboard.writeText(v); setCopied(true); setTimeout(() => setCopied(false), 1500); }
        })}>
        {copied ? <Check className="size-3.5 text-ok" /> : <Copy className="size-3.5" />}
      </button>
    </span>
  );
}

/** Botão de apagar em dois passos, sem caixa de diálogo do navegador. */
export function ConfirmButton({ action, label = "Remover", confirmLabel = "Confirmar remoção" }: { action: () => Promise<unknown>; label?: string; confirmLabel?: string }) {
  const [armed, setArmed] = useState(false);
  const [pending, start] = useTransition();
  return armed ? (
    <span className="inline-flex items-center gap-1.5">
      <button disabled={pending} onClick={() => start(async () => { await comConfirmacao(action); setArmed(false); })} className="btn btn-sm bg-bad text-white hover:bg-bad/90">
        {pending && <Loader2 className="size-3.5 animate-spin" />} {confirmLabel}
      </button>
      <button onClick={() => setArmed(false)} className="btn btn-sm btn-ghost">Cancelar</button>
    </span>
  ) : (
    <button onClick={() => setArmed(true)} className="btn btn-sm btn-ghost text-bad"><Trash2 className="size-3.5" /> {label}</button>
  );
}

export function ActionForm({ action, children, className = "space-y-4", submit = "Salvar", reset = false }: {
  action: (s: Res, fd: FormData) => Promise<Res>; children: React.ReactNode; className?: string; submit?: string; reset?: boolean;
}) {
  const [state, run, pending] = useActionState((s: Res, fd: FormData) => comConfirmacao(() => action(s, fd)), undefined);
  return (
    <form action={async (fd) => { await run(fd); }} className={className} {...(reset ? { key: state?.message } : {})}>
      {children}
      <div className="flex flex-wrap items-center gap-3">
        <button disabled={pending} className="btn btn-primary btn-sm py-1.5">{pending && <Loader2 className="size-3.5 animate-spin" />} {submit}</button>
        {state?.error && <span role="alert" className="text-[13px] text-bad">{state.error}</span>}
        {state?.message && <span className="text-[13px] text-ok">{state.message}</span>}
      </div>
    </form>
  );
}

export function ExportEnv({ projectId, slug }: { projectId: number; slug: string }) {
  const [pending, start] = useTransition();
  return (
    <button disabled={pending} className="btn btn-ghost btn-sm"
      onClick={() => start(async () => {
        const r = await comConfirmacao(() => exportEnvAction(projectId));
        if (!r.value) return;
        const url = URL.createObjectURL(new Blob([r.value], { type: "text/plain" }));
        const a = document.createElement("a"); a.href = url; a.download = `${slug}.env`; a.click(); URL.revokeObjectURL(url);
      })}>
      {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Download className="size-3.5" />} Exportar .env
    </button>
  );
}
