// Grava logos nas contas. Entrada (stdin): { "acct_...": { "type": "image/svg+xml", "icon": "<base64>", "from": "origem" } }
import { pool, migrate } from "./_lib.mjs";
let buf = ""; for await (const c of process.stdin) buf += c;
const data = JSON.parse(buf);
await migrate();
let n = 0;
for (const [id, v] of Object.entries(data)) {
  const r = await pool.query("update stripe_accounts set logo=$2, logo_type=$3, logo_source=$4 where id=$1", [id, Buffer.from(v.icon, "base64"), v.type, v.from]);
  n += r.rowCount;
}
console.log(`logos gravados: ${n}`);
await pool.end();
