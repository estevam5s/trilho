# Trilho

Painel privado que reúne todas as contas Stripe do portfólio de SaaS: produtos, preços, assinaturas, pagamentos,
saldo, repasses, webhooks e as variáveis de ambiente de cada projeto. Só lê a API da Stripe (requisições GET).

- Produção: https://stripe.sysresearch.com.br (provisório: https://trilho.77-216-203-35.sslip.io)
- Login: `/login` (admin único; senha no `ACESSOS-SISTEMAS.md` da raiz do HD)
- Pilha: Next.js 16 (App Router, standalone), Tailwind 4, Postgres (`pg`), lucide-react

## Onde roda

- Contêiner `trilho` na VPS (redes `supabase_supabase_default` e `easypanel`), 320 MB de memória, sistema de arquivos só leitura.
- Banco: database `trilho` dentro do Postgres do Supabase self-hosted (host `db`). O esquema (`sql/schema.sql`) é aplicado sozinho ao iniciar.
- Segredos só em `/opt/trilho/.env` na VPS: `DATABASE_URL`, `CRED_KEY` (AES-256-GCM), `APP_URL`, `SYNC_INTERVAL_HOURS`.
- Rota Traefik: `deploy/zz-trilho.yaml` copiada para `/etc/easypanel/traefik/config/`.

## Deploy

O HD é exFAT: compile numa cópia fora dele.

```bash
rsync -a --exclude node_modules --exclude .next --exclude '._*' /Volumes/Sistemas/sistemas/trilho/ /tmp/trilho/
cd /tmp/trilho && npm install && ./deploy/deploy.sh
```

O script monta a imagem `linux/amd64` no Mac, envia com `docker save | ssh docker load`, guarda a anterior como
`trilho:anterior` e recria o contêiner. Rollback: `docker tag trilho:anterior trilho:1` e repetir o `docker run` do script.

## Sincronização

- A cada `SYNC_INTERVAL_HOURS` (padrão 6) e ao iniciar, se a última leitura venceu. Também por botão no painel.
- Uma conta por vez: conta, produtos, preços, assinaturas (MRR calculado), cobranças de 365 dias, clientes, saldo, repasses e webhooks.
- Contas sem chave (lidas pelo navegador) ficam com `source = navegador` até alguém cadastrar uma chave em Contas.

## Importar de novo a partir do HD (Mac)

```bash
cd scripts/mac
python3 -I scan.py <pastas>        # acha chaves sk_/rk_/pk_/whsec_ nos .env (gera keys.json)
python3 -I mapacc.py               # pergunta à Stripe de qual conta é cada chave (gera accounts.json)
python3 -I buildseed.py            # monta seed.json com contas, projetos e .env
cat seed.json | ssh root@VPS 'docker exec -i trilho node scripts/importar.mjs /dev/stdin'
rm seed.json keys.json accounts.json   # têm segredos em texto puro
```

Admin novo ou senha esquecida: `docker exec -e ADMIN_EMAIL=... -e ADMIN_NAME=... -e ADMIN_PASSWORD=... trilho node scripts/criar-admin.mjs`.

## Segurança

- Chaves da Stripe e variáveis cifradas com AES-256-GCM; a chave de cifra fica só no `.env` da VPS.
- Senha com scrypt; 5 erros por e-mail ou 20 por IP em 15 min travam o login; sessões de 12 h, revogáveis.
- Revelar, copiar ou exportar um valor fica na auditoria (`/painel/seguranca`).
- CSP, HSTS, `X-Frame-Options` via `frame-ancestors`, `noindex`. Sem cadastro público.

## Marca

Logo feito com a skill logo-design: três faixas inclinadas a 15 graus que crescem (as receitas das várias contas
somando), wordmark "trilho" em Inter Tight 700 convertida em curvas.

| Cor | Hex |
|---|---|
| Índigo | `#533AFD` |
| Índigo médio | `#7A64FF` |
| Lavanda | `#9DA8FF` |
| Navy (texto) | `#061B31` |

Arquivos em `public/brand/`: `trilho-logo.svg`, `trilho-logo-escuro.svg`, `trilho-mono.svg`, `trilho-simbolo.svg`,
`trilho-icone.svg` (favicon/app) e `conceitos/` (os três conceitos estudados). O nome não usa "Stripe" de propósito,
para o site não parecer um site oficial da Stripe.
