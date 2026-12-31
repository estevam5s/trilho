import "server-only";
import { q } from "./db";
import { date, money } from "./format";

export type Issue = { level: "bad" | "warn" | "info"; kind: string; title: string; detail: string; href: string; account_id?: string | null };

/** Tudo o que merece atenção nas contas da Stripe, do mais grave ao menos grave. */
export async function issues(): Promise<Issue[]> {
  const out: Issue[] = [];
  const add = (level: Issue["level"], kind: string, account_id: string, title: string, detail: string, aba = "", outra = "") => out.push({ level, kind, account_id, title, detail, href: outra || `/painel/contas/${account_id}${aba ? `?aba=${aba}` : ""}` });
  const [contas, hooks, subs, disputas, saques, cancela, faturas] = await Promise.all([
    q<any>(`select a.*, (a.key_enc is not null) tem, (select count(*)::int from subscriptions s where s.account_id=a.id and s.status in ('active','trialing','past_due')) subs, (select count(*)::int from webhook_endpoints w where w.account_id=a.id and w.status='enabled') hooks from stripe_accounts a`),
    q<any>("select w.url, a.id, a.display_name nome from webhook_endpoints w join stripe_accounts a on a.id=w.account_id where w.status <> 'enabled'"),
    q<any>("select s.*, a.display_name nome from subscriptions s join stripe_accounts a on a.id=s.account_id where s.status in ('past_due','unpaid') or (s.status='trialing' and s.trial_end between now() and now() + interval '3 days')"),
    q<any>("select c.*, d.due_by, a.display_name nome from charges c join stripe_accounts a on a.id=c.account_id left join disputes d on d.charge_id=c.id where c.disputed and (d.id is null or d.status in ('needs_response','warning_needs_response')) and coalesce(d.created, c.created) > now() - interval '120 days'"),
    q<any>("select p.*, a.display_name nome from payouts p join stripe_accounts a on a.id=p.account_id where p.status in ('failed','canceled') and p.created > now() - interval '90 days'"),
    q<any>("select s.*, a.display_name nome from subscriptions s join stripe_accounts a on a.id=s.account_id where s.cancel_at_period_end and s.status in ('active','trialing','past_due')"),
    q<any>("select i.account_id, a.display_name nome, i.currency, count(*)::int n, sum(i.falta) falta from invoices i join stripe_accounts a on a.id=i.account_id where i.status='open' and i.falta > 0 and coalesce(i.vence, i.created) < now() - interval '3 days' group by 1,2,3"),
  ]);
  for (const a of contas) {
    if (a.last_sync_status === "erro") add("bad", "erro", a.id, `${a.display_name}: leitura com erro`, a.last_sync_error ?? "A Stripe recusou a última leitura.");
    if (a.charges_enabled === false) add(a.subs ? "bad" : "warn", "cobranca_off", a.id, `${a.display_name}: cobranças desligadas pela Stripe`, a.subs ? `Há ${a.subs} assinatura(s) nesta conta. Abra o painel da Stripe e veja o que ela pede.` : "Falta completar o cadastro da conta na Stripe.");
    if (a.payouts_enabled === false && a.charges_enabled) add("warn", "saque_off", a.id, `${a.display_name}: saques desligados`, "A conta cobra, mas o dinheiro não vai para o banco. Falta um dado bancário ou de identidade.");
    if (!a.tem) add("info", "sem_chave", a.id, `${a.display_name}: sem chave de API`, "Os números desta conta não se atualizam sozinhos. Cadastre uma chave restrita só de leitura.", "Configurações");
    if (a.tem && a.key_kind === "secret") add("info", "chave_secreta", a.id, `${a.display_name}: usa uma chave sk_live`, "O Trilho só lê. Uma chave restrita (rk_live) só de leitura faz o mesmo e, se vazar, não movimenta dinheiro.", "Configurações");
    if (a.tem && a.subs && !a.hooks) add("warn", "sem_webhook", a.id, `${a.display_name}: assinaturas sem webhook ligado`, "O sistema não fica sabendo quando alguém paga ou cancela.");
    if (!a.project_id) add("info", "sem_projeto", a.id, `${a.display_name}: sem projeto ligado`, "Diga de qual sistema é esta conta para ver tudo junto.", "Configurações");
  }
  for (const w of hooks) add("warn", "webhook", w.id, `${w.nome}: webhook desligado`, w.url);
  for (const s of subs) s.status === "trialing"
    ? add("info", "teste_acaba", s.account_id, `${s.nome}: teste termina em ${date(s.trial_end)}`, `${s.customer_email ?? s.customer_id ?? "Cliente"}, ${money(s.valor_mes, s.currency ?? "brl")} por mês depois disso.`, "Assinaturas")
    : add("bad", "atrasada", s.account_id, `${s.nome}: assinatura ${s.status === "unpaid" ? "não paga" : "atrasada"}`, `${s.customer_email ?? s.customer_id ?? "Cliente"}, ${money(s.valor_mes, s.currency ?? "brl")} por mês.`, "Assinaturas");
  for (const c of disputas) add("bad", "contestada", c.account_id, `${c.nome}: pagamento de ${money(c.amount, c.currency)} contestado`, `${c.customer_email ?? "Cliente"}, em ${date(c.created)}. ${c.due_by ? `Responda até ${date(c.due_by, true)}, senão o dinheiro volta para o cliente.` : "A Stripe dá um prazo curto para responder."}`, "", `/painel/contestacoes?conta=${c.account_id}`);
  for (const f of faturas) add("warn", "fatura_aberta", f.account_id, `${f.nome}: ${f.n} ${f.n === 1 ? "fatura vencida" : "faturas vencidas"}`, `${money(f.falta, f.currency)} para receber. Veja quem deve e copie o link para cobrar.`, "", `/painel/faturas?conta=${f.account_id}`);
  for (const p of saques) add("bad", "saque_falhou", p.account_id, `${p.nome}: saque de ${money(p.amount, p.currency)} ${p.status === "failed" ? "falhou" : "foi cancelado"}`, "Confira a conta bancária cadastrada na Stripe.");
  for (const s of cancela) add("info", "cancela", s.account_id, `${s.nome}: vai cancelar em ${date(s.current_period_end)}`, `${s.customer_email ?? s.customer_id ?? "Cliente"} pediu para não renovar.`, "Assinaturas");
  const r = { bad: 0, warn: 1, info: 2 } as const;
  return out.sort((a, b) => r[a.level] - r[b.level]);
}
