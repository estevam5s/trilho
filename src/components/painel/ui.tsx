import Link from "next/link";
import type { ReactNode } from "react";

export function PageHeader({ title, desc, actions, tabs }: { title: string; desc?: ReactNode; actions?: ReactNode; tabs?: ReactNode }) {
  return (
    <div className="mb-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.03em] text-ink">{title}</h1>
          {desc && <p className="mt-1 text-[14px] text-slate">{desc}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {tabs && <div className="mt-5 border-b border-line">{tabs}</div>}
    </div>
  );
}

export function Tabs({ items, active }: { items: { href: string; label: string; count?: number }[]; active: string }) {
  return (
    <nav className="-mb-px flex gap-5 overflow-x-auto text-[14px]">
      {items.map((t) => (
        <Link key={t.href} href={t.href} className={`whitespace-nowrap border-b-2 pb-2.5 font-medium ${active === t.label ? "border-indigo text-indigo" : "border-transparent text-slate hover:text-ink"}`}>
          {t.label}{t.count !== undefined && <span className="ml-1.5 text-muted">{t.count}</span>}
        </Link>
      ))}
    </nav>
  );
}

export function Card({ title, action, children, className = "", pad = true }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; pad?: boolean }) {
  return (
    <section className={`min-w-0 overflow-hidden rounded-[26px] border border-line bg-white ${className}`}>
      {(title || action) && (
        <header className="flex items-center justify-between gap-3 border-b border-line-2 px-5 py-3.5">
          <h2 className="text-[13px] font-medium text-muted">{title}</h2>
          {action}
        </header>
      )}
      <div className={pad ? "p-5" : ""}>{children}</div>
    </section>
  );
}

export function Stat({ label, value, sub, tone }: { label: string; value: ReactNode; sub?: ReactNode; tone?: "up" | "down" }) {
  return (
    <div className="min-w-0">
      <p className="truncate text-[13px] text-slate">{label}</p>
      <p className="mt-1 truncate text-[22px] font-semibold tracking-[-0.01em] text-ink tabular">{value}</p>
      {sub && <p className={`mt-0.5 text-[12.5px] ${tone === "up" ? "text-ok" : tone === "down" ? "text-bad" : "text-muted"}`}>{sub}</p>}
    </div>
  );
}

const TONES = {
  ok: "bg-ok-bg text-ok", warn: "bg-warn-bg text-warn", bad: "bg-bad-bg text-bad",
  info: "bg-indigo-50 text-indigo", muted: "bg-line-2 text-slate",
};
export function Badge({ tone = "muted", children }: { tone?: keyof typeof TONES; children: ReactNode }) {
  return <span className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[12px] font-medium ${TONES[tone]}`}>{children}</span>;
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-[22px] border border-dashed border-line px-6 py-12 text-center">
      <p className="text-[15px] font-medium text-ink">{title}</p>
      {children && <div className="mx-auto mt-1.5 max-w-md text-[14px] text-slate">{children}</div>}
    </div>
  );
}

export function TableWrap({ children }: { children: ReactNode }) {
  return <div className="rolagem overflow-x-auto rounded-[22px] border border-line bg-white">{children}</div>;
}

export function AccountDot({ name }: { name: string }) {
  const palette = ["#533afd", "#7a64ff", "#0e7c4a", "#c0123c", "#a35200", "#0a6ccf", "#8b2fc9", "#00756f"];
  let h = 0; for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return (
    <span className="grid size-6 shrink-0 place-items-center rounded text-[11px] font-semibold text-[#fff]" style={{ background: palette[h % palette.length] }}>
      {name.trim().charAt(0).toUpperCase()}
    </span>
  );
}

export function BarList({ rows, format }: { rows: { label: ReactNode; value: number; href?: string }[]; format: (v: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-2.5">
      {rows.map((r, i) => {
        const inner = (
          <>
            <span className="absolute inset-y-0 left-0 rounded bg-indigo-50" style={{ width: `${(r.value / max) * 100}%` }} />
            <span className="relative flex min-w-0 items-center gap-2 truncate">{r.label}</span>
            <span className="relative ml-auto pl-3 font-medium tabular">{format(r.value)}</span>
          </>
        );
        return (
          <li key={i}>
            {r.href ? (
              <Link href={r.href} className="relative flex items-center rounded px-2.5 py-1.5 text-[13.5px] hover:ring-1 hover:ring-indigo-200">{inner}</Link>
            ) : (
              <div className="relative flex items-center rounded px-2.5 py-1.5 text-[13.5px]">{inner}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
