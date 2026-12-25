import type { Metadata } from "next";
import { Download } from "lucide-react";
import { PageHeader } from "@/components/painel/ui";
import { Tile } from "@/components/painel/bento";
import { RELATORIOS } from "@/lib/relatorios";

export const metadata: Metadata = { title: "Relatórios" };

export default function Relatorios() {
  return (
    <>
      <PageHeader title="Relatórios" desc="Os dados da última leitura, para abrir no Excel (CSV) ou usar em outro sistema (JSON). Cada download fica registrado em Atividade." />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {Object.entries(RELATORIOS).map(([k, r]) => (
          <Tile key={k} className="min-h-[170px] justify-between">
            <div><h2 className="text-[17px] font-semibold tracking-[-0.01em]">{r.nome}</h2><p className="mt-1.5 text-[13.5px] text-slate">{r.texto}</p></div>
            <div className="mt-5 flex gap-2">
              <a href={`/painel/relatorios/baixar?tipo=${k}&formato=csv`} download className="btn btn-primary btn-sm"><Download className="size-3.5" /> CSV</a>
              <a href={`/painel/relatorios/baixar?tipo=${k}&formato=json`} download className="btn btn-ghost btn-sm">JSON</a>
            </div>
          </Tile>
        ))}
      </div>
    </>
  );
}
