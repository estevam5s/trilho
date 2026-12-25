import Link from "next/link";
import type { Secao } from "@/lib/legal";

/** Texto dos documentos: [nome](endereço) vira link e `isto` vira código. */
export function Texto({ t }: { t: string }) {
  return <>{t.split(/(\[[^\]]+\]\([^)]+\)|`[^`]+`)/).map((x, i) => {
    const l = x.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (l) return l[2].startsWith("/") ? <Link key={i} href={l[2]} className="underline underline-offset-4">{l[1]}</Link> : <a key={i} href={l[2]} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{l[1]}</a>;
    return x.startsWith("`") ? <code key={i}>{x.slice(1, -1)}</code> : x;
  })}</>;
}
export function Corpo({ s }: { s: Secao }) {
  return <>
    {s.l && <ul className="list-disc space-y-2.5 pl-5">{s.l.map((x) => <li key={x}><Texto t={x} /></li>)}</ul>}
    {s.p?.map((x) => <p key={x}><Texto t={x} /></p>)}
  </>;
}
