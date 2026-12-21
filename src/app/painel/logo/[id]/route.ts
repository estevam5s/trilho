import { currentAdmin } from "@/lib/auth";
import { one } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await currentAdmin())) return new Response("não autorizado", { status: 401 });
  const { id } = await params;
  const r = await one<{ logo: Buffer | null; logo_type: string | null }>("select logo, logo_type from stripe_accounts where id=$1", [id]);
  if (!r?.logo) return new Response("sem logo", { status: 404 });
  return new Response(new Uint8Array(r.logo), {
    headers: {
      "Content-Type": r.logo_type || "application/octet-stream",
      "Cache-Control": "private, max-age=3600",
      // SVG enviado por terceiros: sem script, mesmo se aberto direto
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; img-src data:",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
