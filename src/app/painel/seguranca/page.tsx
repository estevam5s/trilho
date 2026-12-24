import type { Metadata } from "next";
import { q } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { date, ago } from "@/lib/format";
import { chaves, estado } from "@/lib/seguranca";
import { Camadas } from "@/components/seguranca/camadas";
import { PageHeader, Card, Badge } from "@/components/painel/ui";
import { ActionForm, ConfirmButton } from "@/components/painel/client";
import { changePasswordAction, revokeSessionAction } from "../actions";

export const metadata: Metadata = { title: "Segurança" };

const ACTIONS: Record<string, string> = {
  codigos_gerados: "Gerou códigos de recuperação", yubikey_cadastrada: "Cadastrou YubiKey", yubikey_removida: "Removeu YubiKey", biometria_cadastrada: "Cadastrou biometria",
  biometria_removida: "Removeu biometria", autenticador_ligado: "Ligou o autenticador", autenticador_removido: "Removeu o autenticador", chave_recusada: "Chave recusada",
  segunda_etapa_errada: "Errou a segunda etapa", senha_certa: "Acertou a senha", identidade_confirmada: "Confirmou a identidade", confirmacao_errada: "Errou a confirmação",
  so_yubikey_ligado: "Ligou só YubiKey", so_yubikey_desligado: "Desligou só YubiKey", inatividade_alterada: "Mudou o tempo parado", outras_sessoes_encerradas: "Encerrou outras sessões",
  login: "Entrou", sync_conta: "Sincronizou conta", sync_todas: "Sincronizou todas", conta_cadastrada: "Cadastrou conta", conta_editada: "Editou conta",
  chave_trocada: "Trocou chave", conta_removida: "Removeu conta", projeto_criado: "Criou projeto", projeto_editado: "Editou projeto",
  projeto_removido: "Apagou projeto", variaveis_salvas: "Salvou variáveis", variavel_removida: "Apagou variável", variavel_revelada: "Revelou variável",
  chave_revelada: "Revelou chave", env_exportado: "Exportou .env", senha_trocada: "Trocou a senha", sessao_encerrada: "Encerrou sessão",
};

export default async function Seguranca() {
  const me = await requireAdmin();
  const [camadas, minhas] = await Promise.all([estado(me.id), chaves(me.id)]);
  const [sessions, attempts, log] = await Promise.all([
    q<{ id: number; ip: string; user_agent: string; created_at: string; last_seen_at: string; expires_at: string }>(
      "select * from sessions where admin_id=$1 and revoked_at is null and expires_at > now() order by last_seen_at desc", [me.id]),
    q<{ email: string; ip: string; ok: boolean; at: string }>("select email, ip, ok, at from login_attempts order by at desc limit 25"),
    q<{ action: string; target: string | null; ip: string; at: string; name: string | null }>(
      "select l.action, l.target, l.ip, l.at, a.name from audit_log l left join admins a on a.id=l.admin_id order by l.at desc limit 100"),
  ]);
  return (
    <>
      <PageHeader title="Segurança" desc="Sessões abertas, tentativas de login e tudo o que foi feito no painel." />
      <Camadas e={camadas} chaves={minhas} />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Sessões abertas">
          <ul className="divide-y divide-line-2">
            {sessions.map((s) => (
              <li key={s.id} className="flex items-center gap-3 py-2.5 text-[13px]">
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{s.ip} {s.id === me.session_id && <Badge tone="info">esta sessão</Badge>}</span>
                  <span className="block truncate text-[12px] text-muted">{s.user_agent}</span>
                  <span className="block text-[12px] text-muted">ativa {ago(s.last_seen_at)}, expira {date(s.expires_at, true)}</span>
                </span>
                {s.id !== me.session_id && <ConfirmButton action={revokeSessionAction.bind(null, s.id)} label="Encerrar" confirmLabel="Encerrar" />}
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Trocar senha">
          <ActionForm action={changePasswordAction} submit="Trocar senha" reset>
            <div><label className="label" htmlFor="current">Senha atual</label><input id="current" name="current" type="password" autoComplete="current-password" required className="input" /></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="label" htmlFor="new">Nova senha</label><input id="new" name="new" type="password" autoComplete="new-password" required minLength={12} className="input" /></div>
              <div><label className="label" htmlFor="repeat">Repita</label><input id="repeat" name="repeat" type="password" autoComplete="new-password" required className="input" /></div>
            </div>
            <p className="text-[12.5px] text-muted">12 ou mais caracteres, com maiúscula, minúscula e número. As outras sessões são encerradas.</p>
          </ActionForm>
        </Card>
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_1.6fr]">
        <Card title="Tentativas de login" pad={false}>
          <div className="overflow-x-auto"><table className="tbl"><tbody>{attempts.map((t, i) => (
            <tr key={i}><td>{t.ok ? <Badge tone="ok">ok</Badge> : <Badge tone="bad">falhou</Badge>}</td><td className="max-w-[160px] truncate">{t.email}</td><td className="text-slate">{t.ip}</td><td className="whitespace-nowrap text-slate">{ago(t.at)}</td></tr>
          ))}</tbody></table></div>
        </Card>
        <Card title="Auditoria" pad={false}>
          <div className="overflow-x-auto"><table className="tbl"><tbody>{log.map((l, i) => (
            <tr key={i}><td className="font-medium">{ACTIONS[l.action] ?? l.action.replaceAll("_", " ")}</td><td className="max-w-[240px] truncate font-mono text-[12px] text-slate">{l.target}</td><td className="text-slate">{l.ip}</td><td className="whitespace-nowrap text-slate" title={date(l.at, true)}>{ago(l.at)}</td></tr>
          ))}</tbody></table></div>
        </Card>
      </div>
    </>
  );
}
