export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (!process.env.DATABASE_URL) return;
  const hours = Number(process.env.SYNC_INTERVAL_HOURS ?? 6);
  const { migrate, one, q } = await import("./lib/db");
  await migrate().catch((e) => console.error("[trilho] migração falhou", e));
  // o servidor reiniciou no meio de uma leitura: sem isto ela ficava "rodando" para sempre na tela
  await q("update sync_runs set status='erro', finished_at=now(), error='O servidor reiniciou durante a leitura.' where status='rodando'").catch(() => undefined);
  if (hours <= 0) return;
  const { syncAll } = await import("./lib/sync");
  // ao iniciar: se a leitura mais antiga já venceu, sincroniza logo
  setTimeout(async () => {
    try {
      const r = await one<{ stale: boolean }>(
        "select coalesce(min(last_sync_at) < now() - make_interval(hours => $1), true) or coalesce(bool_or(extras = '{}'::jsonb and last_sync_status <> 'erro'), false) stale from stripe_accounts where key_enc is not null", [hours]);
      if (r?.stale) { console.log("[trilho] leitura vencida, sincronizando"); await syncAll("inicio"); console.log("[trilho] sincronização concluída"); }
    } catch (e) { console.error("[trilho] sync inicial", e); }
  }, 20_000).unref();
  setInterval(() => { syncAll("agendada").catch((e) => console.error("[trilho] sync", e)); }, hours * 3600_000).unref();
  console.log(`[trilho] sincronização automática a cada ${hours} h`);
}
