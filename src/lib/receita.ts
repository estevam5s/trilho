import "server-only";
import { q, one } from "./db";

/** Uma assinatura que chegou a pagar: do fim do teste (ou da criação) até acabar. */
export type Vida = { id: string; account_id: string; conta: string; cliente: string; email: string | null; ini: Date; fim: Date | null; valor: number };
const FUSO = "America/Sao_Paulo";
export const mesDe = (d: Date) => new Intl.DateTimeFormat("sv-SE", { timeZone: FUSO, year: "numeric", month: "2-digit" }).format(d).slice(0, 7);
export const somaMes = (m: string, n: number) => { const [a, b] = m.split("-").map(Number); const t = a * 12 + b - 1 + n; return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, "0")}`; };
export const nomeMes = (m: string, longo = false) => new Intl.DateTimeFormat("pt-BR", { month: longo ? "long" : "short", year: longo ? "numeric" : "2-digit", timeZone: "UTC" }).format(new Date(`${m}-15T00:00:00Z`)).replace(/\.? de /, " ").replace(".", "");
export const meses = (n: number, ate = mesDe(new Date())) => Array.from({ length: n }, (_, i) => somaMes(ate, i - n + 1));

/** A moeda em que há mais assinaturas; sem nenhuma, a dos pagamentos. */
export async function moedaPrincipal(conta: string, pedida?: string) {
  const l = await q<{ m: string }>(`select currency m from (select currency from subscriptions where status in ('active','past_due','trialing') and currency is not null and ($1='' or account_id=$1) union all select currency from charges where status='succeeded' and ($1='' or account_id=$1)) x group by 1 order by count(*) desc`, [conta]);
  const todas = l.map((x) => x.m); return { cur: pedida && todas.includes(pedida) ? pedida : todas[0] ?? "brl", todas };
}

export async function vidas(conta: string, cur: string): Promise<Vida[]> {
  const l = await q<any>(`select s.id, s.account_id, a.display_name conta, coalesce(s.customer_name, s.customer_email, s.customer_id, 'Cliente') cliente, s.customer_email email, greatest(s.created, coalesce(s.trial_end, s.created)) ini,
      case when s.status='canceled' then coalesce(s.ended_at, s.canceled_at, s.current_period_end) end fim, s.valor_mes valor
    from subscriptions s join stripe_accounts a on a.id=s.account_id where s.currency=$2 and ($1='' or s.account_id=$1) and s.status in ('active','past_due','canceled') and s.valor_mes > 0 and s.created is not null`, [conta, cur]);
  const agora = new Date();
  return l.map((x) => ({ ...x, valor: Number(x.valor), ini: new Date(x.ini), fim: x.fim ? new Date(x.fim) : null })).filter((x) => x.ini <= agora && (!x.fim || x.fim > x.ini));
}

const passoMes = (d: Date, n: number, base: number) => { const r = new Date(d); r.setUTCDate(1); r.setUTCMonth(r.getUTCMonth() + n); r.setUTCDate(Math.min(base, new Date(Date.UTC(r.getUTCFullYear(), r.getUTCMonth() + 1, 0)).getUTCDate())); return r; };
export type Cobranca = { quando: Date; valor: number; conta: string; account_id: string; cliente: string; email: string | null; primeira: boolean };
/** As cobranças que as assinaturas vivas vão gerar até `ate`. Quem pediu para cancelar não entra. */
export async function previstas(conta: string, cur: string, ate: Date): Promise<Cobranca[]> {
  const l = await q<any>(`select s.*, a.display_name conta from subscriptions s join stripe_accounts a on a.id=s.account_id where s.currency=$2 and ($1='' or s.account_id=$1) and s.status in ('active','trialing','past_due') and not s.cancel_at_period_end`, [conta, cur]);
  const out: Cobranca[] = [], agora = new Date();
  for (const s of l) {
    const it: any[] = Array.isArray(s.items) ? s.items : [], p = it.find((x) => x.interval && x.amount) ?? it[0]; if (!p?.interval) continue;
    const cheio = Number(s.cheio_mes), corte = cheio > 0 ? Number(s.valor_mes) / cheio : 1, valor = Math.round(it.reduce((t, x) => t + x.amount * x.quantity, 0) * corte); if (valor <= 0) continue;
    const teste = s.status === "trialing", ini = teste ? s.trial_end : s.current_period_end; if (!ini) continue;
    const base = new Date(ini), n = p.interval_count || 1;
    for (let k = 0; k < 200; k++) {
      const quando = p.interval === "month" ? passoMes(base, n * k, base.getUTCDate()) : p.interval === "year" ? passoMes(base, 12 * n * k, base.getUTCDate()) : new Date(base.getTime() + (p.interval === "week" ? 7 : 1) * n * k * 86400_000);
      if (quando > ate) break; if (quando < agora) continue;
      out.push({ quando, valor, conta: s.conta, account_id: s.account_id, cliente: s.customer_name ?? s.customer_email ?? "Cliente", email: s.customer_email, primeira: teste && k === 0 });
    }
  }
  return out.sort((a, b) => a.quando.getTime() - b.quando.getTime());
}

/** De cada 100 cobranças tentadas em 90 dias, quantas passaram. Sem tentativas, não há o que dizer. */
export async function aprovacao(conta: string, cur: string) {
  const r = await one<{ ok: number; n: number }>(`select count(*) filter (where status='succeeded')::int ok, count(*) filter (where status in ('succeeded','failed'))::int n from charges where created > now()-interval '90 days' and currency=$2 and ($1='' or account_id=$1)`, [conta, cur]);
  return r?.n ? { taxa: r.ok / r.n, n: r.n } : null;
}

/** Quantas contas com chave deixaram ler cada assunto. */
export async function alcance(nome: string, conta = "") {
  const r = await one<{ ok: number; nao: number; falta: number }>(`select count(*) filter (where extras->>$1='ok')::int ok, count(*) filter (where extras->>$1 is not null and extras->>$1<>'ok')::int nao, count(*) filter (where extras->>$1 is null)::int falta from stripe_accounts where key_enc is not null and ($2='' or id=$2)`, [nome, conta]);
  return r ?? { ok: 0, nao: 0, falta: 0 };
}
