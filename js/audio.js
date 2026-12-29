/* =========================================================
   Som do app: voz (pt-BR) + efeitos gerados no Web Audio.
   Nenhum arquivo externo — funciona offline.
   ========================================================= */
var Som = (function () {
  var ligado = localStorage.getItem('lara.som') !== 'off';
  var ctx = null;
  var vozPtBr = null;
  var vozesProntas = false;

  function escolherVoz() {
    if (!('speechSynthesis' in window)) return;
    var vozes = speechSynthesis.getVoices() || [];
    if (!vozes.length) return;
    var pt = vozes.filter(function (v) { return /^pt/i.test(v.lang || ''); });
    var preferidas = ['luciana', 'google português do brasil', 'francisca', 'felipe', 'fernanda', 'joana'];
    for (var i = 0; i < preferidas.length; i++) {
      var achou = pt.find(function (v) { return (v.name || '').toLowerCase().indexOf(preferidas[i]) > -1; });
      if (achou) { vozPtBr = achou; vozesProntas = true; return; }
    }
    vozPtBr = pt.find(function (v) { return /pt[-_]?br/i.test(v.lang); }) || pt[0] || null;
    vozesProntas = !!vozPtBr;
  }

  if ('speechSynthesis' in window) {
    escolherVoz();
    speechSynthesis.onvoiceschanged = escolherVoz;
  }

  function audioCtx() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
      /* iPhone e iPad: sem isto, a chavinha de silencioso do aparelho cala a
         música e os efeitos (Web Audio) e deixa só a voz — parecia que o jogo
         não tinha trilha */
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  /* nota simples com envelope suave */
  function nota(freq, inicio, dur, volume, tipo) {
    var c = audioCtx(); if (!c) return;
    var t = c.currentTime + inicio;
    var osc = c.createOscillator();
    var gan = c.createGain();
    osc.type = tipo || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    gan.gain.setValueAtTime(0.0001, t);
    gan.gain.exponentialRampToValueAtTime(volume || 0.16, t + 0.02);
    gan.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gan); gan.connect(c.destination);
    osc.start(t); osc.stop(t + dur + 0.03);
  }

  /* nota que escorrega de uma altura pra outra: o "boing" do pulo, o "ops" */
  function escorrega(de, para, inicio, dur, volume, tipo) {
    var c = audioCtx(); if (!c) return;
    var t = c.currentTime + inicio;
    var osc = c.createOscillator(), gan = c.createGain();
    osc.type = tipo || 'sine';
    osc.frequency.setValueAtTime(de, t);
    osc.frequency.exponentialRampToValueAtTime(para, t + dur);
    gan.gain.setValueAtTime(0.0001, t);
    gan.gain.exponentialRampToValueAtTime(volume || 0.14, t + 0.02);
    gan.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gan); gan.connect(c.destination);
    osc.start(t); osc.stop(t + dur + 0.03);
  }
  /* chiado curto: o "fsshh" da rasteira */
  var chiado = null;
  function sopro(inicio, dur, volume, grave, agudo) {
    var c = audioCtx(); if (!c) return;
    if (!chiado) {
      chiado = c.createBuffer(1, c.sampleRate, c.sampleRate);
      var d = chiado.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    var t = c.currentTime + inicio;
    var src = c.createBufferSource(), filtro = c.createBiquadFilter(), gan = c.createGain();
    src.buffer = chiado;
    filtro.type = 'bandpass'; filtro.Q.value = 0.9;
    filtro.frequency.setValueAtTime(agudo, t);
    filtro.frequency.exponentialRampToValueAtTime(grave, t + dur);
    gan.gain.setValueAtTime(0.0001, t);
    gan.gain.exponentialRampToValueAtTime(volume, t + 0.03);
    gan.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filtro); filtro.connect(gan); gan.connect(c.destination);
    src.start(t); src.stop(t + dur + 0.03);
  }
  var degrau = 0, ultimoMimo = 0;        /* mimos em fila sobem a escala */

  function tocar(nome) {
    if (!ligado) return;
    switch (nome) {
      case 'pulo':                                     // "boing" subindo
        escorrega(280, 760, 0, 0.22, 0.13, 'triangle');
        escorrega(560, 1320, 0.03, 0.18, 0.05, 'sine');
        break;
      case 'giro':                                     // redemoinho: sopro que sobe e volta
        sopro(0, 0.5, 0.14, 2600, 700);
        escorrega(420, 980, 0, 0.22, 0.07, 'sine'); escorrega(980, 520, 0.22, 0.26, 0.06, 'sine');
        break;
      case 'caixa':                                    // madeira quebrando: estalo + toc grave
        sopro(0, 0.12, 0.26, 600, 2400);
        escorrega(230, 110, 0, 0.11, 0.2, 'triangle');
        nota(1568, 0.05, 0.14, 0.06, 'sine');
        break;
      case 'mola':                                     // boing comprido
        escorrega(220, 1100, 0, 0.42, 0.15, 'triangle');
        escorrega(440, 1760, 0.05, 0.36, 0.05, 'sine');
        break;
      case 'pouso':                                    // pezinho no chão
        escorrega(170, 90, 0, 0.09, 0.12, 'sine');
        break;
      case 'rasteira':                                 // "fsshh" + assobio descendo
        sopro(0, 0.34, 0.16, 500, 3800);
        escorrega(900, 300, 0, 0.26, 0.06, 'sine');
        break;
      case 'ops':                                      // "ó-ou": perdeu a estrelinha, sem susto
        escorrega(160, 70, 0, 0.12, 0.16, 'sine');
        escorrega(494, 440, 0.06, 0.16, 0.12, 'triangle');
        escorrega(392, 262, 0.24, 0.34, 0.12, 'triangle');
        break;
      case 'mimo':                                     // plim que sobe a cada mimo seguido
        var agora = Date.now();
        degrau = agora - ultimoMimo < 600 ? Math.min(degrau + 1, 7) : 0;
        ultimoMimo = agora;
        nota(880 * Math.pow(2, [0, 2, 4, 5, 7, 9, 11, 12][degrau] / 12), 0, 0.12, 0.08, 'sine');
        break;
      case 'magia':                                    // o obstáculo vira brilho
        [1318.5, 1568, 2093, 2637].forEach(function (f, i) { nota(f, i * 0.04, 0.16, 0.07, 'sine'); });
        break;
      case 'acerto':                                   // arpejo alegre subindo
        [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) { nota(f, i * 0.09, 0.28, 0.18, 'triangle'); });
        break;
      case 'erro':                                     // dois "bops" macios, nada agressivo
        nota(300, 0, 0.16, 0.12, 'sine');
        nota(232, 0.14, 0.22, 0.12, 'sine');
        break;
      case 'estrela':
        [1046.5, 1318.5, 1568].forEach(function (f, i) { nota(f, i * 0.06, 0.2, 0.12, 'sine'); });
        break;
      case 'toque':
        nota(660, 0, 0.09, 0.09, 'triangle');
        break;
      case 'fanfarra':
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach(function (f, i) { nota(f, i * 0.12, 0.42, 0.18, 'triangle'); });
        [261.6, 329.6, 392].forEach(function (f, i) { nota(f, 0.55 + i * 0.02, 0.9, 0.12, 'sine'); });
        break;
      case 'zap':
        nota(880, 0, 0.12, 0.1, 'triangle'); nota(1174, 0.1, 0.16, 0.1, 'triangle');
        break;
    }
  }

  /* =========================================================
     VOZ GRAVADA
     As frases do app sao finitas e conhecidas, entao cada uma tem
     um arquivo pronto em audio/. O indice diz qual arquivo e o de
     cada frase. Se a frase nao estiver no indice — palavra nova
     que ainda nao foi gerada — cai no sintetizador do sistema, que
     e feio mas nunca deixa a Lara no mudo.
     ========================================================= */
  var indiceVoz = null;                 /* null = ainda nao carregou */
  var tocandoVoz = null;

  var carregandoVoz = fetch('audio/indice.json')
    .then(function (r) { return r.ok ? r.json() : {}; })
    .catch(function () { return {}; })
    .then(function (j) { indiceVoz = j; return j; });

  function chaveVoz(texto) {
    return String(texto).replace(/\s+/g, ' ').trim().toLowerCase();
  }

  function pararVoz() {
    if (tocandoVoz) { try { tocandoVoz.pause(); } catch (e) {} tocandoVoz = null; }
  }

  /* Fila de verdade. Antes, 'enfileirar' so deixava de cancelar a fala
     anterior — as duas tocavam por cima uma da outra. Na tela de aprender,
     que fala o nome e logo a dica, saia tudo embolado. */
  var fila = [];
  var tocandoFila = false;

  function pararFila() { fila = []; tocandoFila = false; pararVoz(); }

  function proximoDaFila() {
    if (!fila.length) { tocandoFila = false; return; }
    tocandoFila = true;
    var item = fila.shift();
    if (!ligado) { pararFila(); return; }
    var a = new Audio('audio/' + item.arq);
    a.volume = 1;
    tocandoVoz = a;
    a.addEventListener('ended', function () { setTimeout(proximoDaFila, item.pausa || 90); });
    a.addEventListener('error', function () { proximoDaFila(); });
    var comeca = function () { a.play().catch(function () { proximoDaFila(); }); };
    if (item.atraso) setTimeout(comeca, item.atraso); else comeca();
  }

  function enfileirarArquivos(arquivos, opcoes) {
    if (!opcoes.enfileirar) { pararFila(); speechSynthesis.cancel(); }
    arquivos.forEach(function (arq, i) {
      fila.push({ arq: arq, atraso: i === 0 ? (opcoes.atraso || 0) : 0, pausa: opcoes.pausa });
    });
    if (!tocandoFila) proximoDaFila();
  }

  /* devolve true se conseguiu tocar a gravacao */
  function falarGravado(texto, opcoes) {
    if (!indiceVoz) return false;
    var arq = indiceVoz[chaveVoz(texto)];
    if (!arq) return false;
    try { enfileirarArquivos([arq], opcoes); return true; }
    catch (e) { return false; }
  }

  /* Fala montada de pedacos gravados: 'Xis', '2', 'bolinha', '1'.
     Numero muda toda hora e nao da pra gravar a frase inteira, mas da pra
     gravar os pedacos. So vale se TODOS existirem — meia frase gravada e
     meia robotica seria pior que tudo robotico. */
  function falarPedacos(pedacos, opcoes) {
    opcoes = opcoes || {};
    if (!ligado || !pedacos || !pedacos.length) return;
    /* Mesma espera do falar(): sem ela, qualquer fala por pedacos nos
       primeiros instantes do app ia direto pro sintetizador, porque o
       indice ainda estava baixando. No placar da velha isso nunca
       aparecia (o placar so fala no fim da partida), mas a silaba
       escrita fala logo na primeira tela que ela toca. */
    if (!indiceVoz) {
      esperarIndice(function () { falarPedacos(pedacos, opcoes); },
                    function () { falarSintetizado(pedacos.join(' '), opcoes); });
      return;
    }
    var arquivos = [];
    for (var i = 0; i < pedacos.length; i++) {
      var arq = indiceVoz[chaveVoz(pedacos[i])];
      if (!arq) { falarSintetizado(pedacos.join(' '), opcoes); return; }
      arquivos.push(arq);
    }
    enfileirarArquivos(arquivos, opcoes);
  }

  /* O indice ainda esta baixando. Se desistir agora, as primeiras falas
     do app — justo as de boas-vindas — saem sempre com a voz feia. Entao
     espera ele chegar, com prazo curto pra nunca deixar a crianca no vacuo.
     Serve ao falar() e ao falarPedacos(). */
  function esperarIndice(aoChegar, aoDesistir) {
    var decidiu = false;
    var prazo = setTimeout(function () {
      if (decidiu) return;
      decidiu = true;
      aoDesistir();
    }, 1200);
    carregandoVoz.then(function () {
      if (decidiu) return;
      decidiu = true;
      clearTimeout(prazo);
      aoChegar();
    });
  }

  function falar(texto, opcoes) {
    if (!ligado || !texto) return;
    opcoes = opcoes || {};
    if (indiceVoz) { escolherEFalar(texto, opcoes); return; }
    esperarIndice(function () { escolherEFalar(texto, opcoes); },
                  function () { falarSintetizado(texto, opcoes); });
  }

  function escolherEFalar(texto, opcoes) {
    if (falarGravado(texto, opcoes)) return;
    falarSintetizado(texto, opcoes);
  }

  /* fala em português com voz de ritmo tranquilo pra criança */
  function falarSintetizado(texto, opcoes) {
    if (!ligado || !('speechSynthesis' in window) || !texto) return;
    opcoes = opcoes || {};
    try {
      if (!opcoes.enfileirar) speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(texto);
      if (!vozesProntas) escolherVoz();
      if (vozPtBr) u.voice = vozPtBr;
      u.lang = (vozPtBr && vozPtBr.lang) || 'pt-BR';
      u.rate = opcoes.rate || 0.92;
      u.pitch = opcoes.pitch || 1.15;
      u.volume = 1;
      setTimeout(function () { speechSynthesis.speak(u); }, opcoes.atraso || 0);
    } catch (e) { /* silencioso: som é enfeite, não pode quebrar o jogo */ }
  }

  function calar() {
    pararFila();
    if ('speechSynthesis' in window) { try { speechSynthesis.cancel(); } catch (e) {} }
  }

  /* precisa de um toque do usuário pra destravar áudio no iOS */
  function destravar() {
    audioCtx();
    /* o iOS tambem tranca o <audio>: um play mudo no primeiro toque
       libera as gravacoes pras falas que comecam sozinhas na tela */
    try {
      var mudo = new Audio('data:audio/mp4;base64,AAAAHGZ0eXBNNEEgAAAAAE00QSBpc29tbXA0Mg==');
      mudo.volume = 0;
      var p = mudo.play();
      if (p && p.catch) p.catch(function () {});
    } catch (e) {}
    if ('speechSynthesis' in window) {
      try {
        var u = new SpeechSynthesisUtterance(' ');
        u.volume = 0; speechSynthesis.speak(u);
      } catch (e) {}
    }
    escolherVoz();
  }

  function alternar() {
    ligado = !ligado;
    if (!ligado) pararVoz();
    localStorage.setItem('lara.som', ligado ? 'on' : 'off');
    if (!ligado) calar(); else tocar('toque');
    return ligado;
  }

  return {
    tocar: tocar, falar: falar, falarPedacos: falarPedacos,
    calar: calar, destravar: destravar, alternar: alternar,
    estaLigado: function () { return ligado; },
    /* pra trilha da Corrida, que agenda as próprias notas */
    contexto: audioCtx
  };
})();
