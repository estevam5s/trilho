// Recortes da interface do painel, desenhados para o site. Sem números: só a forma das telas.
import { KeyRound, RefreshCw, Check, AlertTriangle } from "lucide-react";
import { TrilhoSymbol } from "@/components/brand";

const bar = (w: string, c = "bg-line") => <span className={`block h-2 rounded-full ${c}`} style={{ width: w }} />;

export function MockRevenue() {
  const pts = [8, 12, 10, 16, 15, 21, 19, 24, 23, 29, 27, 33, 31, 36, 40, 38, 44, 47];
  const max = 50, W = 520, H = 150;
  const d = pts.map((p, i) => `${i ? "L" : "M"}${(i / (pts.length - 1)) * W} ${H - (p / max) * H}`).join(" ");
  return (
    <div className="rounded-lg border border-line bg-white p-5 shadow-[0_12px_32px_-12px_rgba(6,27,49,.18)]">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-[13px] font-medium text-slate"><TrilhoSymbol className="size-4" /> Receita de todas as contas</div>
        <div className="flex gap-1 text-[11px] text-muted">
          {["7 d", "30 d", "90 d", "12 m"].map((x, i) => <span key={x} className={`rounded px-1.5 py-0.5 ${i === 2 ? "bg-indigo-50 text-indigo" : ""}`}>{x}</span>)}
        </div>
      </div>
      <div className="mt-3 flex gap-6">
        <div className="space-y-1.5"><span className="text-[11px] text-muted">MRR</span>{bar("84px", "bg-ink/80")}</div>
        <div className="space-y-1.5"><span className="text-[11px] text-muted">Assinaturas ativas</span>{bar("56px", "bg-ink/80")}</div>
        <div className="space-y-1.5"><span className="text-[11px] text-muted">Falhas</span>{bar("28px", "bg-ink/80")}</div>
      </div>
      <svg viewBox={`0 0 ${W} ${H + 4}`} className="mt-4 h-36 w-full" preserveAspectRatio="none" aria-hidden>
        <defs><linearGradient id="mrf" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#533afd" stopOpacity=".18" /><stop offset="1" stopColor="#533afd" stopOpacity="0" /></linearGradient></defs>
        {[0.25, 0.5, 0.75].map((y) => <line key={y} x1="0" x2={W} y1={H * y} y2={H * y} stroke="#eef2f7" />)}
        <path d={`${d} L${W} ${H} L0 ${H} Z`} fill="url(#mrf)" />
        <path d={d} fill="none" stroke="#533afd" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  );
}

export function MockProducts() {
  const rows = [["#9da8ff", "62%"], ["#7a64ff", "48%"], ["#533afd", "70%"], ["#c9ceff", "40%"]];
  return (
    <div className="rounded-lg border border-line bg-white shadow-[0_12px_32px_-12px_rgba(6,27,49,.18)]">
      <div className="flex items-center justify-between border-b border-line px-4 py-3 text-[12px] font-medium text-muted">
        <span>Produto</span><span>Conta</span><span>Preços</span>
      </div>
      {rows.map(([c, w], i) => (
        <div key={i} className="flex items-center gap-3 border-b border-line-2 px-4 py-3 last:border-0">
          <span className="size-6 shrink-0 rounded" style={{ background: c }} />
          <span className="flex-1">{bar(w, "bg-ink/70")}</span>
          <span className="w-16">{bar("100%")}</span>
          <span className="w-8 text-right text-[12px] text-muted tabular">{2 + (i % 2)}</span>
        </div>
      ))}
    </div>
  );
}

export function MockVault() {
  const rows = [
    ["STRIPE_SECRET_KEY", "sk_live_…••••", "secreta"],
    ["STRIPE_WEBHOOK_SECRET", "whsec_…••••", "webhook"],
    ["NEXT_PUBLIC_STRIPE_KEY", "pk_live_…••••", "pública"],
  ];
  return (
    <div className="rounded-lg border border-line bg-white font-mono text-[12px] shadow-[0_12px_32px_-12px_rgba(6,27,49,.18)]">
      {rows.map(([n, v, k]) => (
        <div key={n} className="flex items-center gap-3 border-b border-line-2 px-4 py-3 last:border-0">
          <KeyRound className="size-3.5 shrink-0 text-indigo" />
          <span className="min-w-0 flex-1 truncate text-ink">{n}</span>
          <span className="hidden text-muted sm:inline">{v}</span>
          <span className="rounded bg-indigo-50 px-1.5 py-0.5 font-sans text-[11px] text-indigo">{k}</span>
        </div>
      ))}
    </div>
  );
}

export function MockSync() {
  const rows = [
    { ok: true, w: "38%" }, { ok: true, w: "52%" }, { ok: false, w: "44%" }, { ok: true, w: "30%" },
  ];
  return (
    <div className="rounded-lg border border-line bg-white p-4 shadow-[0_12px_32px_-12px_rgba(6,27,49,.18)]">
      <div className="mb-3 flex items-center gap-2 text-[13px] font-medium text-slate"><RefreshCw className="size-3.5" /> Sincronização</div>
      <ol className="space-y-2.5">
        {rows.map((r, i) => (
          <li key={i} className="flex items-center gap-3">
            <span className={`grid size-5 place-items-center rounded-full ${r.ok ? "bg-ok-bg text-ok" : "bg-warn-bg text-warn"}`}>
              {r.ok ? <Check className="size-3" /> : <AlertTriangle className="size-3" />}
            </span>
            <span className="flex-1">{bar(r.w, "bg-ink/70")}</span>
            <span className="w-20">{bar("100%")}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
