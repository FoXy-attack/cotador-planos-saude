/* regras.js — regras comerciais de cada operadora, tiradas dos manuais da Biblioteca do Help OS (Bitrix).
   Fontes: Alice — Manual do Corretor (ago/2026); Amil — Manual de Vendas PME (nov/2026);
   Bradesco — Manual do Corretor SPG (nov/2026); SulAmérica — Apoio às Vendas PME 3 a 29 vidas (nov/2026);
   Hapvida e MedSênior — cursos da Trilha Corretor Saúde no Help OS Aprender (nov/2026);
   Porto, São Cristóvão, Trasmontano, Prevent Sênior e São Miguel — fichas comerciais do Helper (catálogo de 02/12/2026);
   complementos de reembolso, documentos, dentista, implantação e cancelamento — fichas do Helper (03/12/2026).
   Ao chegar um manual novo, atualize o tema aqui. Chaves = nome da operadora como aparece no cotador. */
(function (root) {
  var REGRAS = {
    'Alice': {
      fonte: 'Manual do Corretor Alice (ago/2026)',
      vidas: 'Aceita empresa a partir de 1 vida (com 1 vida, só nos planos com coparticipação). De 2 a 29 vidas a adesão pode ser livre, com ou sem coparticipação; a adesão compulsória exige no mínimo 3 vidas, com 100% dos sócios e 100% dos funcionários CLT. Titulares aceitos: CLT, PJ, estatutários, temporários, estagiários e menores aprendizes. A empresa precisa ter pelo menos metade das pessoas morando na Grande São Paulo e região atendida.',
      dependentes: 'Diretos: filhos, cônjuge ou companheiro(a) e enteados, até 69 anos. Indiretos: pai, mãe, padrasto, madrasta e irmãos até 69 anos; netos, sobrinhos (de sangue) e genro ou nora até 45 anos — genro ou nora só se o cônjuge também estiver no plano. O dependente pode ter um plano diferente do titular, melhor ou mais simples.',
      carencia: 'Carências padrão da Alice: pronto-socorro e internação por acidente 24 horas; consultas e exames simples sem carência; terapias e exames especiais 60 dias; internação de urgência que não seja acidente 90 dias; internação planejada e procedimentos de alta complexidade 180 dias; parto 300 dias. Empresas de 6 a 29 vidas (e de 3 a 5 vidas com adesão compulsória) têm redução total: tudo zerado, menos parto e cobertura parcial de doença preexistente (até 24 meses). Quem vem de outro plano pode ter redução parcial ou total, conforme o tempo no plano anterior (mínimo de 6 meses, com no máximo 60 dias entre um plano e outro).',
      copart: 'Os planos Alice podem ser com ou sem coparticipação. Na coparticipação total: consulta com valor fixo de R$ 45 (Equilíbrio), R$ 70 (Conforto), R$ 75 (Super Conforto) ou R$ 100 (Exclusivo); internação com valor fixo de R$ 210 a R$ 440; terapias, exames, procedimentos e pronto-socorro com 30% do valor e teto por item (terapia de R$ 35 a R$ 60, exame simples de R$ 10 a R$ 30, pronto-socorro de R$ 60 a R$ 110). Não há teto mensal. O atendimento pelo Alice Agora (app) e as consultas com o médico de família são ilimitados e sem coparticipação.',
      reembolso: 'Os planos Alice vendidos pelo cotador não têm reembolso: o atendimento é feito na rede credenciada e pelo time de saúde da Alice.',
      cancelamento: 'Permanência mínima de 12 meses. Se a empresa cancelar antes, paga multa de 25% do valor das mensalidades que faltam.',
      abrangencia: 'Cobertura nacional, ambulatorial e hospitalar com obstetrícia (inclui parto), em apartamento ou enfermaria conforme o plano.',
      documentos: 'Vínculo: funcionários CLT com extrato do FGTS ou carteira de trabalho; sócios com contrato social; PJ com as 3 últimas notas emitidas. Parentesco: certidão de casamento (cônjuge), certidão de nascimento ou RG (filhos) e documentos que provem o parentesco dos dependentes indiretos. Assina o contrato o sócio administrador, representante legal ou procurador. Para reduzir carência: carta de permanência, ou carteirinha e os três últimos pagamentos.',
      odonto: 'A Alice não inclui dentista nos planos do cotador; o Rhuann cota um odontológico à parte.',
      implantacao: 'A data de início do plano é definida na proposta. A cobertura só começa depois que a operadora aprova a proposta e o contrato é implantado; daí contam as carências.'
    },
    'Amil': {
      fonte: 'Manual de Vendas Amil PME (nov/2026)',
      vidas: 'Plano PME de 2 a 29 vidas, com pelo menos 1 titular. Aceita MEI, ME, EPP, LTDA e outras com CNPJ ativo. MEI e empresário individual precisam de pelo menos 180 dias de CNPJ aberto, e o dono do MEI tem que entrar no plano; LTDA precisa de pelo menos 60 dias de CNPJ. Não aceita empresas públicas, Sistema S, segurança armada nem empresas de motoboy e entregas. Titulares: funcionários registrados no e-Social (inclusive estagiários e aprendizes), diretores e sócios que constam no contrato social.',
      dependentes: 'Cônjuge ou companheiro(a); filhos, enteados, adotados e tutelados até 69 anos na contratação (depois que o plano começa, novos filhos só até 24 anos); filhos inválidos sem limite de idade. A Amil não aceita pais, avós, sogros, irmãos ou netos como dependentes no PME. Na contratação entram cônjuge ou companheiro(a) e filhos até 69 anos; filhos inválidos sem limite de idade. Depois que o plano começa, só dá para incluir filhos solteiros até 24 anos.',
      carencia: 'Sem plano anterior (PRC 607): urgência 24 horas, consultas e exames simples 1 dia, exames especiais e ultrassom 90 dias, tomografia, ressonância, internações e cirurgias 180 dias, terapias 180 dias, parto 300 dias. Quem vem de outra operadora tem prazos menores: com mais de 6 meses numa operadora do mesmo porte (congênere), quase tudo fica sem carência, exceto quimioterapia, radioterapia e diálise (90 dias), terapias (180 dias) e parto (300 dias). O intervalo entre o plano antigo e a Amil não pode passar de 60 dias, e a redução vale até 69 anos. Com 30 vidas ou mais, não há carência.',
      copart: 'Os planos Amil do cotador (Bronze, Prata, Ouro e Platinum) têm coparticipação parcial: você paga só nas terapias (fisioterapia, fonoaudiologia, nutrição, psicoterapia e terapia ocupacional), 40% do valor da sessão com teto de R$ 60 (Bronze, Prata e Ouro) ou R$ 70 (Platinum). Consultas, exames e internação não têm coparticipação nesses planos. Quimioterapia, radioterapia e diálise nunca têm coparticipação. Internação psiquiátrica passa a ter 50% de coparticipação a partir do 31º dia.',
      reembolso: 'Ouro, Ouro II e Platinum têm reembolso de consultas e honorários médicos, pela tabela da Amil. Bronze e Prata não têm reembolso.',
      cancelamento: 'O contrato é de 12 meses e renova sozinho por tempo indeterminado se ninguém pedir o cancelamento por escrito. Regras de multa ficam no contrato; o Rhuann te mostra antes de assinar.',
      implantacao: 'Da digitação da proposta até o início do plano leva de 8 dias úteis (sem pendências) a até 90 dias. O plano começa a valer com o pagamento do primeiro boleto, e a segunda mensalidade vence 30 dias depois. Pendências precisam ser resolvidas em até 48 horas.',
      abrangencia: 'Bronze SP e Bronze SP Mais atendem a região de São Paulo; Prata, Ouro e Platinum têm abrangência nacional, conforme o plano.',
      documentos: 'Contrato social e cartão CNPJ (para MEI, também o registro na Junta Comercial); funcionários no e-Social; documentos de parentesco dos dependentes. Para reduzir carência: carta de permanência do plano anterior, carteirinha e os 3 últimos boletos pagos (se vier de plano individual ou por adesão).',
      odonto: 'Na campanha atual, o Amil Dental pode ser incluído junto com o plano de saúde para todas as pessoas, sem custo nos primeiros 12 meses; depois sai cerca de R$ 14,50 por pessoa (com reajuste). Campanha por tempo limitado: o Rhuann confirma na proposta.'
    },
    'Hapvida': {
      fonte: 'Curso Hapvida da Trilha Corretor Saúde (Help OS, nov/2026)',
      vidas: 'Empresa a partir de 1 vida (Super Simples, só o sócio do CNPJ); de 2 a 15 e de 16 a 29 vidas com redução de carência; a partir de 30 vidas (PME) sem carência. MEI, ME e EPP precisam de pelo menos 180 dias de CNPJ; LTDA, S.A., EIRELI e CAEPF podem contratar logo após a abertura. Não há restrição de atividade: motoboy, entregas, segurança e transporte podem contratar. Prestadores PJ entram se a proposta for 100% PJ com no mínimo 2 vidas. A Hapvida só pode ser vendida para quem mora a até 40 km de uma filial (São Paulo e Grande SP, ABC, Mogi das Cruzes, Campinas, Jundiaí, Sorocaba, Santos, Americana, Rio de Janeiro); vale o endereço de casa de cada pessoa, não o da empresa. O preço muda conforme a filial.',
      dependentes: 'O titular pode incluir dependentes (cônjuge e filhos) e também agregados (outros parentes), mas os agregados só entram na contratação inicial; depois não podem mais ser incluídos. Os dependentes ficam no mesmo plano do titular. Casal sem casamento civil precisa da declaração de convívio marital (filho em comum não basta). No plano individual com desconto familiar de 7%, só entram cônjuge e filhos.',
      carencia: 'Quem já é cliente Hapvida aproveita toda a carência já cumprida, sem limite de idade (não vale de plano individual para individual). Quem vem de outra operadora da lista de congêneres (Alice, Amil, Bradesco, Care Plus, Golden Cross, Omint, Porto, Prevent Senior, SulAmérica, Unimed e outras) tem a carência reduzida pela metade — por exemplo, 60 dias viram 30 e 180 viram 90 —, até 69 anos, com no máximo 30 dias entre o fim do plano antigo e a entrada na Hapvida e sem dívida; conta só o último plano. Parto, doença preexistente e terapias não têm redução. Empresas com 30 vidas ou mais não têm carência. No plano individual ou familiar, quem vem de outro plano pode ter redução (após análise e com os pagamentos em dia): mais de 1 ano de plano anterior aproveita 100% dos dias já cumpridos; de 6 meses a 1 ano, 50%; de 30 dias a 6 meses, 30 dias a menos. Parto, terapias e doença preexistente não entram na redução.',
      copart: 'Coparticipação de 30% do valor do procedimento, com um limite máximo por item; internação tem valor fixo por evento (por exemplo, R$ 180 no Smart Flex, seja 1 ou 20 dias), e internação na rede própria não tem coparticipação. Coparticipação parcial cobra só terapias; total cobra todos os procedimentos. No plano individual: consulta 30% até R$ 20, consulta de urgência até R$ 55, exames simples até R$ 15, exames complexos até R$ 55, terapias comuns R$ 42 fixo e terapias especiais (ex.: autismo) R$ 79 fixo.',
      reembolso: 'A linha Smart (Hapvida) não tem reembolso: o atendimento é na rede própria e credenciada, e a operadora direciona onde fazer procedimentos. Do Advance (planos 600 e 700) em diante há livre escolha e reembolso (no reembolso parcial, só consultas).',
      abrangencia: 'Urgência e emergência na rede própria em todo o país. Fora da região contratada, só urgência e emergência; consultas e exames, só na região do plano (o Smart Prime é nacional). Atenção: a Hapvida não tem rede própria em todas as cidades.',
      implantacao: 'Na empresa, a primeira mensalidade vence 3 dias depois do início do plano e há taxa de implantação de R$ 25 por proposta, cobrada junto. Dá para escolher o início para 5, 10, 15, 30, 60 ou 80 dias depois do protocolo. No plano individual não tem taxa, o plano começa com o pagamento (cartão ativa na hora) e a proposta vale 25 dias. A cobertura começa depois da aprovação e da implantação do contrato, não só com a assinatura.',
      documentos: 'Cartão CNPJ e contrato social (ou certificado MEI); documento com foto do responsável; vínculo de cada pessoa (carteira de trabalho, e-Social ou FGTS; para PJ, contrato de prestação de serviço); documento com foto de todos e comprovante de parentesco dos dependentes. Cada titular precisa ter endereço, celular e e-mail próprios. No plano individual, só documento com CPF e comprovante de endereço.',
      odonto: 'Os planos Hapvida já vêm com o Odonto Premium Nacional incluso, grátis enquanto durar o contrato, sem franquia: limpeza, extração, restauração, canal, prótese e outros itens do Rol (estética, como clareamento, não). Carências do odonto: urgência 24 horas, consultas e prevenção 60 dias, exames 90 dias, canal, prótese e cirurgia 180 dias.',
      cancelamento: 'Regra geral (ANS): no plano empresarial, o contrato tem vigência mínima de 12 meses e, depois disso, pode ser cancelado com aviso de 60 dias; cancelar antes dos 12 meses pode gerar multa prevista no contrato. No plano individual ou familiar, você pode cancelar quando quiser, sem multa, pedindo à operadora. A operadora não pode cancelar o individual, só por fraude ou por falta de pagamento (duas mensalidades em atraso em 12 meses, com aviso).'
    },
    'MedSênior': {
      fonte: 'Curso MedSênior da Trilha Corretor Saúde (Help OS, nov/2026)',
      vidas: 'Plano exclusivo para quem tem 44 anos ou mais, sem limite máximo de idade, vendido como individual e para empresas. Na empresa (Corporate, de 1 a 29 vidas) a adesão é livre, mas todos precisam ter vínculo com a empresa; MEI e empresário individual precisam de 6 meses de CNPJ, e LTDA, EIRELI e S/A podem contratar logo após a abertura. O Corporate sai mais barato que o individual.',
      dependentes: 'Além de cônjuge e pais, aceita sogros, tios, avós, bisavós, padrasto, madrasta e cunhados (todos a partir de 44 anos). O grupo familiar inteiro fica no mesmo produto.',
      carencia: 'Para ter carência zero, quem vem de outro plano envia carta de permanência, carteirinha e o último boleto do plano anterior. Na empresa, quem vem de outro plano (mais de 6 meses, cancelado há até 30 dias) tem redução para 24 horas em tudo, menos doença preexistente. Sem plano anterior, consultas e exames simples ficam em 24 horas.',
      copart: 'A MedSênior não tem coparticipação: você paga só a mensalidade.',
      abrangencia: 'Em São Paulo há 4 opções: SP1 (enfermaria) e SP2 (apartamento), com rede ampla em SP e região; Black (apartamento), com hospitais exclusivos e atendimento em 8 estados; e Infinite (apartamento), com a rede Black mais Oswaldo Cruz, Nove de Julho e Samaritano e seguro viagem nacional. Todos têm coleta domiciliar, pronto-socorro virtual 24h e desconto nas farmácias Drogasil, Raia, Pacheco e Drogaria São Paulo.',
      implantacao: 'No individual, o plano começa quando o primeiro boleto é pago e o vencimento cai no dia 5, 10, 15, 20 ou 25; o cliente recebe os próximos 11 boletos e a carteirinha. Na empresa, vencimento dia 10, 20 ou 30, com início após o pagamento do primeiro boleto. A troca de plano só acontece no aniversário do contrato. No plano individual, o contrato começa a valer depois da confirmação do pagamento do primeiro boleto.',
      documentos: 'Comprovante de endereço, RG e CPF, selfie e cartão do SUS. Para carência zero: carta de permanência, carteirinha e último boleto do plano anterior. Na empresa: documento com foto e assinatura e comprovante de residência de todos; contrato social completo dos sócios; FGTS dos funcionários (ou carteira de trabalho para admitidos há menos de 30 dias); prestador PJ com contrato social e cartão CNPJ. MEI precisa de 6 meses de CNPJ.',
      reembolso: 'A MedSênior não tem reembolso de consultas: o atendimento é feito na rede própria e credenciada. Os limites de reembolso que aparecem no material são do seguro viagem.',
      odonto: 'O dentista não vem incluso no plano da MedSênior.',
      cancelamento: 'Regra geral (ANS): no plano empresarial, o contrato tem vigência mínima de 12 meses e, depois disso, pode ser cancelado com aviso de 60 dias; cancelar antes dos 12 meses pode gerar multa prevista no contrato. No plano individual ou familiar, você pode cancelar quando quiser, sem multa, pedindo à operadora. A operadora não pode cancelar o individual, só por fraude ou por falta de pagamento (duas mensalidades em atraso em 12 meses, com aviso).'
    },
    'Porto Saúde': {
      fonte: 'Ficha comercial Porto Seguro PME SP no Helper (catálogo de 02/12/2026)',
      vidas: 'Plano empresarial de 3 a 99 vidas, a partir de 1 titular. A empresa precisa ter pelo menos 3 meses de aberta (em alguns portes, 1 ano). Adesão mínima de 80% dos funcionários do FGTS, do plano anterior ou do contrato social, ou 100% no caso de empresário individual. Entram funcionários CLT e sócios, demitidos e aposentados; estagiários em contratos a partir de 10 vidas; prestadores PJ mediante análise. Vendido em São Paulo capital e Grande SP, Vale do Paraíba, interior e Mogi das Cruzes.',
      dependentes: 'Cônjuge ou companheiro(a), filhos e enteados. Como agregados, mediante análise e documentos: pai, mãe, padrasto, madrasta, sogro(a), irmãos, sobrinhos de sangue, netos e genro ou nora.',
      carencia: 'Sem plano anterior, de 3 a 9 vidas: urgência 24 horas; consultas, exames simples e pequenas cirurgias 15 dias; terapias simples e fisioterapia 90 dias; terapias especiais (quimio, radio, diálise, autismo) 180 dias; internações e exames especiais 180 dias; parto 300 dias; doença preexistente 24 meses. Quem vem de outra operadora (Alice, Amil, Bradesco, Hapvida, SulAmérica, Unimed, MedSênior e muitas outras) com o plano ativo ou cancelado há até 60 dias tem redução: com 3 a 12 meses de plano, consultas em 24 horas e internações e exames especiais em 60 dias; com mais de 12 meses, a maior parte fica sem carência (parto, terapias especiais e doença preexistente continuam). Grupos a partir de 30 vidas têm isenção de carência.',
      copart: 'A Porto tem planos com e sem coparticipação; os valores ficam na tabela da proposta.',
      reembolso: 'A linha tradicional da Porto tem reembolso de consulta (no Bronze, por exemplo, cerca de R$ 95 por consulta), conforme o guia do plano.',
      abrangencia: 'Benefícios: telemedicina 24 horas, pediatra 24 horas por vídeo para crianças até 14 anos, "Seu Clínico na Hora" em São Paulo, descontos em farmácias e programas de saúde.',
      implantacao: 'Cotação e proposta 100% digitais, com assinatura eletrônica e declaração de saúde online. A análise leva até 5 dias úteis depois das assinaturas, com a documentação completa.',
      documentos: 'Razão social, CNPJ, ramo de atividade e endereço da empresa; vínculo dos titulares (FGTS ou contrato social). Para reduzir carência: carta de permanência e carteirinha (e os 3 últimos boletos pagos, se vier de plano individual ou por adesão).',
      odonto: 'O dentista não vem incluso no plano de saúde da Porto; o Rhuann cota um odontológico à parte.',
      cancelamento: 'Regra geral (ANS): no plano empresarial, o contrato tem vigência mínima de 12 meses e, depois disso, pode ser cancelado com aviso de 60 dias; cancelar antes dos 12 meses pode gerar multa prevista no contrato. No plano individual ou familiar, você pode cancelar quando quiser, sem multa, pedindo à operadora. A operadora não pode cancelar o individual, só por fraude ou por falta de pagamento (duas mensalidades em atraso em 12 meses, com aviso).'
    },
    'São Cristóvão Saúde': {
      fonte: 'Ficha comercial São Cristóvão PME no Helper (catálogo de 02/12/2026)',
      vidas: 'Plano empresarial de 2 a 99 vidas. MEI precisa de 6 meses de CNPJ. Titulares: dono, sócios e funcionários CLT; prestador de serviço PJ não é aceito. Há taxa de adesão de R$ 30, cobrada na segunda mensalidade.',
      dependentes: 'Aceita cônjuge ou companheiro(a), pais, irmãos, sogros e avós, sem limite de idade; filhos, enteados e netos solteiros até 39 anos; filhos inválidos sem limite de idade, com comprovação.',
      carencia: 'De 2 a 10 vidas: urgência 24 horas; consultas, raio-x e eletrocardiograma 15 dias; exames de laboratório 30 dias; ultrassom 45 dias; internações, cirurgias, quimio e radioterapia 180 dias; demais exames e terapias 180 dias; parto 300 dias. De 11 a 29 vidas: consultas e exames 15 dias; ultrassom 30 dias; internações e demais procedimentos 90 dias; parto 300 dias. Com redução (titular de 18 a 65 anos, com pelo menos 12 meses no plano anterior e último pagamento há no máximo 30 dias, após análise), tudo cai para 24 horas, menos o parto (300 dias). No plano individual ou familiar, há redução mediante análise para titular de 19 a 69 anos com plano individual anterior por pelo menos 24 meses e último pagamento há no máximo 20 dias: consultas e exames 15 dias, ultrassom 45 dias, internações e demais 90 dias e parto 300 dias.',
      copart: 'Nos planos com coparticipação parcial, a cobrança é nas terapias especiais (30%, até R$ 35) e terapias imunobiológicas (30%, até R$ 210,62).',
      abrangencia: 'Benefícios: programa de descontos em medicamentos, teleconsulta de pronto-socorro e aplicativo São Cristóvão.',
      documentos: 'Contrato social, cartão CNPJ, RG e CPF e comprovante de endereço.',
      reembolso: 'A São Cristóvão não informa reembolso por livre escolha: o atendimento é na rede própria e credenciada.',
      odonto: 'Existem versões "Combo" dos planos Bem-Estar que incluem odontologia; nos outros planos, o dentista não vem incluso.',
      cancelamento: 'Regra geral (ANS): no plano empresarial, o contrato tem vigência mínima de 12 meses e, depois disso, pode ser cancelado com aviso de 60 dias; cancelar antes dos 12 meses pode gerar multa prevista no contrato. No plano individual ou familiar, você pode cancelar quando quiser, sem multa, pedindo à operadora. A operadora não pode cancelar o individual, só por fraude ou por falta de pagamento (duas mensalidades em atraso em 12 meses, com aviso).',
      implantacao: 'A data de início do plano é definida na proposta. A cobertura só começa depois que a operadora aprova a proposta e o contrato é implantado; daí contam as carências.'
    },
    'Transmontano Saúde': {
      fonte: 'Ficha comercial Trasmontano no Helper (catálogo de 02/12/2026)',
      vidas: 'O plano familiar (Tras Ideal) é a partir de 2 vidas e aceita todas as idades; a linha Tras Care é para quem tem 44 anos ou mais.',
      dependentes: 'Cônjuge ou companheiro(a) e filhos ou enteados solteiros até 29 anos.',
      carencia: 'Urgência e emergência 24 horas; consultas e exames simples 180 dias; exames especiais (endoscopia, mamografia, tomografia, ressonância e outros) 180 dias; internações e procedimentos especiais 180 dias; parto 300 dias. Redução de carência depende de análise da operadora.',
      copart: 'Coparticipação de 30% com limite por procedimento e valor fixo de R$ 260,65 por internação. Na coparticipação total: consulta até R$ 27,84, pronto-socorro até R$ 72,98, exames simples até R$ 41,70, exames especiais até R$ 156,39, procedimentos até R$ 93,83, terapias simples até R$ 31,28 e terapias especiais até R$ 104,26. Na parcial, só terapias especiais (até R$ 104,26) e internação. Consulta de retorno em até 30 dias é isenta. A cobrança pode vir até 90 dias depois do atendimento.',
      abrangencia: 'Benefícios: telemedicina pelo aplicativo, pronto-atendimento digital 24 horas (adulto e infantil), carteirinha virtual, clube de vantagens, descontos em farmácias e na faculdade do grupo.',
      implantacao: 'No plano familiar, o contrato começa a valer depois do pagamento do primeiro boleto; o vencimento segue a tabela de datas da operadora.',
      cancelamento: 'Se o contrato for cancelado, a coparticipação de atendimentos já feitos ainda pode ser cobrada em até 12 meses depois do fim do contrato.',
      documentos: 'Para aproveitar a carência de outro plano: cópia da carteirinha e carta de permanência (com data de início e fim) e os 2 últimos boletos pagos, com até 60 dias do último vencimento. Certidão de nascimento dos filhos; em caso de curatela, CPF do responsável e sentença judicial.',
      reembolso: 'A Trasmontano não tem reembolso por livre escolha: o atendimento é na rede própria e credenciada.',
      odonto: 'Os planos Prime 300 têm cobertura odontológica incluída; nos demais, o dentista não vem incluso.'
    },
    'Prevent Sênior': {
      fonte: 'Ficha comercial Prevent Sênior no Helper (catálogo de 02/12/2026)',
      vidas: 'Plano individual: cada pessoa contrata o seu, sem contrato familiar nem desconto por grupo. Vendido na capital de São Paulo. O preço é por idade de entrada (até 43, de 44 a 58, e 59 anos ou mais).',
      dependentes: 'Na Prevent, cada pessoa contrata o próprio plano individual; não há inclusão de dependentes num contrato familiar. Exceção: filho adotivo menor de 12 anos pode contratar o mesmo produto aproveitando as carências de quem adotou.',
      carencia: 'Urgência e emergência 24 horas; consultas e exames simples 30 dias; exames complexos, terapias e internação 180 dias; doença preexistente declarada 24 meses. Contam a partir do primeiro pagamento. O plano não tem obstetrícia (não cobre parto).',
      copart: 'A Prevent Sênior não tem coparticipação.',
      abrangencia: 'Cobertura ambulatorial e hospitalar sem obstetrícia, em seis municípios de São Paulo e no Rio de Janeiro e Niterói. Inclui teleconsulta, coleta domiciliar, remoção entre hospitais e programas de saúde para idosos.',
      implantacao: 'Sem taxa de adesão. A análise da proposta leva até 20 dias, e a cobertura só começa depois da aprovação e do pagamento.',
      reembolso: 'A Prevent Sênior não tem reembolso por livre escolha: o atendimento é feito na rede própria (salvo urgência e emergência nas situações previstas em lei).',
      documentos: 'RG e CPF, comprovante de endereço e, quando houver, dados do responsável. A proposta passa por análise antes do primeiro pagamento.',
      odonto: 'O dentista não vem incluso no plano da Prevent Sênior.',
      cancelamento: 'Regra geral (ANS): no plano empresarial, o contrato tem vigência mínima de 12 meses e, depois disso, pode ser cancelado com aviso de 60 dias; cancelar antes dos 12 meses pode gerar multa prevista no contrato. No plano individual ou familiar, você pode cancelar quando quiser, sem multa, pedindo à operadora. A operadora não pode cancelar o individual, só por fraude ou por falta de pagamento (duas mensalidades em atraso em 12 meses, com aviso).'
    },
    'São Miguel Saúde': {
      fonte: 'Ficha comercial São Miguel Sênior no Helper (catálogo de 02/12/2026) — material com pontos a confirmar',
      vidas: 'A linha Sênior da São Miguel é para quem tem 44 anos ou mais, a partir de 1 vida. Acima de 59 anos pode haver entrevista médica antes da venda. O endereço precisa estar na área atendida pela operadora (Zona Leste e Guarulhos, conforme o plano).',
      dependentes: 'Cônjuge ou companheiro(a).',
      copart: 'Na linha Sênior, a coparticipação é só nas terapias; os valores precisam ser confirmados com o Rhuann.',
      documentos: 'CPF, cartão do SUS, comprovante de endereço e certidão de casamento na adesão familiar. Para tentar aproveitar carência: pelo menos 6 meses no plano anterior, 3 boletos pagos, carteirinha e carta de permanência (sujeito a análise).',
      implantacao: 'O plano pode ser usado 24 horas depois do pagamento, mas isso não tira as carências. Se a documentação não for completada em 30 dias, a proposta é cancelada.',
      reembolso: 'O material da São Miguel não informa reembolso; o atendimento é na rede própria e credenciada. O Rhuann confirma.',
      carencia: 'As carências seguem o contrato da São Miguel e o material tem pontos a confirmar sobre aproveitar a carência de outro plano. Para pedir a análise: pelo menos 6 meses em outra operadora, 3 boletos pagos (o último com até 60 dias), carteirinha e carta de permanência, sem garantia de aceite. O Rhuann confirma os prazos.',
      abrangencia: 'O endereço (CEP) de quem vai usar precisa estar na área atendida pela operadora: Zona Leste de São Paulo ou Guarulhos, conforme o plano.',
      odonto: 'O material da São Miguel não informa dentista incluso.',
      cancelamento: 'Regra geral (ANS): no plano empresarial, o contrato tem vigência mínima de 12 meses e, depois disso, pode ser cancelado com aviso de 60 dias; cancelar antes dos 12 meses pode gerar multa prevista no contrato. No plano individual ou familiar, você pode cancelar quando quiser, sem multa, pedindo à operadora. A operadora não pode cancelar o individual, só por fraude ou por falta de pagamento (duas mensalidades em atraso em 12 meses, com aviso).'
    },
    'Bradesco Saúde': {
      fonte: 'Manual do Corretor Bradesco Saúde SPG (nov/2026)',
      vidas: 'Bradesco PME (SPG) é para grupos de 3 a 199 pessoas. Titulares aceitos: sócios com poderes de gestão, funcionários (inclusive diretores), estagiários, menores aprendizes de 14 a 24 anos, expatriados, afastados, demitidos e aposentados.',
      dependentes: 'Cônjuge ou companheiro(a); filhos solteiros (naturais, adotivos ou enteados) até 39 anos; filhos incapacitados para o trabalho sem limite de idade. Em campanha, a Bradesco aceita netos até 17 anos (a partir de 3 pessoas), pai, mãe, sogro e sogra (a partir de 21 pessoas) e genro e nora (de 3 a 29 pessoas), mas só na implantação e para quem vem de outro plano com pelo menos 12 meses. Casamento, nascimento ou adoção: incluir em até 30 dias.',
      carencia: 'Sem plano anterior: de 3 a 9 vidas, consultas e exames simples 15 dias, exames especiais, internações e cirurgias 180 dias e parto 300 dias; de 10 a 20 vidas, consultas, exames simples, internações e cirurgias sem carência e exames especiais 60 dias; de 21 a 29 vidas, a maioria sem carência. Quem vem de outra operadora grande (Amil, SulAmérica, Porto, Unimed, Care Plus e outras) com pelo menos 6 meses tem consultas, exames, internações e cirurgias sem carência. Abaixo de 30 pessoas não há redução para terapias, bariátrica, transplantes e hemodiálise. A partir de 30 pessoas, quem entra em até 30 dias fica sem carência.',
      copart: 'A empresa escolhe plano com ou sem coparticipação. Com coparticipação, você paga 30% em consultas, pronto-socorro, exames, terapias e procedimentos ambulatoriais (com teto em reais por procedimento) e um valor fixo por internação. O que é feito no programa Meu Doutor não tem coparticipação.',
      reembolso: 'A Bradesco Saúde é seguro saúde: os planos têm reembolso quando você usa médico fora da rede, dentro da área do plano e nos limites contratados. Há a modalidade de reembolso específico (consultas e honorários) e a completa, conforme o plano. Tem reembolso por livre escolha: você pode usar médicos e clínicas fora da rede e pedir o reembolso de consultas, exames e terapias pelo portal ou app da Bradesco Seguros, dentro dos limites do plano (com nota fiscal eletrônica não precisa mandar papel). Também reembolsa fisioterapia e consulta em casa, conforme os limites do contrato.',
      abrangencia: 'Há planos regionais e nacionais; o reembolso vale na área de atuação do plano. Benefícios: segunda opinião médica em casos de cirurgia, clube de vantagens Bradesco Seguros, desconto em farmácias e assistência em viagem.',
      documentos: 'Contrato social e documento do sócio administrador; RG ou CNH de cada titular (a assinatura precisa ser igual à do documento) e telefone; vínculo dos funcionários pelo FGTS; prestadores PJ com contrato de 12 meses e as 3 últimas notas fiscais; certidões de casamento e nascimento dos dependentes. Para reduzir carência: plano anterior ativo ou cancelado há no máximo 30 dias do último vencimento pago.',
      odonto: 'O dentista não vem incluso. Dá para contratar o Bradesco Dental junto com o plano de saúde, com o mesmo cartão para as duas redes e custo menor do que contratar separado.',
      cancelamento: 'Regra geral (ANS): no plano empresarial, o contrato tem vigência mínima de 12 meses e, depois disso, pode ser cancelado com aviso de 60 dias; cancelar antes dos 12 meses pode gerar multa prevista no contrato. No plano individual ou familiar, você pode cancelar quando quiser, sem multa, pedindo à operadora. A operadora não pode cancelar o individual, só por fraude ou por falta de pagamento (duas mensalidades em atraso em 12 meses, com aviso).',
      implantacao: 'A data de início do plano é definida na proposta. A cobertura só começa depois que a operadora aprova a proposta e o contrato é implantado; daí contam as carências.'
    },
    'SulAmérica Saúde': {
      fonte: 'Apoio às Vendas SulAmérica PME 3 a 29 vidas (nov/2026)',
      vidas: 'SulAmérica PME é para empresas de 3 a 29 vidas, com pelo menos 1 titular. Entram sócios, administradores e diretores, e funcionários (inclusive aprendizes, estagiários, demitidos e aposentados). Aceita MEI, pedindo a matrícula do MEI e comprovante de endereço. Prestadores de serviço PJ não são aceitos.',
      dependentes: 'Cônjuge ou companheiro(a); filhos e enteados até 44 anos; netos até 17 anos (com 12 meses de plano anterior; recém-nascido não precisa). Os dependentes ficam no mesmo plano do titular. União estável exige declaração com firma reconhecida. Como agregados, só na implantação do contrato: pais, padrastos e irmãos até 64 anos e genro ou nora até 44 anos (junto com o filho ou a filha). Exige grupo acima de 5 vidas, 12 meses de plano anterior, declaração de saúde sem doenças e não vale para MEI.',
      carencia: 'Urgência e emergência 24 horas. Sem plano anterior, consultas e exames simples têm 15 dias e os demais itens seguem o contrato. Quem vem de outra operadora grande (Bradesco, Amil, Alice, Porto, Unimed e outras), com proposta enviada em até 60 dias do último boleto pago, aproveita os prazos já cumpridos; a redução vale até 64 anos. Empresas com mais de 10 vidas ficam isentas de carência, exceto parto, terapias e doença preexistente (até 24 meses).',
      copart: 'A empresa pode escolher coparticipação: 30% em consultas, pronto-socorro, exames, terapias e procedimentos, e valor fixo na internação, conforme a tabela da SulAmérica.',
      reembolso: 'Os planos nacionais da SulAmérica têm reembolso, com valores que mudam conforme o plano. A linha Direto, regional, funciona só na rede referenciada.',
      abrangencia: 'Linha Direto com abrangência regional e demais planos com abrangência nacional. Benefícios: assistência em viagem nacional (acompanhante em internação, bagagem extraviada, passagem perdida e outros).',
      documentos: 'Contrato social, relação do FGTS do mês anterior (funcionários), comprovante de endereço da empresa, certidão de casamento e de nascimento dos dependentes; para MEI, matrícula do MEI.',
      odonto: 'O dentista não vem incluso, mas vendendo Saúde + Odonto SulAmérica para a mesma empresa existem condições especiais (regra Flex).',
      cancelamento: 'Regra geral (ANS): no plano empresarial, o contrato tem vigência mínima de 12 meses e, depois disso, pode ser cancelado com aviso de 60 dias; cancelar antes dos 12 meses pode gerar multa prevista no contrato. No plano individual ou familiar, você pode cancelar quando quiser, sem multa, pedindo à operadora. A operadora não pode cancelar o individual, só por fraude ou por falta de pagamento (duas mensalidades em atraso em 12 meses, com aviso).',
      implantacao: 'A data de início do plano é definida na proposta. A cobertura só começa depois que a operadora aprova a proposta e o contrato é implantado; daí contam as carências.'
    }
  };

  // Quem cada operadora aceita como dependente (para responder sim/não quando o cliente cita o parente).
  var PARENTES = [
    ['conjuge', /conjuge|esposa|marido|companheir|namorad/, 'cônjuge ou companheiro(a)'],
    ['filho', /\bfilh/, 'filhos'], ['enteado', /entead/, 'enteados'],
    ['pais', /\bpai\b|\bmae\b|\bpais\b/, 'pai ou mãe'], ['padrasto', /padrasto|madrasta/, 'padrasto ou madrasta'],
    ['irmao', /\birm[aã]/, 'irmãos'], ['neto', /\bnet[oa]s?\b/, 'netos'], ['sobrinho', /sobrinh/, 'sobrinhos'],
    ['genro', /genro|\bnora\b/, 'genro ou nora'], ['sogro', /sogr/, 'sogro ou sogra'],
    ['avo', /\bavos?\b|\bvo\b|\bvovo|bisav/, 'avós'], ['tio', /\bti[oa]s?\b/, 'tios'], ['primo', /\bprim[oa]s?\b/, 'primos'], ['cunhado', /cunhad/, 'cunhados']
  ];
  var ACEITA = {
    'Alice': { sim:['conjuge','filho','enteado','pais','padrasto','irmao','neto','sobrinho','genro'] },
    'Amil': { sim:['conjuge','filho','enteado'] },
    'Bradesco Saúde': { sim:['conjuge','filho','enteado'], campanha:{ neto:'netos até 17 anos', pais:'pai e mãe em empresas a partir de 21 pessoas', sogro:'sogro e sogra em empresas a partir de 21 pessoas', genro:'genro e nora em empresas de 3 a 29 pessoas' } },
    'SulAmérica Saúde': { sim:['conjuge','filho','enteado','neto'], analise:['pais','padrasto','irmao','genro'] },
    'Hapvida': { sim:['conjuge','filho','enteado'], todos:'como agregado, só na contratação inicial (depois não dá mais para incluir); o Rhuann confirma o parentesco aceito' },
    'MedSênior': { sim:['conjuge','filho','enteado','pais','sogro','tio','avo','padrasto','cunhado'], obs:' (a partir de 44 anos)' },
    'Porto Saúde': { sim:['conjuge','filho','enteado'], analise:['pais','padrasto','sogro','irmao','sobrinho','neto','genro'] },
    'São Cristóvão Saúde': { sim:['conjuge','filho','enteado','neto','pais','irmao','sogro','avo'] },
    'Transmontano Saúde': { sim:['conjuge','filho','enteado'] },
    'São Miguel Saúde': { sim:['conjuge'] },
    'Prevent Sênior': { sim:[], todos:'não entra como dependente: na Prevent cada pessoa contrata o próprio plano individual' }
  };
  function parente(q) { for (var i = 0; i < PARENTES.length; i++) if (PARENTES[i][1].test(q)) return PARENTES[i]; return null; }
  function aceitaParente(op, q) {
    var p = parente(q), a = ACEITA[op]; if (!p || !a) return null;
    if (a.sim.indexOf(p[0]) !== -1) return op + ': aceita ' + p[2] + (a.obs || '') + '.';
    if (a.campanha && a.campanha[p[0]]) return op + ': só em campanha, para ' + a.campanha[p[0]] + ', na contratação e vindo de outro plano com 12 meses.';
    if (a.analise && a.analise.indexOf(p[0]) !== -1) return op + ': aceita ' + p[2] + ' como agregado, mediante análise e documentos.';
    if (a.todos) return op + ': ' + p[2] + ' ' + a.todos + '.';
    return op + ': não aceita ' + p[2] + ' como dependente.';
  }

  var TEMAS = [
    ['odonto', /dentista|odonto|\bdentes?\b|aparelho (nos )?dentes/],
    ['cancelamento', /cancel|multa|fidelidade|tempo minimo|permanencia minima|sair do plano|tempo de contrato|contrato de quanto tempo/],
    ['reembolso', /reembols|livre escolha|medico particular|medico fora da rede/],
    ['copart', /copart|coparticip|franquia|pago (a mais|quando uso|por consulta|na consulta)|valor (da|por) (consulta|sessao|terapia)|quanto (pago|custa) (a|na|por) (consulta|sessao|terapia|exame)/],
    ['carencia', /\bparto\b|obstetr|gravid|gestant|carencia|quando (posso|vou|da pra|consigo) (usar|comecar a usar)|tempo para usar|aproveitar (a |as )?carencia/],
    ['implantacao', /quando (comeca|o plano comeca)|vigencia|quanto tempo (demora|leva)|implanta|ativa(r|cao) o plano/],
    ['dependentes', /dependente|incluir|colocar|botar|\bfilh|esposa|marido|conjuge|companheir|\bpai\b|\bmae\b|sogr|\bnet[oa]s?\b|\birm[aã]|sobrinh|genro|nora\b|entead|\bavos?\b|\bvo\b|parente/],
    ['vidas', /\bmei\b|\bcnpj\b|quantas (pessoas|vidas)|minimo de (pessoas|vidas)|1 vida|uma vida|so eu|tempo de cnpj|quem pode (entrar|ser titular|contratar)|\btitular|\bsocio|funcionari|estagiari|\bpj\b|aceita (minha )?empresa|minha cidade|onde (vende|atende|pode vender)|area de venda/],
    ['documentos', /documento|papelada|o que (preciso|precisa|tenho que) (mandar|enviar|apresentar)/],
    ['abrangencia', /abrangencia|nacional|outro estado|outra cidade|viag|fora de sao paulo/]
  ];
  var ROTULO = { odonto:'odontológico', vidas:'quem pode contratar', dependentes:'dependentes', carencia:'carências', copart:'coparticipação', reembolso:'reembolso', cancelamento:'permanência e cancelamento', implantacao:'prazo para começar', abrangencia:'abrangência', documentos:'documentos' };

  function tema(q) {
    // funcionários, sócios e quantidade de pessoas são sobre quem pode contratar, mesmo com a palavra "colocar"
    if (/funcionari|colaborador|empregad|\bsocios?\b|estagiari|\d+ (vidas|pessoas|funcionarios)/.test(q) && !/(esposa|marido|filh|mae|pai|sogr|net|irma|famil)/.test(q)) return 'vidas';
    for (var i = 0; i < TEMAS.length; i++) if (TEMAS[i][1].test(q)) return TEMAS[i][0]; return null; }

  // Texto para a IA: as regras das operadoras pedidas (lista de nomes).
  function texto(ops) {
    return ops.filter(function (o) { return REGRAS[o]; }).map(function (o) {
      var r = REGRAS[o];
      return '[' + o + ' — ' + r.fonte + ']\n' + Object.keys(ROTULO).filter(function (k) { return r[k]; }).map(function (k) { return ROTULO[k] + ': ' + r[k]; }).join('\n');
    }).join('\n\n');
  }

  var api = { REGRAS: REGRAS, tema: tema, texto: texto, ROTULO: ROTULO, aceitaParente: aceitaParente };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.RegrasOps = api;
})(typeof window !== 'undefined' ? window : globalThis);
