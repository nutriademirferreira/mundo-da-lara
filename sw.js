/* Service worker — o app abre offline e se atualiza sozinho.
   Estratégia: entrega o que está em cache na hora (rápido pra criança)
   e, em paralelo, baixa a versão nova pro próximo abrir. */
var CACHE = 'mundo-da-lara-v55';
var ARQUIVOS = [
  './',
  'index.html',
  'css/style.css',
  'js/audio.js',
  'js/data-corpo.js',
  'js/data-espaco.js',
  'js/data-palavras.js',
  'js/game.js',
  'js/velha.js',
  'js/memoria.js',
  'js/damas.js',
  'js/corrida.js', 'js/cenas.js', 'js/trilha.js', 'js/aventura.js',
  'modelos/Cube_Grass_Single.glb', 'modelos/Cube_Crate.glb', 'modelos/Cube_Question.glb', 'modelos/Bouncer.glb',
  'modelos/Fruit.glb', 'modelos/Gem_Pink.glb', 'modelos/Star.glb', 'modelos/Chest.glb',
  'modelos/Goal_Flag.glb', 'modelos/Crab.glb', 'modelos/Bee.glb', 'modelos/Enemy.glb',
  'modelos/SpikyBall.glb', 'modelos/Tree.glb', 'modelos/Tree_Fruit.glb', 'modelos/Bush.glb',
  'modelos/Bush_Fruit.glb', 'modelos/Plant_Large.glb', 'modelos/Rock_1.glb', 'modelos/Rock_2.glb',
  'modelos/Cloud_1.glb', 'modelos/Cloud_2.glb', 'modelos/Cloud_3.glb', 'modelos/Tower.glb',
  'modelos/PalmTree_1.glb', 'modelos/PalmTree_3.glb', 'modelos/PineTree_Snow_1.glb', 'modelos/PineTree_Snow_3.glb',
  'modelos/CommonTree_Snow_1.glb', 'modelos/Flowers.glb', 'modelos/Bush_Snow_1.glb', 'js/lib/three.module.js',
  'js/lib/GLTFLoader.js', 'js/lib/SkeletonUtils.js', 'js/lib/BufferGeometryUtils.js', 'js/lib/RoomEnvironment.js',
  'musica/kalimba/C4.mp3', 'musica/kalimba/E4.mp3', 'musica/kalimba/Ab4.mp3', 'musica/kalimba/C5.mp3',
  'musica/kalimba/E5.mp3', 'musica/kalimba/Ab5.mp3', 'musica/kalimba/C6.mp3', 'musica/kalimba/E6.mp3',
  'musica/kalimba/Ab6.mp3', 'musica/celesta/C4.mp3', 'musica/celesta/E4.mp3', 'musica/celesta/Ab4.mp3',
  'musica/celesta/C5.mp3', 'musica/celesta/E5.mp3', 'musica/celesta/Ab5.mp3', 'musica/celesta/C6.mp3',
  'musica/celesta/E6.mp3', 'musica/celesta/Ab6.mp3', 'musica/vibraphone/C4.mp3', 'musica/vibraphone/E4.mp3',
  'musica/vibraphone/Ab4.mp3', 'musica/vibraphone/C5.mp3', 'musica/vibraphone/E5.mp3', 'musica/vibraphone/Ab5.mp3',
  'musica/vibraphone/C6.mp3', 'musica/vibraphone/E6.mp3', 'musica/vibraphone/Ab6.mp3',
  'musica/marimba/C4.mp3', 'musica/marimba/E4.mp3', 'musica/marimba/Ab4.mp3', 'musica/marimba/C5.mp3',
  'musica/marimba/E5.mp3', 'musica/marimba/Ab5.mp3', 'musica/marimba/C6.mp3', 'musica/marimba/E6.mp3',
  'musica/marimba/Ab6.mp3', 'musica/steel_drums/C4.mp3', 'musica/steel_drums/E4.mp3', 'musica/steel_drums/Ab4.mp3',
  'musica/steel_drums/C5.mp3', 'musica/steel_drums/E5.mp3', 'musica/steel_drums/Ab5.mp3', 'musica/steel_drums/C6.mp3',
  'musica/steel_drums/E6.mp3', 'musica/steel_drums/Ab6.mp3', 'musica/music_box/C4.mp3', 'musica/music_box/E4.mp3',
  'musica/music_box/Ab4.mp3', 'musica/music_box/C5.mp3', 'musica/music_box/E5.mp3', 'musica/music_box/Ab5.mp3',
  'musica/music_box/C6.mp3', 'musica/music_box/E6.mp3', 'musica/music_box/Ab6.mp3', 'musica/glockenspiel/C5.mp3',
  'musica/glockenspiel/E5.mp3', 'musica/glockenspiel/Ab5.mp3', 'musica/glockenspiel/C6.mp3', 'musica/glockenspiel/E6.mp3',
  'musica/glockenspiel/Ab6.mp3', 'musica/glockenspiel/C7.mp3', 'musica/glockenspiel/E7.mp3', 'musica/glockenspiel/Ab7.mp3',
  'musica/acoustic_guitar_nylon/C3.mp3', 'musica/acoustic_guitar_nylon/E3.mp3', 'musica/acoustic_guitar_nylon/Ab3.mp3', 'musica/acoustic_guitar_nylon/C4.mp3',
  'musica/acoustic_guitar_nylon/E4.mp3', 'musica/acoustic_guitar_nylon/Ab4.mp3', 'musica/acoustic_bass/C2.mp3', 'musica/acoustic_bass/E2.mp3',
  'musica/acoustic_bass/Ab2.mp3', 'musica/acoustic_bass/C3.mp3', 'musica/acoustic_bass/E3.mp3', 'musica/acoustic_bass/Ab3.mp3',
  'img/corrida/unicornio.webp', 'img/corrida/passaro.webp', 'img/corrida/tartaruga.webp', 'img/corrida/abelha.webp',
  'img/corrida/cachorro.webp', 'img/corrida/praia-cenario.webp', 'img/corrida/praia-chao.webp',
  'img/corrida/doces-cenario.webp', 'img/corrida/doces-chao.webp',
  'js/data-cursiva.js',
  'js/data-maiuscula.js',
  'js/cursiva.js',
  'js/data-silabas.js',
  'js/silabas.js',
  'js/data-historias.js',
  'js/historias.js',
  'js/app.js',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
  'icons/icon-maskable-512.png',
  'img/cena-agua.webp',
  'img/corpo-dentro.webp',
  'img/corpo-fora.webp',
  'img/cena-ceu.webp',
  'img/cena-cozinha.webp',
  'img/cena-fazenda.webp',
  'img/estrela.webp',
  /* ilustrações das histórias */
  'img/historias/algodao-nuvem.svg',
  'img/historias/azulina-baleia.svg',
  'img/historias/bolhinha-polvo.svg',
  'img/historias/bolota-ursinho.svg',
  'img/historias/brasa-dragao.svg',
  'img/historias/caramelo-cachorro.svg',
  'img/historias/casquinha-tartaruga.svg',
  'img/historias/castanha-esquilo.svg',
  'img/historias/juba-leaozinho.svg',
  'img/historias/lumi-vagalume.svg',
  'img/historias/pingo-pinguim.svg',
  'img/historias/pintinha-joaninha.svg',
  'img/historias/pipoca-estrelinha.svg',
  'img/historias/trevo-coelha.svg',
  'img/fundo-corpo.webp',
  'img/fundo-espaco.webp',
  'img/fundo-home.webp',
  'img/fundo-inicio.webp',
  'img/fundo-velha.webp',
  'img/icone-espaco.webp',
  'img/lara-astronauta.webp',
  'img/lara-cientista.webp',
  'img/lara-corpo.webp',
  'img/lara-corpo2.webp',
  'img/lara-espaco.webp',
  'img/lara-espaco2.webp',
  'img/lara-festa.webp',
  'img/lara-oi.webp',
  'img/lara-palavras.webp',
  'img/lara-princesa.webp',
  'img/lara-unicornio.webp',
  'img/lara-velha.webp',
  'img/lara-velha2.webp',
  'img/lara-viajante.webp',
  'img/planeta-jupiter-b.webp',
  'img/planeta-jupiter.webp',
  'img/planeta-marte-b.webp',
  'img/planeta-marte.webp',
  'img/planeta-mercurio-b.webp',
  'img/planeta-mercurio.webp',
  'img/planeta-netuno-b.webp',
  'img/planeta-netuno.webp',
  'img/planeta-saturno-b.webp',
  'img/planeta-saturno.webp',
  'img/planeta-sol-b.webp',
  'img/planeta-sol.webp',
  'img/planeta-terra-b.webp',
  'img/planeta-terra.webp',
  'img/planeta-urano-b.webp',
  'img/planeta-urano.webp',
  'img/planeta-venus-b.webp',
  'img/planeta-venus.webp'
];

