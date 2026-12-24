import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Trilho · todas as contas Stripe num painel", template: "%s · Trilho" },
  description: "Painel privado que reúne as contas Stripe de um portfólio de SaaS: produtos, preços, assinaturas, receita, webhooks e variáveis de ambiente de cada projeto.",
  robots: { index: false, follow: false },
  metadataBase: new URL(process.env.APP_URL || "https://stripe.sysresearch.com.br"),
  openGraph: { title: "Trilho", description: "Todas as contas Stripe de um portfólio de SaaS num painel só.", images: ["/brand/og.png"] },
};
export const viewport: Viewport = { themeColor: "#533afd" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
