"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { q, one } from "@/lib/db";
import { confirmada, audit, logout, requireAdmin } from "@/lib/auth";
import { decrypt, encrypt, hashPassword, mask, verifyPassword } from "@/lib/crypto";
import { sget, keyKind } from "@/lib/stripe";
import { semCentavos } from "@/lib/format";
import { syncAccount, syncAll } from "@/lib/sync";

export type Res = { ok?: boolean; error?: string; message?: string; confirmar?: boolean } | undefined;
const CONFIRME = { error: "Confirme que é você para continuar.", confirmar: true };

export async function logoutAction() {
  await logout();
  redirect("/login");
}

export async function syncOneAction(accountId: string): Promise<Res> {
  const a = await requireAdmin();
  const r = await syncAccount(accountId, "manual");
  await audit(a.id, "sync_conta", accountId, r);
  revalidatePath("/painel", "layout");
  return r.ok ? { ok: true, message: "Conta sincronizada." } : { error: r.error };
}

export async function syncAllAction(): Promise<Res> {
  const a = await requireAdmin();
  syncAll("manual"); // roda em segundo plano
  await audit(a.id, "sync_todas");
  return { ok: true, message: "Sincronização de todas as contas iniciada. Acompanhe nesta tela." };
}

export async function addAccountAction(_: Res, fd: FormData): Promise<Res> {
  const a = await requireAdmin();
  const key = String(fd.get("key") || "").trim();
  const kind = keyKind(key);
  if (!kind) return { error: "Use uma chave secreta (sk_) ou restrita (rk_)." };
  if (key.includes("_test_")) return { error: "Essa é uma chave de teste. O Trilho acompanha só as contas em produção." };
  let acct: any;
  try { acct = await sget(key, "account"); } catch (e) { return { error: `A Stripe recusou a chave: ${(e as Error).message}` }; }
  const name = String(fd.get("name") || "").trim() || acct.settings?.dashboard?.display_name || acct.business_profile?.name || acct.id;
  const projectId = Number(fd.get("project_id")) || null;
  await q(
    `insert into stripe_accounts (id, display_name, key_kind, key_enc, key_mask, key_source, source, project_id)
     values ($1,$2,$3,$4,$5,'cadastrada no painel','api',$6)
     on conflict (id) do update set key_kind=excluded.key_kind, key_enc=excluded.key_enc, key_mask=excluded.key_mask,
       key_source=excluded.key_source, source='api', project_id=coalesce(excluded.project_id, stripe_accounts.project_id), updated_at=now()`,
    [acct.id, name, kind, encrypt(key), mask(key), projectId]);
  await audit(a.id, "conta_cadastrada", acct.id, { key: mask(key) });
  syncAccount(acct.id, "cadastro").then(() => revalidatePath("/painel", "layout"));
  revalidatePath("/painel", "layout");
  return { ok: true, message: `${name} (${acct.id}) cadastrada. A primeira leitura já começou.` };
}

export async function updateAccountAction(_: Res, fd: FormData): Promise<Res> {
  const a = await requireAdmin();
  const id = String(fd.get("id"));
  const name = String(fd.get("display_name") || "").trim();
  const notes = String(fd.get("notes") || "").trim() || null;
  const projectId = Number(fd.get("project_id")) || null;
  const key = String(fd.get("key") || "").trim();
  if (key) {
    const kind = keyKind(key);
    if (!kind) return { error: "A nova chave precisa começar com sk_ ou rk_." };
    try {
      const acct = await sget(key, "account");
      if (acct.id !== id) return { error: `Essa chave é da conta ${acct.id}, não desta.` };
    } catch (e) { return { error: `A Stripe recusou a chave: ${(e as Error).message}` }; }
    await q("update stripe_accounts set key_kind=$2, key_enc=$3, key_mask=$4, key_source='trocada no painel', source='api' where id=$1", [id, kind, encrypt(key), mask(key)]);
    await audit(a.id, "chave_trocada", id, { key: mask(key) });
  }
  const login = String(fd.get("dashboard_login") || "").trim().toLowerCase() || null;
  if (login && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(login)) return { error: "O login precisa ser um e-mail." };
  if (login) await q("insert into stripe_logins (email, label) values ($1, $1) on conflict (email) do nothing", [login]);
  await q("update stripe_accounts set nome_editado = nome_editado or (nullif($2,'') is not null and $2 <> display_name), display_name=coalesce(nullif($2,''), display_name), notes=$3, project_id=$4, dashboard_login=$5, updated_at=now() where id=$1", [id, name, notes, projectId, login]);
  await audit(a.id, "conta_editada", id);
  revalidatePath("/painel", "layout");
  return { ok: true, message: "Alterações salvas." };
}

export async function deleteAccountAction(id: string) {
  const a = await requireAdmin();
  if (!(await confirmada(a.session_id))) return CONFIRME;
  await q("delete from stripe_accounts where id = $1", [id]);
  await audit(a.id, "conta_removida", id);
  revalidatePath("/painel", "layout");
  redirect("/painel/contas");
}

