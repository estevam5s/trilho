import Link from "next/link";

export function Pager({ page, total, per, base, params }: { page: number; total: number; per: number; base: string; params: Record<string, string | undefined> }) {
  const pages = Math.max(1, Math.ceil(total / per));
  const href = (p: number) => {
    const sp = new URLSearchParams(Object.entries({ ...params, pagina: String(p) }).filter(([, v]) => v) as [string, string][]);
    return `${base}?${sp}`;
  };
  return (
    <div className="mt-3 flex items-center justify-between text-[13px] text-slate">
      <span>{total ? `${(page - 1) * per + 1} a ${Math.min(page * per, total)} de ${total}` : "0 resultados"}</span>
      <span className="flex gap-1.5">
        {page > 1 ? <Link href={href(page - 1)} className="btn btn-ghost btn-sm">Anterior</Link> : null}
        {page < pages ? <Link href={href(page + 1)} className="btn btn-ghost btn-sm">Próxima</Link> : null}
      </span>
    </div>
  );
}
