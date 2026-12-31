import type { Metadata } from "next";
import { limpar } from "@/lib/params";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { q, one } from "@/lib/db";
import { money, num, date, ago, INTERVAL, SUB_STATUS, CHARGE_STATUS } from "@/lib/format";
import { PageHeader, Card, Badge, Stat, Tabs, Empty, AccountDot } from "@/components/painel/ui";
import { ActionForm, SyncButton, Secret, ConfirmButton } from "@/components/painel/client";
import { ProductImage } from "@/components/painel/product-image";
import { logoUrl } from "@/lib/logo";
import { updateAccountAction, deleteAccountAction, addEnvAction, uploadLogoAction } from "../../actions";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const a = await one<{ display_name: string }>("select display_name from stripe_accounts where id=$1", [id]);
  return { title: a?.display_name ?? "Conta" };
}

type Acc = {
  id: string; display_name: string; email: string | null; country: string | null; default_currency: string | null; account_type: string | null;
  charges_enabled: boolean | null; payouts_enabled: boolean | null; business_url: string | null; key_kind: string | null; key_mask: string | null;
  key_source: string | null; source: string; dashboard_login: string | null; project_id: number | null; notes: string | null;
  customers_total: number | null; customers_capped: boolean; last_sync_at: string | null; last_sync_status: string | null; last_sync_error: string | null;
  project_name: string | null; project_slug: string | null; has_logo: boolean; logo_source: string | null;
};

const TABS = ["Resumo", "Produtos", "Assinaturas", "Pagamentos", "Variáveis", "Configurações"] as const;

export default async function Conta({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ aba?: string }> }) {
  const { id } = await params;
  const { aba = "Resumo" } = limpar(await searchParams);
  const a = await one<Acc>(`select a.*, a.logo is not null has_logo, p.name project_name, p.slug project_slug from stripe_accounts a left join projects p on p.id=a.project_id where a.id=$1`, [id]);
  if (!a) notFound();
  const tab = (TABS as readonly string[]).includes(aba) ? aba : "Resumo";
  const base = `/painel/contas/${id}`;
  const [counts] = await Promise.all([
    one<{ products: string; subs: string; charges: string; envs: string }>(
      `select (select count(*) from products where account_id=$1) products, (select count(*) from subscriptions where account_id=$1) subs,
              (select count(*) from charges where account_id=$1) charges, (select count(*) from env_vars where account_id=$1) envs`, [id]),
  ]);

  return (
    <>
      <div className="mb-3 text-[13px] text-muted"><Link href="/painel/contas" className="hover:text-ink">Contas</Link> / {a.display_name}</div>
      <div className="mb-3"><ProductImage srcs={[a.has_logo ? logoUrl(a.id) : null]} name={a.display_name} size={48} /></div>
      <PageHeader
        title={a.display_name}
        desc={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-mono text-[12.5px]">{a.id}</span>
            {a.key_kind ? <Badge tone="ok">chave {a.key_kind === "restricted" ? "restrita" : "secreta"}</Badge> : <Badge tone="warn">sem chave</Badge>}
            {a.charges_enabled === false && <Badge tone="bad">cobranças desativadas</Badge>}
            <span>Leitura {ago(a.last_sync_at)}</span>
          </span>
        }
        actions={<>
          <SyncButton accountId={a.id} />
          <a href={`https://dashboard.stripe.com/${a.id}/dashboard`} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm py-1.5">Abrir na Stripe <ExternalLink className="size-3.5" /></a>
        </>}
        tabs={<Tabs active={tab} items={[
          { href: base, label: "Resumo" },
          { href: `${base}?aba=Produtos`, label: "Produtos", count: Number(counts?.products) },
          { href: `${base}?aba=Assinaturas`, label: "Assinaturas", count: Number(counts?.subs) },
          { href: `${base}?aba=Pagamentos`, label: "Pagamentos", count: Number(counts?.charges) },
          { href: `${base}?aba=Variáveis`, label: "Variáveis", count: Number(counts?.envs) },
          { href: `${base}?aba=Configurações`, label: "Configurações" },
        ]} />}
      />
      {a.last_sync_status === "erro" && <p className="mb-5 rounded-md bg-bad-bg px-4 py-3 text-[14px] text-bad">A última leitura falhou: {a.last_sync_error}</p>}
      {tab === "Resumo" && <Resumo a={a} />}
      {tab === "Produtos" && <Produtos id={id} />}
      {tab === "Assinaturas" && <Assinaturas id={id} />}
      {tab === "Pagamentos" && <Pagamentos id={id} />}
      {tab === "Variáveis" && <Variaveis a={a} />}
      {tab === "Configurações" && <Config a={a} />}
    </>
  );
}

