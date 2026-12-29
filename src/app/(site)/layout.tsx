import ChatSistema from "@/components/chat-sistema";
import type { Metadata } from "next";
import Script from "next/script";
import { SiteFooter, SiteHeader } from "@/components/site/chrome";

export const metadata: Metadata = {
  robots: { index: true, follow: true },
  alternates: { canonical: "./" },
  openGraph: { type: "website", siteName: "Trilho", locale: "pt_BR", url: "./", images: [{ url: "/brand/og.png", width: 1200, height: 630, alt: "Trilho" }] },
};
const ficha = {
  "@context": "https://schema.org", "@type": "WebApplication", name: "Trilho", url: "https://trilho.sysresearch.com.br", inLanguage: "pt-BR",
  description: "Painel que reúne as contas Stripe de um portfólio de SaaS: produtos, preços, assinaturas, receita, saques e webhooks, só para leitura.", applicationCategory: "BusinessApplication", operatingSystem: "Navegador",
  author: { "@type": "Person", name: "Estevam Souza", url: "https://www.estevamsouza.com.br" },
};

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2">Pular para o conteúdo</a>
      <SiteHeader />
      <main id="conteudo">{children}</main>
      <SiteFooter />
      <ChatSistema />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ficha) }} />
      {/* audiência do portal de sistemas: sem cookie, e só no site público */}
      <Script src="https://sistemas.estevamsouza.com.br/m.js" data-s="trilho.sysresearch.com.br" strategy="afterInteractive" />
    </>
  );
}
