import type { Metadata } from "next";
import { PageHead } from "@/components/site/page-head";

export const metadata: Metadata = { title: "Novidades" };

const entries = [
  { v: "2.3", d: "31 de dezembro de 2026", items: ["Telas de evolução, previsão, metas, retenção, faturas abertas, contestações, cupons e taxas, e a ficha de cada cliente com tudo o que ele pagou em todas as contas.", "A receita recorrente passou a descontar os cupons e a ignorar o preço por uso, que não tem valor fixo.", "A leitura troca os números de uma vez só: ninguém mais vê uma conta zerada no meio dela.", "O nome que você dá a uma conta não volta mais ao nome da Stripe."] },
  { v: "2.0", d: "25 de dezembro de 2026", items: ["Painel novo, claro ou escuro, com visão geral, atividade e relatórios em CSV e JSON. Entrada nova, com imagens que mudam sozinhas.", "Telas de pendências, falhas, clientes, saldos, saques e webhooks."] },
  {
    v: "1.0", d: "21 de dezembro de 2026",
    items: [
      "Primeira versão no ar em stripe.sysresearch.com.br.",
      "Leitura de contas, produtos, preços, assinaturas, cobranças, clientes, saldo, repasses e webhooks.",
      "Importação das contas a partir das chaves encontradas nos projetos do HD, e das contas sem chave a partir do painel da Stripe.",
      "Cofre de variáveis de ambiente por projeto, cifrado com AES-256-GCM.",
      "Login de administrador com bloqueio por tentativas, sessões e trilha de auditoria.",
      "Marca própria: três faixas inclinadas que crescem, uma para cada parte da receita somada.",
    ],
  },
];

export default function Changelog() {
  return (
    <>
      <PageHead eyebrow="Novidades" title="O que mudou no Trilho." rest="Cada versão, do mais novo para o mais antigo." />
      <section className="guides">
        <div className="relative z-10 mx-auto max-w-[1298px] px-5 py-20 lg:px-6">
          {entries.map((e) => (
            <article key={e.v} className="grid gap-6 border-t border-line pt-8 lg:grid-cols-[220px_1fr]">
              <div>
                <p className="text-[22px] tracking-[-0.02em]">Versão {e.v}</p>
                <p className="mt-1 text-[14px] text-muted">{e.d}</p>
              </div>
              <ul className="space-y-3 text-[16px] leading-7 text-ink-2">
                {e.items.map((x) => <li key={x} className="flex gap-3"><span className="mt-3 h-[2px] w-3 shrink-0 bg-indigo" />{x}</li>)}
              </ul>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
