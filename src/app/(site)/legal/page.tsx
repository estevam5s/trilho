import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/site/page-head";
import { LEGAL, LEGAL_DATA, enderecoLegal } from "@/lib/legal";

export const metadata: Metadata = { title: "Documentos legais", description: "Termos de uso, privacidade, cookies, LGPD, licença, tratamento de dados, retenção, SLA e segurança do Trilho." };

export default function Legal() {
  return (
    <>
      <PageHead eyebrow="Documentos legais" title="As regras do Trilho," rest="em linguagem simples" />
      <div className="mx-auto max-w-[1298px] px-5 lg:px-6 py-14">
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {LEGAL.map((d) => <li key={d.slug}><Link href={enderecoLegal(d)} className="block rounded-xl border border-line bg-white p-6 transition hover:border-indigo h-full"><h2 className="text-[17px] font-semibold text-ink">{d.titulo}</h2><p className="mt-2 text-[15px] leading-6 text-slate">{d.resumo}</p></Link></li>)}
        </ul>
        <p className="mt-2 text-[15px] leading-6 text-slate mt-8!">Atualizados em {LEGAL_DATA}.</p>
      </div>
    </>
  );
}
