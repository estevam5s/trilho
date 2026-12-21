import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { q, one } from "./db";
import { sha256, token, verifyPassword } from "./crypto";

export const COOKIE = "trilho_sessao";
const HOURS = 12;

export type Admin = { id: number; email: string; name: string; role: string; session_id: number };

export async function clientIp(): Promise<string> {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] || h.get("x-real-ip") || "desconhecido").trim();
}

export async function audit(adminId: number | null, action: string, target?: string, detail: object = {}) {
  await q("insert into audit_log (admin_id, action, target, detail, ip) values ($1,$2,$3,$4,$5)", [
    adminId, action, target ?? null, JSON.stringify(detail), await clientIp(),
  ]);
}

/** Bloqueio: 5 falhas por e-mail ou 20 por IP em 15 minutos. */
export async function isLocked(email: string, ip: string): Promise<boolean> {
  const r = await one<{ by_email: string; by_ip: string }>(
    `select
       count(*) filter (where email = $1) as by_email,
       count(*) filter (where ip = $2)    as by_ip
     from login_attempts where not ok and at > now() - interval '15 minutes'`,
    [email, ip],
  );
  return Number(r?.by_email) >= 5 || Number(r?.by_ip) >= 20;
}

export async function login(emailRaw: string, password: string) {
  const email = emailRaw.trim().toLowerCase();
  const ip = await clientIp();
  if (await isLocked(email, ip)) return { ok: false as const, error: "Muitas tentativas. Espere 15 minutos." };
  const admin = await one<{ id: number; password_hash: string }>("select id, password_hash from admins where email = $1", [email]);
  // compara mesmo sem usuário, para o tempo de resposta não revelar se o e-mail existe
  const ok = await verifyPassword(password, admin?.password_hash ?? "scrypt$AAAAAAAAAAAAAAAAAAAAAA$" + "A".repeat(86));
  await q("insert into login_attempts (email, ip, ok) values ($1,$2,$3)", [email, ip, ok && !!admin]);
  if (!ok || !admin) return { ok: false as const, error: "E-mail ou senha incorretos." };

  const raw = token();
  const ua = (await headers()).get("user-agent")?.slice(0, 300) ?? null;
  await q(
    `insert into sessions (admin_id, token_hash, ip, user_agent, expires_at) values ($1,$2,$3,$4, now() + interval '${HOURS} hours')`,
    [admin.id, sha256(raw), ip, ua],
  );
  await q("update admins set last_login_at = now() where id = $1", [admin.id]);
  await audit(admin.id, "login", email);
  (await cookies()).set(COOKIE, raw, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: HOURS * 3600,
  });
  return { ok: true as const };
}

export async function currentAdmin(): Promise<Admin | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const a = await one<Admin>(
    `select a.id, a.email, a.name, a.role, s.id as session_id
       from sessions s join admins a on a.id = s.admin_id
      where s.token_hash = $1 and s.revoked_at is null and s.expires_at > now()`,
    [sha256(raw)],
  );
  if (a) await q("update sessions set last_seen_at = now() where id = $1 and last_seen_at < now() - interval '1 minute'", [a.session_id]);
  return a;
}

export async function requireAdmin(): Promise<Admin> {
  const a = await currentAdmin();
  if (!a) redirect("/login");
  return a;
}

export async function logout() {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (raw) await q("update sessions set revoked_at = now() where token_hash = $1", [sha256(raw)]);
  (await cookies()).delete(COOKIE);
}
