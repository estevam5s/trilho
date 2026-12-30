import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_ETAPA, currentAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { estado, lerEtapa, metodosAceitos, type Tipo } from "@/lib/seguranca";
import { EntrarSemSenha, SegundaEtapa } from "@/components/seguranca/entrar";
import { NAVEGACAO as N, Simbolo } from "@/components/painel/nav";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { LoginForm } from "./form";
import { Arte } from "./arte";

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
    <div className="painel min-h-[100dvh] !bg-white p-3 text-black antialiased" data-marca={N.marca} data-tema="claro">
      <div className="grid min-h-[calc(100dvh-1.5rem)] grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[0.94fr_1.06fr]">
        <main className="flex min-w-0 flex-col rounded-md border border-black/20 bg-white px-6 py-8 sm:px-10 lg:px-14 lg:py-10 xl:px-20">
          <div className="flex items-center justify-between gap-4">
            <Link href="/" className="inline-flex items-center gap-2.5 text-[17px] font-semibold tracking-[-0.02em]"><Simbolo className="size-7" />{N.nome}</Link>
            <Link href="/" className="inline-flex items-center gap-2 text-[15px] text-black/60 transition-colors hover:text-black"><ArrowLeft className="size-4" />Voltar ao site</Link>
          </div>
          <div className="mx-auto flex w-full max-w-[590px] flex-1 flex-col justify-center py-10">
            <h1 className="text-3xl font-medium tracking-[-0.04em] sm:text-4xl lg:text-[42px] lg:leading-[1.05] xl:text-[50px]">{etapa ? "Falta uma etapa" : "Entrar no painel"}</h1>
            <p className="mt-3 text-lg leading-snug text-black/60 sm:text-xl lg:text-2xl">{etapa ? "A senha está certa. Agora prove que é você." : "Todas as contas da Stripe em uma tela"}</p>
            <div className="mt-12">
              {etapa ? <SegundaEtapa formas={formas} destino={destino} /> : <>
                <LoginForm next={next} />
                {tipos.length > 0 && <div className="mt-8 border-t border-black/15 pt-6"><p className="mb-3 text-[15px] text-black/60">Ou entre sem senha</p><EntrarSemSenha tipos={tipos} destino={destino} /></div>}
              </>}
            </div>
          </div>
          <p className="mx-auto w-full max-w-[590px] text-sm leading-6 text-black/60">Não há cadastro aberto: só o administrador entra. Veja os <Link href="/legal/termos" className="font-medium underline underline-offset-2">termos</Link> e a <Link href="/legal/privacidade" className="font-medium underline underline-offset-2">privacidade</Link>.</p>
        </main>
        <aside className="relative hidden overflow-hidden rounded-md bg-black p-12 text-[#fff] lg:flex">
          <Arte />
          <div className="relative z-10 flex w-full flex-col justify-between">
            <p className="max-w-[620px] pt-16 text-[64px] font-medium leading-[0.98] tracking-[-0.05em] xl:text-[70px]">Cada venda,<br />no mesmo trilho</p>
            <Link href="/seguranca" className="inline-flex h-12 w-fit max-w-full items-center gap-3 rounded-[10px] border border-[#fff]/25 px-5 text-base font-medium text-[#fff]/85 backdrop-blur-sm transition-colors hover:border-[#fff]/45 hover:text-[#fff] xl:mb-20 xl:px-6 xl:text-xl"><ShieldCheck className="size-5 shrink-0" /><span className="truncate">Como guardamos as chaves</span></Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
