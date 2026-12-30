import { NextResponse } from "next/server";
import { currentAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** O site público pergunta aqui se há sessão aberta, para o botão do topo dizer "Entrar" ou "Painel". */
export async function GET() {
  return NextResponse.json({ dentro: Boolean(await currentAdmin()) }, { headers: { "Cache-Control": "no-store" } });
}
