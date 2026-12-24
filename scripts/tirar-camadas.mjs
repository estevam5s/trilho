// Emergência: perdeu a YubiKey, o celular e os códigos? Tira todas as camadas da conta e encerra as sessões.
// A senha não muda. Uso, na VPS: docker exec -e ADMIN_EMAIL=... trilho node scripts/tirar-camadas.mjs
import { pool } from "./_lib.mjs";
const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
const a = (await pool.query("select id from admins where email=$1", [email])).rows[0];
if (!a) { console.error("Conta não encontrada."); process.exit(1); }
for (const t of ["webauthn_keys", "recovery_codes", "admin_security", "login_steps"]) await pool.query(`delete from ${t} where admin_id=$1`, [a.id]);
await pool.query("update sessions set revoked_at=now() where admin_id=$1 and revoked_at is null", [a.id]);
await pool.query("insert into audit_log (admin_id, action, target) values ($1,'camadas_removidas_no_servidor',$2)", [a.id, email]);
console.log("Camadas removidas. Entre com a senha e cadastre de novo.");
await pool.end();