export async function saveProjectAction(_: Res, fd: FormData): Promise<Res> {
  const a = await requireAdmin();
  const id = Number(fd.get("id")) || null;
  const f = (k: string) => String(fd.get(k) || "").trim() || null;
  const name = f("name");
  if (!name) return { error: "Dê um nome ao projeto." };
  const slug = (f("slug") || name).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (id) {
    await q(`update projects set slug=$2, name=$3, description=$4, site_url=$5, repo_url=$6, local_path=$7, deploy=$8, stack=$9, status=$10, notes=$11, updated_at=now() where id=$1`,
      [id, slug, name, f("description"), f("site_url"), f("repo_url"), f("local_path"), f("deploy"), f("stack"), f("status") || "ativo", f("notes")]);
    await audit(a.id, "projeto_editado", slug);
  } else {
    const exists = await one("select 1 from projects where slug=$1", [slug]);
    if (exists) return { error: "Já existe um projeto com esse identificador." };
    await q(`insert into projects (slug, name, description, site_url, repo_url, local_path, deploy, stack, status, notes) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [slug, name, f("description"), f("site_url"), f("repo_url"), f("local_path"), f("deploy"), f("stack"), f("status") || "ativo", f("notes")]);
    await audit(a.id, "projeto_criado", slug);
  }
  revalidatePath("/painel", "layout");
  if (!id) redirect(`/painel/projetos/${slug}`);
  return { ok: true, message: "Projeto salvo." };
}

export async function deleteProjectAction(id: number) {
  const a = await requireAdmin();
  const p = await one<{ slug: string }>("delete from projects where id=$1 returning slug", [id]);
  await audit(a.id, "projeto_removido", p?.slug);
  revalidatePath("/painel", "layout");
  redirect("/painel/projetos");
}

function classify(n: string, v: string) {
  if (/^(sk|rk)_/.test(v)) return "stripe_secreta";
  if (v.startsWith("pk_")) return "stripe_publica";
  if (v.startsWith("whsec_")) return "stripe_webhook";
  if (/^(price|prod)_/.test(v) || n.includes("STRIPE")) return "stripe_config";
  if (n.includes("SUPABASE")) return "supabase";
  if (/DATABASE|POSTGRES|REDIS|UPSTASH/.test(n)) return "banco";
  if (/SECRET|TOKEN|PASSWORD|_KEY|AUTH|JWT/.test(n)) return "segredo";
  return "config";
}

export async function addEnvAction(_: Res, fd: FormData): Promise<Res> {
  const a = await requireAdmin();
  const projectId = Number(fd.get("project_id")) || null;
  const accountId = String(fd.get("account_id") || "") || null;
  const bulk = String(fd.get("bulk") || "");
  const pairs: [string, string][] = [];
  for (const line of bulk.split(/\r?\n/)) {
    const m = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!m) continue;
    let v = m[2].trim();
    if (v.length >= 2 && v[0] === v[v.length - 1] && `"'`.includes(v[0])) v = v.slice(1, -1);
    if (v) pairs.push([m[1], v]);
  }
  if (!pairs.length) return { error: "Cole linhas no formato NOME=valor." };
  for (const [n, v] of pairs) {
    await q(
      `insert into env_vars (project_id, account_id, name, value_enc, value_mask, kind, source_file) values ($1,$2,$3,$4,$5,$6,'painel')
       on conflict (coalesce(project_id, 0), coalesce(account_id, ''), name)
       do update set value_enc=excluded.value_enc, value_mask=excluded.value_mask, kind=excluded.kind, source_file='painel', updated_at=now()`,
      [projectId, accountId, n, encrypt(v), mask(v), classify(n, v)]);
  }
  await audit(a.id, "variaveis_salvas", String(projectId ?? accountId), { nomes: pairs.map((p) => p[0]) });
  revalidatePath("/painel", "layout");
  return { ok: true, message: `${pairs.length} variável(is) salva(s).` };
}

export async function deleteEnvAction(id: number) {
  const a = await requireAdmin();
  const v = await one<{ name: string }>("delete from env_vars where id=$1 returning name", [id]);
  await audit(a.id, "variavel_removida", v?.name);
  revalidatePath("/painel", "layout");
}

export async function revealAction(kind: "env" | "key", id: string): Promise<{ value?: string; error?: string; confirmar?: boolean }> {
  const a = await requireAdmin();
  if (!(await confirmada(a.session_id))) return CONFIRME;
  const row = kind === "env"
    ? await one<{ enc: string; name: string }>("select value_enc as enc, name from env_vars where id=$1", [Number(id)])
    : await one<{ enc: string; name: string }>("select key_enc as enc, id as name from stripe_accounts where id=$1", [id]);
  if (!row?.enc) return { error: "Não encontrado." };
  await audit(a.id, kind === "env" ? "variavel_revelada" : "chave_revelada", row.name, { id });
  return { value: decrypt(row.enc) };
}

export async function exportEnvAction(projectId: number): Promise<{ value?: string; confirmar?: boolean }> {
  const a = await requireAdmin();
  if (!(await confirmada(a.session_id))) return CONFIRME;
  const rows = await q<{ name: string; value_enc: string }>("select name, value_enc from env_vars where project_id=$1 order by name", [projectId]);
  await audit(a.id, "env_exportado", String(projectId), { total: rows.length });
  return { value: rows.map((r) => `${r.name}=${decrypt(r.value_enc)}`).join("\n") + "\n" };
}

export async function changePasswordAction(_: Res, fd: FormData): Promise<Res> {
  const a = await requireAdmin();
  if (!(await confirmada(a.session_id))) return CONFIRME;
  const cur = String(fd.get("current") || "");
  const nw = String(fd.get("new") || "");
  const rep = String(fd.get("repeat") || "");
  const row = await one<{ password_hash: string }>("select password_hash from admins where id=$1", [a.id]);
  if (!row || !(await verifyPassword(cur, row.password_hash))) return { error: "A senha atual não confere." };
  if (nw !== rep) return { error: "As duas senhas novas não são iguais." };
  if (nw.length < 12 || !/[a-z]/.test(nw) || !/[A-Z]/.test(nw) || !/[0-9]/.test(nw)) return { error: "Use 12 ou mais caracteres, com maiúscula, minúscula e número." };
  await q("update admins set password_hash=$2, password_changed_at=now() where id=$1", [a.id, await hashPassword(nw)]);
  await q("update sessions set revoked_at=now() where admin_id=$1 and id<>$2 and revoked_at is null", [a.id, a.session_id]);
  await audit(a.id, "senha_trocada");
  return { ok: true, message: "Senha trocada. As outras sessões foram encerradas." };
}

export async function revokeSessionAction(id: number) {
  const a = await requireAdmin();
  await q("update sessions set revoked_at=now() where id=$1 and admin_id=$2", [id, a.id]);
  await audit(a.id, "sessao_encerrada", String(id));
  revalidatePath("/painel/seguranca");
}

export async function salvarMetaAction(_: Res, fd: FormData): Promise<Res> {
  const a = await requireAdmin();
  const mes = String(fd.get("mes") || ""), moeda = String(fd.get("moeda") || "").toLowerCase(), cru = String(fd.get("valor") || "").trim();
  if (!/^20\d\d-(0[1-9]|1[0-2])$/.test(mes)) return { error: "Escolha o mês." };
  if (!/^[a-z]{3}$/.test(moeda)) return { error: "Moeda inválida." };
  // aceita 1.500,00 e 1500.00
  const n = Number(/,\d{1,2}$/.test(cru) || !/\.\d{1,2}$/.test(cru) ? cru.replace(/\./g, "").replace(",", ".") : cru.replace(/,/g, "")), centavos = Math.round(n * (semCentavos(moeda) ? 1 : 100));
  if (!cru) { await q("delete from metas where mes=$1 and currency=$2", [`${mes}-01`, moeda]); await audit(a.id, "meta_removida", `${mes} ${moeda}`); revalidatePath("/painel/metas"); return { ok: true, message: "Meta removida." }; }
  if (!Number.isFinite(n) || centavos <= 0 || centavos > 1e13) return { error: "Escreva um valor maior que zero, como 1.500,00." };
  await q("insert into metas (mes, currency, valor) values ($1,$2,$3) on conflict (mes, currency) do update set valor=excluded.valor, updated_at=now()", [`${mes}-01`, moeda, centavos]);
  await audit(a.id, "meta_salva", `${mes} ${moeda}`, { valor: centavos });
  revalidatePath("/painel/metas"); return { ok: true, message: "Meta salva." };
}

const LOGO_TYPES = ["image/svg+xml", "image/png", "image/jpeg", "image/webp"];
export async function uploadLogoAction(_: Res, fd: FormData): Promise<Res> {
  const a = await requireAdmin();
  const id = String(fd.get("id"));
  const f = fd.get("logo");
  if (!(f instanceof File) || !f.size) return { error: "Escolha um arquivo." };
  if (!LOGO_TYPES.includes(f.type)) return { error: "Use SVG, PNG, JPG ou WebP." };
  if (f.size > 400_000) return { error: "Arquivo grande demais (máximo 400 KB)." };
  const buf = Buffer.from(await f.arrayBuffer());
  if (f.type === "image/svg+xml" && /<script|on\w+\s*=|javascript:/i.test(buf.toString("utf8"))) return { error: "Esse SVG tem script; exporte de novo sem ele." };
  await q("update stripe_accounts set logo=$2, logo_type=$3, logo_source='enviado no painel' where id=$1", [id, buf, f.type]);
  await audit(a.id, "logo_enviado", id);
  revalidatePath("/painel", "layout");
  return { ok: true, message: "Logo atualizado." };
}
