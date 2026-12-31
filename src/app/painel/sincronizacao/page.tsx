import type { Metadata } from "next";
import Link from "next/link";
import { q } from "@/lib/db";
import { date, ago } from "@/lib/format";
import { PageHeader, Badge, TableWrap, Card } from "@/components/painel/ui";
import { SyncButton } from "@/components/painel/client";
import { syncRunning } from "@/lib/sync";

const NOMES: Record<string, string> = { precos: "preços", cobrancas: "cobranças", contestacoes: "contestações", repasses: "saques" };
export const metadata: Metadata = { title: "Sincronização" };
export const dynamic = "force-dynamic";

export default async function Sync() {
  const runs = await q<{ id: number; account_id: string; display_name: string; trigger: string; started_at: string; finished_at: string | null; status: string; counts: Record<string, number>; error: string | null }>(
    `select r.*, a.display_name from sync_runs r left join stripe_accounts a on a.id=r.account_id order by r.started_at desc limit 150`);
  const running = syncRunning() || runs.some((r) => r.status === "rodando");
  const hours = Number(process.env.SYNC_INTERVAL_HOURS ?? 6);
  return (
    <>
      <PageHeader title="Sincronização" desc={`Leitura automática a cada ${hours} horas. Cada conta é lida separada, uma de cada vez.`} actions={<SyncButton />} />
      {running && <Card className="mb-5"><p className="flex items-center gap-2 text-[14px]"><span className="pulse-dot size-2 rounded-full bg-indigo" /> Há uma leitura em andamento. Recarregue a página para acompanhar.</p></Card>}
      <TableWrap>
        <table className="tbl">
          <thead><tr><th>Conta</th><th>Situação</th><th>O que veio</th><th>Origem</th><th>Início</th><th>Duração</th></tr></thead>
          <tbody>{runs.map((r) => (
            <tr key={r.id}>
              <td><Link href={`/painel/contas/${r.account_id}`} className="font-medium hover:text-indigo">{r.display_name ?? r.account_id}</Link></td>
              <td><Badge tone={r.status === "ok" ? "ok" : r.status === "parcial" ? "warn" : r.status === "rodando" ? "info" : "bad"}>{r.status}</Badge>
                {r.error && <span className="block max-w-[320px] truncate text-[11.5px] text-bad" title={r.error}>{r.error}</span>}</td>
              <td className="text-[12.5px] text-slate">{Object.entries(r.counts ?? {}).map(([k, v]) => `${v} ${NOMES[k] ?? k}`).join(", ") || "-"}</td>
              <td className="text-slate">{r.trigger}</td>
              <td className="whitespace-nowrap text-slate" title={date(r.started_at, true)}>{ago(r.started_at)}</td>
              <td className="tabular text-slate">{r.finished_at ? `${((new Date(r.finished_at).getTime() - new Date(r.started_at).getTime()) / 1000).toFixed(1)} s` : "…"}</td>
            </tr>
          ))}</tbody>
        </table>
      </TableWrap>
    </>
  );
}
