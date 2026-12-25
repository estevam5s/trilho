import type { NextConfig } from "next";

const MEDIDOR = "https://sistemas.estevamsouza.com.br";
const csp = (extra = "") => [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${extra}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https:",
  "font-src 'self' data:",
  `connect-src 'self'${extra}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const config: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  serverExternalPackages: ["pg"],
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp(` ${MEDIDOR}`) },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      // painel e login: sem medidor e fora dos buscadores
      ...["/painel/:path*", "/login/:path*", "/api/:path*"].map((source) => ({ source, headers: [
        { key: "Content-Security-Policy", value: csp() },
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
      ] })),
    ];
  },
};
export default config;
