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
   abertos), pula com "lara-festa" e os obstáculos são SVG daqui.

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
  function todasAsFalas() {
    return ['Pula!', 'Abaixa!', 'Três', 'Dois', 'Um', 'Vai!',
            'Deslize o dedo pra cima pra pular, e pra baixo pra abaixar.',
            'Você chegou, Lara!', 'Parabéns, Lara! Você passou por tudo!'];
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
    e.v = L * (0.34 + 0.04 * nivel);                       /* px por segundo */
    e.pico = e.hLara * 0.9;
    e.hBaixo = e.hLara * 0.34;                             /* altura do que se pula */
    e.vaoAlto = e.hLara * 0.60;                            /* por baixo disso só abaixada */
    var lara = $('#corrida-lara');
    lara.style.height = Math.round(e.hLara) + 'px';
    lara.style.left = e.xLara + 'px';
    lara.style.bottom = e.chao + 'px';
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
      fase: 'contagem', relogio: 0, passo: -1,
      espera: jaExplicou ? 0.5 : 4.6,      /* a explicação falada leva uns 4 s */
      tipos: sortearTipos(), proximo: 0, obst: null, chegada: null,
      resolvidos: 0, limpos: 0, andado: 0, intervalo: 0, fim: 0,
      modo: 'chao', tPulo: 0, tBaixa: 0, guardado: false, y: 0, tropeco: 0,
      parado: false, aula: { pula: jaAprendeu, abaixa: jaAprendeu }
    };
    segurando = false;

    var palco = $('#corrida-palco');
    Array.prototype.slice.call(palco.querySelectorAll('.corrida-obst, .corrida-brilho, .corrida-festa')).forEach(function (o) { o.remove(); });
    $('#corrida-fim').hidden = true;
    $('#corrida-aviso').hidden = true;
    $('#corrida-fio').style.width = '0%';
    palco.classList.remove('is-correndo');
    pose('chao');
    mao(null);
    medir();
    desenhar();

    if (!jaExplicou) {
      jaExplicou = true;
      Som.falar('Deslize o dedo pra cima pra pular, e pra baixo pra abaixar.', { atraso: 350 });
    }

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

  function cancelar() {
    selo++;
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
  }

  function novoObstaculo(tipo) {
    var el = document.createElement('div');
    var arte, larg, alt;
    var ensina = !e.aula[tipo];            /* seta só enquanto ela não aprendeu este gesto */
    if (tipo === 'pula') {
      alt = e.hBaixo; larg = alt * 4 / 3;
      arte = BAIXOS[Math.floor(Math.random() * BAIXOS.length)];
      el.className = 'corrida-obst corrida-obst--baixo';
      el.style.bottom = e.chao + 'px';
      el.style.height = Math.round(alt) + 'px';
      el.innerHTML = (ensina ? SETA_CIMA : '') + arte;
    } else {
      larg = e.hLara * 0.82;
      el.className = 'corrida-obst corrida-obst--alto';
      el.style.height = Math.round(e.A - e.chao - e.vaoAlto) + 'px';
      el.innerHTML = '<span class="corrida-corda"></span><span class="corrida-corda corrida-corda--2"></span>' +
                     '<div class="corrida-pendente">' + (ensina ? SETA_BAIXO : '') +
                     ALTOS[Math.floor(Math.random() * ALTOS.length)] + '</div>';
    }
    el.style.width = Math.round(larg) + 'px';
    $('#corrida-palco').appendChild(el);
    return { tipo: tipo, el: el, larg: larg, x: e.L + larg, meia: larg * (tipo === 'pula' ? 0.24 : 0.30),
             ensina: ensina, falou: false, bateu: false, resolvido: false };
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
    if (!e || e.fase !== 'correndo' || e.modo === 'pulo') return;
    if (e.parado) {                                        /* a aula espera o gesto CERTO */
      if (e.obst.tipo !== 'pula') return;
      e.parado = false; mao(null); decolar(); return;
    }
    if (e.modo === 'baixa') return;                        /* abaixada não pula: um gesto por vez */
    var o = e.obst;
    if (o && !o.resolvido && o.tipo === 'pula') {
      var falta = (o.x - e.xLara) / e.v;                   /* segundos até ficarem alinhadas */
      if (falta > T_PULO / 2 && falta <= T_PULO / 2 + GUARDA) {
        e.guardado = true; pose('pronta'); Som.tocar('toque');
        return;
      }
    }
    decolar();
  }
  function decolar() {
    e.guardado = false; e.modo = 'pulo'; e.tPulo = 0;
    pose('pulo'); Som.tocar('zap');
  }
  function abaixar() {
    if (!e || e.fase !== 'correndo' || e.modo === 'pulo') return;
    if (e.parado) {
      if (e.obst.tipo !== 'abaixa') return;
      e.parado = false; mao(null);
    }
    e.guardado = false;
    if (e.modo !== 'baixa') Som.tocar('toque');
    e.modo = 'baixa'; e.tBaixa = T_BAIXA;
    pose('baixa');
  }

  /* ---------- um passo do relógio ---------- */
  function andar(dt) {
    e.relogio += dt;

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
    e.andado += e.v * dt;
    if (e.tropeco > 0) e.tropeco -= dt;

    if (e.modo === 'pulo') {
      e.tPulo += dt;
      var t = e.tPulo / T_PULO;
      if (t >= 1) { e.modo = 'chao'; e.y = 0; pose('chao'); }
      else e.y = 4 * e.pico * t * (1 - t);
    } else if (e.modo === 'baixa') {
      e.tBaixa -= dt;
      /* fica abaixada enquanto a coisa pendurada não passou — ela não
         precisa adivinhar quanto tempo segurar */
      var o2 = e.obst;
      var vindo = o2 && o2.tipo === 'abaixa' && !o2.resolvido && (o2.x - e.xLara) / e.v < 1.9;
      if (e.tBaixa <= 0 && !vindo && !segurando) { e.modo = 'chao'; pose('chao'); }
    }

    var o = e.obst;
    if (o) {
      o.x -= e.v * dt;
      var dx = o.x - e.xLara;
      var falta = dx / e.v;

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
      if (o.ensina && !o.bateu && !o.resolvido && e.modo === 'chao' && !e.guardado &&
          falta > 0 && falta <= (o.tipo === 'pula' ? T_PULO / 2 : 0.85)) {
        e.parado = true; pose('chao'); return;
      }

      /* encontro: a faixa do meio dela contra a faixa do meio do obstáculo */
      var alcance = o.meia + e.hLara * 0.07;
      if (!o.bateu && !o.resolvido && Math.abs(dx) < alcance) {
        var passou = o.tipo === 'pula' ? e.y > e.hBaixo * 0.78 : e.modo === 'baixa';
        if (!passou) esbarrar(o);
      }
      if (!o.resolvido && dx < -alcance) resolver(o);
      if (o.x < -o.larg) { o.el.remove(); e.obst = null; e.intervalo = 0.55 + Math.random() * 0.5; }
    } else if (!e.chegada) {
      e.intervalo -= dt;
      if (e.intervalo <= 0) {
        if (e.proximo < TOTAL) e.obst = novoObstaculo(e.tipos[e.proximo++]);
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
    Som.tocar('toque');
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
    e.modo = 'chao'; e.y = 0; e.guardado = false;
    if (nivel < NIVEL_MAX) nivel++;
    $('#corrida-palco').classList.remove('is-correndo');
    $('#corrida-fio').style.width = '100%';
    pose('festa');
    mao(null);
    Som.tocar('fanfarra');
    festa(34);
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

  function mostrarFim() {
    var perfeito = e.limpos === TOTAL;
    var fala = perfeito ? 'Parabéns, Lara! Você passou por tudo!' : 'Você chegou, Lara!';
    $('#corrida-fim-titulo').textContent = perfeito ? 'Passou por tudo!' : 'Você chegou!';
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
  }

  /* ---------- pôr na tela ---------- */
  function desenhar() {
    if (!e || !e.L) return;
    var palco = $('#corrida-palco');
    palco.style.setProperty('--longe', (-e.andado * 0.12).toFixed(1) + 'px');
    palco.style.setProperty('--morro', (-e.andado * 0.35).toFixed(1) + 'px');
    palco.style.setProperty('--perto', (-e.andado).toFixed(1) + 'px');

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
      if (ev.target.closest('button, .corrida-fim')) return;    /* voltar e o cartão do fim não são gesto */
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
      if (ev.key === 'ArrowUp' || ev.key === ' ') { ev.preventDefault(); if (!ev.repeat) pular(); }
      if (ev.key === 'ArrowDown') { ev.preventDefault(); segurando = true; if (!ev.repeat) abaixar(); }
    });
    document.addEventListener('keyup', function (ev) { if (ev.key === 'ArrowDown') segurando = false; });

    $('#corrida-denovo').addEventListener('click', function () { Som.tocar('toque'); iniciar(); });

    /* girou o aparelho no meio da corrida: o palco se ajeita, o jogo não para */
    window.addEventListener('resize', function () {
      if (e && $('#screen-corrida').classList.contains('is-active')) medir();
    });
  }

  return { iniciar: iniciar, ligar: ligar, cancelar: cancelar, todasAsFalas: todasAsFalas,
           /* só pra ferramenta de teste: o estado e os dois gestos */
           _estado: function () { return e; }, _pular: pular, _abaixar: abaixar };
})();
