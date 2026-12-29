import type { Metadata, Viewport } from "next";
import "./globals.css";
import Abertura from "@/components/abertura";

export const metadata: Metadata = {
  title: { default: "Trilho · todas as contas Stripe num painel", template: "%s · Trilho" },
  description: "Painel que reúne as contas Stripe de um portfólio de SaaS: produtos, preços, assinaturas, receita, saques e webhooks, só para leitura.",
  applicationName: "Trilho",
  authors: [{ name: "Estevam Souza", url: "https://www.estevamsouza.com.br" }],
  robots: { index: false, follow: false }, // só o site público, em (site)/layout.tsx, aparece nos buscadores,
  metadataBase: new URL(process.env.APP_URL || "https://trilho.sysresearch.com.br"),
  openGraph: { type: "website", siteName: "Trilho", locale: "pt_BR", images: [{ url: "/brand/og.png", width: 1200, height: 630, alt: "Trilho" }] },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#533afd" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen font-sans"><Abertura />{children}</body>
    </html>
  );
}
