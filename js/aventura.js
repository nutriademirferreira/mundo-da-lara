/* =========================================================
   AVENTURA DA LARA — jogo de plataforma num mundo 3D
   A Lara (a ilustração dela, a mesma do app todo) corre por um
   mundo 3D de verdade: quebra caixas, pega maçãs, pula rios, gira
   pra espantar bichinhos e abre o baú no fim. Três fases (Selva,
   Montanha de Neve, Noite das Estrelas), cada uma com cenário,
   bichos e música.

   É um jogo ORIGINAL do gênero plataforma. Os modelos 3D são do
   Quaternius (CC0, ver modelos/CREDITOS.md); a personagem é a Lara.

   NÃO desenhe a Lara em 3D com formas simples: já foi tentado e o
   papai detestou, com razão. Ela é SEMPRE a ilustração.

   Desenho: WebGL com three.js (js/lib/), carregado só quando ela
   entra no jogo. Como a Corrida, o jogo é deitado: o #aventura-giro
   gira 90° quando a janela está em pé.

   GESTOS (sem botão):  deslizar pra cima → pula;  tocar → gira.
   Teclado: seta pra cima ou espaço pula; X gira.

   FOLGAS DE PROPÓSITO (ela tem 5 anos — não "conserte"):
   - encostar na caixa já quebra; cair em cima quebra e quica;
   - pulo pedido cedo demais antes do rio sai na beirada; giro
     pedido cedo sai quando o bicho chega perto;
   - cair no rio não perde nada: um balão traz ela de volta;
   - esbarrar em bicho toca o "ó-ou" e só. Não tem vida nem fim
     de jogo (regra 5).

   Regra 8: nenhum setTimeout. Tudo anda no laço (rAF) com selo;
   App.ir() chama Aventura.cancelar().
   ========================================================= */
