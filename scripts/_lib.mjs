import pg from "pg";
import { createCipheriv, randomBytes, scrypt as _s } from "node:crypto";
import { promisify } from "node:util";
import { readFileSync } from "node:fs";
const scrypt = promisify(_s);
export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 2 });
export async function migrate() { await pool.query(readFileSync(new URL("../sql/schema.sql", import.meta.url), "utf8")); }
function key() { const k = Buffer.from(process.env.CRED_KEY || "", "base64"); if (k.length !== 32) throw new Error("CRED_KEY inválida"); return k; }
export function encrypt(plain) {
  const iv = randomBytes(12); const c = createCipheriv("aes-256-gcm", key(), iv);
  const d = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return ["v1", iv.toString("base64url"), c.getAuthTag().toString("base64url"), d.toString("base64url")].join(".");
}
export function mask(v) {
  if (!v) return ""; const m = v.match(/^((?:sk|rk|pk)_(?:live|test)_|whsec_)/);
  if (v.length <= 8) return "•".repeat(v.length);
  return `${m ? m[1] : v.slice(0, Math.min(4, Math.floor(v.length / 4)))}…${v.slice(-4)}`;
}
export async function hashPassword(pw) {
  const salt = randomBytes(16); const h = await scrypt(pw, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  return `scrypt$${salt.toString("base64url")}$${h.toString("base64url")}`;
}
