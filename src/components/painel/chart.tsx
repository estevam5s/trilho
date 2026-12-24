"use client";
import { useMemo, useRef, useState } from "react";

type Point = { d: string; v: number; v2?: number };

/** Gráfico de área diário. Uma série principal (índigo) e, se houver, a do período anterior (cinza tracejado). */
export function AreaChart({ data, format, height = 220, label = "Receita", label2 = "Período anterior" }: {
  data: Point[]; format: (v: number) => string; height?: number; label?: string; label2?: string;
}) {
  const ref = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const W = 800, H = height, P = { t: 12, r: 8, b: 24, l: 8 };
  const max = useMemo(() => {
    const m = Math.max(1, ...data.map((p) => Math.max(p.v, p.v2 ?? 0)));
    const mag = Math.pow(10, Math.floor(Math.log10(m)));
    return Math.ceil(m / mag) * mag;
  }, [data]);
  const x = (i: number) => P.l + (i / Math.max(1, data.length - 1)) * (W - P.l - P.r);
  const y = (v: number) => P.t + (1 - v / max) * (H - P.t - P.b);
  const line = (k: "v" | "v2") => data.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y((p[k] ?? 0) as number).toFixed(1)}`).join(" ");
  const has2 = data.some((p) => p.v2 !== undefined);
  const onMove = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    const rel = ((e.clientX - r.left) / r.width) * W;
    const i = Math.round(((rel - P.l) / (W - P.l - P.r)) * (data.length - 1));
    setHover(Math.max(0, Math.min(data.length - 1, i)));
  };
  const h = hover !== null ? data[hover] : null;
  const ticks = [0, Math.floor((data.length - 1) / 2), data.length - 1].filter((v, i, a) => a.indexOf(v) === i);
  return (
    <div className="relative">
      <svg ref={ref} viewBox={`0 0 ${W} ${H}`} className="w-full touch-none" style={{ height: H }} preserveAspectRatio="none"
        onPointerMove={onMove} onPointerLeave={() => setHover(null)} role="img" aria-label={`${label} por dia`}>
        <defs>
          <linearGradient id="trf" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#533afd" stopOpacity=".16" /><stop offset="1" stopColor="#533afd" stopOpacity="0" /></linearGradient>
        </defs>
        {[0, 0.5, 1].map((f) => <line key={f} x1={P.l} x2={W - P.r} y1={y(max * f)} y2={y(max * f)} stroke="#eef2f7" vectorEffect="non-scaling-stroke" />)}
        {has2 && <path d={line("v2")} fill="none" stroke="#a3acb9" strokeDasharray="4 4" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />}
        <path d={`${line("v")} L${x(data.length - 1)} ${y(0)} L${x(0)} ${y(0)} Z`} fill="url(#trf)" />
        <path d={line("v")} fill="none" stroke="#533afd" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={P.t} y2={H - P.b} stroke="#c9ceff" vectorEffect="non-scaling-stroke" />}
      </svg>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-between px-1 text-[11px] text-muted">
        {ticks.map((t) => <span key={t}>{fmtDay(data[t]?.d)}</span>)}
      </div>
      <div className="pointer-events-none absolute right-0 top-0 text-[11px] text-muted tabular">{format(max)}</div>
      {h && (
        <div className="pointer-events-none absolute top-2 rounded-md border border-line bg-white px-3 py-2 text-[12px] shadow-lg"
          style={{ left: `min(calc(${(x(hover!) / W) * 100}% + 10px), calc(100% - 180px))` }}>
          <p className="font-medium text-ink">{fmtDay(h.d, true)}</p>
          <p className="mt-1 flex items-center gap-2 text-slate"><span className="size-2 rounded-full bg-indigo" />{label}: <b className="text-ink tabular">{format(h.v)}</b></p>
          {h.v2 !== undefined && <p className="flex items-center gap-2 text-slate"><span className="size-2 rounded-full bg-[#a3acb9]" />{label2}: <span className="tabular">{format(h.v2)}</span></p>}
        </div>
      )}
    </div>
  );
}

function fmtDay(d?: string, long = false) {
  if (!d) return "";
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: long ? "long" : "short", timeZone: "UTC" }).format(new Date(d + "T00:00:00Z"));
}
