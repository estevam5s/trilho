import "server-only";
import { decrypt } from "./crypto";
import { q } from "./db";

const lista = (x: (string | null)[]) => x.filter((v): v is string => !!v);

/** Projetos do HD e contas da Stripe que não têm projeto. */
export async function catalogo() {
  const [p, c] = await Promise.all([
    q("select slug, name, site_url, repo_url, local_path from projects order by name"),
    q("select id, display_name, business_url, livemode from stripe_accounts order by display_name"),
  ]);
  return { itens: [
    ...p.map((x) => ({ id: x.slug, nome: x.name, tipo: "projeto", hosts: lista([x.site_url]), repos: lista([x.repo_url]), pasta: x.local_path })),
    ...c.map((x) => ({ id: x.id, nome: x.display_name || x.id, tipo: x.livemode ? "conta" : "conta de teste", hosts: lista([x.business_url]), repos: [], pasta: null })),
  ] };
}

export async function ficha(ids: string[], _hosts: string[] = []) {
  const projetos = await q("select id, slug, name, description, site_url, repo_url, local_path, deploy, stack, status, updated_at from projects where slug = any($1)", [ids]);
  const pids = projetos.map((p) => p.id);
  const vars = await q("select id, project_id, account_id, name, value_enc, value_mask, kind, source_file, updated_at from env_vars where project_id = any($1) order by kind, name", [pids]);
  const contas = await q(
    `select id, display_name, email, country, default_currency, account_type, livemode, charges_enabled, payouts_enabled, business_url, key_kind, key_mask, (key_enc is not null) as tem_chave,
       dashboard_login, customers_total, customers_capped, last_sync_at, last_sync_status, last_sync_error, project_id
     from stripe_accounts where id = any($1) or project_id = any($2) or id = any($3) order by livemode desc, display_name`,
    [ids, pids, [...new Set(lista(vars.map((v) => v.account_id)))]]);
  const cids = contas.map((c) => c.id);
  const [saldos, produtos, precos, assinaturas, cobrancas, repasses, webhooks, somas] = await Promise.all([
    q("select account_id, currency, available, pending, updated_at from balances where account_id = any($1)", [cids]),
    q("select id, account_id, name, description, active, default_price from products where account_id = any($1) order by active desc, name", [cids]),
    q("select id, account_id, product_id, active, currency, unit_amount, type, recurring_interval, interval_count, trial_days from prices where account_id = any($1) order by unit_amount", [cids]),
    q("select id, account_id, customer_email, customer_name, status, currency, mrr_cents, current_period_end, cancel_at_period_end, trial_end, created from subscriptions where account_id = any($1) order by created desc limit 60", [cids]),
    q("select id, account_id, amount, amount_refunded, currency, status, paid, disputed, customer_email, description, failure_message, card_brand, card_last4, created from charges where account_id = any($1) order by created desc limit 40", [cids]),
    q("select id, account_id, amount, currency, status, arrival_date from payouts where account_id = any($1) order by arrival_date desc limit 20", [cids]),
    q("select id, account_id, url, status, enabled_events, api_version from webhook_endpoints where account_id = any($1) order by url", [cids]),
    q(`select account_id, count(*) filter (where status in ('active','trialing','past_due'))::int as ativas, coalesce(sum(mrr_cents) filter (where status in ('active','past_due')),0)::bigint as mrr from subscriptions where account_id = any($1) group by 1`, [cids]),
  ]);
  // o endereço do Supabase é público (vai no site): com ele o portal acha o banco de cada sistema
  const supabase = new Set<string>();
  for (const v of vars) if (/SUPABASE_URL$/.test(v.name) && v.value_enc) try { supabase.add(new URL(decrypt(v.value_enc)).host.toLowerCase()); } catch { /* valor de exemplo */ }
  const de = (l: Record<string, unknown>[], id: string) => l.filter((x) => x.account_id === id);
  return {
    projetos: projetos.map(({ id, ...p }) => ({ ...p, variaveis: vars.filter((v) => v.project_id === id).map((v) => ({ id: `var:${v.id}`, nome: v.name, mascara: v.value_mask, tipo: v.kind, arquivo: v.source_file, conta: v.account_id, tem: !!v.value_enc, em: v.updated_at })) })),
    supabase: [...supabase],
    contas: contas.map((c) => ({ ...c, chave: c.tem_chave ? `conta:${c.id}` : null, resumo: somas.find((s) => s.account_id === c.id) || { ativas: 0, mrr: 0 }, saldos: de(saldos, c.id),
      produtos: (de(produtos, c.id) as { id: string }[]).map((p) => ({ ...p, precos: precos.filter((x) => x.product_id === p.id) })), assinaturas: de(assinaturas, c.id), cobrancas: de(cobrancas, c.id), repasses: de(repasses, c.id), webhooks: de(webhooks, c.id) })),
  };
}

export async function revelar(ref: string) {
  const [tipo, id] = [ref.slice(0, ref.indexOf(":")), ref.slice(ref.indexOf(":") + 1)];
  const [r] = tipo === "var" && /^\d{1,9}$/.test(id) ? await q("select name as nome, value_enc as v from env_vars where id = $1", [Number(id)])
    : tipo === "conta" ? await q("select display_name as nome, key_enc as v from stripe_accounts where id = $1", [id]) : [];
  if (!r?.v) throw new Error("aviso: este valor não está guardado no Trilho.");
  await q("insert into audit_log(action, target, detail, ip) values ('segredo_revelado', $1, $2, 'portal')", [r.nome, JSON.stringify({ ref })]);
  return { valor: decrypt(r.v) };
}
