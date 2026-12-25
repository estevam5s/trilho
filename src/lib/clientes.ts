/** Um cliente é um e-mail dentro de uma conta e de uma moeda: valores de moedas diferentes nunca são somados. */
export const CLIENTES = `(
  with pag as (select account_id, lower(customer_email) email, currency, count(*) filter (where status='succeeded')::int pagos, count(*) filter (where status='failed')::int falhas, coalesce(sum(amount-amount_refunded) filter (where status='succeeded'),0) total, min(created) primeiro, max(created) ultimo
      from charges where customer_email is not null group by 1,2,3),
  ass as (select account_id, lower(customer_email) email, coalesce(currency,'brl') currency, max(customer_name) nome, coalesce(sum(mrr_cents) filter (where status in ('active','past_due')),0) mrr,
      (array_agg(status order by array_position(array['past_due','unpaid','active','trialing','paused','incomplete','canceled'], status)))[1] situacao, min(created) desde from subscriptions where customer_email is not null group by 1,2,3)
  select coalesce(p.account_id,s.account_id) account_id, coalesce(p.email,s.email) email, coalesce(p.currency,s.currency) currency, s.nome, coalesce(p.pagos,0) pagos, coalesce(p.falhas,0) falhas, coalesce(p.total,0) total, coalesce(s.mrr,0) mrr, s.situacao, least(p.primeiro,s.desde) primeiro, p.ultimo
    from pag p full join ass s on s.account_id=p.account_id and s.email=p.email and s.currency=p.currency)`;
