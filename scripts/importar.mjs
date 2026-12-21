// Importa contas, projetos e variáveis de um arquivo JSON montado no Mac. Uso: node scripts/importar.mjs /caminho/seed.json
// O arquivo tem valores em texto puro: apague-o logo depois.
import { readFileSync } from "node:fs";
import { pool, migrate, encrypt, mask } from "./_lib.mjs";
const seed = JSON.parse(readFileSync(process.argv[2], "utf8"));
await migrate();
const projIds = new Map();
for (const p of seed.projects) {
  const r = await pool.query(
    `insert into projects (slug, name, description, site_url, repo_url, local_path, deploy, stack, status)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9)
     on conflict (slug) do update set name=excluded.name, description=coalesce(excluded.description, projects.description),
       site_url=coalesce(excluded.site_url, projects.site_url), repo_url=coalesce(excluded.repo_url, projects.repo_url),
       local_path=excluded.local_path, deploy=coalesce(excluded.deploy, projects.deploy), stack=coalesce(excluded.stack, projects.stack),
       updated_at=now() returning id`,
    [p.slug, p.name, p.description ?? null, p.site_url ?? null, p.repo_url ?? null, p.local_path ?? null, p.deploy ?? null, p.stack ?? null, p.status ?? "ativo"]);
  projIds.set(p.slug, r.rows[0].id);
}
for (const a of seed.accounts) {
  const k = a.key ?? null;
  await pool.query(
    `insert into stripe_accounts (id, display_name, key_kind, key_enc, key_mask, key_source, source, dashboard_login, project_id, notes)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
     on conflict (id) do update set display_name=excluded.display_name,
       key_kind=coalesce(excluded.key_kind, stripe_accounts.key_kind), key_enc=coalesce(excluded.key_enc, stripe_accounts.key_enc),
       key_mask=coalesce(excluded.key_mask, stripe_accounts.key_mask), key_source=coalesce(excluded.key_source, stripe_accounts.key_source),
       source=excluded.source, dashboard_login=coalesce(excluded.dashboard_login, stripe_accounts.dashboard_login),
       project_id=coalesce(excluded.project_id, stripe_accounts.project_id), notes=coalesce(excluded.notes, stripe_accounts.notes), updated_at=now()`,
    [a.id, a.name, k ? (k.startsWith("rk_") ? "restricted" : "secret") : null, k ? encrypt(k) : null, k ? mask(k) : null,
     a.key_source ?? null, a.source ?? "api", a.dashboard_login ?? null, a.project ? projIds.get(a.project) ?? null : null, a.notes ?? null]);
  for (const [i, name] of (a.browser_products ?? []).entries()) {
    await pool.query(
      `insert into products (id, account_id, name, active, source) values ($1,$2,$3,true,'navegador')
       on conflict (id) do update set name=excluded.name`, [`nav_${a.id}_${i + 1}`, a.id, name]);
  }
}
let n = 0;
for (const v of seed.env_vars) {
  const pid = v.project ? projIds.get(v.project) ?? null : null;
  await pool.query(
    `insert into env_vars (project_id, account_id, name, value_enc, value_mask, kind, source_file)
     values ($1,$2,$3,$4,$5,$6,$7)
     on conflict (coalesce(project_id, 0), coalesce(account_id, ''), name)
     do update set value_enc=excluded.value_enc, value_mask=excluded.value_mask, kind=excluded.kind, source_file=excluded.source_file, updated_at=now()`,
    [pid, v.account ?? null, v.name, encrypt(v.value), mask(v.value), v.kind, v.source_file ?? null]);
  n++;
}
console.log(`importado: ${seed.projects.length} projetos, ${seed.accounts.length} contas, ${n} variáveis`);
await pool.end();