/* As falas gravadas sao 228 arquivos — listar tudo aqui a mao ficaria
   desatualizado no primeiro acrescimo. O indice diz quais existem, e o
   proprio indice pode nao existir ainda: nesse caso o app fala pelo
   sintetizador do sistema e nada quebra. */
function arquivosDeVoz() {
  return fetch('audio/indice.json')
    .then(function (r) { return r.ok ? r.json() : {}; })
    .then(function (j) {
      return ['audio/indice.json'].concat(Object.keys(j).map(function (k) { return 'audio/' + j[k]; }));
    })
    .catch(function () { return []; });
}

/* A instalacao guarda so o essencial. As 252 falas somam ~3,7 MB e, quando
   elas faziam parte da instalacao, cada versao nova so entrava no ar depois
   de baixar tudo — no celular isso significava abrir o app e nao ver mudanca
   nenhuma. Agora a versao troca na hora e a voz vai chegando depois; frase
   que ainda nao chegou vem da rede, e sem rede cai no sintetizador. */
self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE)
      .then(function (c) { return c.addAll(ARQUIVOS); })
      .then(function () { return self.skipWaiting(); })
  );
});

function guardarVozesEmSegundoPlano() {
  return caches.open(CACHE).then(function (c) {
    return arquivosDeVoz().then(function (vozes) {
      return vozes.reduce(function (fila, u) {
        return fila.then(function () {
          return c.match(u).then(function (tem) {
            return tem ? null : c.add(u).catch(function () {});
          });
        });
      }, Promise.resolve());
    });
  });
}

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (chaves) {
      return Promise.all(chaves.map(function (k) { return k === CACHE ? null : caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
      .then(function () { guardarVozesEmSegundoPlano(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  /* animações vão direto pra rede: pesam demais pro cache offline e o
     player pede pedaço por pedaço (Range), que o Cache API não devolve */
  if (/\.(mp4|webm|mov)$/i.test(new URL(req.url).pathname)) return;

  e.respondWith(
    caches.open(CACHE).then(function (cache) {
      return cache.match(req).then(function (guardado) {
        var rede = fetch(req).then(function (resp) {
          if (resp && resp.status === 200) cache.put(req, resp.clone());
          return resp;
        }).catch(function () { return guardado || cache.match('index.html'); });
        return guardado || rede;   // cache na hora, rede atualiza pro próximo abrir
      });
    })
  );
});
