import { LayoutDashboard, Building2, Boxes, Repeat, CreditCard, FolderGit2, KeyRound, RefreshCw, ShieldCheck, TriangleAlert, Users, Landmark, Wallet, Webhook, CircleX, History, FileDown } from "lucide-react";
export { TrilhoSymbol as Simbolo } from "@/components/brand";

export const NAV = [
  { href: "/painel", label: "Visão geral", icon: LayoutDashboard },
  { href: "/painel/pendencias", label: "Pendências", icon: TriangleAlert },
  { section: "Receita" },
  { href: "/painel/pagamentos", label: "Pagamentos", icon: CreditCard },
  { href: "/painel/falhas", label: "Falhas", icon: CircleX },
  { href: "/painel/assinaturas", label: "Assinaturas", icon: Repeat },
  { href: "/painel/clientes", label: "Clientes", icon: Users },
  { href: "/painel/produtos", label: "Produtos", icon: Boxes },
  { section: "Contas Stripe" },
  { href: "/painel/contas", label: "Contas", icon: Building2 },
  { href: "/painel/saldos", label: "Saldos", icon: Wallet },
  { href: "/painel/saques", label: "Saques", icon: Landmark },
  { href: "/painel/webhooks", label: "Webhooks", icon: Webhook },
  { section: "Sistemas" },
  { href: "/painel/projetos", label: "Projetos", icon: FolderGit2 },
  { href: "/painel/variaveis", label: "Variáveis", icon: KeyRound },
  { section: "Operação" },
  { href: "/painel/sincronizacao", label: "Sincronização", icon: RefreshCw },
  { href: "/painel/atividade", label: "Atividade", icon: History },
  { href: "/painel/relatorios", label: "Relatórios", icon: FileDown },
  { href: "/painel/seguranca", label: "Segurança", icon: ShieldCheck },
] as const;

export const NAVEGACAO = {
  marca: "trilho", nome: "Trilho", param: "conta", todos: "Todas as contas", um: "conta Stripe", varios: "contas Stripe",
  busca: "Buscar clientes, produtos, contas",
  detalhe: ["/painel/contas/"],
  levaConta: (h: string) => ["/painel", "/painel/pendencias", "/painel/pagamentos", "/painel/falhas", "/painel/assinaturas", "/painel/clientes", "/painel/produtos", "/painel/saldos", "/painel/saques", "/painel/webhooks"].includes(h),
  imagens: ["/login/trilhos.webp", "/login/cume.webp", "/login/mare.webp", "/login/aureola.webp"],
};
