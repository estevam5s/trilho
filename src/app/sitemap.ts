import type { MetadataRoute } from "next";
import { LEGAL, LEGAL_ISO } from "@/lib/legal";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.APP_URL || "https://trilho.sysresearch.com.br";
  return [
    { url: base, changeFrequency: "monthly", priority: 1 },
    ...["/produto", "/seguranca", "/changelog"].map((p) => ({ url: base + p, changeFrequency: "monthly" as const, priority: 0.7 })),
    ...["/legal", ...LEGAL.map((d) => `/legal/${d.slug}`)].map((p) => ({ url: base + p, lastModified: LEGAL_ISO, changeFrequency: "yearly" as const, priority: 0.3 })),
  ];
}
