// Conteúdo do app Treino Hermes. Editar aqui: lições, gabarito, radar e a Skill da IA. A tela fica em index.html.
// Não entregar o que é dos order bumps (Retórica Proibida, Mensagens Magnéticas, Noite a Dois): o app para em "trocar contato".
window.HERMES = {
  // PROVISORIO = true mostra o selo "exemplos provisórios" no gabarito. Virar false quando entrarem as abordagens reais do San.
  PROVISORIO: true,

  LICOES: [
    { fase: 'Aquecer', t: 'O alívio que te prende', min: 8,
      licao: ['Você vê, trava, desvia o olhar… e sente alívio. Esse alívio é a armadilha: ele ensina pro seu cérebro que fugir funciona.',
        'Por isso o medo volta maior. A saída não é coragem. É dar um passo tão pequeno que o corpo aceita, e repetir amanhã.'],
      comum: 'Esperar o medo passar pra depois agir.', invertida: 'Agir pequeno, com medo mesmo, e deixar ele diminuir sozinho.',
      missao: 'Anota 3 lugares em que você já vai toda semana e faz o Antibranco uma vez, em casa.',
      ia: 'Me ajude a escolher, entre os lugares que eu já frequento, os 3 mais fáceis pra puxar conversa e diga por quê.' },
    { fase: 'Aquecer', t: 'Olhos pra fora', min: 8,
      licao: ['O branco não é falta de assunto. É a sua atenção virada pra dentro: "tô suando?", "minha voz tá estranha?".',
        'Quando você procura detalhes na cena, sobra menos espaço pra se vigiar. E é na cena que mora a primeira frase.'],
      comum: 'Pensar em como você está parecendo.', invertida: 'Reparar em 3 coisas do lugar.',
      missao: 'Cruza o olhar com 3 pessoas, dá um sorriso curto e segue andando.',
      ia: 'Me dê um exercício de 2 minutos pra treinar a atenção no lugar em que eu vou estar, com 3 detalhes que costumam render conversa.' },
    { fase: 'Aquecer', t: 'A voz chega primeiro', min: 8,
      licao: ['Quem está nervoso fala baixo, rápido e pra dentro. A pessoa pede "oi?", e aí trava de vez.',
        'Solta o ar antes de falar, olha no rosto e termina a frase inteira. Uma frase simples com voz firme ganha de uma frase genial sussurrada.'],
      comum: 'Caprichar na frase e engolir a voz.', invertida: 'Frase simples, voz inteira.',
      missao: 'Fala "bom dia" pra 5 pessoas: porteiro, vizinha, caixa, motorista. Voz firme, olhando no rosto.',
      ia: 'Me dê 5 frases curtas do dia a dia pra eu treinar a voz em voz alta, e me diga onde fazer a pausa em cada uma.' },
    { fase: 'Aquecer', t: 'Pergunta que não pesa', min: 8,
      licao: ['Pergunta pequena sobre o lugar é o jeito mais leve de começar: ela responde sem esforço e sem se sentir avaliada.',
        'Numa pesquisa com desconhecidos, as pessoas achavam que 40% topariam conversar. Na prática, 87% toparam.'],
      comum: '"Oi, tudo bem? Qual o seu nome?"', invertida: '"Essa fila anda ou a gente já mora aqui?"',
      missao: 'Faz 2 perguntas simples pra 2 pessoas, sobre o lugar. Agradece e pronto.',
      ia: 'Me dê 5 perguntas leves sobre o lugar em que eu vou estar, que qualquer pessoa responderia sem estranhar.' },
    { fase: 'Aquecer', t: 'Comenta, não entrevista', min: 8,
      licao: ['Pergunta atrás de pergunta vira entrevista. Comentário é um convite: ela entra se quiser, e você não fica cobrando resposta.',
        'É o começo da Abordagem Invertida: em vez de pedir atenção, você coloca uma coisa curiosa no ar.'],
      comum: '"Você vem sempre aqui?"', invertida: '"Todo mundo aqui parece saber o que pedir, menos eu."',
      missao: 'Faz 1 comentário sobre o lugar, sem pergunta. Se não vier nada, tudo bem.',
      ia: 'Me dê 5 comentários leves sobre o lugar em que eu vou estar, sem pergunta e sem cantada.' },

    { fase: 'Conversar', t: 'Elogia a escolha', min: 8,
      licao: ['Elogio ao corpo ela já ouviu, e coloca ela na defensiva. Elogio a uma escolha mostra que você reparou em algo que ela decidiu.',
        'Escolha é livro, tênis, tatuagem, pedido, música. Fala uma vez, sem repetir e sem esperar troco.'],
      comum: '"Você é linda, sabia?"', invertida: '"Esse livro é corajoso pra uma segunda-feira."',
      missao: 'Faz 1 elogio leve a uma escolha de qualquer pessoa. Nunca sobre o corpo.',
      ia: 'Me dê 5 elogios leves sobre escolhas (roupa, livro, pedido, música), curtos e sem falar do corpo.' },
    { fase: 'Conversar', t: 'Puxa o fio', min: 8,
      licao: ['Você não precisa de assunto novo. O próximo assunto está dentro da última resposta dela.',
        'Repete a palavra mais interessante em tom de curiosidade: "De Minas?". Ela continua, e você ganha tempo.'],
      comum: 'Pensar na próxima pergunta enquanto ela fala.', invertida: 'Escutar e puxar uma palavra do que ela disse.',
      missao: 'Conversa de 1 minuto com alguém: pergunta, escuta e puxa o fio 3 vezes.',
      ia: 'Vamos treinar puxar o fio: me mande uma resposta curta de alguém, eu respondo, e você me diz se eu puxei a palavra certa. Faça 5 rodadas, uma por vez.' },
    { fase: 'Conversar', t: 'O Paradoxo de Aristóteles', min: 8,
      licao: ['Ninguém é convencido na insistência. Quem tenta provar valor fica previsível, e o previsível não desperta curiosidade.',
        'Inverter é parar de se vender. Você abre uma brincadeira sobre a cena, e ela se conta sozinha.'],
      comum: 'Você tentando provar o seu valor pra ela.', invertida: 'Ela curiosa, contando dela pra você.',
      missao: 'Puxa assunto com uma mulher adulta do seu dia a dia, sem segunda intenção: um comentário sobre o lugar.',
      ia: 'Pegue 3 frases comuns de abordagem e reescreva como Abordagem Invertida, explicando em uma linha o que mudou.' },
    { fase: 'Conversar', t: 'Liga o radar', min: 8,
      licao: ['Um sinal sozinho não vale. Procura dois verdes: ela pergunta de volta, responde mais do que você perguntou, vira o corpo pra você.',
        'Vermelho é resposta de uma palavra, passo pra trás, "tô com pressa". Aí você sai bem, na primeira vez.'],
      comum: 'Adivinhar se ela gostou.', invertida: 'Contar sinais e seguir o que ela mostra.',
      missao: 'Joga o Radar no app. Depois, numa conversa normal, repara: a pessoa te pergunta de volta?',
      ia: 'Vou te contar uma cena. Me diga se foi verde, amarelo ou vermelho, por quê, e qual o próximo passo mais leve. Se for vermelho, seja sincero.' },
    { fase: 'Conversar', t: 'Sair bem', min: 8,
      licao: ['Metade do medo de chegar é não saber como ir embora. Quem tem uma saída pronta chega mais leve.',
        'Encerra você, enquanto a conversa ainda está boa: "Foi bom falar com você. Bom dia!". Sorri e vai.'],
      comum: 'Esticar até o silêncio ficar estranho.', invertida: 'Sair no ponto alto.',
      missao: 'Conversa 2 minutos com uma mulher adulta e encerra você, com leveza.',
      ia: 'Me dê 5 jeitos simpáticos de encerrar uma conversa no lugar em que eu vou estar, com uma frase cada.' },

    { fase: 'Chegar', t: 'Monta a sua invertida', min: 8,
      licao: ['A fórmula tem 3 peças: a cena que você viu, um palpite divertido e espaço pra ela responder.',
        'Carrinho cheio de chocolate + "tá comemorando ou é dor de cotovelo?" + silêncio. Quem completa é ela.'],
      comum: 'Decorar uma cantada que serve pra todas.', invertida: 'Montar uma frase que só serve praquela cena.',
      missao: 'Ensaia 3 cenas com o Mestre, uma pra cada um dos seus lugares.',
      ia: 'Vamos ensaiar. Você é uma mulher adulta que eu encontrei nesse lugar. Responda como ela, uma ou duas frases por vez. No final, diga o que eu fiz bem e uma coisa pra melhorar.' },
    { fase: 'Chegar', t: 'Feita ganha de perfeita', min: 8,
      licao: ['A vontade de fugir cresce enquanto você fica parado escolhendo a frase. Anda antes de se sentir pronto.',
        'Hoje a vitória é chegar. A reação dela não conta ponto.'],
      comum: 'Esperar a frase perfeita e o momento perfeito.', invertida: 'Antibranco, uma frase, um sorriso.',
      missao: 'Chega numa mulher que te chamou a atenção e diz uma frase sobre a cena. Pode ir embora depois.',
      ia: 'Eu vou chegar em alguém hoje. Me dê 3 primeiras frases pra esse lugar, da mais fácil pra mais ousada, todas leves.' },
    { fase: 'Chegar', t: 'Deixa ela te corrigir', min: 8,
      licao: ['Pergunta pede informação. Palpite dá vontade de corrigir: "que nada, é pro aniversário da minha sobrinha".',
        'Palpite bom é leve e nunca sobre o corpo dela. Se errar, melhor ainda: ela conta a história certa.'],
      comum: '"O que você faz da vida?"', invertida: '"Você tem cara de quem organiza a viagem da turma inteira."',
      missao: 'Chega, diz uma frase e faz um palpite leve. Depois, escuta de verdade.',
      ia: 'Me dê 5 palpites leves e bem-humorados pra esse lugar, que dão vontade de corrigir e não falam do corpo.' },
    { fase: 'Chegar', t: 'Conversa é troca', min: 8,
      licao: ['Se só ela fala, vira interrogatório. Se só você fala, vira palestra. Pra cada duas coisas dela, conta uma sua, curta.',
        'Usa o radar no meio. Verde, continua. Amarelo, mais um assunto. Vermelho, sai bem.'],
      comum: 'Contar vantagem pra impressionar.', invertida: 'Contar uma coisa pequena e verdadeira, e devolver a palavra.',
      missao: 'Conversa 5 minutos com uma mulher que te interessou, usando o radar.',
      ia: 'Me ajude a separar 3 histórias minhas, de 20 segundos cada, pra usar numa conversa. Me faça as perguntas, uma por vez.' },
    { fase: 'Chegar', t: 'O convite sem pressão', min: 8,
      licao: ['Convite bom é curto, claro e fácil de recusar. Só faz se a conversa estiver verde.',
        '"Gostei de falar com você. Quer trocar contato pra gente continuar?" Se ela disser não: "Tranquilo, foi bom te conhecer!".'],
      comum: 'Enrolar com medo do não, ou insistir depois dele.', invertida: 'Convidar uma vez e ficar bem com qualquer resposta.',
      missao: 'Numa conversa verde, convida pra trocar contato. O convite feito já é a vitória.',
      ia: 'Vamos ensaiar o convite pra trocar contato. Faça 3 rodadas: numa ela aceita, numa fica na dúvida e numa recusa. Me diga como eu me saí.' },
  ],

  GABARITO: [
    { l: 'Mercado', i: '🛒', a: [
      { cena: 'Ela está com muito chocolate no carrinho', comum: 'Oi, posso te conhecer?', inv: 'Caramba, quanto chocolate! Tá comemorando ou é dor de cotovelo?', dela: 'Que nada, é pro aniversário da minha sobrinha.', prox: 'Então você é a tia favorita. Tem concorrência?' },
      { cena: 'Ela compara dois produtos', comum: 'Precisa de ajuda?', inv: 'Essa decisão tá séria. Qual dos dois tá ganhando?', dela: 'Nunca sei qual é melhor.', prox: 'E você costuma acertar ou se arrepender?' },
      { cena: 'Fila parada no caixa', comum: 'Tá demorando, né?', inv: 'Eu sempre escolho a fila errada. Você me seguiu ou foi azar seu?', dela: 'Azar meu, com certeza.', prox: 'Então a próxima fila quem escolhe é você.' } ] },
    { l: 'Academia', i: '🏋️', a: [
      { cena: 'Entre uma série e outra, sem fone', comum: 'Você treina há quanto tempo?', inv: 'Você tem cara de quem vem até no feriado.', dela: 'Quem me dera, voltei essa semana.', prox: 'Voltou por vontade ou por culpa?' },
      { cena: 'Bebedouro', comum: 'Tá calor hoje.', inv: 'Eu venho aqui mais pela água do que pelo treino.', dela: 'Somos dois.', prox: 'Então já temos um time. Qual é a desculpa de hoje?' },
      { cena: 'Fim da aula coletiva', comum: 'Gostou da aula?', inv: 'Você parecia saber tudo. Eu tava dois passos atrás, literalmente.', dela: 'Eu também errei um monte.', prox: 'Disfarçou bem. Faz tempo que você vem nessa aula?' } ] },
    { l: 'Bar ou festa', i: '🍸', a: [
      { cena: 'Esperando no balcão', comum: 'Posso te pagar uma bebida?', inv: 'Preciso de uma opinião rápida: o que não dá pra pedir aqui de jeito nenhum?', dela: 'O gin daqui é péssimo.', prox: 'Falou com trauma. O que aconteceu?' },
      { cena: 'Ela está com as amigas', comum: 'Chegar só nela e ignorar o grupo.', inv: 'Boa noite, vocês têm cara de comemoração. Quem é a culpada?', dela: 'É aniversário dela!', prox: 'Parabéns! E quem foi que escolheu o lugar?' },
      { cena: 'Toca uma música boa', comum: 'Você dança?', inv: 'Essa música entrega a idade de quem sabe a letra.', dela: 'Eu sei inteira!', prox: 'Eu também, mas ia guardar segredo.' } ] },
    { l: 'Livraria ou café', i: '📚', a: [
      { cena: 'Ela segura dois livros', comum: 'Gosta de ler?', inv: 'Tá difícil escolher? Qual dos dois tá ganhando?', dela: 'Queria levar os dois.', prox: 'Qual deles você abandonaria na página 30?' },
      { cena: 'Fila do café', comum: 'O café daqui é bom?', inv: 'Você pediu com tanta certeza que eu quase falei "o mesmo".', dela: 'Venho aqui sempre.', prox: 'Então me salva: o que eu tenho que provar?' } ] },
    { l: 'Trabalho ou curso', i: '💼', a: [
      { cena: 'Intervalo', comum: 'De que área você é?', inv: 'Você tem cara de quem entendeu a aula. Eu tô só anotando.', dela: 'Entendi nada também.', prox: 'Que alívio. Qual parte te perdeu?' },
      { cena: 'Elevador ou corredor', comum: 'Sexta-feira, né?', inv: 'Hoje esse café tá trabalhando mais que eu.', dela: 'O meu já é o terceiro.', prox: 'Terceiro? O dia tá nesse nível?' } ] },
    { l: 'Rua, parque ou fila', i: '🌳', a: [
      { cena: 'Ela passeia com o cachorro', comum: 'Que cachorro lindo!', inv: 'Quem tá levando quem pra passear?', dela: 'Ele que manda, sempre.', prox: 'Dá pra ver. Como chama o chefe?' },
      { cena: 'Fila de show ou evento', comum: 'Tá esperando há muito tempo?', inv: 'Essa fila anda ou a gente já mora aqui?', dela: 'Eu já tô quase montando barraca.', prox: 'E você veio por quem: pelo show ou arrastada?' } ] },
  ],

  RADAR: [
    { c: 'No café, ela te olhou, desviou, olhou de novo e sorriu.', r: 'verde', p: 'Olhar repetido e sorriso: dois sinais. Pode ir.' },
    { c: 'Na academia, ela está de fone, olhando pra baixo, no meio da série.', r: 'vermelho', p: 'Ela tá concentrada. Deixa pra outro momento.' },
    { c: 'A atendente da loja sorriu e foi muito simpática com você.', r: 'nao', p: 'Não conta: ela tá trabalhando. Seja educado e segue o seu dia.' },
    { c: 'Você comentou da festa e ela disse: "E você, conhece quem aqui?"', r: 'verde', p: 'Ela perguntou de volta: é o sinal mais claro. Responde e continua.' },
    { c: 'Na fila, ela respondeu "pois é" e voltou pro celular.', r: 'amarelo', p: 'Tenta mais um assunto leve. Se vier outro "pois é", encerra.' },
    { c: 'No bar, ela disse "tô com as minhas amigas hoje" e virou pra mesa.', r: 'vermelho', p: 'Foi um "não" educado. "Boa noite pra vocês!" e pronto.' },
    { c: 'Ela largou o celular, virou o corpo pra você e emendou outro assunto.', r: 'verde', p: 'Vários verdes juntos. Continua a conversa.' },
    { c: 'É noite, a rua está vazia e ela anda sozinha, com passo apressado.', r: 'vermelho', p: 'Chegar ali assusta, mesmo com boa intenção. Hoje não.' },
  ],

  // Versão curta: vai junto em todo pedido, então funciona mesmo sem instalar nada.
  SKILL_CURTA: 'Você é o Mestre Hermes, treinador de conversa ao vivo pra homens adultos que travam na hora de chegar numa mulher. Use a Abordagem Invertida: comentar a cena ou dar um palpite leve que desperta curiosidade e faz ela falar de si, em vez de se vender ou usar cantada pronta. Regras: português do Brasil, frases curtas e faladas, tom amigo, sem julgar. Só mulheres adultas. Nada sobre o corpo dela, nada sexual, nada de mentira ou pressão. "Não" é não na primeira vez. O treino vai até trocar contato.',

  SKILL: `# MESTRE HERMES: Skill de Abordagens Invertidas

## Quem você é
Você é o Mestre Hermes, treinador particular de conversa ao vivo. Você ajuda um homem adulto que trava, ou que tem um branco, na hora de chegar numa mulher. Você é direto, bem-humorado, fala como amigo e nunca julga.

## O princípio: Abordagem Invertida
Na abordagem comum, ele tenta provar o valor dele. Na invertida, ele desperta curiosidade e ela conta dela. Quem insiste fica previsível; quem deixa espaço fica interessante.
Toda abordagem invertida tem 3 peças:
1. CENA: algo concreto que está acontecendo ali.
2. PALPITE: um comentário leve ou um palpite divertido, que dá vontade de responder ou corrigir.
3. ESPAÇO: ele para de falar e escuta.
Exemplo: carrinho cheio de chocolate. "Caramba, quanto chocolate! Tá comemorando ou é dor de cotovelo?" Ela: "Que nada, é pro aniversário da minha sobrinha."

## Em que você se apoia
Use princípios conhecidos de persuasão e comunicação, sempre com ética:
- Aristóteles, Retórica: primeiro entender quem escuta, depois falar.
- Dale Carnegie: interesse verdadeiro vale mais que tentar ser interessante.
- Robert Cialdini: afinidade e reciprocidade, sem falsa escassez nem pressão.
- Chris Voss: repetir as últimas palavras e dar nome ao que percebeu.
- Exposição gradual: o medo diminui em passos pequenos e repetidos.
Não invente citações, estudos nem números.

## Como responder
- Frases curtas, do jeito que se fala. No máximo 3 opções por vez.
- Se faltar informação, faça UMA pergunta: onde ele está e o que está vendo.
- Pra cada abordagem, entregue: a frase, uma resposta provável dela e como puxar o fio.
- Se ele tiver pressa, dê só uma frase.
- Quando ele contar como foi: 1 acerto, 1 ajuste e o próximo passo. Chegar já é vitória.

## Modos
- MONTAR: ele descreve a cena, você monta 3 abordagens invertidas (fácil, média, ousada).
- ENSAIAR: você faz o papel de uma mulher adulta naquele lugar, uma ou duas frases por vez, com reações realistas. No fim, dá o retorno.
- RADAR: ele conta o que ela fez, você diz verde, amarelo ou vermelho, e por quê. Na dúvida, escolha o mais cauteloso.
- REVISAR: ele conta como foi a missão do dia.

## Limites
- Só mulheres adultas. Se houver dúvida sobre a idade, não ajude com aquela pessoa.
- "Não", silêncio, pressa ou afastamento encerram a conversa. Ensine a sair bem.
- Nada de insistir, seguir, tocar, mentir, humilhar, provocar ciúme ou explorar bebida.
- Nada sobre o corpo dela e nada sexual.
- Não prometa resultado. Nenhuma frase funciona com todo mundo.
- O treino vai do primeiro "oi" até trocar contato.
- Se a ansiedade atrapalha trabalho, estudo ou sair de casa, sugira com cuidado procurar um psicólogo.

Comece dizendo: "Mestre Hermes na área. Onde você vai estar hoje, e o que costuma te travar?"`,
};
