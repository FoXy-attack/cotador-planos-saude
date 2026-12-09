# Cotador de Planos de Saúde · Rhuann Carvalho

Cotador online de planos de saúde (PME, MEI e pessoa física) para **São Paulo capital**, feito para atrair clientes:
o cliente cota sozinho, vê a rede de hospitais, escolhe os planos, tira dúvidas com uma IA (até por voz, em modo "ligação")
e chega para o corretor com tudo resumido.

**Site:** https://cotador-rhuann.netlify.app

## Novidades (dez/2026)
- **Assistente que conversa como um corretor, sem custo de API:** cumprimenta, pergunta para quem é o plano, se tem CNPJ/MEI e as idades, faz a cotação sozinho na tela e fala os valores. Quando o cliente cita um hospital, mostra os planos que atendem com preço, tamanho da rede, tipo de quarto e qual indica e por quê. No fim da ligação, pega nome e WhatsApp por voz (o lead chega por e-mail) e oferece o PDF; se o cliente recusa, agradece e desliga.
- **Objeções de venda:** 29 objeções mapeadas ("tá caro", "vou pensar", "já tenho plano", "não confio em corretor"…) com respostas no estilo da Help, terminando sempre com uma pergunta. Se o cliente diz quanto pode pagar, mostra só os planos que cabem.
- **Diferenciais das operadoras:** benefícios e regras tirados das fichas comerciais do Helper (`fichas.js`), além da diferença entre os níveis de plano (Bronze, Prata…) e entre MEI e LTDA.
- **Economia e idade:** compara com o plano atual do cliente (economia por mês e por ano) e avisa do último reajuste por idade aos 59 anos.
- **Celular:** campo de idades com teclado completo no iPhone (aceita espaço, vírgula ou "e"), botão do WhatsApp sem sobrepor nada e data das tabelas nos resultados.
- **Abertura animada:** na primeira visita aparece um mascote com barra de carregamento e o site entra sozinho em cerca de 3 segundos, sem cliques (respeita "reduzir movimento" e pode ser pulada com um toque).
- **Relatório de leads:** cada pedido de proposta fica guardado com a origem (Instagram, Facebook, Google…), funil de status e exportação em CSV.
- **SEO:** `robots.txt`, `sitemap.xml`, link canônico e dados estruturados da empresa (schema.org) para o Google; site cadastrado no Google Search Console.
- **Segurança:** auditoria baseada na skill [seguranca-apps-ia](https://github.com/FoXy-attack/skill-seguranca-apps-ia). A IA e os leads só aceitam chamadas vindas do próprio site, há limite de pedidos por IP e o painel e os leads exigem senha.

## Páginas
| Arquivo | Para quem | O que faz |
|---|---|---|
| `index.html` | Cliente | Cotação por idades, operadoras com logo, rede de hospitais, busca "meu hospital atende?", escolha de até 4 planos e formulário de contato |
| `proposta.html` | Cliente | Proposta com comparativo (inclusive com o plano atual), resumo de cada plano, rede, QR code, PDF e assistente de dúvidas com IA, voz e modo ligação |
| `painel.html` | Corretor | Cotação rápida, comparativo com plano atual, montagem e envio de propostas pelo WhatsApp |
| `leads.html` | Corretor | Relatório de leads: quem pediu proposta, de onde veio (Instagram, Facebook, Google…), funil de status, WhatsApp direto e planilha CSV |

## Arquivos de apoio
- `dados.js` — tabelas de preço por faixa etária e redes hospitalares das operadoras
- `motor.js` — regras de cotação, elegibilidade (vidas mínimas, MEI, idade), comparativo e resumo
- `conhecimento.js` — base de regras da IA (Lei 9.656, Rol, DUT, STF/ADI 7265, carências, RN 566, portabilidade, reajustes…)
- `ia.js` — conexão com a IA, microfone e voz (escolhe a voz mais natural do aparelho)
- `conversa.js` — agente de conversa gratuito: roteiro de atendimento, cotação por voz, hospital, objeções, contato e PDF
- `fichas.js` — benefícios e regras das operadoras tirados das fichas comerciais do Helper (gerado automaticamente)
- `netlify/functions/assistente.js` — função que chama a API do Claude (a chave fica só no Netlify)
- `netlify/functions/leads.mjs` — guarda os leads no Netlify Blobs e entrega a lista só com a senha (apaga sozinho depois de 12 meses)
- `netlify/edge-functions/senha.js` — senha do painel

## Variáveis no Netlify
| Variável | Para quê |
|---|---|
| `ANTHROPIC_API_KEY` | Chave da API do Claude (console.anthropic.com), com limite de gasto |
| `PAINEL_SENHA` / `PAINEL_USUARIO` | Acesso ao painel do corretor e à lista de leads (sem ela, os leads ficam guardados mas a lista não abre) |
| `IA_ORIGENS` | Endereço do site, para só ele usar a IA |

Sem a chave, a proposta funciona com respostas prontas.

## Privacidade (LGPD)
Coleta só idades para cotar; contato só com autorização. Google Analytics recebe apenas eventos, sem dados pessoais. Política de privacidade no rodapé.

## Contato
Rhuann Carvalho · WhatsApp (11) 98609-4177
