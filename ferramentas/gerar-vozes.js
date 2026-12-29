/* Gera um arquivo de audio por frase do app, usando a ElevenLabs.
   As frases sao lidas dos proprios dados do app, entao acrescentar uma
   palavra nova em data-palavras.js e rodar isso de novo basta.

   Uso:
     echo 'sua-chave' > ~/.elevenlabs-key && chmod 600 ~/.elevenlabs-key
     (ou export ELEVENLABS_API_KEY="...")
     node ferramentas/gerar-vozes.js --faltam              # o que esta sem voz (nao gasta nada)
     node ferramentas/gerar-vozes.js <voice_id>            # gera so o que falta
     node ferramentas/gerar-vozes.js <voice_id> --amostra  # so 6 frases
     node ferramentas/gerar-vozes.js <voice_id> --contar   # nao gera nada

   Rode --faltam antes de publicar. Frase sem arquivo nao quebra nada (o app
   cai no sintetizador do sistema), mas sai com a voz feia em vez da boa.

   A chave fica so na variavel de ambiente. Nunca entra no repositorio. */

const fs = require('fs'), path = require('path'), crypto = require('crypto');

const RAIZ   = path.join(__dirname, '..');
const DESTINO = path.join(RAIZ, 'audio');
const MODELO = 'eleven_multilingual_v2';
/* mesmos ajustes usados no teste que o Ademir aprovou */
const AJUSTES = { stability: 0.40, similarity_boost: 0.85, style: 0.35, use_speaker_boost: true, speed: 1.0 };

