import { Suspense } from "react";
import { cookies } from "next/headers";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { Shell } from "@/components/painel/shell";
import { JanelaConfirmar } from "@/components/seguranca/confirmar";
import { logoutAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function PainelLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const jar = await cookies();
  const tema = jar.get("painel_tema")?.value === "claro" ? "claro" : "escuro";
  const accounts = await q<{ id: string; display_name: string; login: string }>(
    `select a.id, a.display_name, coalesce(l.label, 'Outro login') login from stripe_accounts a left join stripe_logins l on l.email = a.dashboard_login
     order by l.email nulls last, lower(a.display_name)`);
  return (
    <Suspense>
      <Shell accounts={accounts} admin={{ name: admin.name, email: admin.email }} logout={logoutAction} tema={tema} menuFixo={jar.get("painel_menu")?.value === "fixo"}>{children}<JanelaConfirmar /></Shell>
    </Suspense>
  );
}
