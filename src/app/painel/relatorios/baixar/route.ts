import { audit, currentAdmin } from "@/lib/auth";
import { baixar } from "@/lib/relatorio";
import { RELATORIOS } from "@/lib/relatorios";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const admin = await currentAdmin();
  if (!admin) return Response.json({ error: "Entre no painel primeiro." }, { status: 401 });
  const p = new URL(req.url).searchParams, tipo = p.get("tipo") ?? "", formato = p.get("formato") === "json" ? "json" : "csv";
  if (!Object.hasOwn(RELATORIOS, tipo)) return Response.json({ error: "Relatório desconhecido." }, { status: 404 });
  const linhas = await RELATORIOS[tipo].ler();
  await audit(admin.id, "relatorio_baixado", tipo, { formato, linhas: linhas.length });
  return baixar(tipo, linhas, formato);
}
