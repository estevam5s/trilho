import { Acesso } from "@/components/site/acesso";
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { PageHead } from "@/components/site/page-head";
import { MockProducts, MockRevenue, MockSync, MockVault } from "@/components/site/mocks";

export const metadata: Metadata = { title: "Produto" };

const blocks = [
  {
    id: "visao", t: "Visão geral", mock: <MockRevenue />,
    p: "A primeira tela soma o portfólio inteiro: MRR por moeda, receita dos últimos 30 dias comparada com os 30 anteriores, assinaturas por situação, saldo disponível e pendente e o gráfico diário dos últimos 90 dias.",
    li: ["Filtro por conta em todas as telas", "Contas com receita, em ordem de MRR", "Lista do que precisa de atenção: chave revogada, leitura com erro, webhook desligado, cobrança recusada"],
  },
  {
    id: "catalogo", t: "Contas, produtos e preços", mock: <MockProducts />,
    p: "Cada conta Stripe tem a sua página, com o projeto ligado a ela, a chave mascarada, de onde a chave veio, os produtos com todos os preços, os webhooks cadastrados e os últimos repasses.",
    li: ["Preços mensais, anuais e avulsos, com período de teste", "Contas sem chave mostram o catálogo lido pelo navegador", "Troca de chave validada na hora contra a própria conta"],
  },
  {
    id: "variaveis", t: "Projetos e variáveis", mock: <MockVault />,
    p: "Cada sistema guarda a pasta no HD, o repositório, o endereço do site, a pilha e o .env completo. Os valores ficam cifrados com AES-256-GCM e só são revelados um por vez, com registro na auditoria.",
    li: ["Variáveis classificadas: Stripe, Supabase, banco, segredo, configuração", "Copiar o valor sem que ele apareça na tela", "Exportar o .env de um projeto"],
  },
  {
    id: "sync", t: "Sincronização e auditoria", mock: <MockSync />,
    p: "A leitura roda sozinha a cada seis horas e também por botão, para uma conta ou para todas. Cada rodada guarda quanto veio de cada coisa e o erro exato quando falha.",
    li: ["Uma conta por vez, para não pesar na VPS", "Repetição automática quando a Stripe pede calma (429)", "Sessões, tentativas de login e revelações registradas"],
  },
];

export default function Produto() {
  return (
    <>
      <PageHead eyebrow="Produto" title="O portfólio inteiro, sem trocar de aba." rest="Veja o que cada tela do Trilho mostra e de onde vem cada número." />
      {blocks.map((b, i) => (
        <section key={b.id} id={b.id} className="guides border-b border-line">
          <div className={`relative z-10 mx-auto grid max-w-[1298px] items-center gap-12 px-5 py-20 lg:grid-cols-2 lg:px-6 ${i % 2 ? "lg:[&>*:first-child]:order-2" : ""}`}>
            <div>
              <h2 className="text-[28px] font-[400] tracking-[-0.02em]">{b.t}</h2>
              <p className="mt-4 text-[16px] leading-7 text-slate">{b.p}</p>
              <ul className="mt-6 space-y-2.5 text-[15px] text-ink-2">
                {b.li.map((x) => <li key={x} className="flex gap-3"><span className="mt-2 h-[2px] w-3 shrink-0 bg-indigo" />{x}</li>)}
              </ul>
            </div>
            <div>{b.mock}</div>
          </div>
        </section>
      ))}
      <section className="guides">
        <div className="relative z-10 mx-auto flex max-w-[1298px] flex-wrap items-center justify-between gap-6 px-5 py-16 lg:px-6">
          <p className="text-[22px] tracking-[-0.01em]">Quer ver com os seus dados?</p>
          <Acesso longo className="btn btn-primary"><ChevronRight className="chev size-4" /></Acesso>
        </div>
      </section>
    </>
  );
}
