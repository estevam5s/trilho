import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { Shell } from "@/components/painel/shell";
import { logoutAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function PainelLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const accounts = await q<{ id: string; display_name: string }>("select id, display_name from stripe_accounts order by lower(display_name)");
  return (
    <Suspense>
      <Shell accounts={accounts} admin={{ name: admin.name, email: admin.email }} logout={logoutAction}>{children}</Shell>
    </Suspense>
  );
}
