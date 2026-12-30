import { Acesso } from "@/components/site/acesso";
import Link from "next/link";
import { ChevronRight, Building2, Boxes, Repeat, CreditCard, FolderGit2, KeyRound, RefreshCw, ShieldCheck, LayoutDashboard, Webhook } from "lucide-react";
import { Ribbon, Waves } from "@/components/site/canvas-fx";
import { MockProducts, MockRevenue, MockSync, MockVault } from "@/components/site/mocks";

const W = "relative z-10 mx-auto max-w-[1298px] px-5 lg:px-6";

function Heading({ strong, rest, dark = false, className = "" }: { strong: string; rest: string; dark?: boolean; className?: string }) {
  return (
    <h2 className={`max-w-[860px] text-[28px] font-[400] leading-[1.15] tracking-[-0.02em] sm:text-[34px] ${className}`}>
      <span className={dark ? "text-white" : "text-ink"}>{strong}</span>{" "}
      <span className={dark ? "text-[#a3b3d9]" : "text-slate"}>{rest}</span>
    </h2>
  );
}

export default function Home() {
  return (
    <>
      {/* HERO */}
      <section className="guides relative -mt-[68px] overflow-hidden border-b border-line pt-[68px]">
        <Ribbon className="pointer-events-none absolute inset-0 h-full w-full opacity-60 lg:opacity-100" />
        <div className={`${W} pb-20 pt-20 sm:pt-28 lg:pb-28`}>
          <p className="reveal flex items-center gap-2 text-[14px] font-medium text-ink">
            <span className="pulse-dot size-2 rounded-full bg-ok" />
            Leitura da API da Stripe, sem tocar em nada
          </p>
          <h1 className="reveal mt-6 max-w-[900px] text-[38px] font-[400] leading-[1.08] tracking-[-0.03em] sm:text-[52px] lg:text-[60px]" style={{ animationDelay: ".08s" }}>
            <span className="text-ink">Todas as contas Stripe do portfólio num painel só.</span>{" "}
            <span className="text-[#5b54a8]">Produtos, preços, assinaturas e receita de cada SaaS lado a lado, com as chaves de cada projeto guardadas a sete chaves.</span>
          </h1>
          <div className="reveal mt-10 flex flex-wrap gap-3" style={{ animationDelay: ".16s" }}>
            <Acesso longo className="btn btn-primary px-5 py-3 text-[16px]"><ChevronRight className="chev size-4" /></Acesso>
            <Link href="#como-funciona" className="btn btn-ghost px-5 py-3 text-[16px]">Ver como funciona</Link>
          </div>
        </div>
        <div className="relative z-10 border-t border-line bg-white/70 backdrop-blur-sm">
          <div className={`${W} flex flex-wrap items-center gap-x-10 gap-y-3 py-6 text-[15px] text-muted`}>
            <span className="text-[13px] font-medium uppercase tracking-[.08em] text-faint">Feito com</span>
            {["Stripe API", "PostgreSQL", "Next.js", "Docker", "Traefik", "AES-256-GCM"].map((t) => (
              <span key={t} className="font-medium text-ink-2">{t}</span>
            ))}
          </div>
        </div>
      </section>

      {/* BENTO */}
      <section className="guides border-b border-line">
        <div className={`${W} py-24`}>
          <Heading strong="O que a Stripe mostra conta por conta, aqui aparece junto." rest="Troque de conta só quando quiser olhar de perto. No resto do tempo, o portfólio inteiro cabe numa tela." />
          <div className="mt-14 grid gap-5 lg:grid-cols-5">
            <article className="lg:col-span-3">
              <MockRevenue />
              <h3 className="mt-5 text-[17px] font-medium">Receita consolidada</h3>
              <p className="mt-1.5 max-w-lg text-[15px] leading-6 text-slate">MRR, assinaturas ativas, em teste e atrasadas, somadas de todas as contas e separadas por moeda. Clique numa conta para ver só ela.</p>
            </article>
            <article className="lg:col-span-2">
              <MockProducts />
              <h3 className="mt-5 text-[17px] font-medium">Catálogo de todos os SaaS</h3>
              <p className="mt-1.5 text-[15px] leading-6 text-slate">Cada produto com os preços mensal, anual e vitalício, o período de teste e a conta de origem.</p>
            </article>
            <article className="lg:col-span-2">
              <MockVault />
              <h3 className="mt-5 text-[17px] font-medium">Cofre de variáveis</h3>
              <p className="mt-1.5 text-[15px] leading-6 text-slate">As variáveis de ambiente de cada projeto ficam cifradas. O valor só aparece quando você pede, e o pedido fica registrado.</p>
            </article>
            <article className="lg:col-span-3">
              <MockSync />
              <h3 className="mt-5 text-[17px] font-medium">Sincronização que avisa quando algo quebra</h3>
              <p className="mt-1.5 max-w-lg text-[15px] leading-6 text-slate">A cada seis horas o Trilho relê todas as contas. Chave revogada, webhook desligado ou conta sem pagamentos ativos aparecem no topo da visão geral.</p>
            </article>
          </div>
        </div>
      </section>

      {/* COMO FUNCIONA (escuro) */}
      <section id="como-funciona" className="guides dark-guides scroll-mt-20 bg-night text-white">
        <div className={`${W} py-24`}>
          <Heading dark strong="Como funciona." rest="Uma chave de leitura por conta, um sincronizador na sua VPS e um banco Postgres que é só seu." />
          <Flow />
        </div>
        <div className="relative border-t border-white/10">
          <div className={`${W} py-24`}>
            <Heading dark strong="Pensado para um portfólio grande." rest="Funciona igual com três contas ou com sessenta, porque cada conta é lida separada, uma de cada vez." />
            <div className="relative mt-6 h-[260px] sm:h-[320px]">
              <Waves className="absolute inset-0 h-full w-full" />
            </div>
            <dl className="grid gap-10 sm:grid-cols-3">
              {[
                ["AES-256-GCM", "Cifra de cada chave e variável guardada"],
                ["6 horas", "Intervalo padrão entre leituras automáticas"],
                ["Só GET", "O Trilho nunca cria, muda ou apaga nada na Stripe"],
              ].map(([n, l], i) => (
                <div key={n}>
                  <dt className="bg-clip-text text-[40px] font-[400] tracking-[-0.03em] text-transparent sm:text-[48px]"
                    style={{ backgroundImage: ["linear-gradient(90deg,#ffd1c4,#ff8fb1)", "linear-gradient(90deg,#f08cff,#b9a4ff)", "linear-gradient(90deg,#a88bff,#7a64ff)"][i] }}>{n}</dt>
                  <dd className="mt-2 text-[15px] text-[#c4cfe8]">{l}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* MÓDULOS */}
      <section className="guides border-b border-line">
        <div className={`${W} grid gap-14 py-24 lg:grid-cols-[1fr_1.2fr]`}>
          <div className="lg:sticky lg:top-28 lg:self-start">
            <Heading strong="Um painel, nove telas." rest="Cada uma responde uma pergunta que antes pedia abrir várias abas da Stripe." />
            <Link href="/produto" className="btn btn-primary mt-8">Ver o produto <ChevronRight className="chev size-4" /></Link>
          </div>
          <ul className="divide-y divide-line border-y border-line">
            {[
              [LayoutDashboard, "Visão geral", "Quanto entrou, quanto é recorrente e o que precisa de atenção hoje."],
              [Building2, "Contas", "Cada conta Stripe com chave, saldo, clientes, webhooks e a última leitura."],
              [Boxes, "Produtos e preços", "O catálogo de todos os SaaS, com filtro por conta e busca."],
              [Repeat, "Assinaturas", "Quem está ativo, em teste, atrasado ou com cancelamento marcado."],
              [CreditCard, "Pagamentos", "Cobranças dos últimos doze meses, com falhas e reembolsos à vista."],
              [FolderGit2, "Projetos", "Pasta no HD, repositório, site e a conta Stripe de cada sistema."],
              [KeyRound, "Variáveis", "O .env de cada projeto, cifrado, com revelação registrada."],
              [RefreshCw, "Sincronização", "Histórico de cada leitura, com o que veio e o que falhou."],
              [ShieldCheck, "Segurança", "Sessões abertas, tentativas de login e trilha de auditoria."],
            ].map(([I, t, d]) => {
              const Icon = I as typeof Webhook;
              return (
                <li key={t as string} className="flex gap-4 py-5">
                  <Icon className="mt-0.5 size-5 shrink-0 text-indigo" strokeWidth={1.7} />
                  <div>
                    <h3 className="text-[16px] font-medium">{t as string}</h3>
                    <p className="mt-1 text-[15px] leading-6 text-slate">{d as string}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* CÓDIGO */}
      <section className="guides border-b border-line bg-soft">
        <div className={`${W} grid items-center gap-12 py-24 lg:grid-cols-2`}>
          <div>
            <Heading strong="Somente leitura, por princípio." rest="O sincronizador faz apenas requisições GET. Use uma chave restrita com permissão de leitura e nada no Trilho consegue cobrar, reembolsar ou mudar um preço." />
            <Link href="/seguranca" className="btn btn-ghost mt-8">Como as chaves são guardadas <ChevronRight className="chev size-4" /></Link>
          </div>
          <pre className="overflow-x-auto rounded-lg bg-night p-6 font-mono text-[13px] leading-6 text-[#c4cfe8] shadow-[0_24px_48px_-20px_rgba(10,22,51,.5)]">
{`// o que acontece em cada conta, a cada 6 horas
`}<span className="text-[#ff8fb1]">GET</span>{` /v1/account
`}<span className="text-[#ff8fb1]">GET</span>{` /v1/products           `}<span className="text-[#6b7da8]">{`// até 500`}</span>{`
`}<span className="text-[#ff8fb1]">GET</span>{` /v1/prices             `}<span className="text-[#6b7da8]">{`// até 1.000`}</span>{`
`}<span className="text-[#ff8fb1]">GET</span>{` /v1/subscriptions?status=all
`}<span className="text-[#ff8fb1]">GET</span>{` /v1/charges?created[gte]=`}<span className="text-[#b9a4ff]">{`hoje - 365 d`}</span>{`
`}<span className="text-[#ff8fb1]">GET</span>{` /v1/customers  /v1/balance
`}<span className="text-[#ff8fb1]">GET</span>{` /v1/payouts    /v1/webhook_endpoints

`}<span className="text-[#6b7da8]">{`// e grava no Postgres da sua VPS`}</span>{`
`}<span className="text-[#7ee2b8]">{`insert`}</span>{` into subscriptions (..., mrr_cents) ...`}
          </pre>
        </div>
      </section>

      {/* CTA */}
      <section className="guides">
        <div className={`${W} flex flex-col items-start justify-between gap-8 py-20 lg:flex-row lg:items-center`}>
          <Heading strong="Tudo pronto do lado de cá." rest="Entre com a conta de administrador para ver o portfólio." className="lg:max-w-[700px]" />
          <Acesso longo className="btn btn-primary px-5 py-3 text-[16px]"><ChevronRight className="chev size-4" /></Acesso>
        </div>
      </section>
    </>
  );
}

function Flow() {
  const node = "rounded-md border px-3.5 py-2 text-[13px] font-medium";
  return (
    <div className="mt-14 overflow-x-auto">
      <div className="relative mx-auto grid min-w-[720px] max-w-[1000px] grid-cols-[1fr_80px_1fr_80px_1fr] items-center">
        <div className="space-y-2.5">
          {["Conta do SaaS A", "Conta do SaaS B", "Conta do SaaS C", "mais contas"].map((t, i) => (
            <div key={t} className={`${node} ${i === 3 ? "border-dashed border-white/20 text-[#8fa0c9]" : "border-white/15 bg-night-2 text-white"}`}>{t}</div>
          ))}
        </div>
        <Connector />
        <div className="space-y-2.5">
          <div className={`${node} border-indigo bg-indigo text-center text-white`}>Sincronizador</div>
          <p className="text-center text-[12px] text-[#8fa0c9]">uma conta por vez, só leitura</p>
          <div className={`${node} border-white/15 bg-night-2 text-center`}>Postgres na VPS</div>
          <p className="text-center text-[12px] text-[#8fa0c9]">chaves cifradas</p>
        </div>
        <Connector />
        <div className="space-y-2.5">
          {["Visão geral", "Contas e produtos", "Assinaturas e pagamentos", "Projetos e variáveis"].map((t) => (
            <div key={t} className={`${node} border-white/15 bg-white/5 text-[#dfe6f7]`}>{t}</div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Connector() {
  return (
    <svg viewBox="0 0 80 160" className="h-40 w-full" aria-hidden>
      <path d="M0 20 C40 20 40 80 80 80 M0 60 C40 60 40 80 80 80 M0 100 C40 100 40 80 80 80 M0 140 C40 140 40 80 80 80" fill="none" stroke="#7a64ff" strokeOpacity=".7" strokeDasharray="3 4" />
    </svg>
  );
}
