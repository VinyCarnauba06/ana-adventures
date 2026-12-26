// src/core/copy.js — todos os textos do Ana's Adventure em um só lugar

const Copy = {
  title: {
    name: "Ana's Adventure",
    subtitle: 'De Recife a Maceió, do 01 do CMB rumo à Medicina',
    letter: 'Ana, fiz esse joguinho com o Harry para celebrar a sua formatura no 3ão, o orgulho de te ver como 01 da turma no CMB e o começo da vida adulta. Estamos todos na torcida por você em Medicina!',
    play: 'Começar Aventura',
    resume: 'Continuar',
    restart: 'Recomeçar',
    controls: 'Setas ou A D  mover   ·   Espaço  pular / interagir   ·   P  pausa   ·   M  som'
  },

  interlude: {
    toMaceio: {
      badge: 'CAPÍTULO 2',
      big: 'Rumo a Maceió',
      small: 'Sol, mar azul-turquesa, bicicleta na orla... e um portal estranho no caminho.',
      next: 'maceio'
    },
    toBrasilia: {
      badge: 'CAPÍTULO 3',
      big: 'Chegando em Brasília',
      small: 'Colégio Militar de Brasília — 01 da Turma. Hora de ganhar o mundo.',
      next: 'brasilia'
    },
    toFinale: {
      badge: 'FORMATURA',
      big: 'Parabéns, Ana!',
      small: 'A 01 do CMB está pronta para a próxima grande fase.',
      next: 'finale'
    }
  },

  recife: {
    city: 'Cap. 1 · Recife Antigo',
    intro: 'Au! Ajuda o Harry a coletar as 5 Relíquias da Grifinória pelo Recife Antigo e derrubar os Demodogs!',
    checkpoint: 'Checkpoint mágico!',
    fell: 'Quase! Voltando pro último checkpoint.',
    stomp: ['Expelliarmus!', 'Stupefy!', 'Boa, Harry!', 'Na cabeça!'],
    onlyEnemies: n => (n === 1 ? 'As 5 relíquias estão salvas! Falta só 1 Demodog.' : `As 5 relíquias estão salvas! Faltam ${n} Demodogs.`),
    onlyRelics: n => (n === 1 ? 'Demodogs limpos! Falta 1 relíquia mágica.' : `Demodogs limpos! Faltam ${n} relíquias mágicas.`),
    portalReady: 'O Rei da Maré guarda o portal. Pule na coroa!',
    gameOver: {
      title: 'Calma, coragem de Grifinória!',
      sub: 'O Harry já sacudiu a poeira. Volta do último checkpoint!',
      button: 'Tentar de novo'
    },
    pause: {
      title: 'Pausado',
      resume: 'Continuar',
      sound: on => (on ? 'Som: ligado' : 'Som: desligado'),
      menu: 'Voltar ao início'
    },
    relics: [
      { name: 'Carta de Hogwarts', quote: '"A coragem mora nos corações da Grifinória."' },
      { name: 'Chapéu Seletor',    quote: '"Melhor que seja... GRIFINÓRIA!"' },
      { name: 'Cachecol Carmesim', quote: '"De Recife para o mundo, levando magia e brilho."' },
      { name: 'Mapa do Maroto',    quote: '"Juro solenemente não fazer nada de bom... só gabaritar!"' },
      { name: 'Pomo Dourado',      quote: '"150 pontos para a Grifinória — e para a Ana!"' }
    ]
  },

  maceio: {
    city: 'Cap. 2 · Orla de Maceió',
    goal: n => `Colete pelo menos ${n} itens mágicos de bike pela orla de Maceió!`,
    upsideWarning: 'O céu escureceu... VOCÊ ENTROU NO MUNDO INVERTIDO!',
    backToSun: 'De volta ao sol de Maceió! Reta final!',
    winTitle: 'Mandou muito!',
    winBody: n => `${n} itens coletados! Nem o Mundo Invertido segurou o Harry na orla de Maceió.`,
    failTitle: 'Quase lá!',
    failBody: (n, goal) => `${n} de ${goal} itens. Pega a bike de novo que agora vai!`,
    again: 'Pedalar de novo',
    next: 'Ir para Brasília',
    help: '← → Direção     ↑ Pedalar     ↓ Frear     Espaço Pular     Pegue as rampas douradas!'
  },

  brasilia: {
    city: 'Cap. 3 · Brasília (CMB → Medicina)',
    introName: 'Harry',
    intro: 'Au! Saímos do Colégio Militar de Brasília com a faixa de 01 da Turma! Fale com os amigos de Hogwarts e Hawkins e use os gestos do Harry perto dos 3 símbolos para iluminar o palco de Medicina!',
    introButton: 'Explorar Brasília',
    missions: { symbols: 'Símbolos', allies: 'Amigos' },
    help: 'WASD  andar   ·   Shift  correr   ·   C  câmera   ·   Espaço  interagir   ·   1 2 3  gestos',
    symbols: [
      { name: 'Medalha 01 do CMB',      desc: 'Primeiro lugar da turma no Colégio Militar de Brasília!' },
      { name: 'Varinha da Grifinória',  desc: 'Coragem, dedicação e magia para a vida adulta.' },
      { name: 'Estetoscópio Dourado',   desc: 'Símbolo do sonho: Medicina!' }
    ],
    npcs: [
      {
        id: 'hermione',
        name: 'Hermione Granger',
        line: '01 da turma no CMB?! Até eu fiquei impressionada, Ana! Com essa dedicação, Medicina já tem o seu nome escrito.'
      },
      {
        id: 'dumbledore',
        name: 'Alvo Dumbledore',
        line: 'São as nossas escolhas que revelam quem realmente somos. Que a vida adulta seja brilhante — e a Grifinória sempre torce por você!'
      },
      {
        id: 'eleven',
        name: 'Eleven',
        line: 'Amigos não mentem: você vai arrasar em Medicina. Se aparecer algum vestibular difícil, a gente vira o jogo juntos!'
      },
      {
        id: 'dustin',
        name: 'Dustin Henderson',
        line: 'Câmbio, Dra. Ana! De Recife a Maceió até Brasília, essa campanha foi épica. Vai com tudo para Medicina, câmbio e desligo!'
      }
    ],
    stageLocked: n => (n === 1 ? 'O palco de Medicina ainda está apagado. Falta 1 missão.' : `O palco de Medicina ainda está apagado. Faltam ${n} missões.`),
    stageReady: 'Tudo pronto! Chegue ao palco de Medicina e aperte Espaço!',
    symbolsDone: 'Os 3 símbolos da nova fase foram reunidos!',
    alliesDone: 'Todos os amigos deixaram sua mensagem!'
  },

  finale: {
    badge: 'FORMATURA DO 3ÃO · 01 DO CMB',
    line1: 'Parabéns, Ana!',
    line2: 'De Recife a Maceió, até a formatura em Brasília, vimos você crescer. Que orgulho de ver você como 01 da turma no Colégio Militar de Brasília!',
    line3: 'Agora começa uma nova aventura. Estamos na torcida por Medicina e, aonde quer que você vá, vamos estar ao seu lado.',
    signature: 'Com muito carinho e orgulho · Harry & Família',
    back: 'Passear em Brasília',
    menu: 'Voltar ao início'
  }
}
