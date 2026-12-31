import "server-only";
import { q, one, pool } from "./db";
import { decrypt } from "./crypto";
import { sget, slist, monthlyFactor, StripeError } from "./stripe";

const ts = (s?: number | null) => (s ? new Date(s * 1000) : null);

type Counts = Record<string, number>;

/** Troca as linhas de uma conta numa transação só: quem abre o painel no meio da leitura nunca vê a conta zerada,
 *  e se a gravação falhar os números antigos continuam lá. */
async function trocar(apaga: string, accountId: string, sql: string, rows: unknown[][]) {
  const client = await pool.connect();
  try {
    await client.query("begin");
    await client.query(apaga, [accountId]);
    for (const r of rows) await client.query(sql, r);
    await client.query("commit");
  } catch (e) {
    await client.query("rollback");
    throw e;
  } finally {
    client.release();
  }
}

/** Fração do preço cheio que sobra depois do cupom. Cupom de uma vez só não muda a receita dos meses seguintes. */
export function comDesconto(cheio: number, bruto: number, discount: any): number {
  const c = discount?.coupon;
  if (!c || c.duration === "once" || (discount.end && discount.end * 1000 < Date.now())) return cheio;
  if (c.percent_off) return cheio * (1 - c.percent_off / 100);
  return c.amount_off && bruto > 0 ? cheio * Math.max(0, 1 - c.amount_off / bruto) : cheio;
}

const lendo = new Map<string, ReturnType<typeof lerConta>>();
/** A mesma conta nunca é lida duas vezes ao mesmo tempo: o segundo pedido espera o primeiro. */
export function syncAccount(accountId: string, trigger = "manual") {
  const ja = lendo.get(accountId); if (ja) return ja;
  const p = lerConta(accountId, trigger).finally(() => lendo.delete(accountId));
  lendo.set(accountId, p); return p;
}

