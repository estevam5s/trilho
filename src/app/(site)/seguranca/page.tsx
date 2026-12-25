import type { Metadata } from "next";
import { PageHead } from "@/components/site/page-head";

export const metadata: Metadata = { title: "Segurança", description: "Como o Trilho guarda as chaves da Stripe, quem entra no painel e por que ele só lê." };

const sections = [
  {
    id: "chaves", t: "Como as chaves são guardadas",
    items: [
      ["Cifra autenticada", "Cada chave da Stripe e cada variável de ambiente é cifrada com AES-256-GCM antes de entrar no banco. A chave de cifra fica só no servidor, fora do banco e fora do código."],
      ["Nada no navegador", "As chaves nunca vão para o JavaScript da página. Quando você revela um valor, o servidor decifra só aquele item e registra quem pediu."],
      ["Máscara por padrão", "Listas e tabelas mostram apenas o começo e os quatro últimos caracteres, como sk_live_…a1b2."],
    ],
  },
  {
    id: "acesso", t: "Acesso ao painel",
    items: [
      ["Uma conta de administrador", "Não existe cadastro aberto. O administrador é criado direto no servidor."],
      ["Senha forte e lenta de adivinhar", "Senhas guardadas com scrypt e sal próprio. Cinco erros seguidos no mesmo e-mail travam o login por 15 minutos."],
      ["Sessões que você controla", "Cada login abre uma sessão de 12 horas, com IP e navegador. Dá para encerrar qualquer uma na tela de segurança."],
      ["Cabeçalhos de proteção", "HSTS, CSP restrita, proibição de iframe, e painel e login fora dos buscadores."],
    ],
  },
  {
    id: "leitura", t: "Somente leitura",
    items: [
      ["Apenas GET na Stripe", "O sincronizador não tem código para criar cobranças, reembolsos, preços ou clientes."],
      ["Chave restrita recomendada", "Para cada conta, prefira uma chave restrita com leitura em Produtos, Preços, Assinaturas, Cobranças, Clientes, Saldo, Repasses e Webhooks."],
      ["Banco na sua VPS", "Os dados ficam no Postgres da própria VPS, sem serviço de terceiros no meio."],
    ],
  },
];

export default function Seguranca() {
  return (
    <>
      <PageHead eyebrow="Segurança" title="Chaves de produção pedem cuidado de produção." rest="O que o Trilho faz para que um painel com dezenas de chaves da Stripe não vire o ponto fraco do portfólio." />
      {sections.map((s) => (
        <section key={s.id} id={s.id} className="guides scroll-mt-20 border-b border-line">
          <div className="relative z-10 mx-auto grid max-w-[1298px] gap-10 px-5 py-20 lg:grid-cols-[1fr_2fr] lg:px-6">
            <h2 className="text-[26px] font-[400] tracking-[-0.02em]">{s.t}</h2>
            <dl className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
              {s.items.map(([a, b]) => (
                <div key={a} className="border-t border-line pt-4">
                  <dt className="text-[16px] font-medium">{a}</dt>
                  <dd className="mt-2 text-[15px] leading-6 text-slate">{b}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      ))}
    </>
  );
}
