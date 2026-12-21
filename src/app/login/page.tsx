import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentAdmin } from "@/lib/auth";
import { TrilhoLogo } from "@/components/brand";
import { Ribbon } from "@/components/site/canvas-fx";
import { LoginForm } from "./form";

export const metadata: Metadata = { title: "Entrar" };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await currentAdmin()) redirect("/painel");
  const { next } = await searchParams;
  return (
    <main className="relative min-h-screen overflow-hidden bg-soft">
      <Ribbon className="pointer-events-none absolute inset-0 h-full w-full opacity-70" />
      <div className="relative z-10 mx-auto flex min-h-screen max-w-[1100px] flex-col px-5 py-8">
        <Link href="/" aria-label="Voltar ao site"><TrilhoLogo className="h-7 w-auto" /></Link>
        <div className="flex flex-1 items-center">
          <div className="w-full max-w-[440px] rounded-xl bg-white p-8 shadow-[0_30px_60px_-12px_rgba(50,50,93,.25),0_18px_36px_-18px_rgba(0,0,0,.3)] sm:p-10">
            <h1 className="text-[24px] font-medium tracking-[-0.02em]">Entre na sua conta</h1>
            <p className="mt-1.5 text-[14px] text-slate">Acesso restrito ao administrador do portfólio.</p>
            <div className="mt-7"><LoginForm next={next} /></div>
          </div>
        </div>
        <p className="text-[13px] text-muted">Não há cadastro aberto. Perdeu o acesso? A senha é redefinida direto no servidor.</p>
      </div>
    </main>
  );
}