async function lerConta(accountId: string, trigger: string): Promise<{ ok: boolean; error?: string; counts?: Counts }> {
  const acc = await one<{ id: string; key_enc: string | null }>("select id, key_enc from stripe_accounts where id = $1", [accountId]);
  if (!acc) throw new Error("conta não encontrada");
  if (!acc.key_enc) {
    await q("update stripe_accounts set last_sync_status = 'sem_chave', last_sync_error = 'Conta sem chave de API cadastrada', updated_at = now() where id = $1", [accountId]);
    return { ok: false, error: "sem chave" };
  }
  const run = await one<{ id: number }>("insert into sync_runs (account_id, trigger) values ($1,$2) returning id", [accountId, trigger]);
  const key = decrypt(acc.key_enc);
  const counts: Counts = {};
  const soft: string[] = [];
  try {
    // 1. conta
    const a = await sget(key, "account");
    if (a.id !== accountId) throw new Error(`a chave pertence a outra conta (${a.id})`);
    await q(
      `update stripe_accounts set email=$2, country=$3, default_currency=$4, account_type=$5, charges_enabled=$6,
        payouts_enabled=$7, business_url=$8,
        display_name = case when nome_editado then display_name else coalesce(nullif($9,''), display_name) end, updated_at = now() where id=$1`,
      [accountId, a.email, a.country, a.default_currency, a.type, a.charges_enabled, a.payouts_enabled,
       a.business_profile?.url ?? null, a.settings?.dashboard?.display_name ?? a.business_profile?.name ?? ""],
    );

    // 2. produtos e preços
    const products = await slist(key, "products", {}, 500);
    await trocar("delete from products where account_id = $1 and source = 'api'", accountId,
      
      `insert into products (id, account_id, name, description, active, default_price, images, metadata, created, updated, source, synced_at)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'api',now())
       on conflict (id) do update set name=excluded.name, description=excluded.description, active=excluded.active,
         default_price=excluded.default_price, images=excluded.images, metadata=excluded.metadata, updated=excluded.updated, synced_at=now()`,
      products.data.map((p: any) => [p.id, accountId, p.name, p.description, p.active,
        typeof p.default_price === "string" ? p.default_price : p.default_price?.id ?? null,
        JSON.stringify(p.images ?? []), JSON.stringify(p.metadata ?? {}), ts(p.created), ts(p.updated)]),
    );
    counts.produtos = products.data.length;

    const prices = await slist(key, "prices", {}, 1000);
    await trocar("delete from prices where account_id = $1", accountId,
      
      `insert into prices (id, account_id, product_id, active, currency, unit_amount, type, recurring_interval, interval_count, nickname, lookup_key, trial_days, created)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) on conflict (id) do nothing`,
      prices.data.map((p: any) => [p.id, accountId, typeof p.product === "string" ? p.product : p.product?.id, p.active, p.currency,
        p.unit_amount, p.type, p.recurring?.interval ?? null, p.recurring?.interval_count ?? null, p.nickname, p.lookup_key,
        p.recurring?.trial_period_days ?? null, ts(p.created)]),
    );
    counts.precos = prices.data.length;
    const priceMap = new Map(prices.data.map((p: any) => [p.id, p]));

    // 3. assinaturas
    const subs = await slist(key, "subscriptions", { status: "all", "expand[]": "data.customer" }, 2000);
    await trocar("delete from subscriptions where account_id = $1", accountId,
      
      `insert into subscriptions (id, account_id, customer_id, customer_email, customer_name, status, currency, mrr_cents, items,
         current_period_end, cancel_at_period_end, trial_end, created, canceled_at, valor_mes, cheio_mes, ended_at, cupom)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18) on conflict (id) do nothing`,
      subs.data.map((s: any) => {
        const items = (s.items?.data ?? []).map((it: any) => {
          const pr = it.price ?? priceMap.get(it.price?.id);
          return {
            price: pr?.id, product: typeof pr?.product === "string" ? pr.product : pr?.product?.id,
            // preço por uso não tem valor fixo; preço com fração de centavo vem só no campo decimal
            amount: pr?.recurring?.usage_type === "metered" ? 0 : pr?.unit_amount ?? Number(pr?.unit_amount_decimal ?? 0), interval: pr?.recurring?.interval, interval_count: pr?.recurring?.interval_count,
            quantity: it.quantity ?? 1, currency: pr?.currency,
          };
        });
        const counted = ["active", "past_due"].includes(s.status);
        const bruto = items.reduce((t: number, i: any) => t + i.amount * i.quantity, 0);
        const cheio = items.reduce((t: number, i: any) => t + i.amount * i.quantity * monthlyFactor(i.interval, i.interval_count), 0);
        const valor = Math.round(comDesconto(cheio, bruto, s.discount)), mrr = counted ? valor : 0;
        const c = typeof s.customer === "object" ? s.customer : null;
        return [s.id, accountId, c?.id ?? s.customer, c?.email ?? null, c?.name ?? null, s.status, s.currency, mrr,
          JSON.stringify(items), ts(s.current_period_end ?? s.items?.data?.[0]?.current_period_end), !!s.cancel_at_period_end,
          ts(s.trial_end), ts(s.created), ts(s.canceled_at), valor, Math.round(cheio), ts(s.ended_at), s.discount?.coupon ? s.discount.coupon.name ?? s.discount.coupon.id : null];
      }),
    );
    counts.assinaturas = subs.data.length;

    // 4. cobranças dos últimos 365 dias
    const since = Math.floor(Date.now() / 1000) - 365 * 86400;
    const charges = await slist(key, "charges", { "created[gte]": since }, 2000);
    await trocar("delete from charges where account_id = $1", accountId,
      
      `insert into charges (id, account_id, amount, amount_refunded, currency, status, paid, refunded, disputed, customer_email,
         description, failure_message, payment_method_type, card_brand, card_last4, created)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) on conflict (id) do nothing`,
      charges.data.map((c: any) => [c.id, accountId, c.amount, c.amount_refunded ?? 0, c.currency, c.status, c.paid, c.refunded,
        !!c.disputed, c.billing_details?.email ?? c.receipt_email ?? null, c.description, c.failure_message,
        c.payment_method_details?.type ?? null, c.payment_method_details?.card?.brand ?? null,
        c.payment_method_details?.card?.last4 ?? null, ts(c.created)]),
    );
    counts.cobrancas = charges.data.length;
    if (charges.capped) soft.push("cobranças: só as 2.000 mais recentes foram lidas");
    if (subs.capped) soft.push("assinaturas: só as 2.000 mais recentes foram lidas");

    // 5. clientes (contagem)
    try {
      const cust = await slist(key, "customers", {}, 3000);
      await q("update stripe_accounts set customers_total=$2, customers_capped=$3 where id=$1", [accountId, cust.data.length, cust.capped]);
      counts.clientes = cust.data.length;
    } catch (e) { soft.push(`clientes: ${(e as Error).message}`); }

    // 6. saldo
    try {
      const b = await sget(key, "balance");
      const cur = new Map<string, { a: number; p: number }>();
      for (const x of b.available ?? []) cur.set(x.currency, { a: x.amount, p: cur.get(x.currency)?.p ?? 0 });
      for (const x of b.pending ?? []) cur.set(x.currency, { a: cur.get(x.currency)?.a ?? 0, p: x.amount });
      await trocar("delete from balances where account_id = $1", accountId,
        "insert into balances (account_id, currency, available, pending) values ($1,$2,$3,$4)",
        [...cur].map(([c, v]) => [accountId, c, v.a, v.p]));
    } catch (e) { soft.push(`saldo: ${(e as Error).message}`); }

    // 7. repasses
    try {
      const po = await slist(key, "payouts", {}, 100);
      await trocar("delete from payouts where account_id = $1", accountId,
        "insert into payouts (id, account_id, amount, currency, status, arrival_date, created) values ($1,$2,$3,$4,$5,$6,$7) on conflict (id) do nothing",
        po.data.map((p: any) => [p.id, accountId, p.amount, p.currency, p.status, ts(p.arrival_date), ts(p.created)]));
      counts.repasses = po.data.length;
    } catch (e) { soft.push(`repasses: ${(e as Error).message}`); }

    // 8. webhooks
    try {
      const wh = await slist(key, "webhook_endpoints", {}, 100);
      await trocar("delete from webhook_endpoints where account_id = $1", accountId,
        "insert into webhook_endpoints (id, account_id, url, status, enabled_events, api_version, created) values ($1,$2,$3,$4,$5,$6,$7) on conflict (id) do nothing",
        wh.data.map((w: any) => [w.id, accountId, w.url, w.status, JSON.stringify(w.enabled_events ?? []), w.api_version, ts(w.created)]));
      counts.webhooks = wh.data.length;
    } catch (e) { soft.push(`webhooks: ${(e as Error).message}`); }

    // 9. o que ajuda, mas nem toda chave restrita pode ler. Sem permissão não é erro: a tela diz o que falta.
    const extras: Record<string, string> = { em: new Date().toISOString() };
    const extra = async (nome: string, f: () => Promise<number>) => {
      try { counts[nome] = await f(); extras[nome] = "ok"; } catch (e) {
        const negado = e instanceof StripeError && [401, 403].includes(e.status); extras[nome] = negado ? "sem permissão" : "erro";
        if (!negado) soft.push(`${nome}: ${(e as Error).message}`);
      }
    };
    await extra("contestacoes", async () => {
      const { data } = await slist(key, "disputes", {}, 500);
      await trocar("delete from disputes where account_id = $1", accountId, "insert into disputes (id, account_id, charge_id, amount, currency, reason, status, due_by, enviada, created) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) on conflict (id) do nothing",
        data.map((d: any) => [d.id, accountId, d.charge?.id ?? d.charge, d.amount, d.currency, d.reason, d.status, ts(d.evidence_details?.due_by), !!d.evidence_details?.submission_count, ts(d.created)]));
      return data.length;
    });
    await extra("reembolsos", async () => {
      const { data } = await slist(key, "refunds", { "created[gte]": since }, 1000);
      await trocar("delete from refunds where account_id = $1", accountId, "insert into refunds (id, account_id, charge_id, amount, currency, reason, status, falha, created) values ($1,$2,$3,$4,$5,$6,$7,$8,$9) on conflict (id) do nothing",
        data.map((r: any) => [r.id, accountId, r.charge?.id ?? r.charge, r.amount, r.currency, r.reason, r.status, r.failure_reason ?? null, ts(r.created)]));
      return data.length;
    });
    await extra("faturas", async () => {
      const [a, b] = await Promise.all([slist(key, "invoices", { status: "open" }, 500), slist(key, "invoices", { status: "uncollectible" }, 200)]), data = [...a.data, ...b.data];
      await trocar("delete from invoices where account_id = $1", accountId, "insert into invoices (id, account_id, numero, customer_email, customer_name, status, valor, falta, currency, tentativas, proxima, vence, url, created) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) on conflict (id) do nothing",
        data.map((f: any) => [f.id, accountId, f.number, f.customer_email, f.customer_name, f.status, f.amount_due ?? 0, f.amount_remaining ?? 0, f.currency, f.attempt_count ?? 0, ts(f.next_payment_attempt), ts(f.due_date), f.hosted_invoice_url ?? null, ts(f.created)]));
      return data.length;
    });
    await extra("cupons", async () => {
      const [{ data }, codigos] = await Promise.all([slist(key, "coupons", {}, 300), slist(key, "promotion_codes", {}, 500)]);
      await trocar("delete from coupons where account_id = $1", accountId, "insert into coupons (account_id, id, nome, percent, amount, currency, duracao, meses, maximo, usos, ate, valido, codigos, created) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) on conflict do nothing",
        data.map((c: any) => [accountId, c.id, c.name, c.percent_off, c.amount_off, c.currency, c.duration, c.duration_in_months, c.max_redemptions, c.times_redeemed ?? 0, ts(c.redeem_by), !!c.valid,
          JSON.stringify(codigos.data.filter((p: any) => p.coupon?.id === c.id).map((p: any) => ({ codigo: p.code, ativo: p.active, usos: p.times_redeemed ?? 0 }))), ts(c.created)]));
      return data.length;
    });
    await extra("taxas", async () => {
      const { data } = await slist(key, "balance_transactions", { "created[gte]": since }, 3000);
      await trocar("delete from fees where account_id = $1", accountId, "insert into fees (id, account_id, tipo, amount, fee, net, currency, created) values ($1,$2,$3,$4,$5,$6,$7,$8) on conflict (id) do nothing",
        data.map((b: any) => [b.id, accountId, b.reporting_category ?? b.type, b.amount, b.fee, b.net, b.currency, ts(b.created)]));
      return data.length;
    });

    // 10. a foto do dia, para o gráfico de evolução
    await q(`insert into mrr_dias (dia, account_id, currency, mrr, ativas, teste, atrasadas)
      select (now() at time zone 'America/Sao_Paulo')::date, account_id, currency, sum(mrr_cents), count(*) filter (where status='active'), count(*) filter (where status='trialing'), count(*) filter (where status='past_due')
        from subscriptions where account_id=$1 and currency is not null group by 2,3
      on conflict (dia, account_id, currency) do update set mrr=excluded.mrr, ativas=excluded.ativas, teste=excluded.teste, atrasadas=excluded.atrasadas`, [accountId]);

    const status = soft.length ? "parcial" : "ok";
    await q("update stripe_accounts set last_sync_at=now(), last_sync_status=$2, last_sync_error=$3, extras=$4 where id=$1",
      [accountId, status, soft.join(" | ") || null, JSON.stringify(extras)]);
    await q("update sync_runs set finished_at=now(), status=$2, counts=$3, error=$4 where id=$1",
      [run!.id, status, JSON.stringify(counts), soft.join(" | ") || null]);
    return { ok: true, counts };
  } catch (e) {
    const msg = e instanceof StripeError ? `Stripe ${e.status}: ${e.message}` : (e as Error).message;
    await q("update stripe_accounts set last_sync_at=now(), last_sync_status='erro', last_sync_error=$2 where id=$1", [accountId, msg]);
    await q("update sync_runs set finished_at=now(), status='erro', error=$2, counts=$3 where id=$1", [run!.id, msg, JSON.stringify(counts)]);
    return { ok: false, error: msg };
  }
}

const g = globalThis as unknown as { __trilhoSyncAll?: Promise<unknown> | null };

/** Sincroniza todas as contas com chave, uma de cada vez (a VPS tem pouca memória). */
export function syncAll(trigger = "manual") {
  if (g.__trilhoSyncAll) return g.__trilhoSyncAll;
  g.__trilhoSyncAll = (async () => {
    const rows = await q<{ id: string }>("select id from stripe_accounts where key_enc is not null order by display_name");
    for (const r of rows) await syncAccount(r.id, trigger).catch(() => undefined);
  })().finally(() => { g.__trilhoSyncAll = null; });
  return g.__trilhoSyncAll;
}

export const syncRunning = () => !!g.__trilhoSyncAll;
