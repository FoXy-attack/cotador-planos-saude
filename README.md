# Cotador de Planos de Saúde · Rhuann Carvalho

Cotador online de planos de saúde (PME, MEI e pessoa física) para **São Paulo capital**, feito para atrair clientes:
o cliente cota sozinho, vê a rede de hospitais, escolhe os planos, tira dúvidas com uma IA (até por voz, em modo "ligação")
e chega para o corretor com tudo resumido.

**Site:** https://cotador-rhuann.netlify.app  ·  **Painel do corretor:** https://cotador-rhuann.netlify.app/painel.html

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
- `ia.js` — conexão com a IA, microfone e voz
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
