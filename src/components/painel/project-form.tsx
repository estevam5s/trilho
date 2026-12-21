import { ActionForm } from "./client";
import { saveProjectAction } from "@/app/painel/actions";

type P = { id?: number; slug?: string; name?: string; description?: string | null; site_url?: string | null; repo_url?: string | null; local_path?: string | null; deploy?: string | null; stack?: string | null; status?: string; notes?: string | null };

export function ProjectForm({ p = {} }: { p?: P }) {
  const f = (name: keyof P, label: string, ph = "") => (
    <div><label className="label" htmlFor={name}>{label}</label><input id={name} name={name} defaultValue={(p[name] as string) ?? ""} placeholder={ph} className="input" /></div>
  );
  return (
    <ActionForm action={saveProjectAction} submit={p.id ? "Salvar projeto" : "Criar projeto"}>
      {p.id && <input type="hidden" name="id" value={p.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        {f("name", "Nome")}{f("slug", "Identificador", "gerado do nome")}
        {f("site_url", "Site", "https://")}{f("repo_url", "Repositório", "https://github.com/...")}
        {f("local_path", "Pasta no HD", "/Volumes/Sistemas/...")}{f("deploy", "Deploy", "Vercel, VPS, Swarm...")}
        {f("stack", "Pilha", "Next.js · Supabase · Stripe")}
        <div><label className="label" htmlFor="status">Situação</label>
          <select id="status" name="status" defaultValue={p.status ?? "ativo"} className="input">{["ativo", "parado", "em construção", "arquivado"].map((s) => <option key={s}>{s}</option>)}</select>
        </div>
      </div>
      <div><label className="label" htmlFor="description">Descrição</label><textarea id="description" name="description" rows={2} defaultValue={p.description ?? ""} className="input" /></div>
      <div><label className="label" htmlFor="notes">Notas</label><textarea id="notes" name="notes" rows={3} defaultValue={p.notes ?? ""} className="input" /></div>
    </ActionForm>
  );
}
