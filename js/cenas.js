/* =========================================================
   CENAS — a abertura e a chegada dos jogos de tabuleiro
   (Velha, Memória e Damas). A Corrida tem as dela.

   ABERTURA: cobre a tela com a placa do jogo, a Lara e um botão
   grande de começar. O jogo só começa (e só fala) quando ela
   toca — antes, cada jogo já abria falando por cima da troca de
   tela.

   CHEGADA: um instante depois do fim (pra ela ver a jogada que
   fechou), sobe um cartão com a Lara, o resultado, balões pra
   estourar e o botão de jogar de novo. Tem dois tons: "vitoria"
   (Lara pulando, muitos balões) e "amigo" (Lara dando oi, poucos
   balões) pra empate e pra quando o outro lado ganha — sem cara
   de derrota (regra 5). O "✕" fecha o cartão e deixa ver o
   tabuleiro.

   Um único setTimeout, o da espera da chegada, com selo e
   cancelado pelo App.ir e pelo iniciar de cada jogo (regra 8).
   ========================================================= */
var Cena = (function () {
  function $(s) { return document.querySelector(s); }

  var JOGOS = {
    velha:   { nome: 'Jogo da Velha', icone: '❌', icone2: '⭕', lara: 'lara-velha2',
               abre: 'Jogo da velha! Vamos jogar?' },
    memoria: { nome: 'Memória', icone: '🃏', icone2: '✨', lara: 'lara-corpo',
               abre: 'Jogo da memória! Vamos achar os pares?' },
    damas:   { nome: 'Damas', icone: '⭐', icone2: '🪐', lara: 'lara-astronauta',
               abre: 'Damas no espaço! Vamos jogar?' }
  };
  var CONVITE = 'Toque na tela pra começar.';
  var BALOES = 'Estoura os balões!';

  function todasAsFalas() {
    var t = [CONVITE, BALOES];
    Object.keys(JOGOS).forEach(function (k) { t.push(JOGOS[k].abre); });
    return t;
  }

  var selo = 0, timer = null, aoComecar = null, aoDeNovo = null;

  function limparBaloes() {
    Array.prototype.slice.call(document.querySelectorAll('.cena-bexiga')).forEach(function (b) { b.remove(); });
  }
  function cancelar() {
    selo++;
    clearTimeout(timer); timer = null;
    aoComecar = null; aoDeNovo = null;
    var a = $('#cena-abre'), f = $('#cena-fim');
    if (a) a.hidden = true;
    if (f) f.hidden = true;
    limparBaloes();
  }

  /* ---------- abertura ---------- */
  function abrir(jogo, quandoComecar) {
    cancelar();
    var j = JOGOS[jogo], el = $('#cena-abre');
    if (!j || !el) { quandoComecar(); return; }
    aoComecar = quandoComecar;
    el.className = 'cena cena-abre cena--' + jogo;
    $('#cena-abre-nome').textContent = j.nome;
    $('#cena-abre-i1').textContent = j.icone;
    $('#cena-abre-i2').textContent = j.icone2;
    $('#cena-abre-lara').src = 'img/' + j.lara + '.webp';
    el.hidden = false;
    Som.falar(j.abre, { atraso: 350 });
    Som.falar(CONVITE, { enfileirar: true });
  }
  function comecar() {
    var f = aoComecar;
    if (!f) return;
    aoComecar = null;
    $('#cena-abre').hidden = true;
    Som.calar();
    Som.tocar('toque');
    f();
  }

  /* ---------- chegada ---------- */
  function fechar(jogo, o) {
    var meu = ++selo;
    clearTimeout(timer);
    aoDeNovo = o.aoDeNovo;
    timer = setTimeout(function () {
      if (meu !== selo) return;
      var el = $('#cena-fim'), vitoria = o.tom === 'vitoria';
      el.className = 'cena cena-fim cena--' + jogo + (vitoria ? ' is-vitoria' : '');
      $('#cena-fim-titulo').textContent = o.titulo;
      $('#cena-fim-som').dataset.falar = o.fala;
      $('#cena-fim-lara').src = 'img/' + (vitoria ? 'lara-festa' : 'lara-oi') + '.webp';
      el.hidden = false;
      baloes(vitoria ? 9 : 4);
      if (vitoria) Som.falar(BALOES, { enfileirar: true });
    }, 1500);
  }
  function baloes(qtd) {
    var el = $('#cena-fim');
    for (var i = 0; i < qtd; i++) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'cena-bexiga';
      b.setAttribute('aria-label', 'Estourar balão');
      b.textContent = '🎈';
      b.style.left = (4 + (i * 90 / qtd) + Math.random() * 4) + '%';
      b.style.animationDuration = (7 + Math.random() * 5) + 's';
      b.style.animationDelay = (Math.random() * 2.5) + 's';
      b.style.filter = 'hue-rotate(' + Math.round(Math.random() * 300) + 'deg)';
      b.addEventListener('animationend', function (ev) { if (ev.animationName === 'cenaBexiga') ev.target.remove(); });
      el.appendChild(b);
    }
  }
  function estourar(b) {
    if (b.classList.contains('is-pop')) return;
    b.style.transform = getComputedStyle(b).transform;     /* estoura onde está */
    b.classList.add('is-pop'); b.textContent = '✨'; b.style.filter = '';
    Som.tocar('estrela');
    b.addEventListener('animationend', function () { b.remove(); });
  }

  function ligar() {
    var a = $('#cena-abre'), f = $('#cena-fim');
    if (!a || !f) return;
    a.addEventListener('click', comecar);
    f.addEventListener('click', function (ev) {
      var b = ev.target.closest('.cena-bexiga');
      if (b) estourar(b);
    });
    $('#cena-fim-fechar').addEventListener('click', function () { cancelar(); });
    $('#cena-denovo').addEventListener('click', function () {
      var f2 = aoDeNovo;
      cancelar();
      Som.tocar('toque');
      if (f2) f2();
    });
  }

  return { abrir: abrir, fechar: fechar, cancelar: cancelar, ligar: ligar, todasAsFalas: todasAsFalas };
})();