function frases() {
  global.window = { addEventListener() {} };
  global.document = { addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] };
  global.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
  for (const f of ['js/data-corpo.js', 'js/data-espaco.js', 'js/data-palavras.js', 'js/game.js'])
    (0, eval)(fs.readFileSync(path.join(RAIZ, f), 'utf8'));

  /* pedaco de codigo nao e frase: o varredor por regex morde trecho de
     expressao, e audio gerado pra isso e credito jogado fora */
  const F = new Set();
  /* vindo dos dados: pode ser palavra solta ("boca", "bê") — sao as opcoes do quiz */
  const add = s => { if (s && String(s).trim()) F.add(String(s).trim()); };
  /* vindo de varredura por regex no codigo: exige cara de frase, senao entram
     pedacos de expressao e argumentos de .replace() */
  /* Pedacos que a varredura nao tem como distinguir de frase. Lista curta e
     visivel de proposito: regex mais esperta erraria em silencio depois.
     'vírgula' e argumento de .replace() em "2 vírgula 5 vezes maior" — frase
     com numero variavel, que nao da pra gravar de qualquer jeito. */
  const IGNORAR = new Set(['vírgula']);

  const addVarrido = s => {
    if (!s) return; s = String(s).trim();
    if (IGNORAR.has(s)) return;
    if (s.length < 3) return;                              /* 'g', 'px', flags de regex */
    if (/[(){}\[\]<>=;_$`|&\\]|\+\s*$|^\s*\+/.test(s)) return;  /* cheiro de codigo */
    if (!/[a-zà-ú]{2}/i.test(s)) return;                   /* precisa ter palavra de verdade */
    F.add(s);
    /* exigir espaco rejeitava interjeicao de uma palavra so — "Achou!" ficou
       de fora e so apareceu testando o jogo. Rede de seguranca com buraco
       e pior que rede nenhuma, porque da confianca falsa. */
  };

  /* Fonte unica: as falas do quiz vem do proprio motor do jogo. Enquanto
     este arquivo remontava as frases por conta propria, as duas versoes
     divergiam calado — 'Isso! ' + falaDaLetra(p.falta) passava o INDICE no
     lugar da letra, entao ele gravava "Isso! 1 de LUA!" e o app dizia
     "Isso! u de Lua!". As 30 confirmacoes ficaram sem voz e o verificador
     jurava que estava tudo certo, porque conferia contra o proprio erro. */
  for (const f of Jogo.todasAsFalas()) add(f);

  /* Mesma ideia no Escrever (maiúscula e cursiva): "Vamos fazer a letra bê!"
     nasce de um + dentro do motor, e o varredor por regex nao enxerga frase
     montada. Quem sabe as frases e o proprio motor. */
  for (const f of ['js/data-cursiva.js', 'js/data-maiuscula.js', 'js/cursiva.js'])
    (0, eval)(fs.readFileSync(path.join(RAIZ, f), 'utf8'));
  for (const f of Traco.todasAsFalas()) add(f);

  /* Mesma coisa nas Silabas: a familia, a silaba solta, o pedido e a
     confirmacao de cada palavra nascem de + dentro do modulo. Modulo novo
     que nao entra nesta lista nasce MUDO, e o verificador jura que esta
     tudo certo — foi assim que as 30 confirmacoes do quiz passaram meses
     sem gravacao. */
  for (const f of ['js/data-silabas.js', 'js/silabas.js'])
    (0, eval)(fs.readFileSync(path.join(RAIZ, f), 'utf8'));
  for (const f of Silabario.todasAsFalas()) add(f);

  for (const l of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') add(Palavras.falaDaLetra(l));

  /* Montada em js/app.js: prefixo fixo + um dos dois ramos. O app fala a
     frase inteira, entao e a inteira que precisa de arquivo — o varredor por
     regex so enxerga os pedacos, por isso as duas estao escritas aqui. */
  for (const ramo of ['São trinta palavras pra descobrir.', 'Você já conheceu várias palavras!'])
    add('Palavras. Complete a palavra com a letra que está faltando. ' + ramo);

  /* Tamanho de Verdade e a ficha do planeta montam a frase na hora a partir
     dos dados. Sao poucas e fixas: da pra calcular igual e gravar todas. */
  for (const a of Espaco.ASTROS) {
    const real = Espaco.REAIS && Espaco.REAIS[a.id];
    const terraKm = Espaco.REAIS && Espaco.REAIS.terra && Espaco.REAIS.terra.km;
    if (real && terraKm) {
      const vezes = real.km / terraKm;
      add(a.nome + '. ' + (vezes >= 1.6
        ? ('É ' + vezes.toFixed(1).replace('.', ' vírgula ') + ' vezes maior que a Terra.')
        : vezes <= 0.62 ? ('Ele cabe ' + Math.round(1 / vezes) + ' vezes dentro da Terra.')
        : 'É quase do tamanho da Terra.'));
    }
    if (a.tag && a.fatos)
      add(a.nome + '. ' + a.tag + '. ' + a.fatos.map(f => f.replace(/^\S+\s/, '')).join(' '));
  }

  /* legendas da galeria e do cineminha: moram em js/app.js, nao nos dados */
  for (const m of fs.readFileSync(path.join(RAIZ, 'js/app.js'), 'utf8').matchAll(/fala:\s*'([^']+)'/g)) addVarrido(m[1]);

  /* pedacos do placar da velha: a frase inteira muda a cada partida, mas
     ela e montada de pedacos fixos, e cada pedaco tem gravacao propria */
  for (const p of ['Xis', 'bolinha', 'e', 'empate', 'empates']) add(p);
  for (const n of ['zero','um','dois','três','quatro','cinco','seis','sete','oito','nove','dez',
                   'onze','doze','treze','quatorze','quinze','dezesseis','dezessete','dezoito',
                   'dezenove','vinte']) add(n);

  for (const m of fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8').matchAll(/data-falar="([^"]+)"/g)) addVarrido(m[1]);
  /* a Corrida entrega as dela pronta: "Um" tem duas letras e o varredor,
     que exige tres, deixaria a contagem 3-2-1 com um buraco */
  (0, eval)(fs.readFileSync(path.join(RAIZ, 'js/corrida.js'), 'utf8'));
  for (const f of Corrida.todasAsFalas()) add(f);
  (0, eval)(fs.readFileSync(path.join(RAIZ, 'js/cenas.js'), 'utf8'));
  for (const f of Cena.todasAsFalas()) add(f);
  (0, eval)(fs.readFileSync(path.join(RAIZ, 'js/aventura.js'), 'utf8'));
  for (const f of Aventura.todasAsFalas()) add(f);

  for (const f of ['js/app.js', 'js/game.js', 'js/velha.js', 'js/memoria.js', 'js/damas.js',
                   'js/corrida.js', 'js/cursiva.js', 'js/silabas.js']) {
    const src = fs.readFileSync(path.join(RAIZ, f), 'utf8');
    for (const m of src.matchAll(/Som\.falar\('([^']+)'/g)) addVarrido(m[1]);
    /* dataset.falar = '...' nasce em JS e nao aparece no HTML. Faltava varrer
       isso, e por causa disso cinco frases sairam com a voz do sistema.
       Literal colado num + e pedaco de frase montada com numero ("Você tem "
       + n + " estrelinhas!") — gerar audio pra pedaco e desperdicio, porque
       o app nunca vai pedir o pedaco sozinho. */
    /* Frase montada numa variavel e so depois passada pro Som.falar():
       era o caso do fim de quiz e de todos os avisos do jogo da velha, que
       por isso sairam na voz do sistema justo na hora de ganhar. */
    for (const m of src.matchAll(/\bfala\s*=\s*[^;]*/g)) {
      const expr = m[0];
      for (const lit of expr.matchAll(/'([^']{4,})'/g)) {
        const antes = expr.slice(0, lit.index).trimEnd();
        const depois = expr.slice(lit.index + lit[0].length).trimStart();
        if (antes.endsWith('+') || depois.startsWith('+')) continue;
        addVarrido(lit[1]);
      }
    }
    for (const m of src.matchAll(/dataset\.falar\s*=[^;]*/g)) {
      const expr = m[0];
      for (const lit of expr.matchAll(/'([^']{4,})'/g)) {
        const antes = expr.slice(0, lit.index).trimEnd();
        const depois = expr.slice(lit.index + lit[0].length).trimStart();
        if (antes.endsWith('+') || depois.startsWith('+')) continue;
        addVarrido(lit[1]);
      }
    }
  }

  return [...F].sort();
}

/* mesma normalizacao do js/audio.js — se as duas divergirem, o app nao acha o arquivo */
const chave = t => String(t).replace(/\s+/g, ' ').trim().toLowerCase();
const nomeArquivo = t => crypto.createHash('sha1').update(chave(t)).digest('hex').slice(0, 12) + '.mp3';

/* PALAVRA SOLTA SAI ERRADA. Sem frase em volta, o modelo não sabe que é
   português e chuta: "sapo" saía "cipo", "uva" saía "O.V.A." (leu como
   sigla), "pipoca" saía "bye pocca", "o rim" saía "oh, him". Medido com
   whisper: 52 de 137 frases curtas erradas. O modelo que usamos não aceita
   language_code, mas aceita previous_text — contexto que ele LÊ e NÃO FALA.
   Então frase curta vai em minúscula (maiúscula ele lê como sigla), com
   ponto, e com o idioma dito no contexto. */
const CONTEXTO = 'Em português do Brasil:';
const ehCurta = t => t.trim().split(/\s+/).length <= 2 && t.trim().length <= 18;
function prepararCurta(t) {
  let x = t.trim().toLowerCase();
  if (!/[.!?]$/.test(x)) x += '.';
  return x;
}

/* Grafia só pra quem fala: muda o texto que vai pra ElevenLabs, nunca a
   chave do índice (o app continua pedindo "a letra i"). No meio da frase a
   letra "i" saía como o "I" do inglês — o whisper ouviu "você fez a letra
   aí". Medido em tomadas: com acento ("letra í") ainda saiu "aí" em 4 de
   5; entre aspas ("letra \"i\"") saiu "i" nas 2. Sozinha, "í." sai "ih". */
const PRONUNCIA = [
  [/letra i(?=[\s!?.,]|$)/g, 'letra "i"'],
  [/(^|\s)i(?=[\s!?.,]|$)/g, '$1í'],
  /* "pê." sozinho saía "bê" em 7 de 7 tomadas; com exclamação o P estala
     e saiu "pê" nas 2. Só ele: as outras letras com ponto saíram certas */
  [/^pê\.$/, 'pê!'],

  /* =========================================================
     SÍLABA SOLTA DE DUAS LETRAS
     Minúscula + ponto + previous_text resolveu o problema de IDIOMA
     ("uva" saindo "O.V.A.", "sapo" saindo "cipo"), que é de palavra de
     4 a 6 letras. Não resolve o de DUAS letras, que é outro: um token
     de dois caracteres tem três leituras concorrentes que o contexto
     não desempata — sílaba portuguesa, palavra inglesa e sigla. E a
     prova está no próprio histórico deste arquivo: tudo que precisou de
     grafia especial ou de várias tomadas (á, ó, agá, éle, pê, i) tem de
     uma a três letras.

     O erro que importa aqui não é soar robótico: é "be" sair com o /bi/
     do inglês, que é exatamente a sílaba BI do cartão vizinho. Ela
     aprenderia o par letra-som trocado, e nada na tela denunciaria.

     Onde dá, a grafia mandada é uma que JÁ FOI APROVADA de ouvido neste
     app (bê, cê, dê, gê, pê, tê, vê, zê, quê, cá) ou uma palavra de
     verdade (já, nó, só, dó, tô, fé, né, ré, mé, lê, chá). A chave do
     índice não muda: o app continua pedindo "be".

     Coluna do E: o nome da letra É a sílaba. "bê" é /be/, igual a BE.
     Só vale nas letras cujo nome é consoante + ê. */
  [/^be\.$/, 'bê.'], [/^ce\.$/, 'cê.'], [/^de\.$/, 'dê.'], [/^ge\.$/, 'gê.'],
  [/^pe\.$/, 'pê!'], [/^te\.$/, 'tê.'], [/^ve\.$/, 'vê.'], [/^ze\.$/, 'zê.'],
  /* JE e GE são o mesmo som /ʒe/ em português, e SE e CE o mesmo /se/:
     mandar a grafia irmã entrega o som certo com texto já conferido */
  [/^je\.$/, 'gê.'], [/^se\.$/, 'cê.'],
  /* "me", "re", "ne", "fe", "le" como palavra solta saem com som de
     inglês ou de clítico ("me" vira /mi/ na fala brasileira) */
  [/^me\.$/, 'mé.'], [/^re\.$/, 'ré.'], [/^ne\.$/, 'né.'],
  [/^fe\.$/, 'fé.'], [/^le\.$/, 'lê.'],
  /* coluna do O: "no", "so", "go", "do", "to" são palavras inglesas de
     mesma grafia, e a leitura inglesa cai em cima de outra sílaba */
  [/^no\.$/, 'nó.'], [/^so\.$/, 'só.'], [/^do\.$/, 'dó.'],
  [/^to\.$/, 'tô.'], [/^go\.$/, 'gô.'],
  /* "ja" sai /ia/, do alemão, em vez de /ʒa/ */
  [/^ja\.$/, 'já.'],
  /* "que" como palavra é /ki/ na fala brasileira, e sairia idêntico a
     QUI, os dois cartões vizinhos com o mesmo som */
  [/^que\.$/, 'quê.'], [/^ca\.$/, 'cá.'],
  /* o X inicial é /ʃ/ em português (xícara, xarope), o mesmo som do CH.
     Mandar com CH não é truque: é a mesma consoante escrita do jeito que
     o modelo não erra. Sozinho, o X sai /ks/, /z/ ou /s/. */
  [/^xa\.$/, 'chá.'], [/^xe\.$/, 'chê.'], [/^xi\.$/, 'chi.'],
  [/^xo\.$/, 'chô.'], [/^xu\.$/, 'chu.']
];
function pronunciar(t) { for (const [re, s] of PRONUNCIA) t = t.replace(re, s); return t; }

async function gerar(texto, voz, apiKey) {
  const curta = ehCurta(texto);
  const corpo = { text: pronunciar(curta ? prepararCurta(texto) : texto), model_id: MODELO, voice_settings: AJUSTES };
  if (curta) corpo.previous_text = CONTEXTO;
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voz}?output_format=mp3_44100_64`, {
    method: 'POST',
    headers: { 'xi-api-key': apiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify(corpo)
  });
  if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 200)}`);
  return Buffer.from(await r.arrayBuffer());
}

(async () => {
  const voz = process.argv[2];
  const amostra = process.argv.includes('--amostra');
  const soContar = process.argv.includes('--contar');
  const todas = frases();
  const letras = todas.reduce((n, s) => n + s.length, 0);

  /* --faltam: confere o que ainda nao tem arquivo. Sai com codigo 1 se faltar
     alguma coisa, pra dar pra usar num gancho de pre-commit se um dia quiser. */
  if (process.argv.includes('--faltam')) {
    const indicePath = path.join(DESTINO, 'indice.json');
    const indice = fs.existsSync(indicePath) ? JSON.parse(fs.readFileSync(indicePath, 'utf8')) : {};
    const semVoz = todas.filter(t => {
      const arq = indice[chave(t)];
      return !arq || !fs.existsSync(path.join(DESTINO, arq));
    });
    if (!semVoz.length) { console.log(`Todas as ${todas.length} frases tem voz gravada.`); return; }
    console.log(`${semVoz.length} de ${todas.length} frases estao sem voz (${semVoz.reduce((n, s) => n + s.length, 0)} creditos para gerar):\n`);
    for (const t of semVoz) console.log('  ' + t);
    console.log(`\nPara gerar: node ferramentas/gerar-vozes.js <voice_id>`);
    process.exitCode = 1;
    return;
  }

  if (soContar || !voz) {
    console.log(`${todas.length} frases, ${letras} caracteres (~${letras} creditos)`);
    if (!voz && !soContar) console.log('\nFalta o voice_id: node ferramentas/gerar-vozes.js <voice_id>');
    return;
  }
  /* A chave pode vir do ambiente ou de ~/.elevenlabs-key. O arquivo existe
     pra nao precisar colar a chave no comando toda vez — ele mora fora do
     repositorio, entao nunca vai parar num commit. */
  const ARQUIVO_CHAVE = path.join(require('os').homedir(), '.elevenlabs-key');
  let apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey && fs.existsSync(ARQUIVO_CHAVE)) apiKey = fs.readFileSync(ARQUIVO_CHAVE, 'utf8').trim();
  if (!apiKey) {
    console.error('Falta a chave. Ponha ela em ~/.elevenlabs-key ou em ELEVENLABS_API_KEY.');
    process.exit(1);
  }

  const refazer = (process.argv.find(a => a.startsWith('--refazer=')) || '').slice(10);
  const refazerCurtas = process.argv.includes('--refazer-curtas');
  const forcar = new Set(refazer ? refazer.split('|').map(chave) : []);
  if (refazerCurtas) todas.filter(ehCurta).forEach(t => forcar.add(chave(t)));

  const alvo = refazer ? todas.filter(t => forcar.has(chave(t))) : amostra
    ? ['Que parte do corpo é essa?', 'Isso! É o coração.',
       'O coração bate e empurra o sangue pro corpo todo.', 'A boca fala, come e dá beijo!',
       'Por dentro. Os órgãos que ficam escondidos: coração, pulmão, estômago, rim.',
       'Aqui o que vale é a distância. Arraste o dedo pra viajar do Sol até Netuno.']
    : todas;

  fs.mkdirSync(DESTINO, { recursive: true });
  const indicePath = path.join(DESTINO, 'indice.json');
  const indice = fs.existsSync(indicePath) ? JSON.parse(fs.readFileSync(indicePath, 'utf8')) : {};

  let feitas = 0, puladas = 0, gastos = 0;
  for (const t of alvo) {
    const arq = nomeArquivo(t);
    if (fs.existsSync(path.join(DESTINO, arq)) && !forcar.has(chave(t))) { indice[chave(t)] = arq; puladas++; continue; }
    try {
      fs.writeFileSync(path.join(DESTINO, arq), await gerar(t, voz, apiKey));
      indice[chave(t)] = arq; feitas++; gastos += t.length;
      process.stdout.write(`\r${feitas} geradas, ${puladas} ja existiam  (${gastos} creditos)   `);
    } catch (e) {
      /* grava o indice ANTES de sair. Sem isso, uma falha no meio do lote
         jogava fora tudo que ja tinha sido gerado: os arquivos ficavam no
         disco e o app nao achava nenhum, porque o indice so era escrito no
         fim. Foi o que aconteceu quando a cota estourou. */
      fs.writeFileSync(indicePath, JSON.stringify(indice, null, 1));
      console.error(`\nPAROU em: ${t.slice(0, 50)}\n  ${e.message}`);
      console.error(`Indice salvo com ${Object.keys(indice).length} frases. Rode de novo pra continuar de onde parou.`);
      process.exit(1);
    }
    await new Promise(r => setTimeout(r, 250));   /* respeita o limite de requisicoes */
  }
  fs.writeFileSync(indicePath, JSON.stringify(indice, null, 1));
  console.log(`\nPronto: ${feitas} geradas, ${puladas} reaproveitadas, ${gastos} creditos gastos.`);
})();
