import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHead, Block } from "@/components/site/page-head";
import { Corpo } from "@/components/site/legal";
import { LEGAL, LEGAL_DATA, docLegal, enderecoLegal } from "@/lib/legal";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => LEGAL.filter((d) => d.secoes).map((d) => ({ slug: d.slug }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = docLegal((await params).slug);
  return d ? { title: d.titulo, description: `${d.resumo} Documento do Trilho, atualizado em ${LEGAL_DATA}.` } : {};
}

export default async function Documento({ params }: Props) {
  const d = docLegal((await params).slug);
  if (!d) notFound();
  return (
    <>
      <PageHead eyebrow={`Atualizado em ${LEGAL_DATA}`} title={d.titulo} rest="" />
      {d.secoes!.map((s) => <Block key={s.h} title={s.h}><Corpo s={s} /></Block>)}
      <nav aria-label="Outros documentos" className="mx-auto max-w-[1298px] px-5 lg:px-6 py-12">
        <h2 className="text-[17px] font-semibold text-ink">Outros documentos</h2>
        <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-3">
          {LEGAL.filter((x) => x !== d).map((x) => <li key={x.slug}><Link href={enderecoLegal(x)} className="mt-2 text-[15px] leading-6 text-slate underline underline-offset-4">{x.titulo}</Link></li>)}
        </ul>
      </nav>
    </>
  );
}
