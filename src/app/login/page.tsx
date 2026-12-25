import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_ETAPA, currentAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { estado, lerEtapa, metodosAceitos, type Tipo } from "@/lib/seguranca";
import { EntrarSemSenha, SegundaEtapa } from "@/components/seguranca/entrar";
import { NAVEGACAO as N, Simbolo } from "@/components/painel/nav";
import { LoginForm } from "./form";
import { Slider } from "./slider";

export const metadata: Metadata = { title: "Entrar" };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await currentAdmin()) redirect("/painel");
  const { next } = await searchParams;
  const destino = /^\/painel(\/|$)/.test(next ?? "") ? next! : "/painel";
  const jar = await cookies();
  const etapa = await lerEtapa(jar.get(COOKIE_ETAPA)?.value);
  const formas = etapa ? metodosAceitos(await estado(etapa.admin_id)) : [];
  const tipos = etapa ? [] : (await q<{ kind: Tipo }>("select distinct k.kind from webauthn_keys k left join admin_security s on s.admin_id=k.admin_id where k.kind='yubikey' or not coalesce(s.require_key,false) order by k.kind desc")).map((x) => x.kind);
  return (
    <main className="painel flex min-h-[700px] items-center justify-center p-4" data-marca={N.marca} data-tema={jar.get("painel_tema")?.value === "claro" ? "claro" : "escuro"}>
      <div className="entrar-cartao grid w-full max-w-5xl grid-cols-1 overflow-hidden rounded-2xl border border-line bg-white shadow-2xl lg:h-[700px] lg:grid-cols-2">
        <div className="hidden lg:block"><Slider imagens={N.imagens} /></div>
        <div className="rolagem flex min-h-[640px] flex-col items-center overflow-y-auto p-8 md:p-12">
          <div className="cascata my-auto w-full max-w-sm">
            <Link href="/" aria-label={`Voltar ao site do ${N.nome}`} className="mb-6 inline-flex items-center gap-2 text-[14px] font-semibold"><Simbolo className="size-7" /> {N.nome}</Link>
            <h1 className="mb-2 text-3xl font-bold tracking-tight">{etapa ? "Falta uma etapa" : "Que bom ter você de volta"}</h1>
            <p className="mb-8 text-[15px] text-muted">{etapa ? "A senha está certa. Agora prove que é você." : "Entre com os seus dados para abrir o painel."}</p>
            {etapa ? <SegundaEtapa formas={formas} destino={destino} /> : <>
              {tipos.length > 0 && <EntrarSemSenha tipos={tipos} destino={destino} />}
              {tipos.length > 0 && <div className="relative my-6 flex justify-center text-[11.5px]"><span className="absolute inset-x-0 top-1/2 border-t border-line" /><span className="relative bg-white px-2 text-muted">ou continue com a senha</span></div>}
              <LoginForm next={next} />
              <p className="mt-6 text-center text-[13px] text-muted">Não há cadastro aberto: só o administrador entra.</p>
            </>}
          </div>
        </div>
      </div>
    </main>
  );
}
