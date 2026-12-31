-- Trilho: esquema do banco (Postgres da VPS). Idempotente: roda a cada início do servidor.

create table if not exists admins (
  id            serial primary key,
  email         text not null unique,
  name          text not null,
  password_hash text not null,
  role          text not null default 'admin',
  created_at    timestamptz not null default now(),
  last_login_at timestamptz,
  password_changed_at timestamptz not null default now()
);

create table if not exists sessions (
  id          serial primary key,
  admin_id    int not null references admins(id) on delete cascade,
  token_hash  text not null unique,
  ip          text,
  user_agent  text,
  created_at  timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at  timestamptz not null,
  revoked_at  timestamptz
);

create table if not exists login_attempts (
  id    bigserial primary key,
  email text,
  ip    text,
  ok    boolean not null,
  at    timestamptz not null default now()
);
create index if not exists login_attempts_ip_at on login_attempts (ip, at desc);
create index if not exists login_attempts_email_at on login_attempts (email, at desc);

create table if not exists audit_log (
  id       bigserial primary key,
  admin_id int references admins(id) on delete set null,
  action   text not null,
  target   text,
  detail   jsonb not null default '{}'::jsonb,
  ip       text,
  at       timestamptz not null default now()
);
create index if not exists audit_log_at on audit_log (at desc);

