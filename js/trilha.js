/* =========================================================
   TRILHA — a música da Corrida e da Aventura da Lara
   Instrumentos de verdade (notas gravadas em musica/: marimba,
   steel drum, caixinha de música, glockenspiel, violão e baixo)
   tocando um arranjo completo: melodia, acordes, baixo,
   percussão e reverberação. Funciona offline e obedece ao botão
   de som do app.

   Cada mundo tem a sua música, de 16 compassos (parte A e parte
   B) que dão a volta. Montada no unicórnio ela ACELERA e ganha
   glockenspiel dobrando a melodia e pandeiro.

   (A primeira versão era só oscilador — som de videogame antigo.
   Não volte pra lá.)

   Não tem timer (regra 8): quem toca é o laço da própria corrida,
   que chama Trilha.passo() a cada quadro; ela agenda só as notas
   dos próximos 0,25 s. A corrida parou de chamar, a música para.
   ========================================================= */
var Trilha = (function () {
  var NOMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function midi(n) {                       /* "F#5", "Bb4" → número MIDI */
    var m = /^([A-G])([#b]?)(\d)$/.exec(n);
    return 12 * (parseInt(m[3], 10) + 1) + NOMES[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  }
  /* um compasso tem 8 colcheias. "E5 G5 C6:2" = duas notas de 1 e uma de 2;
     "-" é pausa */
  function compasso(texto) {
    var notas = [], pos = 0;
    texto.split(' ').forEach(function (p) {
      var q = p.split(':'), dur = q[1] ? parseInt(q[1], 10) : 1;
      if (q[0] !== '-') notas.push({ em: pos, m: midi(q[0]), dur: dur });
      pos += dur;
    });
    return notas;
  }
  var ACORDES = { '': [0, 4, 7], m: [0, 3, 7] };
  function acorde(nome) {                  /* "Dm" → { raiz, notas } na oitava 3 */
    var m = /^([A-G][#b]?)(m?)$/.exec(nome), raiz = midi(m[1] + '3');
    return { raiz: raiz, notas: ACORDES[m[2]].map(function (i) { return raiz + i; }) };
  }
  function musica(o) {
    o.melodia = o.melodia.map(compasso);
    o.acordes = o.acordes.map(function (c) { return c.split(' ').map(acorde); });
    return o;
  }

  var MUNDOS = {
    /* dó maior, marimba saltitante */
    jardim: musica({ bpm: 118, balanco: 0, solo: 'marimba', base: 'acoustic_guitar_nylon', levada: 'polca',
      acordes: ['C', 'C', 'F', 'G', 'C', 'Am', 'F G', 'C',   'F', 'F', 'C', 'C', 'Dm', 'G', 'C', 'G'],
      melodia: ['E5 G5 C6:2 G5 E5 G5:2', 'E5:2 C5:2 E5:2 G5:2', 'A5 C6 A5:2 F5 A5 C6:2', 'B5:2 G5:2 D5:4',
                'E5 G5 C6:2 G5 E5 G5:2', 'C6:2 A5:2 E5:2 A5:2', 'A5 F5 A5:2 B5 G5 B5:2', 'C6:4 -:4',
                'F5:2 A5:2 C6:2 A5:2', 'D6:2 C6:2 A5:4', 'E5:2 G5:2 C6:2 G5:2', 'E6:2 C6:2 G5:4',
                'D5:2 F5:2 A5:2 F5:2', 'G5 A5 B5:2 D6:4', 'C6 B5 C6:2 E6:2 C6:2', 'D6:2 B5:2 G5:4'] }),
    /* sol maior, steel drum com balanço de praia */
    praia: musica({ bpm: 104, balanco: 0.16, solo: 'steel_drums', base: 'acoustic_guitar_nylon', levada: 'calipso',
      acordes: ['G', 'C', 'G', 'D', 'G', 'C', 'D', 'G',   'C', 'G', 'C', 'D', 'Em', 'C', 'D', 'G'],
      melodia: ['B4 D5 G5:2 D5 B4 D5:2', 'E5 G5 E5:2 C5:2 E5:2', 'D5 B4 D5:2 G5:2 B5:2', 'A5:2 F#5:2 D5:4',
                'B4 D5 G5:2 D5 B4 D5:2', 'E5 G5 C6:2 G5:2 E5:2', 'F#5 A5 F#5:2 D5 E5 F#5:2', 'G5:4 -:4',
                'C5:2 E5:2 G5:2 E5:2', 'D5:2 G5:2 B5:4', 'C6:2 G5:2 E5:2 G5:2', 'A5:2 F#5:2 A5:4',
                'G5:2 E5:2 B4:2 E5:2', 'E5 G5 C6:2 G5:4', 'D5 F#5 A5:2 C6:2 A5:2', 'B5:2 G5:2 D5:4'] }),
    /* ---- as três da Aventura ---- */
    /* lá menor que abre em dó maior, kalimba de selva */
    selva: musica({ bpm: 114, balanco: 0.12, solo: 'kalimba', base: 'marimba', levada: 'calipso',
      acordes: ['Am', 'Am', 'F', 'G', 'Am', 'Am', 'F G', 'Am',   'C', 'G', 'F', 'C', 'Dm', 'Am', 'E', 'Am'],
      melodia: ['A4 C5 E5:2 C5 A4 C5:2', 'E5:2 D5 C5 A4:4', 'F5 A5 C6:2 A5 F5 A5:2', 'G5:2 B5:2 D5:4',
                'A4 C5 E5:2 A5:2 E5:2', 'G5 E5 C5:2 E5:4', 'F5 A5 F5:2 G5 B5 G5:2', 'A5:4 -:4',
                'C5:2 E5:2 G5:2 C6:2', 'B5:2 G5:2 D5:4', 'A5 G5 F5:2 A5:2 C6:2', 'G5:2 E5:2 C5:4',
                'D5 F5 A5:2 F5:2 D5:2', 'E5 A5 C6:2 A5:4', 'B5:2 G#5:2 E5:2 G#5:2', 'A5:2 E5:2 A4:4'] }),
    /* ré maior, celesta de neve */
    neve: musica({ bpm: 112, balanco: 0, solo: 'celesta', base: 'music_box', levada: 'caixinha',
      acordes: ['D', 'D', 'G', 'A', 'D', 'Bm', 'G A', 'D',   'G', 'D', 'Em', 'A', 'Bm', 'G', 'A', 'D'],
      melodia: ['F#5 A5 D6:2 A5 F#5 A5:2', 'D6:2 A5:2 F#5:4', 'G5 B5 D6:2 B5:2 G5:2', 'A5:2 C#6:2 E6:4',
                'F#5 A5 D6:2 F#6:2 D6:2', 'D6:2 B5:2 F#5:2 B5:2', 'B5 G5 B5:2 C#6 A5 C#6:2', 'D6:4 -:4',
                'B5:2 D6:2 G6:2 D6:2', 'A5:2 F#5:2 D5:4', 'G5 B5 E6:2 B5:2 G5:2', 'A5:2 C#6:2 E6:4',
                'D6:2 B5:2 F#5:2 B5:2', 'G5 A5 B5:2 D6:4', 'E6 D6 C#6:2 A5:2 C#6:2', 'D6:2 A5:2 D5:4'] }),
    /* mi menor, vibrafone de noite — misteriosa mas alegre */
    noite: musica({ bpm: 124, balanco: 0, solo: 'vibraphone', base: 'acoustic_guitar_nylon', levada: 'polca',
      acordes: ['Em', 'Em', 'C', 'D', 'Em', 'Em', 'C D', 'Em',   'G', 'D', 'C', 'G', 'Am', 'Em', 'B', 'Em'],
      melodia: ['E5 G5 B5:2 G5 E5 G5:2', 'B5:2 A5 G5 E5:4', 'C5 E5 G5:2 E5:2 C6:2', 'A5:2 F#5:2 D5:4',
                'E5 G5 B5:2 E6:2 B5:2', 'D6 B5 G5:2 B5:4', 'C6 G5 E5:2 D6 A5 F#5:2', 'E5:4 -:4',
                'G5:2 B5:2 D6:2 B5:2', 'A5:2 F#5:2 D5:4', 'E5 G5 C6:2 G5:2 E5:2', 'D5:2 G5:2 B5:4',
                'A5 C6 E6:2 C6:2 A5:2', 'G5 B5 E6:2 B5:4', 'F#5:2 B5:2 D#6:2 B5:2', 'E6:2 B5:2 E5:4'] }),
    /* fá maior, caixinha de música */
    doces: musica({ bpm: 128, balanco: 0, solo: 'music_box', base: 'music_box', levada: 'caixinha',
      acordes: ['F', 'Bb', 'C', 'F', 'F', 'Dm', 'Gm C', 'F',   'Bb', 'F', 'Bb', 'C', 'Dm', 'Bb', 'C', 'F'],
      melodia: ['A5 C6 F6:2 C6 A5 C6:2', 'D6:2 Bb5:2 F5:2 Bb5:2', 'G5 Bb5 C6:2 E6:2 C6:2', 'A5:2 F5:2 C5:4',
                'A5 C6 F6:2 C6 A5 C6:2', 'D6:2 A5:2 F5:2 A5:2', 'Bb5 G5 Bb5:2 C6 Bb5 G5:2', 'F5:4 -:4',
                'Bb5:2 D6:2 F6:2 D6:2', 'C6:2 A5:2 F5:4', 'D6 F6 D6:2 Bb5:2 D6:2', 'E6:2 C6:2 G5:4',
                'F5:2 A5:2 D6:2 A5:2', 'Bb5 C6 D6:2 F6:4', 'E6 D6 C6:2 Bb5:2 G5:2', 'A5:2 C6:2 F6:4'] })
  };

  /* as notas gravadas de cada instrumento: uma a cada terça maior, e as do
     meio saem esticando a mais próxima (no máximo 2 semitons) */
  var GRAVADAS = {
    marimba: ['C4', 'E4', 'Ab4', 'C5', 'E5', 'Ab5', 'C6', 'E6', 'Ab6'],
    steel_drums: ['C4', 'E4', 'Ab4', 'C5', 'E5', 'Ab5', 'C6', 'E6', 'Ab6'],
    music_box: ['C4', 'E4', 'Ab4', 'C5', 'E5', 'Ab5', 'C6', 'E6', 'Ab6'],
    kalimba: ['C4', 'E4', 'Ab4', 'C5', 'E5', 'Ab5', 'C6', 'E6', 'Ab6'],
    celesta: ['C4', 'E4', 'Ab4', 'C5', 'E5', 'Ab5', 'C6', 'E6', 'Ab6'],
    vibraphone: ['C4', 'E4', 'Ab4', 'C5', 'E5', 'Ab5', 'C6', 'E6', 'Ab6'],
    glockenspiel: ['C5', 'E5', 'Ab5', 'C6', 'E6', 'Ab6', 'C7', 'E7', 'Ab7'],
    acoustic_guitar_nylon: ['C3', 'E3', 'Ab3', 'C4', 'E4', 'Ab4'],
    acoustic_bass: ['C2', 'E2', 'Ab2', 'C3', 'E3', 'Ab3']
  };
  var VOLUME = 0.85;                       /* a voz e os efeitos passam por cima */

  var amostras = {};                       /* instrumento → [{ m, buf }] */
  var pedidos = {};
  var mundo = null, passoN = 0, proximo = 0;
  var saida = null, eco = null, chiado = null;

  function arquivos() {                    /* pro service worker guardar tudo */
    var t = [];
    Object.keys(GRAVADAS).forEach(function (i) { GRAVADAS[i].forEach(function (n) { t.push('musica/' + i + '/' + n + '.mp3'); }); });
    return t;
  }

  function carregar(inst) {
    if (pedidos[inst]) return;
    pedidos[inst] = true;
    var c = Som.contexto(); if (!c) return;
    amostras[inst] = [];
    GRAVADAS[inst].forEach(function (n) {
      fetch('musica/' + inst + '/' + n + '.mp3')
        .then(function (r) { return r.arrayBuffer(); })
        .then(function (b) { return new Promise(function (ok, erro) { c.decodeAudioData(b, ok, erro); }); })
        .then(function (buf) { amostras[inst].push({ m: midi(n), buf: buf }); })
        .catch(function () { /* sem a nota, aquele instrumento só fica mais ralo */ });
    });
  }
  /* chamada na abertura da corrida: as notas chegam antes da largada */
  function preparar(id) {
    var m = MUNDOS[id] || MUNDOS.jardim;
    [m.solo, m.base, 'acoustic_bass', 'glockenspiel'].forEach(carregar);
  }

  function ligarSaida(c) {
    if (saida) return;
    var comp = c.createDynamicsCompressor();
    comp.connect(c.destination);
    saida = c.createGain(); saida.gain.value = VOLUME; saida.connect(comp);
    /* reverberação: uma sala pequena, feita de ruído que some */
    var seg = 1.7, imp = c.createBuffer(2, Math.floor(c.sampleRate * seg), c.sampleRate);
    for (var canal = 0; canal < 2; canal++) {
      var d = imp.getChannelData(canal);
      for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.2);
    }
    var sala = c.createConvolver(); sala.buffer = imp;
    eco = c.createGain(); eco.gain.value = 0.22;
    eco.connect(sala); sala.connect(saida);
    chiado = c.createBuffer(1, c.sampleRate, c.sampleRate);
    var r = chiado.getChannelData(0);
    for (var k = 0; k < r.length; k++) r[k] = Math.random() * 2 - 1;
  }

  function nota(c, inst, m, t, dur, vol, lado) {
    var lista = amostras[inst];
    if (!lista || !lista.length) return;
    var perto = lista[0];
    for (var i = 1; i < lista.length; i++) if (Math.abs(lista[i].m - m) < Math.abs(perto.m - m)) perto = lista[i];
    var src = c.createBufferSource(), gan = c.createGain();
    src.buffer = perto.buf;
    src.playbackRate.value = Math.pow(2, (m - perto.m) / 12);
    gan.gain.setValueAtTime(vol, t);
    gan.gain.setValueAtTime(vol, t + dur);
    gan.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.35);     /* solta a nota sem estalo */
    src.connect(gan);
    if (lado && c.createStereoPanner) { var p = c.createStereoPanner(); p.pan.value = lado; gan.connect(p); p.connect(saida); p.connect(eco); }
    else { gan.connect(saida); gan.connect(eco); }
    src.start(t); src.stop(t + dur + 0.4);
  }
  /* percussão sintetizada: bumbo (seno que cai), chocalho e palma (ruído filtrado) */
  function bumbo(c, t, vol) {
    var osc = c.createOscillator(), gan = c.createGain();
    osc.frequency.setValueAtTime(150, t); osc.frequency.exponentialRampToValueAtTime(48, t + 0.12);
    gan.gain.setValueAtTime(vol, t); gan.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    osc.connect(gan); gan.connect(saida);
    osc.start(t); osc.stop(t + 0.22);
  }
  function ruido(c, t, dur, vol, freq, tipo) {
    var src = c.createBufferSource(), f = c.createBiquadFilter(), gan = c.createGain();
    src.buffer = chiado; f.type = tipo; f.frequency.value = freq; f.Q.value = 0.8;
    gan.gain.setValueAtTime(vol, t); gan.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f); f.connect(gan); gan.connect(saida); gan.connect(eco);
    src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.02);
  }

  /* uma colcheia do arranjo */
  function colcheiaEm(c, t, col, rapida) {
    var n = passoN % 128, comp = Math.floor(n / 8), i = n % 8, parteB = comp >= 8;
    var acs = mundo.acordes[comp], ac = acs[acs.length > 1 && i >= 4 ? 1 : 0];

    /* melodia; na parte B e no unicórnio o glockenspiel dobra uma oitava acima */
    mundo.melodia[comp].forEach(function (x) {
      if (x.em !== i) return;
      nota(c, mundo.solo, x.m, t, x.dur * col * 0.95, 0.62, 0.15);
      if (parteB || rapida) nota(c, 'glockenspiel', x.m + 12, t, x.dur * col * 0.9, rapida ? 0.2 : 0.13, -0.3);
    });

    /* baixo */
    var b = ac.raiz - 12;
    if (mundo.levada === 'calipso') {
      if (i === 0) nota(c, 'acoustic_bass', b, t, col * 2.4, 0.8);
      if (i === 3) nota(c, 'acoustic_bass', b, t, col * 0.9, 0.6);
      if (i === 4) nota(c, 'acoustic_bass', b + 7, t, col * 1.8, 0.7);
      if (i === 6) nota(c, 'acoustic_bass', b + 12, t, col * 1.5, 0.6);
    } else {
      if (i === 0) nota(c, 'acoustic_bass', b, t, col * 1.8, 0.8);
      if (i === 4) nota(c, 'acoustic_bass', acs.length > 1 ? b : b + 7, t, col * 1.8, 0.7);
      if (i === 7 && comp % 2 === 1) nota(c, 'acoustic_bass', b + 4, t, col * 0.9, 0.5);   /* passagem */
    }

    /* acompanhamento */
    if (mundo.levada === 'polca' && (i === 2 || i === 6)) {
      ac.notas.forEach(function (m, k) { nota(c, mundo.base, m + 12, t + k * 0.012, col * 0.8, 0.26, -0.25); });
    } else if (mundo.levada === 'calipso' && (i === 1 || i === 3 || i === 5 || i === 7)) {
      ac.notas.forEach(function (m, k) { nota(c, mundo.base, m + 12, t + k * 0.01, col * 0.45, i === 3 || i === 7 ? 0.26 : 0.16, -0.25); });
    } else if (mundo.levada === 'caixinha') {
      var arp = [0, 1, 2, 1, 0, 2, 1, 2][i];
      nota(c, mundo.base, ac.notas[arp] + 12, t, col * 1.4, 0.2, -0.3);
    }

    /* percussão */
    if (i === 0 || i === 4) bumbo(c, t, mundo.levada === 'caixinha' ? 0.28 : 0.5);
    if (i === 2 || i === 6) ruido(c, t, 0.11, mundo.levada === 'caixinha' ? 0.08 : 0.2, 1800, 'bandpass');   /* palma */
    ruido(c, t, 0.05, i % 2 ? 0.05 : 0.09, 7500, 'highpass');                                              /* chocalho */
    if (rapida) ruido(c, t + col / 2, 0.04, 0.06, 9000, 'highpass');                                       /* pandeiro em dobro */
  }

  var seloSozinha = 0, calma = 1;
  function tocar(id) {
    seloSozinha++;                         /* quem toca agora é o laço do jogo */
    mundo = MUNDOS[id] || MUNDOS.jardim;
    preparar(id);
    passoN = 0; proximo = 0; calma = 1;
    if (saida) saida.gain.value = VOLUME;
  }
  function parar() { seloSozinha++; mundo = null; }
  /* Música de fundo pros jogos que não têm laço próprio (Velha, Memória,
     Damas): a trilha anda sozinha, mais baixinha. Não é timer solto (regra
     8): é um rAF com selo, e App.ir() chama Trilha.parar() em toda troca
     de tela. */
  function tocarSozinha(id) {
    tocar(id);
    calma = 0.5;
    var meu = seloSozinha;
    (function laco() {
      if (meu !== seloSozinha) return;
      passo(false);
      if (saida) saida.gain.value = VOLUME * calma;
      requestAnimationFrame(laco);
    })();
  }

  /* chamada a cada quadro pelo laço da corrida */
  function passo(rapida) {
    if (!mundo || !Som.estaLigado()) return;
    var c = Som.contexto(); if (!c) return;
    ligarSaida(c);
    var agora = c.currentTime;
    if (proximo < agora) proximo = agora + 0.06;          /* voltou de uma pausa: não toca o atrasado */
    var col = 60 / (mundo.bpm * (rapida ? 1.3 : 1)) / 2;
    while (proximo < agora + 0.25) {
      /* balanço: a colcheia do contratempo atrasa um pouco */
      var atraso = passoN % 2 ? col * mundo.balanco : 0;
      colcheiaEm(c, proximo + atraso, col, rapida);
      passoN++; proximo += col;
    }
  }

  return { tocar: tocar, tocarSozinha: tocarSozinha, parar: parar, passo: passo, preparar: preparar, arquivos: arquivos };
})();
