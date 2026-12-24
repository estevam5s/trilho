import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { catalogo, ficha, revelar } from "./ficha";

/**
 * Servidor MCP do painel, para o portal de sistemas. Igual no Trilho, no Nimbo e no Ápice: mudou aqui, copiar para os outros dois.
 * MCP_TOKEN lê (segredo só mascarado). MCP_TOKEN_REVELAR, que só o portal tem, também abre um segredo por vez, e cada abertura vai para o registro.
 */
const TOOLS = [
  { name: "catalogo", description: "Tudo o que pode ser ligado a um sistema do portal: id, nome, endereços, repositórios e pasta.", inputSchema: { type: "object", properties: {}, additionalProperties: false }, annotations: { readOnlyHint: true } },
  { name: "ficha", description: "Dados completos dos itens pedidos. Segredos vêm mascarados.", inputSchema: { type: "object", properties: { ids: { type: "array", items: { type: "string" }, maxItems: 12 }, hosts: { type: "array", items: { type: "string" }, maxItems: 40 } }, additionalProperties: false }, annotations: { readOnlyHint: true } },
  { name: "revelar", description: "Mostra o valor de um segredo. Exige o token do portal.", inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"], additionalProperties: false } },
];
const h = (x: string) => createHash("sha256").update(x).digest();
const igual = (dado: string, certo?: string) => !!certo && certo.length >= 32 && timingSafeEqual(h(dado), h(certo));
const textos = (v: unknown, n: number) => (Array.isArray(v) ? v : []).filter((x): x is string => typeof x === "string" && x.length > 0 && x.length < 200).slice(0, n);

export async function atenderMcp(req: Request): Promise<Response> {
  const responde = (status: number, corpo?: unknown) => new Response(corpo === undefined ? null : JSON.stringify(corpo), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  const token = /^Bearer (.{32,200})$/.exec(req.headers.get("authorization") || "")?.[1] || "";
  const abre = igual(token, process.env.MCP_TOKEN_REVELAR);
  if (!abre && !igual(token, process.env.MCP_TOKEN)) return responde(401, { error: "unauthorized" });
  // só a rede interna da VPS fala com esta rota: pedido que passou pelo Traefik traz este cabeçalho
  if (req.headers.get("x-forwarded-server")) return responde(404, { error: "not found" });
  const raw = await req.text();
  if (raw.length > 100_000) return responde(413, { error: "grande demais" });
  let m: { id?: unknown; jsonrpc?: string; method?: string; params?: { name?: string; arguments?: Record<string, unknown>; protocolVersion?: string } };
  try { m = JSON.parse(raw); } catch { return responde(400, { jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }); }
  if (m?.id === undefined) return responde(202);
  const ok = (result: unknown) => responde(200, { jsonrpc: "2.0", id: m.id, result });
  const falha = (code: number, message: string) => responde(200, { jsonrpc: "2.0", id: m.id, error: { code, message } });
  if (m.method === "initialize") return ok({ protocolVersion: m.params?.protocolVersion || "2025-06-18", capabilities: { tools: {} }, serverInfo: { name: "painel", version: "1.0.0" } });
  if (m.method === "ping") return ok({});
  if (m.method === "tools/list") return ok({ tools: abre ? TOOLS : TOOLS.filter((t) => t.name !== "revelar") });
  if (m.method !== "tools/call") return falha(-32601, "Method not found");
  const a = m.params?.arguments ?? {};
  try {
    let r: unknown;
    if (m.params?.name === "catalogo") r = await catalogo();
    else if (m.params?.name === "ficha") r = await ficha(textos(a.ids, 12), textos(a.hosts, 40).map((x) => x.toLowerCase()));
    else if (m.params?.name === "revelar") { if (!abre) return falha(-32602, "Sem permissão para revelar"); r = await revelar(String(a.id || "")); }
    else return falha(-32602, "Ferramenta desconhecida");
    return ok({ content: [{ type: "text", text: JSON.stringify(r) }], structuredContent: r });
  } catch (e) {
    console.error("mcp", m.params?.name, e instanceof Error ? e.message : e);
    return ok({ content: [{ type: "text", text: e instanceof Error && e.message.startsWith("aviso:") ? e.message.slice(6).trim() : "Falha ao consultar o painel." }], isError: true });
  }
}