async function Resumo({ a }: { a: Acc }) {
  const [m, bal, wh, po] = await Promise.all([
    q<{ currency: string; mrr: string; active: string; trialing: string; past_due: string }>(
      `select currency, sum(mrr_cents) mrr, count(*) filter (where status='active') active, count(*) filter (where status='trialing') trialing,
         count(*) filter (where status='past_due') past_due from subscriptions where account_id=$1 group by currency`, [a.id]),
    q<{ currency: string; available: string; pending: string }>("select * from balances where account_id=$1", [a.id]),
    q<{ id: string; url: string; status: string; enabled_events: string[] }>("select id, url, status, enabled_events from webhook_endpoints where account_id=$1", [a.id]),
    q<{ id: string; amount: string; currency: string; status: string; arrival_date: string }>("select * from payouts where account_id=$1 order by created desc limit 6", [a.id]),
  ]);
  const rev = await one<{ r30: string; r365: string; cur: string }>(
    `select coalesce(sum(amount-amount_refunded) filter (where created > now()-interval '30 days'),0) r30, coalesce(sum(amount-amount_refunded),0) r365,
       coalesce(max(currency),'brl') cur from charges where account_id=$1 and status='succeeded'`, [a.id]);
  const main = m[0];
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-6 rounded-[22px] border border-line bg-white p-5 md:grid-cols-5">
        <Stat label="MRR" value={money(main?.mrr ?? 0, main?.currency ?? rev?.cur ?? "brl")} />
        <Stat label="Receita 30 dias" value={money(rev?.r30, rev?.cur)} />
        <Stat label="Receita 12 meses" value={money(rev?.r365, rev?.cur)} />
        <Stat label="Assinaturas" value={num(main?.active ?? 0)} sub={`${num(main?.trialing ?? 0)} em teste, ${num(main?.past_due ?? 0)} atrasadas`} />
        <Stat label="Clientes" value={a.customers_total === null ? "-" : `${num(a.customers_total)}${a.customers_capped ? "+" : ""}`} />
      </div>
      <div className="grid gap-5 lg:grid-cols-3">
        <Card title="Dados da conta">
          <dl className="space-y-2.5 text-[13.5px]">
            {[
              ["E-mail", a.email], ["País", a.country], ["Moeda padrão", a.default_currency?.toUpperCase()], ["Tipo", a.account_type],
              ["Site", a.business_url], ["Repasses", a.payouts_enabled === null ? null : a.payouts_enabled ? "ativos" : "desativados"],
              ["Login que enxerga", a.dashboard_login ?? "outro login da Stripe"], ["Origem", a.source === "navegador" ? "lida pelo navegador" : "API"],
            ].map(([k, v]) => (
              <div key={k as string} className="flex justify-between gap-4"><dt className="text-slate">{k}</dt><dd className="truncate text-right">{v || "-"}</dd></div>
            ))}
            <div className="flex justify-between gap-4"><dt className="text-slate">Projeto</dt><dd>{a.project_slug ? <Link className="text-indigo" href={`/painel/projetos/${a.project_slug}`}>{a.project_name}</Link> : "-"}</dd></div>
          </dl>
        </Card>
        <Card title="Saldo e repasses">
          {bal.map((b) => (
            <p key={b.currency} className="flex justify-between text-[14px]"><span className="text-slate">{b.currency.toUpperCase()}</span>
              <span className="tabular"><b>{money(b.available, b.currency)}</b> <span className="text-muted">+ {money(b.pending, b.currency)} pendente</span></span></p>
          ))}
          <ul className="mt-4 space-y-2 border-t border-line-2 pt-4 text-[13px]">
            {po.length ? po.map((p) => (
              <li key={p.id} className="flex justify-between gap-3"><span className="text-slate">{date(p.arrival_date)}</span><span className="tabular">{money(p.amount, p.currency)}</span><Badge tone={p.status === "paid" ? "ok" : p.status === "failed" ? "bad" : "info"}>{p.status === "paid" ? "pago" : p.status === "failed" ? "falhou" : p.status}</Badge></li>
            )) : <li className="text-muted">Nenhum repasse registrado.</li>}
          </ul>
        </Card>
        <Card title="Webhooks">
          {wh.length ? (
            <ul className="space-y-3">
              {wh.map((w) => (
                <li key={w.id} className="text-[13px]">
                  <div className="flex items-center gap-2"><Badge tone={w.status === "enabled" ? "ok" : "warn"}>{w.status === "enabled" ? "ligado" : "desligado"}</Badge><span className="truncate font-mono text-[12px]">{w.url}</span></div>
                  <p className="mt-1 text-[12px] text-muted">{w.enabled_events.length} eventos: {w.enabled_events.slice(0, 4).join(", ")}{w.enabled_events.length > 4 ? "…" : ""}</p>
                </li>
              ))}
            </ul>
          ) : <p className="text-[14px] text-slate">Nenhum webhook cadastrado nesta conta.</p>}
        </Card>
      </div>
      {a.notes && <Card title="Notas"><p className="whitespace-pre-wrap text-[14px] text-slate">{a.notes}</p></Card>}
    </div>
  );
}

