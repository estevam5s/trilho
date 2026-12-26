<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/brand/trilho-logo-escuro.svg" />
  <img src="public/brand/trilho-logo.svg" alt="Trilho" height="72" />
</picture>

# Trilho

**A receita de todas as contas Stripe do portfólio somada num painel só.**

O Trilho lê produtos, preços, assinaturas, pagamentos, saldo, repasses e webhooks de cada conta e guarda cifradas as variáveis de ambiente de cada projeto. Só lê a Stripe, com requisições GET: não cria cobrança, produto nem reembolso.

[Abrir](https://trilho.sysresearch.com.br) · [Painel](https://trilho.sysresearch.com.br/painel) · [Segurança](#segurança) · [Publicar](#publicar)

![Next.js 16](https://img.shields.io/badge/Next.js_16-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React_19-20232A?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind 4](https://img.shields.io/badge/Tailwind_4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white)
![YubiKey](https://img.shields.io/badge/YubiKey-84BD00?style=flat-square&logo=yubico&logoColor=white)
![Traefik](https://img.shields.io/badge/Traefik-24A1C1?style=flat-square&logo=traefikproxy&logoColor=white)

</div>

## Sumário

- [Em números](#em-números)
- [Como funciona em 30 segundos](#como-funciona-em-30-segundos)
- [Funcionalidades](#funcionalidades)
- [Telas e rotas](#telas-e-rotas)
- [Como os dados chegam](#como-os-dados-chegam)
- [Stack](#stack)
- [Estrutura do repositório](#estrutura-do-repositório)
- [Banco de dados](#banco-de-dados)
- [Segurança](#segurança)
- [Configuração e segredos](#configuração-e-segredos)
- [Rodar localmente](#rodar-localmente)
- [Publicar](#publicar)
- [Operação](#operação)
- [Problemas comuns](#problemas-comuns)
- [Perguntas frequentes](#perguntas-frequentes)
- [Backup](#backup)
- [Marca](#marca)
- [Licença](#licença)

## Em números

| O quê | Quanto |
|---|---|
| Versão | 2.0.0 |
| Páginas | 26 |
| Rotas de API e arquivos | 4 |
| Tabelas no banco | 21 |
| Linhas de código | cerca de 5.200 |
| Memória do contêiner | limite de 320 MB |

## Como funciona em 30 segundos

1. Cada conta Stripe entra com a própria chave, de preferência restrita e só de leitura.
2. A cada 6 horas o Trilho lê uma conta por vez e espera quando a Stripe pede calma.
3. O MRR é calculado a partir das assinaturas e somado por moeda.
4. O que precisa de atenção aparece na primeira tela.

```mermaid
flowchart LR
  K[Chave de cada conta] -- a cada 6 h --> S[Leitura, uma conta por vez]
  N[Catálogo lido pelo navegador] --> S
  H[Projetos do disco] --> V[Variáveis cifradas]
  S --> B[(Postgres)]
  V --> B
  B --> M[MRR, receita e saldo]
  M --> P[Painel]
  B --> A[Avisos] --> P
```

## Funcionalidades

### Visão geral

- MRR por moeda e receita de 30 dias comparada com os 30 anteriores
- Assinaturas por situação, saldo disponível e pendente
- Gráfico diário dos últimos 90 dias e filtro por conta em todas as telas
- Avisos: chave revogada, leitura com erro, webhook desligado, assinatura atrasada

### Contas

- Projeto ligado, chave mascarada e origem dela
- Produtos com preços mensais, anuais e avulsos
- Webhooks cadastrados e últimos repasses
- Troca de chave validada na hora contra a própria conta

### Projetos e variáveis

- Pasta, repositório, site e `.env` completo, cifrado
- Variáveis classificadas: Stripe, Supabase, banco, segredo e configuração
- Copiar sem mostrar na tela e exportar o `.env`, com registro na auditoria

## Telas e rotas

| Rota | O que tem |
|---|---|
| `/`, `/produto`, `/seguranca`, `/changelog` | site |
| `/painel` | visão geral e avisos |
| `/painel/contas` | contas e chaves |
| `/painel/produtos`, `/painel/assinaturas`, `/painel/pagamentos` | dados da Stripe |
| `/painel/projetos`, `/painel/variaveis` | projetos e cofre |
| `/painel/sincronizacao` | leituras |
| `/painel/pendencias` | tudo o que precisa de atenção, com filtros |
| `/painel/falhas` | recusas, motivos e quem ainda não pagou |
| `/painel/clientes` | pagamentos e assinaturas por cliente |
| `/painel/saldos`, `/painel/saques` | dinheiro na Stripe e a caminho do banco |
| `/painel/webhooks` | endereços ligados e avisos que faltam |
| `/painel/atividade` | quem fez o quê e as leituras |
| `/painel/relatorios` | downloads em CSV e JSON, sem chaves nem valores |
| `/painel/seguranca`, `/painel/busca` | camadas e busca |

## Como os dados chegam

Cada leitura busca conta, produtos, preços, assinaturas, cobranças de 365 dias, clientes, saldo, repasses e webhooks. Conta sem chave, lida pelo navegador, fica com `source = navegador` até alguém cadastrar uma chave.

Para importar de novo a partir do disco:

```bash
cd scripts/mac
python3 -I scan.py <pastas>        # acha chaves nos .env (gera keys.json)
python3 -I mapacc.py               # pergunta à Stripe de qual conta é cada chave
python3 -I buildseed.py            # monta seed.json com contas, projetos e .env
cat seed.json | ssh root@VPS 'docker exec -i trilho node scripts/importar.mjs /dev/stdin'
rm seed.json keys.json accounts.json   # têm segredos em texto puro
```

## Stack

| Camada | Tecnologia |
|---|---|
| Aplicação | Next.js 16 (App Router, saída standalone), React 19, TypeScript |
| Estilo | Tailwind CSS 4, lucide-react |
| Banco | PostgreSQL, com `pg` e SQL escrito à mão |
| Entrada | sessão própria, scrypt, WebAuthn (`@simplewebauthn`) e TOTP |
| Hospedagem | contêiner Docker numa VPS, com Traefik e certificado Let's Encrypt |

## Estrutura do repositório

```text
trilho/
├── src/app/            páginas, rotas e ações do servidor
├── src/components/     peças do site e do painel
├── src/lib/            banco, cifra, leitura e regras
├── src/lib/seguranca/  camadas de entrada (YubiKey, biometria, autenticador)
├── sql/schema.sql      esquema, aplicado sozinho ao iniciar
├── scripts/            administração e importação
├── deploy/             publicação e rota do Traefik
└── public/brand/       logo e variações
```

## Banco de dados

Banco `trilho` no Postgres do Supabase da VPS, com 21 tabelas. O `sql/schema.sql` pode rodar de novo sem estragar nada.

<details>
<summary>Ver todas as tabelas</summary>

| Tabela | O que guarda |
|---|---|
| `admins` | conta do administrador e hash da senha |
| `sessions` | sessões abertas, com aparelho e validade |
| `login_attempts` | tentativas de entrada, base do bloqueio |
| `audit_log` | quem fez o quê e quando |
| `projects` | projetos do disco, com pasta, site e repositório |
| `stripe_accounts` | contas da Stripe |
| `products` | produtos |
| `prices` | preços |
| `subscriptions` | assinaturas |
| `charges` | cobranças dos últimos 365 dias |
| `balances` | saldo por moeda |
| `payouts` | repasses |
| `webhook_endpoints` | webhooks cadastrados |
| `env_vars` | variáveis de ambiente cifradas |
| `sync_runs` | cada leitura, o que veio e o erro, se houve |
| `stripe_logins` | logins da Stripe |
| `admin_security` | quais camadas estão ligadas |
| `webauthn_keys` | YubiKeys e aparelhos cadastrados |
| `webauthn_challenges` | desafios de uso único |
| `recovery_codes` | códigos de recuperação, só o hash |
| `login_steps` | entrada parada na segunda etapa |

</details>

## Segurança

- Só requisições GET à Stripe
- Chaves e variáveis cifradas com AES-256-GCM; a chave de cifra fica só na VPS
- Prefira chaves restritas de leitura (`rk_live`) no lugar das secretas
- Senha com scrypt; 5 erros por e-mail ou 20 por IP em 15 minutos travam a entrada
- Sessão de 12 horas, revogável; revelar, copiar ou exportar fica na auditoria
- CSP, HSTS e `noindex` no painel. Não existe cadastro público
- Contêiner com sistema de arquivos só leitura e memória limitada

### Camadas de entrada

Em `/painel/seguranca`. Com uma delas ligada, a senha sozinha não abre o painel.

| Camada | Como funciona |
|---|---|
| YubiKey | só chave original da Yubico, sempre com PIN; também entra sem senha |
| Biometria | Touch ID, Face ID ou Windows Hello; também entra sem senha |
| Google Authenticator | código de 6 números que muda a cada 30 segundos |
| Códigos de recuperação | 8 códigos de uso único |

- O código é igual em Trilho, Nimbo, Ápice e Encaixe; só mudam `config.ts` e `tema.ts`. Corrigiu em um, copie para os outros.
- As chaves valem para o endereço de `APP_URL`. Em outro endereço, use o autenticador ou um código.
- Ação sensível pede uma confirmação feita há menos de 10 minutos.

## Configuração e segredos

Ficam só em `/opt/trilho/.env`, na VPS. Nunca no Git.

| Variável | Para que serve |
|---|---|
| `DATABASE_URL` | conexão com o Postgres |
| `CRED_KEY` | chave de 32 bytes da cifra AES-256-GCM |
| `APP_URL` | endereço oficial; a YubiKey e a biometria valem só para ele |
| `SYNC_INTERVAL_HOURS` | intervalo da leitura automática (padrão 6) |

## Rodar localmente

Precisa de Node.js 22 e de um Postgres.

```bash
npm install
export DATABASE_URL=postgres://usuario:senha@localhost:5432/trilho
export CRED_KEY=$(openssl rand -hex 32)
export APP_URL=http://localhost:3010
npm run dev
npm run typecheck      # antes de publicar
```

Depois crie o administrador com `scripts/criar-admin.mjs` (ver [Operação](#operação)).

## Publicar

O disco do projeto é exFAT: compile numa cópia fora dele.

```bash
rsync -a --exclude node_modules --exclude .next --exclude '._*' ./ /tmp/trilho/
cd /tmp/trilho && npm install && ./deploy/deploy.sh
```

O script monta a imagem `linux/amd64`, envia, guarda a anterior como `trilho:anterior` e recria o contêiner. Com internet lenta, `deploy/deploy-leve.sh` envia só o que mudou. A rota HTTPS está em `deploy/zz-trilho.yaml`.

Para voltar: `docker tag trilho:anterior trilho:1` e repetir o `docker run` do script. Publique um painel por vez.

## Operação

- **Administrador novo ou senha esquecida**: `docker exec -e ADMIN_EMAIL=... -e ADMIN_NAME=... -e ADMIN_PASSWORD=... trilho node scripts/criar-admin.mjs`.
- **Perdeu todas as camadas**: `docker exec -e ADMIN_EMAIL=... trilho node scripts/tirar-camadas.mjs`.
- **Saúde**: `https://trilho.sysresearch.com.br/healthz`.

## Problemas comuns

| Sintoma | O que fazer |
|---|---|
| A conta aparece com leitura com erro | A chave foi revogada ou perdeu permissão. Cadastre outra em Contas, aba Configurações. |
| O MRR não bate com a Stripe | O Trilho soma por moeda e conta só assinaturas recorrentes ativas. Confira o filtro de conta. |
| Uma conta não mostra pagamentos | Ela foi lida pelo navegador, que só traz o catálogo. Cadastre uma chave. |
| A YubiKey não é aceita | Só chaves originais da Yubico, no endereço de `APP_URL`, com PIN definido. |
| O autenticador parou de valer | A `CRED_KEY` mudou. Tire as camadas pelo script e cadastre de novo. |

## Perguntas frequentes

**Dá para criar mais contas?** Só pelo script, na VPS. Não há tela de cadastro.

**O painel muda alguma coisa lá fora?** Não. Ele só lê.

**Posso trocar a `CRED_KEY`?** Trocar invalida o autenticador, os códigos de recuperação e tudo o que está cifrado no banco.

## Backup

Guarde o banco `trilho` (`pg_dump`) e o `/opt/trilho/.env`. Sem a `CRED_KEY`, o que está cifrado não abre.

## Marca

Três faixas inclinadas a 15 graus que crescem, as receitas das várias contas somando. Nome em Inter Tight 700. Arquivos em `public/brand/`, gerados por `scripts/mac/logo-build.py`.

| Cor | Hex |
|---|---|
| Índigo | `#533AFD` |
| Índigo médio | `#7A64FF` |
| Lavanda | `#9DA8FF` |
| Azul-noite | `#061B31` |

O nome não usa "Stripe" de propósito: não é um produto da Stripe.

## Documentos legais, SEO e audiência

- Nove documentos em `/legal` (termos, privacidade, cookies, LGPD, licença, tratamento de dados, retenção, SLA e segurança da informação). Os textos ficam em `src/lib/legal.ts`, e os nomes do rodapé em `src/lib/legal-links.ts`. Descrevem só o que o sistema faz: mudou o sistema, mude o texto. Não passaram por advogado.
- Página 404 completa, `/sitemap.xml`, `/robots.txt`, endereço canônico, cartão de compartilhamento e ficha para buscadores. O site público aparece nos buscadores; painel, login e API não.
- Audiência pelo medidor do portal (`https://sistemas.estevamsouza.com.br/m.js`), sem cookie e só nas páginas públicas.

## Licença

Projeto privado de Estevam Souza. Todos os direitos reservados.

## MCP interno

`POST /api/mcp` (JSON-RPC, `src/lib/mcp.ts`) entrega `catalogo`, `ficha` e, só com `MCP_TOKEN_REVELAR`, `revelar`. Quem usa é o portal sistemas.estevamsouza.com.br, pela rede interna da VPS (`http://trilho:3000/api/mcp`). Pelo endereço público a resposta é sempre 401. `mcp.ts` é igual em Trilho, Nimbo e Ápice; mudou em um, copiar para os outros.
