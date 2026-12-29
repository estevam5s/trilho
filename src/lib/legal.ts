/** Documentos legais Trilho. Texto simples; [nome](endereço) vira link e `isto` vira código.
 *  Só descreve o que o sistema faz hoje: mudou o sistema, mude aqui. Revise com um advogado antes de vender o serviço. */
export type Secao = { h: string; p?: string[]; l?: string[] };
export type DocLegal = { slug: string; titulo: string; resumo: string; endereco?: string; secoes?: Secao[] };
export const LEGAL_DATA = "29 de dezembro de 2026";
export const LEGAL_ISO = "2026-12-25";
export const LEGAL: DocLegal[] = [
  {
    slug: "termos",
    titulo: "Termos de Uso",
    resumo: "O que você pode e não pode fazer, e o que esperar do sistema.",
    secoes: [
      {
        h: "1. O que é",
        p: [
          "O Trilho é um painel de uso interno que reúne, só para leitura, as contas da Stripe de um portfólio de sistemas: produtos, preços, assinaturas, cobranças, saldos, saques e webhooks.",
          "O Trilho é independente. Não é um produto da Stripe nem tem ligação com ela. Stripe é marca registrada da Stripe, Inc."
        ]
      },
      {
        h: "2. Quem pode usar",
        p: [
          "As páginas públicas são abertas a todos. O painel não tem cadastro: só entra quem recebeu uma conta do responsável.",
          "Quem tem acesso responde pela própria senha ou código e avisa se desconfiar de uso por outra pessoa."
        ]
      },
      {
        h: "3. O que não pode",
        p: [
          "Tentar entrar sem autorização, testar senhas, derrubar o serviço ou procurar falhas sem combinar antes. Se achou uma falha, avise pelo formulário de contato.",
          "Copiar telas, textos ou marca para se passar pelo sistema."
        ]
      },
      {
        h: "4. Limites",
        p: [
          "O Trilho só consulta: ele não cobra, não reembolsa e não muda preço. Os números servem para acompanhamento e não substituem o extrato da Stripe nem a contabilidade.",
          "O sistema é oferecido como está. O responsável responde por danos causados por dolo ou culpa e nos casos em que a lei não permite afastar a responsabilidade, inclusive o Código de Defesa do Consumidor quando ele se aplicar."
        ]
      },
      {
        h: "5. Preço",
        p: [
          "Não há plano, assinatura nem cobrança."
        ]
      },
      {
        h: "6. Mudanças, lei e foro",
        p: [
          "Se estes termos mudarem, a data no topo da página muda junto.",
          "Vale a lei brasileira. O foro é o da comarca de Florianópolis, Santa Catarina, sem tirar do consumidor o direito de usar o foro da própria cidade."
        ]
      }
    ]
  },
  {
    slug: "privacidade",
    titulo: "Política de Privacidade",
    resumo: "Quais dados são tratados, para quê e com quem.",
    secoes: [
      {
        h: "1. Quem é responsável",
        p: [
          "O responsável pelo Trilho é Estevam Souza, desenvolvedor, pessoa física, no Brasil. Fale por aqui: [formulário de contato](https://www.estevamsouza.com.br/contact)."
        ]
      },
      {
        h: "2. Dados de quem visita o site",
        p: [
          "Medição de audiência própria, sem cookie: página vista, cliques contados, tempo de tela, site de origem, tipo de aparelho e país, estado e cidade aproximados. O endereço IP é usado só na hora para achar a região e não é guardado; o código que evita contar a mesma pessoa duas vezes muda todo dia. O que você digita não é lido, e o sinal de privacidade do navegador (Global Privacy Control) desliga a medição.",
          "O servidor também registra IP, horário e endereço pedido, para segurança e para resolver defeitos.",
          "Conversa do chat: o que você escrever, os arquivos que mandar e o e-mail, se você deixar. Serve para responder e retomar o assunto, e fica no servidor de atendimento do responsável (Chatwoot, na Contabo). Não mande senha nem documento.",
          "Base legal: legítimo interesse (LGPD, art. 7º, IX)."
        ]
      },
      {
        h: "3. Dados do painel",
        l: [
          "Conta do administrador: nome, e-mail e senha (só o resumo). Serve para entrar no painel. Base legal: execução do uso contratado e legítimo interesse.",
          "Sessões e tentativas de login: IP, navegador, e-mail digitado, data e hora. Serve para barrar invasão e cumprir o Marco Civil da Internet (Lei 12.965/2014, art. 15).",
          "Auditoria: o que foi feito, quando e de qual IP. Serve para investigar uso indevido.",
          "Dados lidos da Stripe: e-mail do cliente, valor, situação do pagamento, bandeira e os quatro últimos números do cartão. O número completo e o código de segurança nunca chegam ao Trilho. Servem para acompanhar a receita dos sistemas do próprio portfólio."
        ]
      },
      {
        h: "4. Com quem os dados passam",
        l: [
          "Contabo, empresa alemã: servidor onde o sistema roda, fora do Brasil (Europa).",
          "Stripe, Estados Unidos e Irlanda: origem dos dados de cobrança lidos pela API."
        ],
        p: [
          "Nada é vendido nem usado para anúncio. Pode haver entrega por ordem judicial."
        ]
      },
      {
        h: "5. Fora do Brasil",
        p: [
          "Parte desses fornecedores fica fora do Brasil, e a transferência segue os contratos de tratamento de dados que cada um oferece (LGPD, arts. 33 a 36)."
        ]
      },
      {
        h: "6. Por quanto tempo",
        p: [
          "Os prazos estão na [Política de Retenção e Descarte](/legal/retencao)."
        ]
      },
      {
        h: "7. Seus direitos",
        p: [
          "Você pode pedir confirmação, acesso, correção, cópia ou eliminação dos seus dados, e se opor ao tratamento, pelo [formulário de contato](https://www.estevamsouza.com.br/contact). A resposta sai em até 15 dias. Se não ficar satisfeito, procure a [ANPD](https://www.gov.br/anpd)."
        ]
      }
    ]
  },
  {
    slug: "cookies",
    titulo: "Política de Cookies",
    resumo: "O que fica guardado no seu navegador.",
    secoes: [
      {
        h: "1. Visitando o site",
        p: [
          "As páginas públicas não gravam cookie. Por isso não há aviso pedindo permissão.",
          "Se você mandar mensagem no chat, o navegador guarda o código da conversa, para você continuar de onde parou. Sem mensagem, nada é guardado pelo chat.",
          "Medição de audiência própria, sem cookie: página vista, cliques contados, tempo de tela, site de origem, tipo de aparelho e país, estado e cidade aproximados. O endereço IP é usado só na hora para achar a região e não é guardado; o código que evita contar a mesma pessoa duas vezes muda todo dia. O que você digita não é lido, e o sinal de privacidade do navegador (Global Privacy Control) desliga a medição."
        ]
      },
      {
        h: "2. Entrando no painel",
        l: [
          "`trilho_sessao`: mantém o administrador conectado por 12 horas.",
          "`trilho_sessao_etapa`: guarda a segunda etapa do login por 10 minutos."
        ],
        p: [
          "São cookies necessários: sem eles não dá para ficar conectado. Nenhum é de publicidade nem de outra empresa."
        ]
      },
      {
        h: "3. Como apagar",
        p: [
          "Limpe os dados do site nas configurações do navegador. Quem estiver conectado precisará entrar de novo."
        ]
      }
    ]
  },
  {
    slug: "lgpd",
    titulo: "LGPD: como cumprimos",
    resumo: "Como a Lei Geral de Proteção de Dados é seguida na prática.",
    secoes: [
      {
        h: "1. Papéis",
        p: [
          "O responsável pelo Trilho é Estevam Souza, desenvolvedor, pessoa física, no Brasil. Fale por aqui: [formulário de contato](https://www.estevamsouza.com.br/contact).",
          "Para os dados de acesso e de visita, ele é o controlador. Para o que vem das contas ligadas, o sistema só lê o que já existe lá."
        ]
      },
      {
        h: "2. Princípios na prática",
        l: [
          "Necessidade: do cartão só chegam a bandeira e os quatro últimos números.",
          "Transparência: estas páginas dizem o que é tratado e onde fica.",
          "Segurança: medidas descritas na [Política de Segurança da Informação](/legal/seguranca-informacao).",
          "Prevenção: a medição de audiência foi feita sem cookie e sem guardar IP."
        ]
      },
      {
        h: "3. Bases legais usadas",
        l: [
          "Legítimo interesse: segurança, auditoria e medição de audiência.",
          "Obrigação legal: guarda dos registros de acesso (Marco Civil da Internet).",
          "Execução do uso: manter conectado quem tem acesso."
        ]
      },
      {
        h: "4. Fornecedores que tratam dados",
        l: [
          "Contabo, empresa alemã: servidor onde o sistema roda, fora do Brasil (Europa).",
          "Stripe, Estados Unidos e Irlanda: origem dos dados de cobrança lidos pela API."
        ]
      },
      {
        h: "5. Encarregado e pedidos",
        p: [
          "Estevam Souza recebe os pedidos sobre dados pessoais pelo [formulário de contato](https://www.estevamsouza.com.br/contact). Diga qual sistema e qual pedido; não mande senha nem documento na primeira mensagem.",
          "A resposta sai em até 15 dias."
        ]
      },
      {
        h: "6. Incidente",
        p: [
          "Se um incidente puder causar risco ou dano relevante, a ANPD e as pessoas afetadas são avisadas em até 3 dias úteis, como pede a Resolução CD/ANPD nº 15/2024."
        ]
      }
    ]
  },
  {
    slug: "licenca",
    titulo: "Licença de Uso do Software",
    resumo: "O que a licença permite.",
    secoes: [
      {
        h: "1. De quem é",
        p: [
          "O código, a marca e as telas do Trilho são de Estevam Souza, com todos os direitos reservados (Leis 9.609/1998 e 9.610/1998). O repositório é próprio e não tem licença de código aberto."
        ]
      },
      {
        h: "2. O que quem tem acesso pode fazer",
        p: [
          "Usar o sistema para a finalidade dele, enquanto o acesso estiver liberado. A licença é pessoal, sem exclusividade e não pode ser repassada."
        ]
      },
      {
        h: "3. O que não pode",
        p: [
          "Copiar, vender, alugar, publicar o código ou criar um produto derivado sem autorização por escrito. A engenharia reversa só é permitida nos casos previstos em lei."
        ]
      },
      {
        h: "4. Partes de terceiros",
        p: [
          "Bibliotecas de código aberto usadas no sistema continuam com as licenças delas.",
          "O Trilho é independente. Não é um produto da Stripe nem tem ligação com ela. Stripe é marca registrada da Stripe, Inc."
        ]
      },
      {
        h: "5. Fim da licença",
        p: [
          "O acesso termina quando o responsável o retira ou quando estas regras são descumpridas."
        ]
      }
    ]
  },
  {
    slug: "dados",
    titulo: "Acordo de Tratamento de Dados",
    resumo: "Regras para quando o sistema tratar dados em nome de outra pessoa ou empresa.",
    secoes: [
      {
        h: "1. Quando vale",
        p: [
          "Hoje o Trilho só trata dados das contas do próprio responsável. Este acordo passa a valer se um cliente pedir que uma conta dele seja ligada ao painel."
        ]
      },
      {
        h: "2. Papéis",
        p: [
          "O cliente é o controlador: decide quais dados entram e por quê. Estevam Souza é o operador: trata os dados só para prestar o serviço e seguindo as instruções do cliente (LGPD, art. 39)."
        ]
      },
      {
        h: "3. Obrigações do operador",
        l: [
          "Usar os dados só para a finalidade combinada.",
          "Manter sigilo e dar acesso só a quem precisa.",
          "Aplicar as medidas da [Política de Segurança da Informação](/legal/seguranca-informacao).",
          "Avisar o cliente em até 48 horas depois de confirmar um incidente com os dados dele.",
          "Ajudar o cliente a responder pedidos de titulares e da ANPD."
        ]
      },
      {
        h: "4. Suboperadores",
        l: [
          "Contabo, empresa alemã: servidor onde o sistema roda, fora do Brasil (Europa).",
          "Stripe, Estados Unidos e Irlanda: origem dos dados de cobrança lidos pela API."
        ],
        p: [
          "Um fornecedor novo é informado nesta página antes de começar a tratar dados do cliente."
        ]
      },
      {
        h: "5. Obrigações do cliente",
        p: [
          "Ter base legal para os dados, informar as pessoas e não enviar dado sensível que o serviço não peça."
        ]
      },
      {
        h: "6. Fim do serviço",
        p: [
          "Os dados do cliente são devolvidos ou apagados em até 30 dias, salvo o que a lei mandar guardar."
        ]
      }
    ]
  },
  {
    slug: "retencao",
    titulo: "Política de Retenção e Descarte de Dados",
    resumo: "Por quanto tempo cada dado fica e como é apagado.",
    secoes: [
      {
        h: "1. Prazos",
        l: [
          "Mensagens do chat: até serem apagadas pelo responsável ou a pedido.",
          "Cobranças, assinaturas e e-mails lidos da Stripe: enquanto a conta estiver cadastrada. Tirar a conta do painel apaga o que foi lido dela. A guarda fiscal do pagamento é da Stripe e do sistema que vendeu, não do Trilho."
        ]
      },
      {
        h: "2. Como é apagado",
        p: [
          "O que tem prazo automático some sozinho. O resto é apagado do banco pelo responsável, por limpeza manual ou a pedido do titular."
        ]
      },
      {
        h: "3. Cópias de segurança",
        p: [
          "Um dado apagado pode continuar em uma cópia de segurança até ela ser substituída. Se a cópia for restaurada, a exclusão é refeita."
        ]
      },
      {
        h: "4. Quando não apagamos na hora",
        p: [
          "Quando a lei manda guardar (registros de acesso, por 6 meses) ou quando o dado é prova em uma disputa."
        ]
      },
      {
        h: "5. Como pedir",
        p: [
          "Pelo [formulário de contato](https://www.estevamsouza.com.br/contact), com resposta em até 15 dias."
        ]
      }
    ]
  },
  {
    slug: "sla",
    titulo: "Acordo de Nível de Serviço (SLA)",
    resumo: "O que esperar de disponibilidade e atendimento.",
    secoes: [
      {
        h: "1. O que este acordo cobre",
        p: [
          "O site e o painel do Trilho. Como é uma ferramenta interna e gratuita, não existe porcentagem de disponibilidade prometida nem crédito por parada."
        ]
      },
      {
        h: "2. Objetivo",
        p: [
          "Manter no ar o dia todo e corrigir parada assim que ela for vista. É um objetivo, não uma garantia."
        ]
      },
      {
        h: "3. Atendimento",
        l: [
          "Falha de segurança ou suspeita de vazamento: tratada antes de tudo.",
          "Sistema fora do ar: correção no mesmo dia, sempre que possível.",
          "Defeito que não impede o uso e sugestão: sem prazo fixo."
        ],
        p: [
          "Canal: [formulário de contato](https://www.estevamsouza.com.br/contact)."
        ]
      },
      {
        h: "4. Manutenção",
        p: [
          "Uma atualização pode deixar o sistema fora do ar por alguns segundos, sem aviso."
        ]
      },
      {
        h: "5. Fora deste acordo",
        p: [
          "Internet de quem acessa e parada de fornecedores: Contabo, Stripe."
        ]
      },
      {
        h: "6. Prazos contratados",
        p: [
          "Quem precisar de prazo garantido precisa de um contrato próprio, por escrito."
        ]
      }
    ]
  },
  {
    slug: "seguranca-informacao",
    titulo: "Política de Segurança da Informação",
    resumo: "Como o sistema e os dados são protegidos.",
    secoes: [
      {
        h: "1. Objetivo",
        p: [
          "Proteger a confidencialidade, a integridade e a disponibilidade das informações, com medidas proporcionais ao risco de cada dado."
        ]
      },
      {
        h: "2. Medidas em vigor",
        l: [
          "Senha guardada só como resumo (scrypt), nunca em texto. Bloqueio depois de 5 erros por e-mail ou 20 por IP em 15 minutos.",
          "Segunda etapa com chave de segurança, biometria, aplicativo autenticador ou código de recuperação, quando o administrador liga.",
          "Sessão de 12 horas em cookie que o JavaScript não lê, com lista de sessões abertas e encerramento à distância.",
          "HTTPS em todos os endereços, HSTS e política de conteúdo (CSP) que recusa origens desconhecidas e impede abrir o painel em moldura.",
          "Registro de auditoria com ação, alvo, data e IP. Banco sem porta aberta para a internet.",
          "Chaves da Stripe e variáveis cifradas com AES-256-GCM; a chave que abre fica só no servidor, fora do banco."
        ]
      },
      {
        h: "3. Acesso",
        p: [
          "Cada pessoa tem só o acesso de que precisa. Entrada no servidor apenas por chave, sem senha.",
          "Senhas e chaves não ficam no código nem no navegador."
        ]
      },
      {
        h: "4. Mudanças no sistema",
        p: [
          "O código fica em repositório com histórico. A versão anterior é mantida para voltar atrás se uma atualização falhar."
        ]
      },
      {
        h: "5. Incidentes",
        l: [
          "Conter: tirar o acesso e trocar as chaves afetadas.",
          "Investigar pelos registros disponíveis.",
          "Corrigir e registrar a causa.",
          "Avisar a ANPD e as pessoas afetadas quando houver risco ou dano relevante."
        ]
      },
      {
        h: "6. Achou uma falha?",
        p: [
          "Avise pelo [formulário de contato](https://www.estevamsouza.com.br/contact), sem publicar antes. Não acesse dados de outras pessoas nem derrube o serviço para provar."
        ]
      },
      {
        h: "7. Revisão",
        p: [
          "Esta política é revista uma vez por ano e depois de qualquer incidente relevante."
        ]
      }
    ]
  }
];
export const enderecoLegal = (d: DocLegal) => d.endereco ?? `/legal/${d.slug}`;
export const docLegal = (slug: string) => LEGAL.find((d) => d.slug === slug && d.secoes);
