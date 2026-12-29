/* =========================================================
   TRILHA — a musiquinha da Corrida da Lara
   Tocada no Web Audio, nota por nota: nenhum arquivo, funciona
   offline e obedece ao botão de som do app.

   Cada mundo tem a sua melodia (32 colcheias que dão a volta).
   Montada no unicórnio a música ACELERA e ganha um brilho uma
   oitava acima.

   Não tem timer (regra 8): quem toca é o laço da própria corrida,
   que chama Trilha.passo() a cada quadro; ela agenda só as notas
   dos próximos 0,2 s. A corrida parou de chamar, a música para.
   ========================================================= */
var Trilha = (function () {
  /* notas em número MIDI; 0 = pausa */
  var MUNDOS = {
    jardim: { bpm: 126, baixo: [48, 48, 53, 55],       /* dó maior, saltitante */
      melodia: [72, 0, 76, 79, 76, 0, 72, 0,  74, 0, 77, 81, 79, 0, 0, 0,
                72, 0, 76, 79, 84, 0, 79, 0,  77, 76, 74, 72, 72, 0, 0, 0] },
    praia:  { bpm: 120, baixo: [43, 43, 48, 50],       /* sol maior, balançada */
      melodia: [67, 0, 71, 74, 0, 71, 74, 0,  76, 0, 74, 71, 74, 0, 0, 0,
                72, 0, 76, 79, 0, 76, 72, 0,  74, 71, 69, 71, 67, 0, 0, 0] },
    doces:  { bpm: 132, baixo: [41, 46, 43, 48],       /* fá maior, caixinha de música */
      melodia: [77, 81, 84, 81, 77, 0, 84, 0,  82, 79, 77, 79, 81, 0, 0, 0,
                77, 81, 84, 89, 86, 0, 84, 0,  82, 81, 79, 76, 77, 0, 0, 0] }
  };
  var VOLUME = 0.5;                       /* baixinha: a voz e os efeitos passam por cima */

  var mundo = null, passoN = 0, proximo = 0, saida = null;

  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function nota(c, m, t, dur, vol, tipo) {
    var osc = c.createOscillator(), gan = c.createGain();
    osc.type = tipo; osc.frequency.setValueAtTime(hz(m), t);
    gan.gain.setValueAtTime(0.0001, t);
    gan.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    gan.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gan); gan.connect(saida);
    osc.start(t); osc.stop(t + dur + 0.03);
  }

  function tocar(id) {
    mundo = MUNDOS[id] || MUNDOS.jardim;
    passoN = 0; proximo = 0;
  }
  function parar() { mundo = null; }

  /* chamada a cada quadro pelo laço da corrida */
  function passo(rapida) {
    if (!mundo || !Som.estaLigado()) return;
    var c = Som.contexto(); if (!c) return;
    if (!saida) { saida = c.createGain(); saida.gain.value = VOLUME; saida.connect(c.destination); }
    var agora = c.currentTime;
    if (proximo < agora) proximo = agora + 0.05;          /* voltou de uma pausa: não toca o atrasado */
    var colcheia = 60 / (mundo.bpm * (rapida ? 1.38 : 1)) / 2;
    while (proximo < agora + 0.2) {
      var i = passoN % 32, m = mundo.melodia[i], raiz = mundo.baixo[Math.floor(i / 8)];
      if (m) {
        nota(c, m, proximo, colcheia * 1.7, 0.1, 'triangle');
        if (rapida) nota(c, m + 12, proximo + colcheia / 2, colcheia * 0.8, 0.05, 'sine');
      }
      /* baixo "tum-tá": a raiz no tempo, a quinta no contratempo */
      if (i % 4 === 0) nota(c, raiz, proximo, colcheia * 1.6, 0.13, 'sine');
      if (i % 4 === 2) nota(c, raiz + 7, proximo, colcheia * 1.2, 0.07, 'sine');
      if (rapida && i % 2 === 1) nota(c, raiz + 24, proximo, colcheia * 0.5, 0.03, 'square');
      passoN++; proximo += colcheia;
    }
  }

  return { tocar: tocar, parar: parar, passo: passo };
})();
