"use client";
import { useEffect, useRef } from "react";

function useCanvas(draw: (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => void, animate = true) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const ctx = c.getContext("2d")!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, w = 0, h = 0, visible = true;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = c.clientWidth; h = c.clientHeight;
      c.width = w * dpr; c.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(c);
    const ro = new ResizeObserver(() => { resize(); draw(ctx, w, h, performance.now() / 1000); });
    ro.observe(c);
    resize();
    const loop = (ms: number) => {
      if (visible) draw(ctx, w, h, ms / 1000);
      raf = requestAnimationFrame(loop);
    };
    if (reduce || !animate) draw(ctx, w, h, 0); else raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
  }, [draw, animate]);
  return ref;
}

/** Fita de linhas finas que atravessa o topo da página, desenhada à mão em canvas. */
function drawRibbon(ctx: CanvasRenderingContext2D, w: number, h: number, t: number) {
  ctx.clearRect(0, 0, w, h);
  const g = ctx.createLinearGradient(w * 0.35, 0, w, h);
  g.addColorStop(0, "#b9d3ff");
  g.addColorStop(0.3, "#8f7dff");
  g.addColorStop(0.55, "#f26bd9");
  g.addColorStop(0.8, "#ff8a3d");
  g.addColorStop(1, "#ffc27a");
  ctx.strokeStyle = g;
  const N = 140, S = 70;
  const phase = t * 0.18;
  const mobile = w < 760;
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1) - 0.5;
    ctx.globalAlpha = 0.16 + 0.5 * (1 - Math.abs(u) * 1.6);
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let j = 0; j <= S; j++) {
      const s = j / S;
      const cx = w * (mobile ? 0.15 : 0.42) + w * (mobile ? 0.95 : 0.62) * s + Math.sin(s * 3.1 + phase) * 30;
      const cy = -h * 0.08 + h * 1.15 * Math.pow(s, 1.08);
      const width = (mobile ? 120 : 230) * Math.cos(s * Math.PI * 1.15 + phase * 0.8) + 40 * Math.sin(phase + s * 5);
      const nx = 0.82, ny = -0.57;
      const x = cx + nx * u * width;
      const y = cy + ny * u * width;
      if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** Ondas para a faixa escura: feixes que se cruzam, do coral ao violeta. */
function drawWaves(ctx: CanvasRenderingContext2D, w: number, h: number, t: number) {
  ctx.clearRect(0, 0, w, h);
  const bands = [
    { c1: "#ff9a8b", c2: "#c03dff", amp: 0.18, freq: 1.4, off: 0.62, sp: 0.25 },
    { c1: "#7a2cff", c2: "#a855f7", amp: 0.24, freq: 1.1, off: 0.48, sp: -0.2 },
  ];
  for (const b of bands) {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, b.c1); g.addColorStop(1, b.c2);
    ctx.strokeStyle = g; ctx.lineWidth = 1;
    const N = 60;
    for (let i = 0; i < N; i++) {
      const u = i / N;
      ctx.globalAlpha = 0.05 + 0.45 * Math.sin(u * Math.PI);
      ctx.beginPath();
      for (let x = 0; x <= w; x += 8) {
        const s = x / w;
        const env = Math.sin(s * Math.PI);
        const y = h * b.off + Math.sin(s * Math.PI * b.freq + t * b.sp + u * 0.9) * h * b.amp * env + (u - 0.5) * 90 * env;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

export function Ribbon({ className }: { className?: string }) {
  const ref = useCanvas(drawRibbon);
  return <canvas ref={ref} aria-hidden className={className} />;
}
export function Waves({ className }: { className?: string }) {
  const ref = useCanvas(drawWaves);
  return <canvas ref={ref} aria-hidden className={className} />;
}
