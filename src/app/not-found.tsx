import { Acesso } from "@/components/site/acesso";
import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/site/chrome";

export const metadata: Metadata = { title: "Página não encontrada", robots: { index: false, follow: false } };

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="">
        <div className="mx-auto max-w-[1200px] px-5 py-20 sm:py-28 lg:px-6">
          <p className="text-[14px] font-medium text-indigo">Erro 404</p>
          <h1 className="text-[34px] font-[400] leading-[1.1] tracking-[-0.03em] text-ink sm:text-[52px] mt-5">Essa página não existe.</h1>
          <p className="mt-2 text-[15px] leading-6 text-slate max-w-[560px] text-[17px]!">O endereço pode ter mudado, ter sido digitado errado ou apontar para algo que saiu do painel. Confira o endereço ou siga por um destes caminhos.</p>
          <div className="mt-8 flex flex-wrap gap-3"><Link href="/" className="btn btn-primary">Voltar ao início</Link><Acesso longo className="btn btn-ghost" /></div>
          <ul className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <li><Link href="/produto" className="block rounded-xl border border-line bg-white p-6 transition hover:border-indigo h-full"><span className="text-[17px] font-semibold text-ink block">Produto</span><span className="mt-2 text-[15px] leading-6 text-slate block">Tudo o que o painel mostra.</span></Link></li>
            <li><Link href="/seguranca" className="block rounded-xl border border-line bg-white p-6 transition hover:border-indigo h-full"><span className="text-[17px] font-semibold text-ink block">Segurança</span><span className="mt-2 text-[15px] leading-6 text-slate block">Como as chaves e o acesso são protegidos.</span></Link></li>
            <li><Link href="/changelog" className="block rounded-xl border border-line bg-white p-6 transition hover:border-indigo h-full"><span className="text-[17px] font-semibold text-ink block">Mudanças</span><span className="mt-2 text-[15px] leading-6 text-slate block">O que entrou em cada versão.</span></Link></li>
            <li><Link href="/legal" className="block rounded-xl border border-line bg-white p-6 transition hover:border-indigo h-full"><span className="text-[17px] font-semibold text-ink block">Documentos legais</span><span className="mt-2 text-[15px] leading-6 text-slate block">Termos, privacidade, LGPD e SLA.</span></Link></li>
          </ul>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
