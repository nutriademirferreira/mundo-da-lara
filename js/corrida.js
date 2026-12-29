/* =========================================================
   CORRIDA DA LARA — pular e abaixar
   A Lara corre sozinha por um jardim. O que vem pelo chão ela
   PULA; o que vem pendurado ela passa por BAIXO. São dez
   obstáculos e uma chegada.

   TELA CHEIA E DEITADA. O palco ocupa a janela inteira e não há
   botão de jogo: o gesto é o do corpo — dedo deslizando PRA CIMA
   pula, PRA BAIXO abaixa, em qualquer lugar da tela. (Toque
   parado também vale: metade de cima pula, metade de baixo
   abaixa.) O app é instalado travado em pé, então quando a janela
   está em pé o palco gira 90 graus e ela vira o celular.

   SETA SÓ NO COMEÇO. Os dois primeiros obstáculos (um de cada
   tipo) são a aula: vêm com seta, com a voz e com a mãozinha, e
   o mundo PARA na hora certa até ela fazer o gesto. Fez os dois,
   acabou a aula: daí em diante é só o cenário, sem seta, sem
   balão e sem voz — ela lê o obstáculo. A aula volta quando o
   app recarrega (no dia seguinte), junto com a velocidade.

   Feito pra 5 anos, e por isso três folgas são de propósito:
   - o pulo um pouco ADIANTADO vale: fica guardado e sai na hora
     boa (a Lara se encolhe esperando);
   - abaixar dura até o obstáculo passar, sem precisar segurar;
   - esbarrar não pune (regra 5): o obstáculo sai rolando, a
     corrida continua, e só aquela estrelinha não vem.

   Sem arte nova da Lara: ela corre com "lara-espaco2" (de braços
   abertos) e pula com "lara-festa". A RASTEIRA é a mesma figura do
   pulo deitada pra trás — pernas na frente, braços pra trás, rindo —
   com poeira saindo do pé. (A primeira versão achatava a figura de
   correr e desfigurava o rosto dela: não volte pra isso.)

   Os obstáculos parados são SVG daqui; os BICHOS são imagens geradas
   no Canva (img/corrida/), no mesmo 3D da Lara: tartaruga e
   unicórnio pelo chão, passarinho e abelhas pelo ar.
   Bicho vem mais rápido que o chão, porque anda com as próprias
   pernas — por isso cada obstáculo tem a sua velocidade (o.v).

   O QUE FAZ ELA VOLTAR (tudo aqui dentro, nada pune):
   - MUNDOS: Jardim, Praia e Corrida Doce. Cada chegada abre o
     próximo, e o aparelho lembra em qual ela está;
   - MIMOS no caminho (flor, concha, bala) pra pegar pulando e
     deslizando;
   - o ARCO-ÍRIS: pegou, ela monta no unicórnio por uns segundos e
     os obstáculos viram brilho;
   - SEQUÊNCIA: três limpos seguidos e ela ganha rastro e elogio;
   - o CACHORRINHO corre atrás dela e cresce a cada corrida;
   - o DIA passa: a corrida começa de manhã e chega de noite;
   - ABERTURA com a placa do mundo e um botão de começar, e CHEGADA
     com balões pra estourar.

   Não há setTimeout no jogo: contagem, espera entre obstáculos e
   a tela de chegada correm todos pelo relógio do próprio laço, e
   o laço carrega o selo da partida (regra 8).
   ========================================================= */