var Aventura = (function () {
  function $(s) { return document.querySelector(s); }

  var FASES = [
    { id: 'selva', nome: 'Selva', icone: '🌴', vel: 10.2, bichos: ['siri', 'abelha'],
      abre: 'Bem-vinda à Selva, Lara!', fim: 'Você atravessou a Selva!', convite: 'A próxima aventura é na Selva!',
      ceu: 'linear-gradient(180deg,#3FA9F5 0%,#8FD6FF 45%,#DFF6FF 70%)', nevoa: 0xBFE9FF, sol: 0xFFF4DD, forcaSol: 1.15, ambiente: 0.62, luzCeu: 0xCFE8FF, luzChao: 0x6C8A4A,
      agua: 0x1B8FE0, arvores: ['palmeira', 'palmeira2', 'arvoreFruta', 'arvore'], baixos: ['moitaFruta', 'moita', 'planta', 'pedra', 'flores'] },
    { id: 'neve', nome: 'Montanha de Neve', icone: '⛄', vel: 11, bichos: ['monstro', 'siri'], neve: true, tinta: 0xDCE9F8, exposicao: 0.84,
      abre: 'Bem-vinda à Montanha de Neve, Lara!', fim: 'Você atravessou a Montanha de Neve!', convite: 'A próxima aventura é na Montanha de Neve!',
      ceu: 'linear-gradient(180deg,#3F78DE 0%,#8FB8F5 45%,#D6E6FB 70%)', nevoa: 0xC9DCF7, sol: 0xFFFFFF, forcaSol: 1.0, ambiente: 0.75, luzCeu: 0xDCE8FF, luzChao: 0x7C97CC,
      agua: 0x3D83DB, arvores: ['pinheiro', 'pinheiro2', 'arvNeve', 'pinheiro'], baixos: ['moitaNeve', 'pedra', 'pedra2', 'moitaNeve'] },
    { id: 'noite', nome: 'Noite das Estrelas', icone: '🌙', vel: 11.8, bichos: ['abelha', 'monstro'], noite: true, tinta: 0x3E63C4, exposicao: 0.95,
      abre: 'Bem-vinda à Noite das Estrelas, Lara!', fim: 'Você atravessou a Noite das Estrelas!', convite: 'A próxima aventura é na Noite das Estrelas!',
      ceu: 'linear-gradient(180deg,#0E0B3A 0%,#2E2478 45%,#7B4BB8 72%)', nevoa: 0x3A2C86, sol: 0xB9C4FF, forcaSol: 0.75, ambiente: 0.42, luzCeu: 0x6F7BFF, luzChao: 0x2A1F63,
      agua: 0x5B4BFF, arvores: ['arvore', 'arvoreFruta', 'arvore', 'torre'], baixos: ['moita', 'planta', 'pedra2', 'flores'] }
  ];
  var MODELOS = { grama: 'Cube_Grass_Single', caixa: 'Cube_Crate', surpresa: 'Cube_Question', mola: 'Bouncer', fruta: 'Fruit', gema: 'Gem_Pink',
    estrela: 'Star', bau: 'Chest', bandeira: 'Goal_Flag', siri: 'Crab', abelha: 'Bee', monstro: 'Enemy', bola: 'SpikyBall',
    arvore: 'Tree', arvoreFruta: 'Tree_Fruit', moita: 'Bush', moitaFruta: 'Bush_Fruit', planta: 'Plant_Large', pedra: 'Rock_1', pedra2: 'Rock_2',
    nuvem1: 'Cloud_1', nuvem2: 'Cloud_2', nuvem3: 'Cloud_3', torre: 'Tower', palmeira: 'PalmTree_1', palmeira2: 'PalmTree_3',
    pinheiro: 'PineTree_Snow_1', pinheiro2: 'PineTree_Snow_3', arvNeve: 'CommonTree_Snow_1', flores: 'Flowers', moitaNeve: 'Bush_Snow_1' };
  /* os do pacote de natureza são pequenos perto da Lara */
  var ESCALA = { palmeira: 2.5, palmeira2: 2.5, pinheiro: 3.4, pinheiro2: 3.4, arvNeve: 3.2, flores: 1.6, moitaNeve: 2.4, torre: 1.1, planta: 1.3 };

  var FALAS = {
    comecar: ['Toque na tela pra começar.'],
    pular: ['Deslize o dedo pra cima pra pular o rio!'],
    girar: ['Toque na tela pra girar e espantar o bichinho!'],
    caixas: ['Quebra tudo!', 'Que força, Lara!', 'Mais caixas!'],
    escudo: ['Estrela mágica! Agora ninguém te pega!'],
    esbarrao: ['Opa! Continua!', 'Não foi nada, vai!', 'Segue correndo!'],
    balao: ['Upa! O balão te salvou!'],
    meio: ['Falta pouco!', 'Já passou da metade!'],
    bau: ['Olha o baú do tesouro!'],
    cristal: ['Você quebrou todas as caixas! Ganhou um cristal!'],
    festa: ['Estoura os balões!']
  };
  function todasAsFalas() {
    var t = [];
    Object.keys(FALAS).forEach(function (k) { t = t.concat(FALAS[k]); });
    FASES.forEach(function (f) { t.push(f.abre, f.fim, f.convite); });
    return t;
  }
  var ultima = {};
  function dizer(grupo, opcoes) {
    var l = FALAS[grupo], i = Math.floor(Math.random() * l.length);
    if (l.length > 1 && i === ultima[grupo]) i = (i + 1) % l.length;
    ultima[grupo] = i;
    Som.falar(l[i], opcoes || {});
  }
  function lembrar(chave, valor) {
    try {
      if (valor === undefined) return localStorage.getItem('lara.aventura.' + chave);
      localStorage.setItem('lara.aventura.' + chave, valor);
    } catch (err) {}
    return null;
  }
  function semente(s) { return function () { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; }

  var T = null, libs = null;          /* three.js e os carregadores, quando chegam */
  var selo = 0, quadro = 0, e = null;
  var aprendeu = { pular: false, girar: false };
  var r3 = null, glb = {};

  /* =========================================================
     A FASE: uma fila de peças. Medida em BLOCOS (1 bloco = 2 unidades)
     ========================================================= */
  var B = 2;
  function montarFase(n) {
    var f = FASES[n], b = 0, chao = [], rios = [], obj = [], bicho = 0;
    function terra(q) { if (chao.length && chao[chao.length - 1].b1 === b) chao[chao.length - 1].b1 = b + q; else chao.push({ b0: b, b1: b + q }); b += q; }
    function poe(t, bb, y, extra) { var o = { t: t, x: bb * B, y: y || 0 }; for (var k in extra) o[k] = extra[k]; obj.push(o); return o; }
    function arco(b0, q, alto) { for (var i = 0; i < q; i++) poe('fruta', b0 + i * 0.9, 1.6 + Math.sin((i + 0.5) / q * Math.PI) * (alto || 3.6)); }
    var pecas = {
      vazio: function (q) { terra(q || 3); },
      frutas: function (q) { for (var i = 0; i < q; i++) poe('fruta', b + 1 + i, 1.5); terra(q + 2); },
      arco: function () { arco(b + 1, 5); terra(7); },
      caixa: function () { poe('caixa', b + 2, 0.86, { tipo: 'madeira' }); terra(4); },
      caixas: function (q) { for (var i = 0; i < q; i++) poe('caixa', b + 2 + i * 0.9, 0.86, { tipo: 'madeira' }); terra(q + 3); },
      pilha: function () { poe('caixa', b + 2, 0.86, { tipo: 'madeira' }); poe('caixa', b + 2, 2.58, { tipo: 'madeira' }); terra(4); },
      alta: function () { poe('caixa', b + 2.5, 4.9, { tipo: 'madeira' }); poe('fruta', b + 2.5, 6.6); terra(5); },      /* só pulando */
      estrela: function () { poe('caixa', b + 2, 0.86, { tipo: 'estrela' }); terra(4); },
      rio: function () { terra(3); rios.push({ x0: b * B, x1: (b + 3) * B }); arco(b - 0.4, 5, 3.2); b += 3; terra(2); },
      bicho: function () { poe('bicho', b + 4, 0, { tipo: f.bichos[bicho++ % f.bichos.length] }); terra(6); },
      bola: function () { poe('bola', b + 13, 0, { gatilho: b * B }); poe('fruta', b + 3, 1.5); poe('fruta', b + 4, 1.5); terra(14); },
      mola: function () { poe('mola', b + 2, 0); for (var i = 0; i < 5; i++) poe('fruta', b + 3 + i * 0.9, 6.5 + Math.sin((i + 0.5) / 5 * Math.PI) * 3.6); poe('caixa', b + 5, 9.6, { tipo: 'madeira' }); terra(10); }
    };
    var roteiro = [
      /* SELVA: ensina cada coisa sozinha, depois mistura devagar */
      [['vazio', 5], ['frutas', 5], ['caixa'], ['rio'], ['frutas', 3], ['bicho'], ['caixas', 3], ['arco'], ['rio'], ['alta'], ['bicho'],
       ['pilha'], ['mola'], ['estrela'], ['bicho'], ['bicho'], ['rio'], ['caixas', 2], ['bola'], ['alta'], ['frutas', 4], ['rio'], ['pilha'], ['bicho'],
       ['mola'], ['caixas', 3], ['arco'], ['vazio', 4]],
      [['vazio', 5], ['frutas', 4], ['caixas', 2], ['rio'], ['bicho'], ['alta'], ['pilha'], ['rio'], ['estrela'], ['bicho'], ['bicho'], ['bola'],
       ['mola'], ['rio'], ['caixas', 3], ['bicho'], ['alta'], ['arco'], ['rio'], ['rio'], ['pilha'], ['bola'], ['bicho'], ['mola'], ['caixas', 4],
       ['alta'], ['bicho'], ['rio'], ['frutas', 5], ['vazio', 4]],
      [['vazio', 5], ['arco'], ['pilha'], ['rio'], ['bicho'], ['bicho'], ['alta'], ['rio'], ['rio'], ['estrela'], ['bola'], ['bicho'], ['mola'],
       ['caixas', 4], ['rio'], ['bicho'], ['alta'], ['pilha'], ['bola'], ['rio'], ['bicho'], ['bicho'], ['mola'], ['alta'], ['rio'], ['rio'],
       ['caixas', 3], ['bicho'], ['bola'], ['pilha'], ['arco'], ['vazio', 4]]
    ][n];
    roteiro.forEach(function (p) { pecas[p[0]](p[1]); });
    var chegada = b * B;
    terra(16);
    return { f: f, chao: chao.map(function (c) { return { x0: c.b0 * B - 1, x1: c.b1 * B - 1 }; }),
             rios: rios.map(function (r) { return { x0: r.x0 - 1, x1: r.x1 - 1 }; }), obj: obj, chegada: chegada, fimX: b * B };
  }

  /* =========================================================
     CARREGAR: three.js, carregadores e os modelos da fase
     ========================================================= */
  function carregarLibs() {
    if (libs) return Promise.resolve(libs);
    var base = new URL('js/lib/', document.baseURI).href;
    return Promise.all([import(base + 'three.module.js'), import(base + 'GLTFLoader.js'), import(base + 'SkeletonUtils.js'), import(base + 'RoomEnvironment.js')])
      .then(function (m) { T = m[0]; libs = { GLTFLoader: m[1].GLTFLoader, clonar: m[2].clone, Sala: m[3].RoomEnvironment }; return libs; });
  }
  function carregarModelos(nomes) {
    var L = new libs.GLTFLoader();
    return Promise.all(nomes.filter(function (n) { return !glb[n]; }).map(function (n) {
      return L.loadAsync('modelos/' + MODELOS[n] + '.glb').then(function (g) {
        g.scene.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
        glb[n] = g;
      });
    }));
  }
  var texturas = {};
  function textura(arq) {
    if (texturas[arq]) return Promise.resolve(texturas[arq]);
    return new T.TextureLoader().loadAsync(arq).then(function (t) { t.encoding = T.sRGBEncoding; t.anisotropy = 4; return (texturas[arq] = t); });
  }
  function texturaDesenhada(nome, lado, desenhar) {
    if (texturas[nome]) return texturas[nome];
    var c = document.createElement('canvas'); c.width = c.height = lado;
    desenhar(c.getContext('2d'), lado);
    var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding;
    return (texturas[nome] = t);
  }

  /* =========================================================
     CENA
     ========================================================= */
  function prepararTres() {
    if (r3) return true;
    var renderer;
    try { renderer = new T.WebGLRenderer({ canvas: $('#aventura-tela'), antialias: true, alpha: true, powerPreference: 'high-performance' }); }
    catch (err) { return false; }
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    var cena = new T.Scene(), cam = new T.PerspectiveCamera(30, 2, 1, 220);
    /* reflexos: uma salinha de estúdio borrada, pro ouro e a água brilharem */
    /* (só no que é metal — no resto ela clareava tudo e apagava as sombras) */
    var pm = new T.PMREMGenerator(renderer), reflexo = pm.fromScene(new libs.Sala(), 0.04).texture;
    var hemi = new T.HemisphereLight(0xFFFFFF, 0x6C8A4A, 0.6), sol = new T.DirectionalLight(0xFFFFFF, 2.4);
    sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.04;
    var sc = sol.shadow.camera; sc.left = -30; sc.right = 34; sc.top = 26; sc.bottom = -22; sc.near = 1; sc.far = 90; sc.updateProjectionMatrix();
    cena.add(hemi, sol, sol.target);

    /* a Lara: a ilustração num cartão, com sombra de verdade no chão */
    var matLara = new T.MeshBasicMaterial({ transparent: true, alphaTest: 0.5, side: T.DoubleSide, toneMapped: false });
    var lara = new T.Mesh(new T.PlaneGeometry(1, 1), matLara);
    lara.geometry.translate(0, 0.5, 0);
    lara.castShadow = true;
    lara.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, alphaTest: 0.5 });
    var pivo = new T.Group(); pivo.add(lara); cena.add(pivo);
    var anel = new T.Mesh(new T.TorusGeometry(1.7, 0.13, 8, 36), new T.MeshBasicMaterial({ color: 0xFFF3A0, transparent: true, opacity: 0.85, toneMapped: false }));
    anel.rotation.x = Math.PI / 2; anel.position.y = 1.6; anel.visible = false; pivo.add(anel);
    var bolha = new T.Mesh(new T.SphereGeometry(2.3, 24, 16), new T.MeshStandardMaterial({ color: 0xFFE066, transparent: true, opacity: 0.3, roughness: 0.1, metalness: 0, depthWrite: false }));
    bolha.position.y = 2.1; bolha.visible = false; pivo.add(bolha);
    var balao = new T.Group(); balao.visible = false; pivo.add(balao);
    var bx = new T.Mesh(new T.SphereGeometry(1, 20, 16), new T.MeshStandardMaterial({ color: 0xFF4F86, roughness: 0.25 })); bx.scale.set(0.95, 1.15, 0.95); bx.position.y = 6.2; balao.add(bx);
    var fio = new T.Mesh(new T.CylinderGeometry(0.02, 0.02, 2.2, 5), new T.MeshBasicMaterial({ color: 0xFFFFFF })); fio.position.y = 4.1; balao.add(fio);

    var lascas = [], fumacas = [], brilhos = [], i;
    var gl = new T.BoxGeometry(0.6, 0.16, 0.34), ml = new T.MeshStandardMaterial({ color: 0xB07A3E, roughness: 0.8 });
    for (i = 0; i < 40; i++) { var l = new T.Mesh(gl, ml); l.castShadow = true; l.visible = false; cena.add(l); lascas.push({ m: l, v: new T.Vector3(), t: 0 }); }
    var gf = new T.SphereGeometry(0.5, 10, 8);
    for (i = 0; i < 20; i++) { var fm = new T.Mesh(gf, new T.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.8, depthWrite: false })); fm.visible = false; cena.add(fm); fumacas.push({ m: fm, v: new T.Vector3(), t: 0 }); }
    var tb = texturaDesenhada('brilho', 64, function (c, L) {
      c.fillStyle = '#FFF6B0'; c.beginPath();
      for (var k = 0; k < 10; k++) { var a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? L * 0.2 : L * 0.48; c.lineTo(L / 2 + Math.cos(a) * q, L / 2 + Math.sin(a) * q); }
      c.fill();
    });
    for (i = 0; i < 30; i++) { var sp = new T.Sprite(new T.SpriteMaterial({ map: tb, transparent: true, depthWrite: false, toneMapped: false })); sp.visible = false; cena.add(sp); brilhos.push({ m: sp, v: new T.Vector3(), t: 0 }); }
    r3 = { reflexo: reflexo, renderer: renderer, cena: cena, cam: cam, hemi: hemi, sol: sol, pivo: pivo, lara: lara, anel: anel, bolha: bolha, balao: balao,
           lascas: lascas, fumacas: fumacas, brilhos: brilhos, fase: null };
    return true;
  }

  /* um modelo repetido muitas vezes vira poucos desenhos (InstancedMesh) */
  function repetir(nome, matrizes, pai, trocaMaterial) {
    if (!matrizes.length) return;
    var raiz = glb[nome].scene; raiz.updateMatrixWorld(true);
    raiz.traverse(function (o) {
      if (!o.isMesh) return;
      var im = new T.InstancedMesh(o.geometry, trocaMaterial ? trocaMaterial(o.material) : o.material, matrizes.length), m = new T.Matrix4();
      matrizes.forEach(function (mx, k) { im.setMatrixAt(k, m.multiplyMatrices(mx, o.matrixWorld)); });
      im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false;
      pai.add(im);
    });
  }
  function matriz(x, y, z, escala, giroY) {
    return new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, giroY || 0, 0)), new T.Vector3(escala, escala, escala));
  }
  function verde(c) { return c.g > c.r * 1.05 && c.g > c.b * 1.2; }

  function limparFase() {
    if (!r3 || !r3.fase) return;
    r3.cena.remove(r3.fase);
    r3.fase.traverse(function (o) { if (o.isInstancedMesh) o.dispose(); if (o.geometry && o.geometry.userData.propria) o.geometry.dispose(); });
    r3.fase = null;
  }

  function erguerFase(n) {
    limparFase();
    var F = montarFase(n), f = F.f, g = new T.Group(), s = semente(100 + n * 17);
    r3.fase = g; r3.cena.add(g);
    Object.keys(glb).forEach(function (k) { glb[k].scene.traverse(function (o) { if (o.isMesh && o.material.metalness > 0.3 && !o.material.envMap) { o.material.envMap = r3.reflexo; o.material.needsUpdate = true; } }); });
    r3.cena.fog = new T.Fog(f.nevoa, 60, 170);
    r3.hemi.color.setHex(f.luzCeu); r3.hemi.groundColor.setHex(f.luzChao); r3.hemi.intensity = f.ambiente;
    r3.sol.color.setHex(f.sol); r3.sol.intensity = f.forcaSol;
    r3.renderer.toneMappingExposure = f.exposicao || 1.05;
    $('#aventura-palco').style.background = f.ceu;

    /* na neve tudo que é verde vira branco; na noite, azul */
    var trocados = {};
    function nevar(m) {
      if (!f.tinta || !m.color || !verde(m.color)) return m;
      if (!trocados[m.uuid]) { trocados[m.uuid] = m.clone(); trocados[m.uuid].color.setHex(f.tinta).multiplyScalar(0.75 + m.color.g * 0.5); trocados[m.uuid].roughness = 0.7; }
      return trocados[m.uuid];
    }
    var corGrama = new T.Color(0x8FB022);
    glb.grama.scene.traverse(function (o) { if (o.isMesh && verde(o.material.color)) corGrama.copy(o.material.color); });
    var matGrama = new T.MeshStandardMaterial({ color: f.tinta || corGrama, roughness: 0.9 });

    /* o chão: uma fileira de blocos na frente (a "casquinha" que a gente vê de lado) e um gramadão atrás */
    var blocos = [];
    F.chao.forEach(function (c) {
      for (var x = c.x0 + 1; x < c.x1; x += B) blocos.push(matriz(x, -1, 0, 1, 0));
      var len = c.x1 - c.x0, pg = new T.PlaneGeometry(len + 0.2, 150); pg.rotateX(-Math.PI / 2); pg.userData.propria = true;
      var gr = new T.Mesh(pg, matGrama); gr.position.set((c.x0 + c.x1) / 2, -0.02, -76); gr.receiveShadow = true; g.add(gr);
      var bg = new T.BoxGeometry(len + 0.2, 2, 0.4); bg.userData.propria = true;        /* a beirada de terra do gramadão, que aparece no rio */
      [c.x0, c.x1].forEach(function (xb) {
        var pg2 = new T.BoxGeometry(0.4, 2, 150); pg2.userData.propria = true;
        var lado = new T.Mesh(pg2, new T.MeshStandardMaterial({ color: f.neve ? 0x9FB6D6 : (f.noite ? 0x2A2F7A : 0x9A6B3F), roughness: 1 })); lado.position.set(xb + (xb === c.x0 ? 0.2 : -0.2), -1.02, -76); g.add(lado);
      });
    });
    repetir('grama', blocos, g, nevar);

    /* água */
    var ag = new T.PlaneGeometry(F.fimX + 400, 260); ag.rotateX(-Math.PI / 2); ag.userData.propria = true;
    var agua = new T.Mesh(ag, new T.MeshStandardMaterial({ color: f.agua, roughness: 0.15, metalness: 0, transparent: true, opacity: 0.94, emissive: f.agua, emissiveIntensity: f.noite ? 0.45 : 0.1, envMap: r3.reflexo, envMapIntensity: 0.5 }));
    agua.position.set(F.fimX / 2, -1.25, -60); g.add(agua);

    /* o cenário: plantas perto, árvores atrás, morros e nuvens no fundo */
    var listas = {};
    function planta(nome, x, y, z, esc, giro) { (listas[nome] = listas[nome] || []).push(matriz(x, y, z, esc * (ESCALA[nome] || 1), giro)); }
    function temChao(x) { for (var i = 0; i < F.chao.length; i++) if (x > F.chao[i].x0 + 1.5 && x < F.chao[i].x1 - 1.5) return true; return false; }
    for (var x = -30; x < F.fimX + 50; x += 2.6) {
      var xa = x + s() * 2;
      if (temChao(xa) || xa < 0 || xa > F.fimX) {
        if (s() < 0.8) planta(f.baixos[Math.floor(s() * f.baixos.length)], xa, 0, -2.4 - s() * 3, 0.45 + s() * 0.3, s() * 6);
        if (s() < 0.3) planta(f.arvores[Math.floor(s() * 3)], xa + s() * 2, 0, -9 - s() * 8, 0.7 + s() * 0.3, s() * 6);
        if (s() < 0.42) planta(f.arvores[Math.floor(s() * 3)], xa + s() * 3, 0, -22 - s() * 26, 0.9 + s() * 0.6, s() * 6);
        if (s() < 0.3) planta(f.baixos[Math.floor(s() * f.baixos.length)], xa + 1, 0, -7 - s() * 14, 0.6 + s() * 0.5, s() * 6);
      }
    }
    /* primeiro plano: moitas bem perto da câmera, que passam depressa e dão fundura */
    for (x = 10; x < F.fimX + 30; x += 17 + s() * 16) planta(f.baixos[0], x, -4.4, 8.5 + s() * 2, 1.25, s() * 6);
    for (x = 40; x < F.fimX; x += 110 + s() * 60) if (temChao(x)) planta(f.arvores[3], x, 0, -30 - s() * 8, 1.6, s() * 6);       /* um marco de vez em quando */
    for (x = -60; x < F.fimX + 120; x += 13 + s() * 12) planta('nuvem' + (1 + Math.floor(s() * 3)), x, 15 + s() * 13, -55 - s() * 45, 2 + s() * 2.6, 0);
    Object.keys(listas).forEach(function (nm) { repetir(nm, listas[nm], g, nevar); });
    /* morros redondos lá atrás */
    var gm = new T.SphereGeometry(1, 20, 12); gm.userData.propria = true;
    for (x = -40; x < F.fimX + 120; x += 26 + s() * 20) {
      var mo = new T.Mesh(gm, matGrama); mo.scale.set(20 + s() * 16, 7 + s() * 9, 14); mo.position.set(x, -1, -62 - s() * 30); mo.receiveShadow = true; g.add(mo);
    }
    if (f.noite) {
      var pts = []; for (var i = 0; i < 260; i++) pts.push(-80 + s() * (F.fimX + 240), 14 + s() * 46, -120 - s() * 20);
      var gp = new T.BufferGeometry(); gp.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); gp.userData.propria = true;
      g.add(new T.Points(gp, new T.PointsMaterial({ color: 0xFFFFFF, size: 0.9, fog: false, toneMapped: false })));
      var lua = new T.Mesh(gm, new T.MeshBasicMaterial({ color: 0xFFF6D0, fog: false, toneMapped: false })); lua.scale.setScalar(7); lua.userData.lua = true; g.add(lua);
    }

    /* os objetos do jogo */
    var objs = [], totalCaixas = 0, mixers = [];
    F.obj.forEach(function (o) {
      var m, it = { t: o.t, x: o.x, y: o.y, tipo: o.tipo, gatilho: o.gatilho, vivo: true };
      if (o.t === 'fruta') { m = glb.fruta.scene.clone(); m.scale.setScalar(1.25); }
      else if (o.t === 'caixa') { m = glb[o.tipo === 'estrela' ? 'surpresa' : 'caixa'].scene.clone(); m.scale.setScalar(0.85); totalCaixas++; }
      else if (o.t === 'mola') { m = libs.clonar(glb.mola.scene); m.scale.setScalar(0.8); it.mixer = new T.AnimationMixer(m); it.clipes = glb.mola.animations; mixers.push(it.mixer); }
      else if (o.t === 'bola') { m = glb.bola.scene.clone(); m.scale.setScalar(1.5); it.y = 0.95; }
      else {
        m = libs.clonar(glb[o.tipo].scene); m.rotation.y = -Math.PI / 2 + 0.45;
        it.mixer = new T.AnimationMixer(m); it.clipes = glb[o.tipo].animations; mixers.push(it.mixer);
        var anda = acharClipe(it.clipes, o.tipo === 'abelha' ? 'Flying' : 'Walk'); if (anda) it.mixer.clipAction(anda).play();
        if (o.tipo === 'abelha') it.y = 0.5;
      }
      m.position.set(it.x, it.y, 0); g.add(m); it.m = m;
      objs.push(it);
    });
    objs.sort(function (a, c) { return a.x - c.x; });

    /* a chegada: bandeira, baú e o cachorrinho */
    var band = glb.bandeira.scene.clone(); band.scale.setScalar(2.2); band.position.set(F.chegada + 1, 0, -1.6); g.add(band);
    var bau = libs.clonar(glb.bau.scene); bau.scale.setScalar(1.15); bau.position.set(F.chegada + 9, 0, -0.4); bau.rotation.y = -0.45; g.add(bau);
    var mixBau = new T.AnimationMixer(bau); mixers.push(mixBau);
    var gema = glb.gema.scene.clone(); gema.visible = false; gema.position.set(F.chegada + 9, 2, 0); g.add(gema);
    var cao = new T.Sprite(new T.SpriteMaterial({ map: texturas['img/corrida/cachorro.webp'], transparent: true, toneMapped: false }));
    cao.scale.set(3.4, 3.4, 1); cao.position.set(F.chegada + 13, 1.6, -1); g.add(cao);
    return { F: F, objs: objs, totalCaixas: totalCaixas, mixers: mixers, agua: agua, bau: bau, mixBau: mixBau, gema: gema, cao: cao, lua: f.noite ? g.children.filter(function (c) { return c.userData.lua; })[0] : null };
  }
  function acharClipe(clipes, fim) { for (var i = 0; i < clipes.length; i++) if (clipes[i].name.slice(-fim.length) === fim) return clipes[i]; return null; }

  /* =========================================================
     O JOGO
     ========================================================= */
  function medir() {
    var jl = window.innerWidth, ja = window.innerHeight, giro = $('#aventura-giro');
    if (!giro) return;
    var deitado = ja > jl, L = deitado ? ja : jl, A = deitado ? jl : ja;
    giro.classList.toggle('is-girado', deitado);
    giro.style.width = L + 'px'; giro.style.height = A + 'px';
    giro.style.transform = deitado ? 'translateX(' + jl + 'px) rotate(90deg)' : 'none';
    if (e) e.deitado = deitado;
    if (!r3 || !L || !A) return;
    r3.renderer.setSize(L, A, false);
    r3.cam.aspect = L / A;
    r3.cam.fov = Math.max(30, Math.min(42, 30 * 2.05 / (L / A)));     /* tela mais quadrada (iPad) abre o campo pra ver à frente */
    r3.cam.updateProjectionMatrix();
  }

  function iniciar() {
    cancelar();
    var meu = selo, n = Math.min(parseInt(lembrar('fase') || '0', 10) || 0, FASES.length - 1), f = FASES[n];
    e = { fase: 'carregando', n: n };
    medir();
    $('#aventura-fim').hidden = true; $('#aventura-aviso').hidden = true; $('#aventura-mao').hidden = true;
    $('#aventura-abre-icone').textContent = f.icone; $('#aventura-abre-nome').textContent = f.nome;
    $('#aventura-abre').hidden = false; $('#aventura-abre').classList.add('is-carregando');
    $('#aventura-frutas').textContent = '0'; $('#aventura-caixas').textContent = '0'; $('#aventura-fio').style.width = '0%';
    Trilha.preparar(f.id);
    carregarLibs().then(function () {
      var nomes = ['grama', 'caixa', 'surpresa', 'mola', 'fruta', 'gema', 'bau', 'bandeira', 'bola', 'nuvem1', 'nuvem2', 'nuvem3'].concat(f.bichos, f.arvores, f.baixos);
      return Promise.all([carregarModelos(nomes), textura('img/lara-espaco2.webp'), textura('img/lara-festa.webp'), textura('img/corrida/cachorro.webp')]);
    }).then(function () {
      if (meu !== selo) return;
      if (!prepararTres()) { App.ir('jogos-menu'); return; }
      var mundo = erguerFase(n);
      e = { fase: 'abertura', n: n, f: f, mundo: mundo, x: 0, y: 0, vy: 0, noAr: false, giro: 0, descanso: 0, escudo: 0, tonta: 0, resgate: 0,
            frutas: 0, caixas: 0, t: 0, parado: null, pulo: false, puloT: 0, giroPedido: false, meio: false, seq: 0, seqT: 0, fim: 0, camX: 0, camY: 0, viu: false };
      medir(); pose('corre'); posicionar(1);
      r3.renderer.render(r3.cena, r3.cam);
      $('#aventura-abre').classList.remove('is-carregando');
      Som.falar(f.abre, { atraso: 300 });
      Som.falar(FALAS.comecar[0], { enfileirar: true });
      var antes = performance.now();
      (function laco(agora) {
        if (meu !== selo) return;
        var dt = Math.min((agora - antes) / 1000, 0.05); antes = agora;
        passo(dt);
        r3.renderer.render(r3.cena, r3.cam);
        quadro = requestAnimationFrame(laco);
      })(antes);
    }).catch(function () { if (meu === selo) App.ir('jogos-menu'); });
  }
  function cancelar() {
    selo++;
    cancelAnimationFrame(quadro);
    Trilha.parar();
    e = null;
    Array.prototype.slice.call(document.querySelectorAll('#aventura-fim .cena-bexiga')).forEach(function (b) { b.remove(); });
  }
  function comecar() {
    if (!e || e.fase !== 'abertura') return;
    $('#aventura-abre').hidden = true;
    Som.calar(); Som.tocar('acerto');
    e.fase = 'correndo';
    Trilha.tocar(e.f.id);
  }
  function aviso(texto, mao) {
    var a = $('#aventura-aviso'), m = $('#aventura-mao');
    if (!texto) { a.hidden = true; m.hidden = true; return; }
    a.textContent = texto; a.hidden = false;
    m.className = 'aventura-mao aventura-mao--' + mao; m.hidden = false;
  }
  var poseAtual = '';
  function pose(nome) {
    if (poseAtual === nome && r3.lara.material.map) return;
    poseAtual = nome;
    var t = texturas[nome === 'festa' ? 'img/lara-festa.webp' : 'img/lara-espaco2.webp'], alt = 4.3, larg = alt * t.image.width / t.image.height;
    r3.lara.material.map = t; r3.lara.material.needsUpdate = true;
    r3.lara.customDepthMaterial.map = t; r3.lara.customDepthMaterial.needsUpdate = true;
    r3.lara.scale.set(larg, alt, 1);
  }

  function chaoEm(x) { var c = e.mundo.F.chao; for (var i = 0; i < c.length; i++) if (x >= c[i].x0 - 0.35 && x <= c[i].x1 + 0.35) return true; return false; }
  function proximoRio() { var r = e.mundo.F.rios; for (var i = 0; i < r.length; i++) if (r[i].x1 > e.x) return r[i]; return null; }
  function proximoBicho() {
    var o = e.mundo.objs;
    for (var i = 0; i < o.length; i++) if (o[i].vivo && o[i].x > e.x - 1 && (o[i].t === 'bicho' || (o[i].t === 'bola' && o[i].solto))) return o[i];
    return null;
  }

  /* ---------- ações ---------- */
  var V_PULO = 24, GRAV = 62;
  function pular() {
    if (!e || e.fase !== 'correndo') return;
    if (e.parado === 'pular') { soltar(); saltar(V_PULO); return; }
    if (e.parado || e.resgate > 0) return;
    if (e.noAr) { e.pulo = true; e.puloT = 0.18; return; }
    var r = proximoRio(), falta = r ? r.x0 - e.x : 99;
    if (falta > 2 && falta < 9) { e.pulo = true; e.puloT = 2; return; }            /* cedo demais: sai na beirada */
    saltar(V_PULO);
  }
  function saltar(v) { e.vy = v; e.noAr = true; e.pulo = false; Som.tocar(v > 30 ? 'mola' : 'pulo'); }
  function girar() {
    if (!e || e.fase !== 'correndo') return;
    if (e.parado === 'girar') { soltar(); rodar(); return; }
    if (e.parado || e.resgate > 0 || e.giro > 0 || e.descanso > 0) return;
    var b = proximoBicho();
    if (b && b.x - e.x > 5 && b.x - e.x < 13) { e.giroPedido = true; return; }       /* cedo demais: sai quando ele chega */
    rodar();
  }
  function rodar() { e.giro = 0.6; e.descanso = 0.8; e.giroPedido = false; Som.tocar('giro'); }
  function soltar() { aprendeu[e.parado] = true; e.parado = null; aviso(null); Som.calar(); }

  /* ---------- pedacinhos ---------- */
  function soltarDe(lista, x, y, z, q, forca, vida) {
    var feitos = 0;
    for (var i = 0; i < lista.length && feitos < q; i++) {
      var p = lista[i]; if (p.t > 0) continue;
      p.t = p.vida = vida * (0.7 + Math.random() * 0.6); p.m.visible = true; p.m.position.set(x, y, z);
      p.v.set((Math.random() - 0.3) * forca, Math.random() * forca + 3, (Math.random() - 0.5) * forca * 0.6);
      feitos++;
    }
  }
  function andarPedacos(dt) {
    r3.lascas.forEach(function (p) {
      if (p.t <= 0) return; p.t -= dt; p.v.y -= 40 * dt; p.m.position.addScaledVector(p.v, dt);
      if (p.m.position.y < 0.1 && p.v.y < 0) { p.m.position.y = 0.1; p.v.y *= -0.35; p.v.x *= 0.6; }
      p.m.rotation.x += 9 * dt; p.m.rotation.z += 7 * dt; if (p.t <= 0) p.m.visible = false;
    });
    r3.fumacas.forEach(function (p) {
      if (p.t <= 0) return; p.t -= dt; p.m.position.addScaledVector(p.v, dt * 0.3);
      var k = p.t / p.vida; p.m.scale.setScalar(0.5 + (1 - k) * 1.5); p.m.material.opacity = 0.75 * k; if (p.t <= 0) p.m.visible = false;
    });
    r3.brilhos.forEach(function (p) {
      if (p.t <= 0) return; p.t -= dt; p.v.y -= 12 * dt; p.m.position.addScaledVector(p.v, dt);
      var k = p.t / p.vida; p.m.scale.setScalar(0.3 + k * 0.8); p.m.material.opacity = k; if (p.t <= 0) p.m.visible = false;
    });
  }

  function ganharFrutas(q) {
    var antes = Math.floor(e.frutas / 10);
    e.frutas += q; $('#aventura-frutas').textContent = e.frutas;
    if (Math.floor(e.frutas / 10) > antes) Jogo.ganharEstrela();           /* uma estrela a cada 10 maçãs */
  }
  function quebrar(o) {
    o.vivo = false; o.m.visible = false;
    soltarDe(r3.lascas, o.x, o.m.position.y, 0, 8, 11, 1.1);
    soltarDe(r3.brilhos, o.x, o.m.position.y + 0.6, 0.5, 4, 8, 0.7);
    Som.tocar('caixa');
    e.caixas++; $('#aventura-caixas').textContent = e.caixas;
    if (o.tipo === 'estrela') { e.escudo = 8; Som.tocar('fanfarra'); dizer('escudo'); }
    else ganharFrutas(3);
    e.seq = e.seqT > 0 ? e.seq + 1 : 1; e.seqT = 1.8;
    if (e.seq === 4) dizer('caixas');
    e.mundo.objs.forEach(function (c) { if (c.vivo && c.t === 'caixa' && c.x === o.x && c.y > o.y && c.y < o.y + 2) c.cai = true; });   /* a de cima cai */
  }
  function derrotar(o) {
    o.vivo = false; o.some = 0.9;
    var morre = o.clipes && acharClipe(o.clipes, 'Death');
    if (morre) { o.mixer.stopAllAction(); var a = o.mixer.clipAction(morre); a.setLoop(T.LoopOnce); a.clampWhenFinished = true; a.play(); } else o.voa = true;
    soltarDe(r3.fumacas, o.x, 1, 0.5, 5, 6, 0.6);
    soltarDe(r3.brilhos, o.x, 1.6, 0.5, 5, 9, 0.7);
  }
  function espantar(o) { derrotar(o); Som.tocar('magia'); ganharFrutas(2); }
  function esbarrar(o) {
    derrotar(o); e.tonta = 0.9;
    Som.tocar('ops'); dizer('esbarrao', { atraso: 350 });
  }

  /* ---------- um quadro ---------- */
  function passo(dt) {
    e.t += dt;
    var mundo = e.mundo, i;
    for (i = 0; i < mundo.mixers.length; i++) mundo.mixers[i].update(dt);
    if (e.fase === 'abertura') { posicionar(dt); animar(dt, true); return; }
    if (e.fase === 'fim') { festa(dt); return; }
    if (e.parado) { animar(dt, true); andarPedacos(dt); return; }
    Trilha.passo(e.escudo > 0);

    var v = e.f.vel * (e.tonta > 0 ? 0.5 : 1) * (e.escudo > 0 ? 1.15 : 1);
    if (e.resgate > 0) {
      e.resgate -= dt; e.y += (4.5 - e.y) * Math.min(1, dt * 4); e.x += v * 0.9 * dt; e.vy = 0;
      if (e.resgate <= 0) { if (chaoEm(e.x) && chaoEm(e.x + 1.5)) e.noAr = true; else e.resgate = 0.1; }
    } else {
      e.x += v * dt;
      var tem = chaoEm(e.x);
      if (e.noAr || !tem) {
        e.vy -= GRAV * dt; e.y += e.vy * dt; e.noAr = true;
        if (e.y <= 0 && tem && e.vy <= 0 && e.y > -1.3) { e.y = 0; e.vy = 0; e.noAr = false; Som.tocar('pouso'); soltarDe(r3.fumacas, e.x, 0.2, 0.6, 2, 3, 0.35); }
        if (e.y < -3.6) {                                   /* caiu no rio: o balão traz de volta */
          e.resgate = 1.3; e.tonta = 0;
          Som.tocar('ops'); dizer('balao', { atraso: 300 });
          soltarDe(r3.brilhos, e.x, 0, 0.5, 7, 9, 0.8);
        }
      }
      if (e.pulo) {
        e.puloT -= dt; if (e.puloT <= 0) e.pulo = false;
        var r = proximoRio();
        if (e.pulo && !e.noAr && (!r || r.x0 - e.x <= 2 || r.x0 - e.x > 9)) saltar(V_PULO);
      }
    }

    /* aulas: o mundo para na primeira vez de cada coisa */
    var rio = proximoRio();
    if (!aprendeu.pular && rio && !e.noAr && rio.x0 - e.x < 1.8 && rio.x0 - e.x > 0) { e.parado = 'pular'; aviso('👆', 'pular'); Som.calar(); dizer('pular'); return; }
    var bi = proximoBicho();
    if (!aprendeu.girar && bi && bi.t === 'bicho' && bi.x - e.x < 5.5 && e.giro <= 0) { e.parado = 'girar'; aviso('👉', 'girar'); Som.calar(); dizer('girar'); return; }
    if (e.giroPedido && (!bi || bi.x - e.x <= 5)) rodar();

    if (e.giro > 0) e.giro -= dt;
    if (e.descanso > 0) e.descanso -= dt;
    if (e.tonta > 0) e.tonta -= dt;
    if (e.seqT > 0) e.seqT -= dt;
    if (e.escudo > 0) { e.escudo -= dt; if (Math.random() < dt * 14) soltarDe(r3.brilhos, e.x, 2, 0.6, 1, 5, 0.6); }

    var objs = mundo.objs;
    for (i = 0; i < objs.length; i++) {
      var o = objs[i], dx = o.x - e.x, m = o.m;
      if (dx < -30) continue;
      if (dx > 70) break;
      if (!o.vivo) {
        if (o.some > 0) { o.some -= dt; if (o.voa) { m.position.y += 16 * dt; m.position.x += 9 * dt; m.rotation.z += 12 * dt; } if (o.some <= 0) m.visible = false; }
        continue;
      }
      if (o.t === 'fruta') {
        m.rotation.y += 2.6 * dt; m.position.y = o.y + Math.sin(e.t * 3 + o.x) * 0.15;
        var perto = Math.abs(dx) < 1.15 && o.y > e.y - 0.6 && o.y < e.y + 3.9;
        if (e.escudo > 0 && Math.abs(dx) < 3.2) perto = true;                       /* a estrela mágica puxa as maçãs */
        if (perto) { o.vivo = false; m.visible = false; ganharFrutas(1); Som.tocar('mimo'); soltarDe(r3.brilhos, o.x, o.y, 0.5, 2, 5, 0.45); }
      } else if (o.t === 'caixa') {
        if (o.cai) { o.y = Math.max(0.86, o.y - 16 * dt); m.position.y = o.y; if (o.y === 0.86) o.cai = false; }
        if (e.giro > 0 && dx > -1.6 && dx < 3.6 && o.y < e.y + 4.4 && o.y > e.y - 1) { quebrar(o); continue; }
        if (Math.abs(dx) < 1.45 && o.y + 0.86 > e.y && o.y - 0.86 < e.y + 3.3) {
          if (e.vy < 0 && e.y > o.y) { quebrar(o); e.y = Math.max(e.y, o.y + 0.5); saltar(19); }       /* caiu em cima: quebra e quica */
          else quebrar(o);
        }
      } else if (o.t === 'mola') {
        if (Math.abs(dx) < 1.3 && e.y < 1.6 && e.vy <= 0 && e.resgate <= 0) {
          e.y = Math.max(e.y, 0.2); saltar(37);
          var pul = acharClipe(o.clipes, 'Bouncer_Bounce'); if (pul) { var ac = o.mixer.clipAction(pul); ac.reset(); ac.setLoop(T.LoopOnce); ac.play(); }
        }
      } else if (o.t === 'bicho') {
        o.x -= 1.6 * dt; m.position.x = o.x;
        if (o.tipo === 'abelha') m.position.y = 0.6 + Math.sin(e.t * 4 + i) * 0.3;
        tocarBicho(o, o.x - e.x, 1.5);
      } else if (o.t === 'bola') {
        if (!o.solto && e.x >= o.gatilho) o.solto = true;
        if (o.solto) { o.x -= 7 * dt; m.position.x = o.x; m.rotation.z += 7 * dt; }
        tocarBicho(o, o.x - e.x, 1.4);
      }
    }

    var prog = Math.min(1, e.x / mundo.F.chegada);
    $('#aventura-fio').style.width = (prog * 100) + '%';
    if (!e.meio && prog > 0.5) { e.meio = true; dizer('meio'); }
    if (!e.viu && e.x > mundo.F.chegada - 22) { e.viu = true; dizer('bau'); }
    if (e.x >= mundo.F.chegada + 4 && !e.noAr) chegar();

    posicionar(dt); animar(dt, false); andarPedacos(dt);
  }
  function tocarBicho(o, dx, largura) {
    if (e.giro > 0 && dx > -2 && dx < 3.8) { espantar(o); return; }
    if (Math.abs(dx) < largura && e.y < 2.1 && e.resgate <= 0) {
      if (e.escudo > 0) espantar(o);
      else if (e.vy < 0 && e.y > 0.7) { espantar(o); saltar(19); }                  /* pulou em cima */
      else if (e.tonta <= 0) esbarrar(o);
    }
  }

  function posicionar(dt) {
    var k = Math.min(1, dt * 6);
    r3.pivo.position.set(e.x, e.y, 0.35);
    e.camX += (e.x + 6 - e.camX) * (dt >= 1 ? 1 : Math.min(1, dt * 8));
    e.camY += (Math.max(0, e.y - 2) * 0.85 - e.camY) * k;
    r3.cam.position.set(e.camX - 2, 6.4 + e.camY, 22.5);
    r3.cam.lookAt(e.camX, 3.5 + e.camY, 0);
    r3.sol.position.set(e.camX - 14, 30, 22); r3.sol.target.position.set(e.camX, 0, -6);
    if (e.mundo.lua) e.mundo.lua.position.set(e.camX + 26, 34, -130);
    e.mundo.cao.position.y = 1.6 + Math.abs(Math.sin(e.t * 6)) * 0.4;
    e.mundo.agua.material.opacity = 0.92 + Math.sin(e.t * 1.7) * 0.03;
  }
  function animar(dt, parada) {
    var L = r3.lara, t = e.t, girando = e.giro > 0;
    pose(e.noAr && !parada ? 'festa' : 'corre');
    /* correr de papel: um balanço e um pulinho a cada passo */
    L.position.y = parada || e.noAr ? 0 : Math.abs(Math.sin(t * 13)) * 0.22;
    L.rotation.z = e.tonta > 0 ? 0.3 : (parada ? Math.sin(t * 2.5) * 0.02 : (e.noAr ? -e.vy * 0.006 : -0.07 + Math.sin(t * 13) * 0.05));
    if (girando) r3.pivo.rotation.y += 24 * dt;
    else r3.pivo.rotation.y += (0 - (r3.pivo.rotation.y % (Math.PI * 2))) * Math.min(1, dt * 16);
    r3.anel.visible = girando; if (girando) r3.anel.scale.setScalar(1 + Math.sin(t * 30) * 0.12);
    r3.bolha.visible = e.escudo > 0 && (e.escudo > 1.6 || Math.sin(t * 24) > 0);
    L.visible = !(e.tonta > 0 && Math.sin(t * 40) > 0.3);
    r3.balao.visible = e.resgate > 0;
  }

  /* ---------- chegada ---------- */
  function chegar() {
    var todas = e.caixas >= e.mundo.totalCaixas, prox = (e.n + 1) % FASES.length;
    e.fase = 'fim'; e.fim = 0; e.cristal = todas;
    Trilha.parar();
    lembrar('fase', String(prox));
    Jogo.ganharEstrela(); Jogo.ganharEstrela();
    if (todas) Jogo.ganharEstrela();
  }
  function festa(dt) {
    var antes = e.fim, alvo = e.mundo.F.chegada + 6.2;
    e.fim += dt;
    if (e.x < alvo) e.x = Math.min(alvo, e.x + e.f.vel * 0.8 * dt);
    var chegou = e.x >= alvo;
    e.y = chegou ? Math.abs(Math.sin(e.t * 6)) * 1.1 : 0;
    pose(chegou ? 'festa' : 'corre');
    r3.pivo.position.set(e.x, e.y, 0.35); r3.pivo.rotation.y = 0; r3.lara.rotation.z = chegou ? Math.sin(e.t * 6) * 0.08 : -0.07; r3.lara.position.y = 0; r3.lara.visible = true;
    r3.anel.visible = false; r3.bolha.visible = false; r3.balao.visible = false;
    if (chegou && !e.abriu) {                         /* o baú abre e solta o tesouro */
      e.abriu = true;
      var ab = acharClipe(glb.bau.animations, 'Chest_Open');
      if (ab) { var a = e.mundo.mixBau.clipAction(ab); a.setLoop(T.LoopOnce); a.clampWhenFinished = true; a.play(); }
      Som.tocar('fanfarra');
      soltarDe(r3.brilhos, alvo + 2.8, 2, 0.5, 18, 14, 1.4);
      if (e.cristal) e.mundo.gema.visible = true;
    }
    if (e.mundo.gema.visible) { e.mundo.gema.position.y += (4.6 - e.mundo.gema.position.y) * dt * 3; e.mundo.gema.rotation.y += 3 * dt; }
    if (chegou && Math.random() < dt * 6) soltarDe(r3.brilhos, alvo + 2.8, 2.4, 0.5, 1, 9, 1);
    /* a câmera chega perto dela e do baú */
    var k = Math.min(1, e.fim / 1.6), cx = e.camX + (alvo - 1.2 - e.camX) * k;
    r3.cam.position.set(cx - 2 * (1 - k), 6.4 - k * 2, 22.5 - k * 6.5);
    r3.cam.lookAt(cx, 3.5 - k * 0.5, 0);
    r3.sol.position.set(cx - 14, 30, 22); r3.sol.target.position.set(cx, 0, -6);
    e.mundo.cao.position.y = 1.6 + Math.abs(Math.sin(e.t * 7)) * 0.7;
    andarPedacos(dt);
    if (antes < 2.4 && e.fim >= 2.4) mostrarFim();
  }
  function mostrarFim() {
    var f = e.f, prox = FASES[(e.n + 1) % FASES.length], fim = $('#aventura-fim');
    $('#aventura-fim-titulo').textContent = 'Muito bem!';
    $('#aventura-fim-som').dataset.falar = f.fim;
    $('#aventura-fim-conta').innerHTML = '<span>🍎 ' + e.frutas + '</span><span>📦 ' + e.caixas + '/' + e.mundo.totalCaixas + '</span>' + (e.cristal ? '<span class="aventura-cristal">💎</span>' : '');
    $('#aventura-denovo-nome').textContent = prox.icone;
    fim.hidden = false;
    Som.falar(f.fim, { atraso: 200 });
    if (e.cristal) Som.falar(FALAS.cristal[0], { enfileirar: true });
    Som.falar(prox.convite, { enfileirar: true });
    Som.falar(FALAS.festa[0], { enfileirar: true });
    for (var i = 0; i < 8; i++) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'cena-bexiga'; b.setAttribute('aria-label', 'Estourar balão'); b.textContent = '🎈';
      b.style.left = (3 + i * 11.5 + Math.random() * 4) + '%';
      b.style.animationDuration = (7 + Math.random() * 5) + 's'; b.style.animationDelay = (Math.random() * 2.5) + 's';
      b.style.filter = 'hue-rotate(' + Math.round(Math.random() * 300) + 'deg)';
      b.addEventListener('animationend', function (ev) { if (ev.animationName === 'cenaBexiga') ev.target.remove(); });
      fim.appendChild(b);
    }
  }

  /* ---------- gestos ---------- */
  function ligar() {
    var palco = $('#aventura-palco');
    if (!palco) return;
    /* girado, "pra cima" no jogo é "pra direita" na janela */
    function altura(ev) { return e && e.deitado ? window.innerWidth - ev.clientX : ev.clientY; }
    var dedo = null;
    palco.addEventListener('pointerdown', function (ev) {
      if (ev.target.closest('button, .aventura-fim')) return;
      if (e && e.fase === 'abertura') { comecar(); return; }
      dedo = { id: ev.pointerId, y0: altura(ev), t: performance.now(), pulou: false };
    });
    palco.addEventListener('pointermove', function (ev) {
      if (!dedo || ev.pointerId !== dedo.id || dedo.pulou) return;
      if (dedo.y0 - altura(ev) > 24) { dedo.pulou = true; pular(); }
    });
    palco.addEventListener('pointerup', function (ev) {
      if (!dedo || ev.pointerId !== dedo.id) return;
      if (!dedo.pulou && Math.abs(dedo.y0 - altura(ev)) < 16 && performance.now() - dedo.t < 500) girar();
      dedo = null;
    });
    palco.addEventListener('pointercancel', function () { dedo = null; });
    document.addEventListener('keydown', function (ev) {
      if (!e || !$('#screen-aventura').classList.contains('is-active') || ev.repeat) return;
      if (e.fase === 'abertura' && (ev.key === ' ' || ev.key === 'Enter' || ev.key === 'ArrowUp')) { ev.preventDefault(); comecar(); return; }
      if (ev.key === 'ArrowUp' || ev.key === ' ') { ev.preventDefault(); pular(); }
      else if (ev.key === 'x' || ev.key === 'X' || ev.key === 'ArrowRight') girar();
    });
    $('#aventura-comecar').addEventListener('click', comecar);
    $('#aventura-denovo').addEventListener('click', function () { Som.tocar('toque'); iniciar(); });
    $('#aventura-fim').addEventListener('click', function (ev) {
      var b = ev.target.closest('.cena-bexiga');
      if (!b || b.classList.contains('is-pop')) return;
      b.style.transform = getComputedStyle(b).transform;
      b.classList.add('is-pop'); b.textContent = '✨'; b.style.filter = '';
      Som.tocar('estrela');
      b.addEventListener('animationend', function () { b.remove(); });
    });
    window.addEventListener('resize', medir);
  }

  function arquivos() {                    /* pro service worker guardar tudo */
    return Object.keys(MODELOS).map(function (k) { return 'modelos/' + MODELOS[k] + '.glb'; })
      .concat(['three.module.js', 'GLTFLoader.js', 'SkeletonUtils.js', 'BufferGeometryUtils.js', 'RoomEnvironment.js'].map(function (a) { return 'js/lib/' + a; }));
  }

  return { iniciar: iniciar, ligar: ligar, cancelar: cancelar, todasAsFalas: todasAsFalas, arquivos: arquivos,
           _estado: function () { return e; }, _r3: function () { return r3; }, _pular: pular, _girar: girar, _comecar: comecar, _aprendeu: aprendeu, _montarFase: montarFase };
})();