create table if not exists projects (
  id          serial primary key,
  slug        text not null unique,
  name        text not null,
  description text,
  site_url    text,
  repo_url    text,
  local_path  text,
  deploy      text,
  stack       text,
  status      text not null default 'ativo',
  notes       text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists stripe_accounts (
  id               text primary key,             -- acct_...
  display_name     text not null,
  email            text,
  country          text,
  default_currency text,
  account_type     text,                          -- standard, express...
  livemode         boolean not null default true,
  charges_enabled  boolean,
  payouts_enabled  boolean,
  business_url     text,
  key_kind         text,                          -- secret, restricted ou null
  key_enc          text,                          -- AES-256-GCM
  key_mask         text,
  key_source       text,                          -- arquivo de onde a chave veio
  source           text not null default 'api',   -- api, navegador, manual
  dashboard_login  text,                          -- qual login da Stripe enxerga a conta
  project_id       int references projects(id) on delete set null,
  notes            text,
  customers_total  int,
  customers_capped boolean not null default false,
  last_sync_at     timestamptz,
  last_sync_status text,
  last_sync_error  text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create table if not exists products (
  id            text primary key,
  account_id    text not null references stripe_accounts(id) on delete cascade,
  name          text not null,
  description   text,
  active        boolean not null default true,
  default_price text,
  images        jsonb not null default '[]'::jsonb,
  metadata      jsonb not null default '{}'::jsonb,
  source        text not null default 'api',
  created       timestamptz,
  updated       timestamptz,
  synced_at     timestamptz not null default now()
);
create index if not exists products_account on products (account_id);

create table if not exists prices (
  id                 text primary key,
  account_id         text not null references stripe_accounts(id) on delete cascade,
  product_id         text,
  active             boolean not null default true,
  currency           text not null,
  unit_amount        bigint,
  type               text,
  recurring_interval text,
  interval_count     int,
  nickname           text,
  lookup_key         text,
  trial_days         int,
  created            timestamptz,
  synced_at          timestamptz not null default now()
);
create index if not exists prices_account on prices (account_id);
create index if not exists prices_product on prices (product_id);

create table if not exists subscriptions (
  id                   text primary key,
  account_id           text not null references stripe_accounts(id) on delete cascade,
  customer_id          text,
  customer_email       text,
  customer_name        text,
  status               text not null,
  currency             text,
  mrr_cents            bigint not null default 0,
  items                jsonb not null default '[]'::jsonb,
  current_period_end   timestamptz,
  cancel_at_period_end boolean not null default false,
  trial_end            timestamptz,
  created              timestamptz,
  canceled_at          timestamptz,
  synced_at            timestamptz not null default now()
);
create index if not exists subscriptions_account on subscriptions (account_id);
create index if not exists subscriptions_status on subscriptions (status);

create table if not exists charges (
  id                  text primary key,
  account_id          text not null references stripe_accounts(id) on delete cascade,
  amount              bigint not null,
  amount_refunded     bigint not null default 0,
  currency            text not null,
  status              text not null,
  paid                boolean,
  refunded            boolean,
  disputed            boolean,
  customer_email      text,
  description         text,
  failure_message     text,
  payment_method_type text,
  card_brand          text,
  card_last4          text,
  created             timestamptz not null,
  synced_at           timestamptz not null default now()
);
create index if not exists charges_account_created on charges (account_id, created desc);
create index if not exists charges_created on charges (created desc);

create table if not exists balances (
  account_id text not null references stripe_accounts(id) on delete cascade,
  currency   text not null,
  available  bigint not null default 0,
  pending    bigint not null default 0,
  updated_at timestamptz not null default now(),
  primary key (account_id, currency)
);

create table if not exists payouts (
  id           text primary key,
  account_id   text not null references stripe_accounts(id) on delete cascade,
  amount       bigint not null,
  currency     text not null,
  status       text not null,
  arrival_date timestamptz,
  created      timestamptz,
  synced_at    timestamptz not null default now()
);

create table if not exists webhook_endpoints (
  id             text primary key,
  account_id     text not null references stripe_accounts(id) on delete cascade,
  url            text not null,
  status         text,
  enabled_events jsonb not null default '[]'::jsonb,
  api_version    text,
  created        timestamptz,
  synced_at      timestamptz not null default now()
);

create table if not exists env_vars (
  id          serial primary key,
  project_id  int references projects(id) on delete cascade,
  account_id  text references stripe_accounts(id) on delete set null,
  name        text not null,
  value_enc   text not null,
  value_mask  text not null,
  kind        text not null default 'outra',
  source_file text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create unique index if not exists env_vars_unique on env_vars (coalesce(project_id, 0), coalesce(account_id, ''), name);

create table if not exists sync_runs (
  id          bigserial primary key,
  account_id  text references stripe_accounts(id) on delete cascade,
  trigger     text not null default 'manual',
  started_at  timestamptz not null default now(),
  finished_at timestamptz,
  status      text not null default 'rodando',
  counts      jsonb not null default '{}'::jsonb,
  error       text
);
create index if not exists sync_runs_started on sync_runs (started_at desc);

-- logins da Stripe (cada login enxerga um grupo de contas)
create table if not exists stripe_logins (
  email      text primary key,
  label      text not null,
  notes      text,
  created_at timestamptz not null default now()
);

-- logo de cada sistema (do portal, da pasta do projeto ou enviado no painel)
alter table stripe_accounts add column if not exists logo bytea;
alter table stripe_accounts add column if not exists logo_type text;
alter table stripe_accounts add column if not exists logo_source text;

-- ==== Camadas de segurança: YubiKey, biometria, autenticador e códigos de recuperação ====
alter table sessions add column if not exists method text;
alter table sessions add column if not exists confirmed_at timestamptz;
alter table sessions add column if not exists confirmed_by text;

create table if not exists admin_security (
  admin_id        int primary key references admins(id) on delete cascade,
  totp_enc        text,
  totp_since      timestamptz,
  totp_last_step  bigint not null default 0,
  totp_new_enc    text,
  totp_new_at     timestamptz,
  require_key     boolean not null default false,
  idle_minutes    int not null default 0,
  updated_at      timestamptz not null default now()
);

create table if not exists webauthn_keys (
  id            serial primary key,
  admin_id      int not null references admins(id) on delete cascade,
  kind          text not null check (kind in ('yubikey','biometria')),
  credential_id text not null unique,
  public_key    text not null,
  counter       bigint not null default 0,
  transports    jsonb not null default '[]',
  name          text not null,
  model         text,
  aaguid        text,
  genuine       boolean not null default false,
  created_at    timestamptz not null default now(),
  last_used_at  timestamptz
);

create table if not exists webauthn_challenges (
  id         text primary key,
  purpose    text not null,
  challenge  text not null,
  admin_id   int references admins(id) on delete cascade,
  ip         text,
  expires_at timestamptz not null
);

create table if not exists recovery_codes (
  id         serial primary key,
  admin_id   int not null references admins(id) on delete cascade,
  hash       text not null,
  created_at timestamptz not null default now(),
  used_at    timestamptz
);

-- Senha certa, falta a segunda etapa. Fica fora de "sessions": nada do painel aceita este passe.
create table if not exists login_steps (
  id         serial primary key,
  admin_id   int not null references admins(id) on delete cascade,
  token_hash text not null unique,
  ip         text,
  fails      int not null default 0,
  expires_at timestamptz not null
);

-- 2.3: descontos, contestações, reembolsos, faturas, cupons, taxas, histórico e metas
alter table stripe_accounts add column if not exists nome_editado boolean not null default false;
alter table stripe_accounts add column if not exists extras jsonb not null default '{}'::jsonb; -- o que a chave deixou ler
alter table subscriptions add column if not exists valor_mes bigint not null default 0;          -- por mês, já com desconto, em qualquer situação
alter table subscriptions add column if not exists cheio_mes bigint not null default 0;          -- por mês, sem desconto
alter table subscriptions add column if not exists ended_at timestamptz;
alter table subscriptions add column if not exists cupom text;

create table if not exists disputes (
  id text primary key, account_id text not null references stripe_accounts(id) on delete cascade, charge_id text,
  amount bigint not null, currency text not null, reason text, status text not null, due_by timestamptz,
  enviada boolean not null default false, created timestamptz, synced_at timestamptz not null default now()
);
create index if not exists disputes_account on disputes (account_id);
create table if not exists refunds (
  id text primary key, account_id text not null references stripe_accounts(id) on delete cascade, charge_id text,
  amount bigint not null, currency text not null, reason text, status text, falha text, created timestamptz
);
create index if not exists refunds_account on refunds (account_id, created desc);
create table if not exists invoices (
  id text primary key, account_id text not null references stripe_accounts(id) on delete cascade, numero text,
  customer_email text, customer_name text, status text not null, valor bigint not null default 0, falta bigint not null default 0,
  currency text not null, tentativas int not null default 0, proxima timestamptz, vence timestamptz, url text, created timestamptz
);
create index if not exists invoices_account on invoices (account_id);
create table if not exists coupons (
  account_id text not null references stripe_accounts(id) on delete cascade, id text not null, nome text, percent numeric,
  amount bigint, currency text, duracao text, meses int, maximo int, usos int not null default 0, ate timestamptz,
  valido boolean not null default true, codigos jsonb not null default '[]'::jsonb, created timestamptz, primary key (account_id, id)
);
create table if not exists fees (
  id text primary key, account_id text not null references stripe_accounts(id) on delete cascade, tipo text not null,
  amount bigint not null, fee bigint not null, net bigint not null, currency text not null, created timestamptz not null
);
create index if not exists fees_account on fees (account_id, created desc);
-- uma foto por dia da receita recorrente: a Stripe só mostra a de agora
create table if not exists mrr_dias (
  dia date not null, account_id text not null references stripe_accounts(id) on delete cascade, currency text not null,
  mrr bigint not null default 0, ativas int not null default 0, teste int not null default 0, atrasadas int not null default 0,
  primary key (dia, account_id, currency)
);
create table if not exists metas (
  mes date not null, currency text not null, valor bigint not null check (valor > 0), updated_at timestamptz not null default now(),
  primary key (mes, currency)
);