var Corrida = (function () {
  function $(s) { return document.querySelector(s); }

  var TOTAL = 10;              /* obstáculos por corrida */
  var T_PULO = 1.15;           /* segundos no ar */
  var T_BAIXA = 0.9;           /* segundos abaixada, no mínimo */
  var GUARDA = 0.7;            /* quanto de adiantamento o pulo aceita */
  var T_FALA = 1.75;           /* "Pula!" sai faltando isso pro encontro */

  /* Dificuldade que cresce, igual à Memória: cada chegada deixa a próxima
     corrida um pouco mais rápida, e tudo zera quando o app recarrega — ela
     volta no dia seguinte e ganha a primeira. */
  var nivel = 0, NIVEL_MAX = 3;
  var jaExplicou = false;      /* a explicação falada só na primeira corrida */
  var jaAprendeu = false;      /* passou limpo pelos dois obstáculos da aula */

  var selo = 0;                /* regra 8 */
  var quadro = null;           /* id do requestAnimationFrame */
  var e = null;                /* estado da corrida */
  var segurando = false;       /* dedo ainda encostado depois de abaixar */

  /* ---------- as falas (regra 6: nascem aqui, em literais que o
     gerador de voz enxerga) ---------- */
  function falaPedido(tipo) { return tipo === 'pula' ? 'Pula!' : 'Abaixa!'; }

  /* Os mundos. A ordem é a da viagem; "mimo" é o que ela cata no caminho. */
  var MUNDOS = [
    { id: 'jardim', nome: 'Jardim', mimo: '🌸',
      abre: 'Bem-vinda ao Jardim, Lara!', fim: 'Você atravessou o Jardim!', convite: 'O próximo mundo é o Jardim!' },
    { id: 'praia', nome: 'Praia', mimo: '🐚',
      abre: 'Bem-vinda à Praia, Lara!', fim: 'Você atravessou a Praia!', convite: 'O próximo mundo é a Praia!' },
    { id: 'doces', nome: 'Corrida Doce', mimo: '🍬',
      abre: 'Bem-vinda à Corrida Doce, Lara!', fim: 'Você venceu a Corrida Doce!', convite: 'O próximo mundo é a Corrida Doce!' }
  ];
  /* Coleções: cada acontecimento tem várias falas e sai uma por vez, sem
     repetir a anterior. Nenhuma aponta erro (regra 5). */
  var FALAS = {
    comecar: ['Toque na tela pra começar.'],
    sequencia: ['Três seguidas!', 'Que demais, Lara!', 'Você está voando!', 'Uau, continua assim!', 'Ninguém segura a Lara!'],
    esbarrao: ['Opa! Continua!', 'Não foi nada, vai!', 'Segue correndo!'],
    montar: ['Upa, unicórnio!', 'Segura firme, Lara!', 'Vai, unicórnio!'],
    meio: ['Falta pouco!', 'Já passou da metade!'],
    noite: ['Olha, já é de noite!', 'As estrelas apareceram!'],
    balao: ['Estoura os balões!']
  };
  var ultimaFala = {};
  function dizer(grupo) {
    var lista = FALAS[grupo], i = Math.floor(Math.random() * lista.length);
    if (lista.length > 1 && i === ultimaFala[grupo]) i = (i + 1) % lista.length;
    ultimaFala[grupo] = i;
    Som.falar(lista[i]);
  }
  function todasAsFalas() {
    var t = ['Pula!', 'Abaixa!', 'Três', 'Dois', 'Um', 'Vai!',
             'Deslize o dedo pra cima pra pular, e pra baixo pra abaixar.',
             'Você chegou, Lara!', 'Parabéns, Lara! Você passou por tudo!'];
    MUNDOS.forEach(function (m) { t.push(m.abre, m.fim, m.convite); });
    Object.keys(FALAS).forEach(function (g) { t = t.concat(FALAS[g]); });
    return t;
  }

  /* o que o aparelho lembra entre um dia e outro */
  function lembrar(chave, valor) {
    try {
      if (valor === undefined) return parseInt(localStorage.getItem('lara.corrida.' + chave), 10) || 0;
      localStorage.setItem('lara.corrida.' + chave, String(valor));
    } catch (err) { /* modo privado: joga igual, só não lembra */ }
    return valor || 0;
  }

  /* ---------- desenhos ---------- */
  var SETA_CIMA = '<svg class="corrida-seta" viewBox="0 0 40 40" aria-hidden="true">' +
    '<circle cx="20" cy="20" r="18" fill="#fff" stroke="#2B1B54" stroke-width="3"/>' +
    '<path d="M20 9 L31 22 H24.5 V31 H15.5 V22 H9 Z" fill="#FF5FA2"/></svg>';
  var SETA_BAIXO = '<svg class="corrida-seta" viewBox="0 0 40 40" aria-hidden="true">' +
    '<circle cx="20" cy="20" r="18" fill="#fff" stroke="#2B1B54" stroke-width="3"/>' +
    '<path d="M20 31 L31 18 H24.5 V9 H15.5 V18 H9 Z" fill="#7C4DFF"/></svg>';

  var BAIXOS = [
    /* blocos de brinquedo */
    '<svg viewBox="0 0 120 90" aria-hidden="true">' +
      '<rect x="6" y="46" width="52" height="42" rx="9" fill="#FF8FB8" stroke="#C9306F" stroke-width="3"/>' +
      '<rect x="62" y="46" width="52" height="42" rx="9" fill="#7CC8FF" stroke="#2F7FC4" stroke-width="3"/>' +
      '<rect x="34" y="4" width="52" height="42" rx="9" fill="#FFD35C" stroke="#C98F00" stroke-width="3"/>' +
      '<circle cx="32" cy="67" r="9" fill="#fff" opacity=".75"/><circle cx="88" cy="67" r="9" fill="#fff" opacity=".75"/>' +
      '<path d="M60 14 l4 8 9 1 -7 6 2 9 -8 -5 -8 5 2 -9 -7 -6 9 -1z" fill="#fff" opacity=".85"/></svg>',
    /* tronco deitado */
    '<svg viewBox="0 0 120 90" aria-hidden="true">' +
      '<rect x="4" y="30" width="112" height="56" rx="28" fill="#B9773F" stroke="#7A4A22" stroke-width="3"/>' +
      '<path d="M22 46 h40 M30 62 h34 M18 74 h30" stroke="#8E5A2B" stroke-width="3" stroke-linecap="round"/>' +
      '<ellipse cx="94" cy="58" rx="18" ry="25" fill="#EBC08A" stroke="#7A4A22" stroke-width="3"/>' +
      '<ellipse cx="94" cy="58" rx="9" ry="13" fill="none" stroke="#C89358" stroke-width="3"/>' +
      '<path d="M38 30 c-2 -16 10 -24 22 -22 c-2 12 -8 20 -22 22z" fill="#4CC38A" stroke="#1E8E5E" stroke-width="3"/></svg>',
    /* moita florida */
    '<svg viewBox="0 0 120 90" aria-hidden="true">' +
      '<circle cx="30" cy="62" r="26" fill="#3FBF83"/><circle cx="62" cy="46" r="34" fill="#4CC38A"/>' +
      '<circle cx="94" cy="62" r="24" fill="#3FBF83"/><rect x="8" y="62" width="106" height="26" rx="12" fill="#35A972"/>' +
      '<g fill="#FF8FB8"><circle cx="40" cy="44" r="7"/><circle cx="78" cy="34" r="7"/><circle cx="92" cy="64" r="7"/><circle cx="58" cy="68" r="7"/></g>' +
      '<g fill="#FFE07A"><circle cx="40" cy="44" r="3"/><circle cx="78" cy="34" r="3"/><circle cx="92" cy="64" r="3"/><circle cx="58" cy="68" r="3"/></g></svg>'
  ];
  var ALTOS = [
    /* nuvem de chuva pendurada */
    '<svg viewBox="0 0 150 84" aria-hidden="true">' +
      '<g fill="#F4EEFF" stroke="#8B79C9" stroke-width="3">' +
      '<path d="M30 60 a22 22 0 0 1 4 -43 a30 30 0 0 1 56 -6 a26 26 0 0 1 32 22 a16 16 0 0 1 -4 27z"/></g>' +
      '<g fill="#6FB6FF"><path d="M46 66 q5 9 0 14 q-5 -5 0 -14z"/><path d="M76 66 q5 9 0 14 q-5 -5 0 -14z"/><path d="M106 66 q5 9 0 14 q-5 -5 0 -14z"/></g></svg>',
    /* placa de madeira com estrelas */
    '<svg viewBox="0 0 150 84" aria-hidden="true">' +
      '<rect x="5" y="14" width="140" height="56" rx="14" fill="#E0A45E" stroke="#8A5524" stroke-width="3"/>' +
      '<path d="M18 30 h114 M18 54 h114" stroke="#C4873F" stroke-width="3" stroke-linecap="round"/>' +
      '<g fill="#FFF3B8" stroke="#C98F00" stroke-width="2">' +
      '<path d="M36 28 l4 9 10 1 -8 7 3 10 -9 -6 -9 6 3 -10 -8 -7 10 -1z"/>' +
      '<path d="M114 28 l4 9 10 1 -8 7 3 10 -9 -6 -9 6 3 -10 -8 -7 10 -1z"/></g></svg>',
    /* varal de bandeirinhas */
    '<svg viewBox="0 0 150 84" aria-hidden="true">' +
      '<rect x="3" y="10" width="144" height="16" rx="8" fill="#B9773F" stroke="#7A4A22" stroke-width="3"/>' +
      '<g stroke="#2B1B54" stroke-width="2" stroke-linejoin="round">' +
      '<path d="M14 26 h26 l-13 34z" fill="#FF8FB8"/><path d="M48 26 h26 l-13 34z" fill="#FFD35C"/>' +
      '<path d="M82 26 h26 l-13 34z" fill="#7CC8FF"/><path d="M116 26 h26 l-13 34z" fill="#5BE7BC"/></g></svg>'
  ];
  /* ---------- os bichos ---------- */
  function bicho(nome) { return '<img class="c-bicho" src="img/corrida/' + nome + '.webp" alt="" draggable="false">'; }
  var TARTARUGA = bicho('tartaruga'), UNICORNIO = bicho('unicornio'), PASSARO = bicho('passaro');
  var ABELHAS = '<div class="c-enxame">' + bicho('abelha') + bicho('abelha') + bicho('abelha') + '</div>';

  /* A lista de cada gesto. O primeiro de cada uma é o da AULA: parado e
     simples, pra seta não disputar atenção com bicho se mexendo.
       alt  = altura em relação à Lara     prop = largura / altura
       larg = largura em relação à Lara    vel  = quanto mais rápido que o chão
       pendura = vem em cordas do alto     classe = animação do conjunto */
  var FIGURAS = {
    pula: [
      { arte: BAIXOS[0], alt: 0.34, prop: 4 / 3 },
      { arte: BAIXOS[1], alt: 0.34, prop: 4 / 3 },
      { arte: BAIXOS[2], alt: 0.34, prop: 4 / 3 },
      { arte: TARTARUGA, alt: 0.36, prop: 689 / 420, vel: 1.12, classe: 'corrida-obst--anda' },
      { arte: UNICORNIO, alt: 0.5, prop: 608 / 420, vel: 1.28, classe: 'corrida-obst--trota' }
    ],
    abaixa: [
      { arte: ALTOS[1], larg: 0.82, pendura: true },
      { arte: ALTOS[0], larg: 0.82, pendura: true },
      { arte: ALTOS[2], larg: 0.82, pendura: true },
      { arte: PASSARO, larg: 0.6, prop: 487 / 420, vel: 1.3, classe: 'corrida-obst--voa' },
      { arte: ABELHAS, larg: 0.9, prop: 2.1, vel: 1.15, classe: 'corrida-obst--voa' }
    ]
  };

  var CHEGADA =
    '<svg viewBox="0 0 120 200" preserveAspectRatio="xMidYMax meet" aria-hidden="true">' +
      '<rect x="12" y="20" width="9" height="180" rx="4" fill="#fff" stroke="#2B1B54" stroke-width="3"/>' +
      '<rect x="99" y="20" width="9" height="180" rx="4" fill="#fff" stroke="#2B1B54" stroke-width="3"/>' +
      '<rect x="6" y="14" width="108" height="34" rx="10" fill="#FFC63C" stroke="#2B1B54" stroke-width="3"/>' +
      '<path d="M60 19 l4 8 9 1 -7 6 2 9 -8 -5 -8 5 2 -9 -7 -6 9 -1z" fill="#fff"/>' +
      '<g stroke="#2B1B54" stroke-width="2"><circle cx="10" cy="12" r="11" fill="#FF8FB8"/><circle cx="110" cy="12" r="11" fill="#7CC8FF"/></g></svg>';

  /* ---------- medidas do palco ---------- */
  function medir() {
    /* A janela, e não a coluna do app (que tem 520px de teto): o jogo é
       tela cheia. Janela em pé = palco girado, e aí largura e altura do
       jogo são as da janela trocadas. */
    var jl = window.innerWidth, ja = window.innerHeight;
    var giro = $('#corrida-giro');
    e.deitado = ja > jl;
    giro.classList.toggle('is-girado', e.deitado);
    giro.style.width = (e.deitado ? ja : jl) + 'px';
    giro.style.height = (e.deitado ? jl : ja) + 'px';
    giro.style.transform = e.deitado ? 'translateX(' + jl + 'px) rotate(90deg)' : 'none';

    var L = e.deitado ? ja : jl, A = e.deitado ? jl : ja;
    if (!L || !A) return false;
    e.L = L; e.A = A;
    e.chao = Math.round(A * 0.12);                         /* onde os pés pisam, a partir de baixo */
    e.hLara = Math.max(96, Math.min(A * 0.46, 300));
    e.xLara = Math.round(L * 0.24);                        /* centro dela */
    e.v0 = L * (0.34 + 0.04 * nivel);                      /* px por segundo, na largada */
    if (!e.v) e.v = e.v0;
    e.pico = e.hLara * 0.9;
    e.vaoAlto = e.hLara * 0.72;                            /* por baixo disso só de rasteira */
    var lara = $('#corrida-lara');
    lara.style.height = Math.round(e.hLara) + 'px';
    lara.style.left = e.xLara + 'px';
    lara.style.bottom = e.chao + 'px';
    var pet = $('#corrida-pet');
    e.hPet = e.hLara * (0.24 + 0.03 * Math.min(e.vezes, 6));     /* cresce a cada corrida */
    pet.style.height = Math.round(e.hPet) + 'px';
    pet.style.left = Math.round(e.xLara - e.hLara * 0.6) + 'px';
    pet.style.bottom = e.chao + 'px';
    var sombra = $('#corrida-sombra');
    sombra.style.left = e.xLara + 'px';
    sombra.style.bottom = (e.chao - 6) + 'px';
    sombra.style.width = Math.round(e.hLara * 0.5) + 'px';
    return true;
  }

  /* ---------- começar ---------- */
  function sortearTipos() {
    /* os dois primeiros ensinam os dois gestos; depois sorteia sem deixar
       três iguais em fila, senão vira apertar sempre o mesmo botão */
    var t = Math.random() < 0.5 ? ['pula', 'abaixa'] : ['abaixa', 'pula'];
    while (t.length < TOTAL) {
      var n = t.length, novo = Math.random() < 0.5 ? 'pula' : 'abaixa';
      if (t[n - 1] === novo && t[n - 2] === novo) novo = novo === 'pula' ? 'abaixa' : 'pula';
      t.push(novo);
    }
    return t;
  }

  function iniciar() {
    cancelar();
    var meu = selo;
    e = {
      fase: 'abertura', relogio: 0, passo: -1, espera: 0,
      mundo: lembrar('mundo') % MUNDOS.length, vezes: lembrar('vezes'),
      itens: [], mimos: 0, seq: 0, montada: 0, arco: false, petY: 0, faisca: 0, avisouNoite: false,
      tipos: sortearTipos(), proximo: 0, obst: null, chegada: null,
      resolvidos: 0, limpos: 0, andado: 0, intervalo: 0, fim: 0,
      modo: 'chao', tPulo: 0, tBaixa: 0, guardado: false, y: 0, tropeco: 0,
      parado: false, aula: { pula: jaAprendeu, abaixa: jaAprendeu },
      baralho: { pula: [], abaixa: [] }, po: 0, pouso: 0
    };
    segurando = false;

    var palco = $('#corrida-palco');
    Array.prototype.slice.call(palco.querySelectorAll('.corrida-obst, .corrida-brilho, .corrida-festa, .corrida-po, .corrida-mimo, .corrida-bexiga')).forEach(function (o) { o.remove(); });
    $('#corrida-fim').hidden = true;
    $('#corrida-aviso').hidden = true;
    $('#corrida-fio').style.width = '0%';
    palco.classList.remove('is-correndo', 'is-combo', 'is-montada');
    var m = MUNDOS[e.mundo];
    MUNDOS.forEach(function (x) { palco.classList.toggle('corrida-palco--' + x.id, x === m); });
    $('#corrida-mimos').textContent = '0';
    $('#corrida-mimo-icone').textContent = m.mimo;
    $('#corrida-abre-icone').textContent = m.mimo;
    $('#corrida-abre-nome').textContent = m.nome;
    $('#corrida-abre').hidden = false;
    Trilha.preparar(m.id);                 /* as notas dos instrumentos chegam antes da largada */
    pose('chao');
    mao(null);
    medir();
    desenhar();

    /* a abertura fala o mundo e convida; a explicação dos gestos só na
       primeira corrida do dia */
    Som.falar(m.abre, { atraso: 350 });
    if (!jaExplicou) {
      jaExplicou = true;
      Som.falar('Deslize o dedo pra cima pra pular, e pra baixo pra abaixar.', { enfileirar: true });
    }
    Som.falar(FALAS.comecar[0], { enfileirar: true });

    var antes = 0;
    function laco(agora) {
      if (meu !== selo) return;
      var dt = antes ? Math.min((agora - antes) / 1000, 0.05) : 0;   /* aba que voltou não dá salto */
      antes = agora;
      if (!e.L && !medir()) { quadro = requestAnimationFrame(laco); return; }
      andar(dt);
      desenhar();
      quadro = requestAnimationFrame(laco);
    }
    quadro = requestAnimationFrame(laco);
  }

  /* ela tocou no botão (ou em qualquer lugar da abertura): contagem */
  function comecar() {
    if (!e || e.fase !== 'abertura') return;
    $('#corrida-abre').hidden = true;
    e.fase = 'contagem'; e.espera = e.relogio + 0.25; e.passo = -1;
    Som.tocar('toque');
  }

  function cancelar() {
    selo++;
    Trilha.parar();
    if (quadro) cancelAnimationFrame(quadro);
    quadro = null;
    segurando = false;
  }

  /* ---------- o que aparece ---------- */
  function aviso(texto, classe) {
    var el = $('#corrida-aviso');
    el.textContent = texto;
    el.className = 'corrida-aviso' + (classe ? ' ' + classe : '');
    el.hidden = false;
    void el.offsetWidth;                   /* reinicia o pulinho */
    el.classList.add('is-on');
  }
  /* a mãozinha da aula: mostra o gesto, pra cima ou pra baixo */
  function mao(tipo) {
    var el = $('#corrida-mao');
    el.hidden = !tipo;
    el.className = 'corrida-mao' + (tipo ? ' corrida-mao--' + tipo : '');
    el.firstChild.textContent = tipo === 'abaixa' ? '👇' : '👆';
  }
  function pose(nome) {
    var lara = $('#corrida-lara');
    lara.classList.toggle('is-pulo', nome === 'pulo' || nome === 'festa');
    lara.classList.toggle('is-baixa', nome === 'baixa');
    lara.classList.toggle('is-pronta', nome === 'pronta');
    lara.classList.toggle('is-festa', nome === 'festa');
    lara.classList.toggle('is-montada', nome === 'montada');
  }

  /* poeirinha no pé: correndo, pousando e, bem mais, na rasteira */
  function poeira(qtd, forte) {
    var palco = $('#corrida-palco');
    for (var i = 0; i < qtd; i++) {
      var p = document.createElement('i');
      p.className = 'corrida-po' + (forte ? ' corrida-po--forte' : '');
      var t = e.hLara * (0.05 + Math.random() * (forte ? 0.09 : 0.05));
      p.style.width = p.style.height = t.toFixed(0) + 'px';
      p.style.left = (e.xLara + e.hLara * (forte ? 0.28 : -0.08) + (Math.random() - 0.5) * e.hLara * 0.16).toFixed(0) + 'px';
      p.style.bottom = (e.chao - 4 + Math.random() * e.hLara * 0.05).toFixed(0) + 'px';
      p.addEventListener('animationend', function (ev) { ev.target.remove(); });
      palco.appendChild(p);
    }
  }

  /* tira a próxima figura de um baralho embaralhado: todas aparecem antes
     de alguma repetir, e a mesma nunca vem duas vezes seguidas */
  function sortearFigura(tipo, ensina) {
    var lista = FIGURAS[tipo];
    if (ensina) return lista[0];
    var b = e.baralho[tipo];
    if (!b.length) {
      b = Jogo.embaralhar(lista.map(function (f, i) { return i; }));
      if (b[b.length - 1] === e.ultima && b.length > 1) b.unshift(b.pop());
      e.baralho[tipo] = b;
    }
    e.ultima = b.pop();
    return lista[e.ultima];
  }

  function novoObstaculo(tipo) {
    var el = document.createElement('div');
    var larg, alt;
    var ensina = !e.aula[tipo];            /* seta só enquanto ela não aprendeu este gesto */
    var f = sortearFigura(tipo, ensina);
    if (tipo === 'pula') {
      alt = e.hLara * f.alt; larg = alt * f.prop;
      el.className = 'corrida-obst corrida-obst--baixo';
      el.style.bottom = e.chao + 'px';
      el.style.height = Math.round(alt) + 'px';
      el.innerHTML = (ensina ? SETA_CIMA : '') + f.arte;
    } else if (f.pendura) {
      larg = e.hLara * f.larg; alt = 0;
      el.className = 'corrida-obst corrida-obst--alto';
      el.style.height = Math.round(e.A - e.chao - e.vaoAlto) + 'px';
      el.innerHTML = '<span class="corrida-corda"></span><span class="corrida-corda corrida-corda--2"></span>' +
                     '<div class="corrida-pendente">' + (ensina ? SETA_BAIXO : '') + f.arte + '</div>';
    } else {
      /* bicho que voa: sem corda, na altura do rosto dela */
      larg = e.hLara * f.larg; alt = larg / f.prop;
      el.className = 'corrida-obst corrida-obst--ar';
      el.style.bottom = Math.round(e.chao + e.vaoAlto) + 'px';
      el.style.height = Math.round(alt) + 'px';
      el.innerHTML = '<div class="corrida-pendente">' + (ensina ? SETA_BAIXO : '') + f.arte + '</div>';
    }
    if (f.classe) el.className += ' ' + f.classe;
    el.style.width = Math.round(larg) + 'px';
    $('#corrida-palco').appendChild(el);
    return { tipo: tipo, el: el, larg: larg, alt: alt, vel: f.vel || 1, v: e.v * (f.vel || 1),
             x: e.L + larg, meia: larg * (tipo === 'pula' ? 0.24 : 0.30),
             ensina: ensina, falou: false, bateu: false, resolvido: false };
  }

  /* ---------- mimos no caminho ---------- */
  function novoItem(x, y, vel, tipo) {
    var el = document.createElement('span');
    el.className = 'corrida-mimo' + (tipo === 'arco' ? ' corrida-mimo--arco' : '');
    el.textContent = tipo === 'arco' ? '🌈' : MUNDOS[e.mundo].mimo;
    var t = e.hLara * (tipo === 'arco' ? 0.3 : 0.15);
    el.style.fontSize = t.toFixed(0) + 'px';
    el.style.bottom = e.chao + 'px';
    $('#corrida-palco').appendChild(el);
    e.itens.push({ el: el, x: x, y: y, vel: vel, tipo: tipo || 'mimo', meio: t / 2 });
  }
  /* uma fileira que acompanha o obstáculo: em arco por cima do que se pula
     (na curva exata do pulo dela), rasteira por baixo do que voa */
  function mimosDo(o) {
    if (o.ensina) return;                  /* na aula, só a seta */
    [-0.3, -0.15, 0, 0.15, 0.3].forEach(function (tau) {
      var y = e.hLara * 0.2;
      if (o.tipo === 'pula') { var t = 0.5 - tau / T_PULO; y = 4 * e.pico * t * (1 - t) + e.hLara * 0.45; }
      novoItem(o.x - o.v * tau, y, o.vel);
    });
  }
  function fileiraNoChao() {
    for (var i = 0; i < 3; i++) novoItem(e.L + e.hLara * (0.3 + i * 0.32), e.hLara * 0.42, 1);
  }
  function andarItens(dt) {
    var centro = e.y + e.hLara * (e.modo === 'baixa' ? 0.25 : 0.5);
    for (var i = e.itens.length - 1; i >= 0; i--) {
      var it = e.itens[i];
      it.x -= e.v * it.vel * dt;
      var perto = Math.abs(it.x - e.xLara) < e.hLara * 0.2 &&
                  (e.montada > 0 || Math.abs(it.y - centro) < e.hLara * 0.42);
      if (perto) {
        it.el.classList.add('is-pego');
        it.el.addEventListener('animationend', function (ev) { ev.target.remove(); });
        e.itens.splice(i, 1);
        if (it.tipo === 'arco') montar();
        else { e.mimos++; $('#corrida-mimos').textContent = e.mimos; Som.tocar('mimo'); }
      } else if (it.x < -e.hLara) { it.el.remove(); e.itens.splice(i, 1); }
    }
  }

  /* ---------- o arco-íris: montar no unicórnio ---------- */
  function montar() {
    e.montada = 6.5; e.modo = 'chao'; e.y = 0; e.guardado = false;
    pose('montada');
    $('#corrida-palco').classList.add('is-montada');
    Som.tocar('fanfarra');
    dizer('montar');
  }
  function desmontar() {
    e.montada = 0;
    $('#corrida-palco').classList.remove('is-montada');
    pose('chao'); poeira(5, false);
  }
  function faisca(emoji) {
    var p = document.createElement('i');
    p.className = 'corrida-po corrida-po--faisca';
    p.textContent = emoji;
    p.style.fontSize = (e.hLara * 0.11).toFixed(0) + 'px';
    p.style.left = (e.xLara - e.hLara * 0.25).toFixed(0) + 'px';
    p.style.bottom = (e.chao + e.y + e.hLara * (0.15 + Math.random() * 0.55)).toFixed(0) + 'px';
    p.addEventListener('animationend', function (ev) { ev.target.remove(); });
    $('#corrida-palco').appendChild(p);
  }

  function novaChegada() {
    var el = document.createElement('div');
    el.className = 'corrida-obst corrida-obst--chegada';
    el.style.bottom = e.chao + 'px';
    el.style.height = Math.round(Math.min(e.hLara * 1.45, e.A - e.chao - 8)) + 'px';
    el.style.width = Math.round(e.hLara * 0.8) + 'px';
    el.innerHTML = CHEGADA;
    $('#corrida-palco').appendChild(el);
    return { el: el, larg: e.hLara * 0.8, x: e.L + e.hLara };
  }

  /* ---------- os dois gestos ---------- */
  function pular() {
    if (!e || e.fase !== 'correndo' || e.modo === 'pulo' || e.montada > 0) return;
    if (e.parado) {                                        /* a aula espera o gesto CERTO */
      if (e.obst.tipo !== 'pula') return;
      e.parado = false; mao(null); decolar(); return;
    }
    if (e.modo === 'baixa') return;                        /* abaixada não pula: um gesto por vez */
    var o = e.obst;
    if (o && !o.resolvido && o.tipo === 'pula') {
      var falta = (o.x - e.xLara) / o.v;                   /* segundos até ficarem alinhadas */
      if (falta > T_PULO / 2 && falta <= T_PULO / 2 + GUARDA) {
        e.guardado = true; pose('pronta'); Som.tocar('toque');
        return;
      }
    }
    decolar();
  }
  function decolar() {
    e.guardado = false; e.modo = 'pulo'; e.tPulo = 0;
    pose('pulo'); Som.tocar('pulo');
  }
  function abaixar() {
    if (!e || e.fase !== 'correndo' || e.modo === 'pulo' || e.montada > 0) return;
    if (e.parado) {
      if (e.obst.tipo !== 'abaixa') return;
      e.parado = false; mao(null);
    }
    e.guardado = false;
    if (e.modo !== 'baixa') { Som.tocar('rasteira'); poeira(4, true); }
    e.modo = 'baixa'; e.tBaixa = T_BAIXA;
    pose('baixa');
  }

  /* ---------- um passo do relógio ---------- */
  function andar(dt) {
    e.relogio += dt;

    if (e.fase === 'abertura') return;      /* espera o toque dela */

    if (e.fase === 'contagem') {
      /* 3, 2, 1, Vai! — um por 0,85 s, contados no relógio do laço */
      var passo = Math.floor((e.relogio - e.espera) / 0.85);
      if (e.relogio >= e.espera && passo !== e.passo && passo <= 3) {
        e.passo = passo;
        var falas = ['Três', 'Dois', 'Um', 'Vai!'];
        aviso(['3', '2', '1', 'Vai!'][passo], 'corrida-aviso--conta');
        Som.tocar(passo === 3 ? 'estrela' : 'toque');
        Som.falar(falas[passo]);
      }
      if (passo >= 4) {
        e.fase = 'correndo'; e.intervalo = 0.5;
        Trilha.tocar(MUNDOS[e.mundo].id);
        $('#corrida-aviso').hidden = true;
        $('#corrida-palco').classList.add('is-correndo');
      }
      return;
    }

    if (e.fase === 'fim') {
      /* a festa primeiro, o cartão depois */
      if (e.fim > 0) { e.fim -= dt; if (e.fim <= 0) mostrarFim(); }
      return;
    }

    /* --- correndo --- */
    if (e.parado) return;                  /* a aula segura o mundo até o gesto certo */
    Trilha.passo(e.montada > 0);           /* a música anda com a corrida e acelera no unicórnio */
    /* a corrida vai apertando o passo aos poucos: no fim está 18% mais rápida */
    e.v = e.v0 * (1 + 0.18 * e.resolvidos / TOTAL) * (e.montada > 0 ? 1.25 : 1);
    andarItens(dt);
    e.petY += (e.y * 0.55 - e.petY) * Math.min(1, dt * 7);          /* o cachorrinho pula atrasado */
    /* rastro: arco-íris montada, brilho na sequência */
    e.faisca -= dt;
    if (e.faisca <= 0 && (e.montada > 0 || e.seq >= 3)) {
      faisca(e.montada > 0 ? ['💖', '💜', '💙', '💛'][Math.floor(Math.random() * 4)] : '✨');
      e.faisca = e.montada > 0 ? 0.05 : 0.11;
    }
    if (e.montada > 0) {
      e.montada -= dt;
      /* não desmonta em cima de um obstáculo: espera ele passar */
      var perto = e.obst && !e.obst.resolvido && (e.obst.x - e.xLara) / e.obst.v < 1.6;
      if (e.montada <= 0) { if (perto) e.montada = 0.05; else desmontar(); }
    }
    e.andado += e.v * dt;
    if (e.tropeco > 0) e.tropeco -= dt;
    if (e.pouso > 0) { e.pouso -= dt; if (e.pouso <= 0) $('#corrida-lara').classList.remove('is-pouso'); }
    e.po -= dt;
    if (e.po <= 0 && e.modo !== 'pulo') {
      if (e.modo === 'baixa') { poeira(2, true); e.po = 0.06; }
      else { poeira(1, false); e.po = 0.2; }
    }

    if (e.modo === 'pulo') {
      e.tPulo += dt;
      var t = e.tPulo / T_PULO;
      if (t >= 1) {
        e.modo = 'chao'; e.y = 0; pose('chao');
        poeira(4, false); e.pouso = 0.16; $('#corrida-lara').classList.add('is-pouso'); Som.tocar('pouso');
      }
      else e.y = 4 * e.pico * t * (1 - t);
    } else if (e.modo === 'baixa') {
      e.tBaixa -= dt;
      /* fica abaixada enquanto a coisa pendurada não passou — ela não
         precisa adivinhar quanto tempo segurar */
      var o2 = e.obst;
      var vindo = o2 && o2.tipo === 'abaixa' && !o2.resolvido && (o2.x - e.xLara) / o2.v < 1.9;
      if (e.tBaixa <= 0 && !vindo && !segurando) { e.modo = 'chao'; pose('chao'); }
    }

    var o = e.obst;
    if (o) {
      o.v = e.v * o.vel;
      o.x -= o.v * dt;
      var dx = o.x - e.xLara;
      var falta = dx / o.v;

      /* só na aula: balão, voz e mãozinha. Depois dela o obstáculo vem calado */
      if (o.ensina && !o.falou && falta <= T_FALA) {
        o.falou = true;
        aviso(o.tipo === 'pula' ? 'Pula!' : 'Abaixa!', o.tipo === 'pula' ? 'corrida-aviso--pula' : 'corrida-aviso--abaixa');
        Som.falar(falaPedido(o.tipo));
        mao(o.tipo);
      }
      if (e.guardado && falta <= T_PULO / 2) decolar();
      /* a aula: chegou a hora boa e ela ainda não fez o gesto — o mundo para
         e espera. Só no chão: pulo adiantado demais segue o jogo normal, e a
         aula desse gesto fica pro próximo obstáculo igual */
      if (o.ensina && !o.bateu && !o.resolvido && e.modo === 'chao' && !e.guardado && e.montada <= 0 &&
          falta > 0 && falta <= (o.tipo === 'pula' ? T_PULO / 2 : 0.85)) {
        e.parado = true; pose('chao'); return;
      }

      /* encontro: a faixa do meio dela contra a faixa do meio do obstáculo */
      var alcance = o.meia + e.hLara * 0.07;
      if (!o.bateu && !o.resolvido && Math.abs(dx) < alcance) {
        if (e.montada > 0) {               /* montada, o obstáculo vira brilho */
          if (!o.magia) { o.magia = true; o.el.classList.add('is-magia'); Som.tocar('magia'); }
        } else {
          var passou = o.tipo === 'pula' ? e.y > o.alt * 0.78 : e.modo === 'baixa';
          if (!passou) esbarrar(o);
        }
      }
      if (!o.resolvido && dx < -alcance) resolver(o);
      if (o.x < -o.larg) {
        o.el.remove(); e.obst = null; e.intervalo = 0.55 + Math.random() * 0.5;
        /* no meio da corrida, uma vez, o arco-íris; fora isso, às vezes, mimos no chão */
        if (!e.arco && e.proximo >= 4 && e.proximo < TOTAL - 1 && e.aula.pula && e.aula.abaixa) {
          e.arco = true; e.intervalo += 0.9;
          novoItem(e.L + e.hLara * 0.4, e.hLara * 0.5, 1, 'arco');
        } else if (Math.random() < 0.5) { e.intervalo += 0.35; fileiraNoChao(); }
      }
    } else if (!e.chegada) {
      e.intervalo -= dt;
      if (e.intervalo <= 0) {
        if (e.proximo < TOTAL) { e.obst = novoObstaculo(e.tipos[e.proximo++]); mimosDo(e.obst); }
        else e.chegada = novaChegada();
      }
    }

    if (e.chegada) {
      e.chegada.x -= e.v * dt;
      if (e.chegada.x <= e.xLara + e.hLara * 0.1) chegar();
    }
  }

  function esbarrar(o) {
    /* sem som de errado e sem vermelho (regra 5): o obstáculo sai do
       caminho e ela segue correndo */
    o.bateu = true;
    o.el.classList.add('is-batido');
    e.tropeco = 0.5;
    e.guardado = false;
    e.seq = 0;
    $('#corrida-palco').classList.remove('is-combo');
    /* o "ó-ou" de quem deixou cair a estrelinha — pedido do papai. Curto e
       engraçado, sem vermelho e sem tirar nada do que ela já tem */
    Som.tocar('ops');
    faisca('💫');
    if (!o.ensina) dizer('esbarrao');
  }

  function resolver(o) {
    o.resolvido = true;
    e.resolvidos++;
    mao(null);
    $('#corrida-aviso').hidden = true;
    if (o.ensina && !o.bateu) {
      e.aula[o.tipo] = true;
      if (e.aula.pula && e.aula.abaixa) jaAprendeu = true;
    }
    $('#corrida-fio').style.width = Math.round(e.resolvidos / (TOTAL + 1) * 100) + '%';
    if (!o.bateu) {
      e.seq++;
      if (e.seq === 3) $('#corrida-palco').classList.add('is-combo');
      if (e.seq % 3 === 0) dizer('sequencia');
      else if (e.resolvidos === 5) dizer('meio');
      else if (e.resolvidos === 8 && !e.avisouNoite) { e.avisouNoite = true; dizer('noite'); }
      e.limpos++;
      Jogo.ganharEstrela();
      Som.tocar('estrela');
      var brilho = document.createElement('img');
      brilho.className = 'corrida-brilho';
      brilho.src = 'img/estrela.webp'; brilho.alt = '';
      brilho.style.left = e.xLara + 'px';
      brilho.style.bottom = Math.round(e.chao + e.hLara) + 'px';
      brilho.addEventListener('animationend', function () { brilho.remove(); });
      $('#corrida-palco').appendChild(brilho);
    }
  }

  function chegar() {
    e.fase = 'fim'; e.fim = 1.5;
    Trilha.parar();
    e.modo = 'chao'; e.y = 0; e.guardado = false;
    if (nivel < NIVEL_MAX) nivel++;
    if (e.montada > 0) desmontar();
    e.proximoMundo = (e.mundo + 1) % MUNDOS.length;
    lembrar('mundo', e.proximoMundo);
    lembrar('vezes', e.vezes + 1);
    $('#corrida-palco').classList.remove('is-correndo', 'is-combo');
    $('#corrida-fio').style.width = '100%';
    pose('festa');
    mao(null);
    Som.tocar('fanfarra');
    festa(34);
    baloes(9);
  }

  /* Confete próprio, dentro do palco: o do app cai pra BAIXO DA JANELA, e
     com o palco girado isso é cair de lado */
  function festa(qtd) {
    var palco = $('#corrida-palco'), EMOJIS = ['⭐', '🎉', '✨', '💛', '🌈', '🎈', '🩷'];
    for (var i = 0; i < qtd; i++) {
      var p = document.createElement('b');
      p.className = 'corrida-festa';
      p.textContent = EMOJIS[Math.floor(Math.random() * EMOJIS.length)];
      p.style.left = (Math.random() * 96) + '%';
      p.style.fontSize = (18 + Math.random() * 20) + 'px';
      p.style.animationDuration = (1.5 + Math.random() * 1.2) + 's';
      p.style.animationDelay = (Math.random() * 0.4) + 's';
      p.addEventListener('animationend', function (ev) { ev.target.remove(); });
      palco.appendChild(p);
    }
  }

  /* balões que sobem na chegada: ela estoura com o dedo */
  function baloes(qtd) {
    var palco = $('#corrida-palco'), CORES = ['🎈', '🎈', '🎈', '🪅', '🎈'];
    for (var i = 0; i < qtd; i++) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'corrida-bexiga';
      b.setAttribute('aria-label', 'Estourar balão');
      b.textContent = CORES[i % CORES.length];
      b.style.left = (6 + (i * 88 / qtd) + Math.random() * 4) + '%';
      b.style.animationDuration = (7 + Math.random() * 5) + 's';
      b.style.animationDelay = (Math.random() * 2.5) + 's';
      b.style.filter = 'hue-rotate(' + Math.round(Math.random() * 300) + 'deg)';
      b.addEventListener('animationend', function (ev) { if (ev.animationName === 'corridaBexiga') ev.target.remove(); });
      palco.appendChild(b);
    }
  }
  function estourar(b) {
    if (b.classList.contains('is-pop')) return;
    b.style.transform = getComputedStyle(b).transform;     /* estoura onde está, não lá embaixo */
    b.classList.add('is-pop'); b.textContent = '✨'; b.style.filter = '';
    Som.tocar('estrela');
    b.addEventListener('animationend', function () { b.remove(); });
  }

  function mostrarFim() {
    var perfeito = e.limpos === TOTAL;
    var m = MUNDOS[e.mundo], prox = MUNDOS[e.proximoMundo];
    var fala = perfeito ? 'Parabéns, Lara! Você passou por tudo!' : m.fim;
    $('#corrida-fim-titulo').textContent = perfeito ? 'Passou por tudo!' : m.fim;
    $('#corrida-fim-mimos').textContent = m.mimo + ' × ' + e.mimos;
    $('#corrida-denovo-nome').textContent = prox.mimo + ' ' + prox.nome;
    $('#corrida-fim-som').dataset.falar = fala;
    var caixa = $('#corrida-fim-estrelas');
    caixa.innerHTML = '';
    for (var i = 0; i < e.limpos; i++) {
      var s = document.createElement('img');
      s.src = 'img/estrela.webp'; s.alt = '';
      s.style.animationDelay = (i * 0.07) + 's';
      caixa.appendChild(s);
    }
    $('#corrida-fim').hidden = false;
    Som.falar(fala, { atraso: 200 });
    Som.falar(prox.convite, { enfileirar: true });
    Som.falar(FALAS.balao[0], { enfileirar: true });
  }

  /* ---------- pôr na tela ---------- */
  function desenhar() {
    if (!e || !e.L) return;
    var palco = $('#corrida-palco');
    palco.style.setProperty('--longe', (-e.andado * 0.12).toFixed(1) + 'px');
    palco.style.setProperty('--morro', (-e.andado * 0.35).toFixed(1) + 'px');
    palco.style.setProperty('--meio', (-e.andado * 0.62).toFixed(1) + 'px');
    palco.style.setProperty('--perto', (-e.andado).toFixed(1) + 'px');
    palco.style.setProperty('--frente', (-e.andado * 1.35).toFixed(1) + 'px');

    /* o dia passa: manhã na largada, fim de tarde no meio, noite na chegada */
    var p = e.fase === 'fim' ? 1 : (e.resolvidos + (e.obst ? 0.5 : 0)) / TOTAL;
    e.hora = (e.hora || 0) + (p - (e.hora || 0)) * 0.02;
    var noite = Math.max(0, Math.min(1, (e.hora - 0.72) / 0.25));
    var tarde = Math.max(0, Math.min(1, (e.hora - 0.4) / 0.25)) * (1 - noite);
    palco.style.setProperty('--tarde', tarde.toFixed(3));
    palco.style.setProperty('--noite', noite.toFixed(3));
    $('#corrida-pet').style.transform = 'translate3d(-50%,' + (-e.petY).toFixed(1) + 'px,0)';
    for (var i = 0; i < e.itens.length; i++) {
      var it = e.itens[i];
      it.el.style.transform = 'translate3d(' + (it.x - it.meio).toFixed(1) + 'px,' + (-it.y + it.meio).toFixed(1) + 'px,0)';
    }

    var lara = $('#corrida-lara');
    var giro = e.tropeco > 0 ? Math.sin(e.tropeco * 26) * 9 : 0;
    lara.style.transform = 'translate3d(-50%,' + (-e.y).toFixed(1) + 'px,0) rotate(' + giro.toFixed(1) + 'deg)';
    var sombra = $('#corrida-sombra');
    var encolhe = 1 - Math.min(e.y / (e.pico || 1), 1) * 0.5;
    sombra.style.transform = 'translateX(-50%) scale(' + encolhe.toFixed(2) + ')';

    if (e.obst) e.obst.el.style.transform = 'translate3d(' + (e.obst.x - e.obst.larg / 2).toFixed(1) + 'px,0,0)';
    if (e.chegada) e.chegada.el.style.transform = 'translate3d(' + (e.chegada.x - e.chegada.larg / 2).toFixed(1) + 'px,0,0)';
  }

  /* ---------- ligações ---------- */
  function ligar() {
    var palco = $('#corrida-palco');
    if (!palco) return;

    /* O dedo em coordenadas DO JOGO. Com o palco girado, "pra cima" no jogo
       é "pra direita" na janela — sem esta conta o gesto sairia de lado. */
    function alturaNoJogo(ev) { return e && e.deitado ? window.innerWidth - ev.clientX : ev.clientY; }

    var y0 = null;
    palco.addEventListener('pointerdown', function (ev) {
      if (ev.target.closest('button, .corrida-fim, .corrida-abre')) return;    /* voltar e o cartão do fim não são gesto */
      y0 = alturaNoJogo(ev);
    });
    /* decide no MEIO do arrasto, com 22px: esperar o dedo subir custaria o
       tempo que separa pular de esbarrar */
    palco.addEventListener('pointermove', function (ev) {
      if (y0 === null) return;
      var d = alturaNoJogo(ev) - y0;
      if (d < -22) { y0 = null; pular(); }
      else if (d > 22) { y0 = null; segurando = true; abaixar(); }
    });
    palco.addEventListener('pointerup', function (ev) {
      segurando = false;
      if (y0 === null) return;
      /* toque parado: metade de cima pula, metade de baixo abaixa */
      var y = alturaNoJogo(ev); y0 = null;
      if (e && y < e.A / 2) pular(); else abaixar();
    });
    ['pointercancel', 'pointerleave'].forEach(function (n) {
      palco.addEventListener(n, function () { y0 = null; segurando = false; });
    });

    /* teclado, pra quando o papai abrir no computador */
    document.addEventListener('keydown', function (ev) {
      if (!$('#screen-corrida').classList.contains('is-active')) return;
      if (ev.key === 'ArrowUp' || ev.key === ' ') { ev.preventDefault(); if (e && e.fase === 'abertura') comecar(); else if (!ev.repeat) pular(); }
      if (ev.key === 'ArrowDown') { ev.preventDefault(); segurando = true; if (!ev.repeat) abaixar(); }
    });
    document.addEventListener('keyup', function (ev) { if (ev.key === 'ArrowDown') segurando = false; });

    $('#corrida-denovo').addEventListener('click', function () { Som.tocar('toque'); iniciar(); });
    $('#corrida-abre').addEventListener('click', comecar);
    palco.addEventListener('click', function (ev) {
      var b = ev.target.closest('.corrida-bexiga');
      if (b) estourar(b);
    });

    /* girou o aparelho no meio da corrida: o palco se ajeita, o jogo não para */
    window.addEventListener('resize', function () {
      if (e && $('#screen-corrida').classList.contains('is-active')) medir();
    });
  }

  return { iniciar: iniciar, ligar: ligar, cancelar: cancelar, todasAsFalas: todasAsFalas,
           /* só pra ferramenta de teste: o estado e os dois gestos */
           _estado: function () { return e; }, _pular: pular, _abaixar: abaixar, _comecar: comecar };
})();