async function Produtos({ id }: { id: string }) {
  const products = await q<{ id: string; name: string; description: string | null; active: boolean; source: string; created: string | null; default_price: string | null; image: string | null }>(
    "select id, name, description, active, source, created, default_price, images->>0 image from products where account_id=$1 order by active desc, name", [id]);
  const fallback = products.find((p) => p.image)?.image ?? null;
  const hasLogo = !!(await one<{ x: number }>("select 1 x from stripe_accounts where id=$1 and logo is not null", [id]));
  const prices = await q<{ id: string; product_id: string; active: boolean; currency: string; unit_amount: string | null; type: string; recurring_interval: string | null; interval_count: number | null; trial_days: number | null; nickname: string | null }>(
    "select * from prices where account_id=$1 order by unit_amount nulls last", [id]);
  if (!products.length) return <Empty title="Nenhum produto lido">Sincronize a conta para trazer o catálogo.</Empty>;
  return (
    <div className="space-y-3">
      {products.map((p) => {
        const pp = prices.filter((x) => x.product_id === p.id);
        return (
          <div key={p.id} className="rounded-[22px] border border-line bg-white p-4">
            <div className="flex flex-wrap items-center gap-3">
              <ProductImage srcs={[p.image, hasLogo ? logoUrl(id) : null, fallback]} name={p.name} size={44} />
              <h3 className="font-medium">{p.name}</h3>
              {!p.active && <Badge>arquivado</Badge>}
              {p.source === "navegador" && <Badge tone="warn">lido pelo navegador</Badge>}
              <span className="ml-auto font-mono text-[11.5px] text-muted">{p.source === "api" ? p.id : ""}</span>
            </div>
            {p.description && <p className="mt-1.5 text-[13.5px] text-slate">{p.description}</p>}
            {pp.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {pp.map((x) => (
                  <span key={x.id} className={`rounded-md border px-2.5 py-1.5 text-[13px] ${x.active ? "border-line" : "border-dashed border-line text-muted"}`}>
                    <b className="tabular">{x.unit_amount === null ? "valor livre" : money(x.unit_amount, x.currency)}</b>
                    <span className="text-slate">{x.recurring_interval ? ` / ${(x.interval_count ?? 1) > 1 ? `${x.interval_count} ` : ""}${INTERVAL[x.recurring_interval]}` : " avulso"}</span>
                    {x.trial_days ? <span className="ml-1.5 text-indigo">{x.trial_days} d grátis</span> : null}
                    {x.id === p.default_price && <span className="ml-1.5 text-[11px] text-muted">padrão</span>}
                  </span>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

async function Assinaturas({ id }: { id: string }) {
  const rows = await q<{ id: string; customer_email: string | null; customer_name: string | null; status: string; mrr_cents: string; currency: string; current_period_end: string | null; cancel_at_period_end: boolean; created: string; trial_end: string | null }>(
    "select * from subscriptions where account_id=$1 order by created desc limit 500", [id]);
  if (!rows.length) return <Empty title="Nenhuma assinatura nesta conta" />;
  return (
    <div className="overflow-x-auto rounded-[22px] border border-line bg-white">
      <table className="tbl">
        <thead><tr><th>Cliente</th><th>Situação</th><th className="num">MRR</th><th>Renova em</th><th>Criada</th></tr></thead>
        <tbody>{rows.map((s) => {
          const st = SUB_STATUS[s.status] ?? { label: s.status, tone: "muted" as const };
          return (
            <tr key={s.id}>
              <td><span className="block">{s.customer_name ?? s.customer_email ?? "-"}</span>{s.customer_name && <span className="text-[12px] text-muted">{s.customer_email}</span>}</td>
              <td><Badge tone={st.tone}>{st.label}</Badge>{s.cancel_at_period_end && <span className="ml-1.5 text-[12px] text-warn">cancela no fim do período</span>}</td>
              <td className="num">{Number(s.mrr_cents) ? money(s.mrr_cents, s.currency) : "-"}</td>
              <td>{s.status === "trialing" ? `teste até ${date(s.trial_end)}` : date(s.current_period_end)}</td>
              <td className="text-slate">{date(s.created)}</td>
            </tr>
          );
        })}</tbody>
      </table>
    </div>
  );
}

async function Pagamentos({ id }: { id: string }) {
  const rows = await q<{ id: string; amount: string; amount_refunded: string; currency: string; status: string; customer_email: string | null; description: string | null; created: string; card_brand: string | null; card_last4: string | null; payment_method_type: string | null; failure_message: string | null }>(
    "select * from charges where account_id=$1 order by created desc limit 300", [id]);
  if (!rows.length) return <Empty title="Nenhum pagamento nos últimos 12 meses" />;
  return (
    <div className="overflow-x-auto rounded-[22px] border border-line bg-white">
      <table className="tbl">
        <thead><tr><th className="num">Valor</th><th>Situação</th><th>Meio</th><th>Cliente</th><th>Descrição</th><th>Data</th></tr></thead>
        <tbody>{rows.map((c) => {
          const st = CHARGE_STATUS[c.status] ?? { label: c.status, tone: "muted" as const };
          return (
            <tr key={c.id}>
              <td className="num font-medium">{money(c.amount, c.currency)}{Number(c.amount_refunded) > 0 && <span className="block text-[11.5px] text-warn">-{money(c.amount_refunded, c.currency)}</span>}</td>
              <td><Badge tone={st.tone}>{st.label}</Badge>{c.failure_message && <span className="block max-w-[220px] truncate text-[11.5px] text-bad">{c.failure_message}</span>}</td>
              <td className="text-slate">{c.card_brand ? `${c.card_brand} •••• ${c.card_last4}` : c.payment_method_type ?? "-"}</td>
              <td className="max-w-[220px] truncate">{c.customer_email ?? "-"}</td>
              <td className="max-w-[260px] truncate text-slate">{c.description ?? "-"}</td>
              <td className="whitespace-nowrap text-slate">{date(c.created, true)}</td>
            </tr>
          );
        })}</tbody>
      </table>
    </div>
  );
}

async function Variaveis({ a }: { a: Acc }) {
  const rows = await q<{ id: number; name: string; value_mask: string; kind: string; source_file: string | null; project: string | null }>(
    "select v.id, v.name, v.value_mask, v.kind, v.source_file, p.name project from env_vars v left join projects p on p.id=v.project_id where v.account_id=$1 order by v.kind, v.name", [a.id]);
  return (
    <div className="space-y-5">
      {a.key_kind && (
        <Card title="Chave usada pelo Trilho">
          <div className="flex flex-wrap items-center justify-between gap-3 text-[14px]">
            <Secret kind="key" id={a.id} masked={a.key_mask ?? ""} />
            <span className="text-[12.5px] text-muted">veio de {a.key_source ?? "-"}</span>
          </div>
        </Card>
      )}
      {rows.length ? (
        <div className="overflow-x-auto rounded-[22px] border border-line bg-white">
          <table className="tbl">
            <thead><tr><th>Nome</th><th>Valor</th><th>Tipo</th><th>Arquivo</th></tr></thead>
            <tbody>{rows.map((v) => (
              <tr key={v.id}>
                <td className="font-mono text-[12.5px]">{v.name}</td>
                <td className="max-w-[360px]"><Secret kind="env" id={v.id} masked={v.value_mask} /></td>
                <td><Badge tone={v.kind.startsWith("stripe") ? "info" : "muted"}>{v.kind.replace("_", " ")}</Badge></td>
                <td className="max-w-[280px] truncate text-[12px] text-muted">{v.source_file}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      ) : <Empty title="Nenhuma variável ligada a esta conta" />}
      <Card title="Adicionar variáveis a esta conta">
        <ActionForm action={addEnvAction} submit="Salvar variáveis" reset>
          <input type="hidden" name="account_id" value={a.id} />
          <input type="hidden" name="project_id" value={a.project_id ?? ""} />
          <textarea name="bulk" rows={4} spellCheck={false} placeholder={"STRIPE_PRICE_PRO=price_...\nSTRIPE_WEBHOOK_SECRET=whsec_..."} className="input font-mono text-[12.5px]" />
        </ActionForm>
      </Card>
    </div>
  );
}

async function Config({ a }: { a: Acc }) {
  const projects = await q<{ id: number; name: string }>("select id, name from projects order by lower(name)");
  const logins = await q<{ email: string; label: string }>("select email, label from stripe_logins order by email");
  return (
    <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
      <Card title="Editar conta">
        <ActionForm action={updateAccountAction}>
          <input type="hidden" name="id" value={a.id} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="display_name">Nome</label><input id="display_name" name="display_name" defaultValue={a.display_name} className="input" /></div>
            <div><label className="label" htmlFor="project_id">Projeto</label>
              <select id="project_id" name="project_id" defaultValue={a.project_id ?? ""} className="input"><option value="">Nenhum</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
            </div>
          </div>
          <div><label className="label" htmlFor="dashboard_login">Login da Stripe que enxerga esta conta</label>
            <input id="dashboard_login" name="dashboard_login" list="logins" defaultValue={a.dashboard_login ?? ""} placeholder="e-mail do login" className="input" />
            <datalist id="logins">{logins.map((l) => <option key={l.email} value={l.email}>{l.label}</option>)}</datalist>
          </div>
          <div><label className="label" htmlFor="key">Trocar chave de API (deixe vazio para manter)</label><input id="key" name="key" autoComplete="off" spellCheck={false} placeholder={a.key_mask ?? "rk_live_..."} className="input font-mono" /></div>
          <div><label className="label" htmlFor="notes">Notas</label><textarea id="notes" name="notes" rows={4} defaultValue={a.notes ?? ""} className="input" /></div>
        </ActionForm>
      </Card>
      <div className="space-y-5">
      <Card title="Logo do sistema">
        <div className="flex items-center gap-4">
          <ProductImage srcs={[a.has_logo ? logoUrl(a.id) : null]} name={a.display_name} size={56} />
          <p className="text-[13px] text-slate">{a.has_logo ? `Veio de ${a.logo_source ?? "envio no painel"}.` : "Sem logo ainda."} Aparece na lista de contas e nos produtos que não têm foto.</p>
        </div>
        <ActionForm action={uploadLogoAction} submit="Enviar logo" className="mt-4 space-y-3" reset>
          <input type="hidden" name="id" value={a.id} />
          <input type="file" name="logo" accept="image/svg+xml,image/png,image/jpeg,image/webp" required className="block w-full text-[13px] file:mr-3 file:rounded-md file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:text-indigo" />
        </ActionForm>
      </Card>
      <Card title="Remover do Trilho">
        <p className="mb-4 text-[14px] text-slate">Apaga a conta e tudo que foi lido dela daqui do Trilho. Nada muda na Stripe. As variáveis continuam no projeto.</p>
        <ConfirmButton action={deleteAccountAction.bind(null, a.id)} label="Remover conta" />
      </Card>
      </div>
    </div>
  );
}
