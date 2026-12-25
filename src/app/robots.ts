import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const base = process.env.APP_URL || "https://stripe.sysresearch.com.br";
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/painel", "/login", "/api/"] }], sitemap: `${base}/sitemap.xml`, host: base };
}
