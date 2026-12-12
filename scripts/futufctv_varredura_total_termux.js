const fs = require('fs');
const path = require('path');

const HOME = process.env.HOME || '/data/data/com.termux/files/home';
const ADDON_DIR = path.resolve(__dirname, '..');

const LOGOS_POR_CANAL = {
  netflix: "https://upload.wikimedia.org/wikipedia/commons/thumb/0/08/Netflix_2015_logo.svg/600px-Netflix_2015_logo.svg.png",
  tnt: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/45/TNT_Sports_logo.svg/600px-TNT_Sports_logo.svg.png',
  espn: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/ESPN_wordmark.svg/600px-ESPN_wordmark.svg.png',
  premiere: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/15/Premiere_FC_logo.svg/600px-Premiere_FC_logo.svg.png',
  sportv: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/SporTV_2021.svg/600px-SporTV_2021.svg.png',
  combate: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5e/Canal_Combate_logo.svg/600px-Canal_Combate_logo.svg.png',
  ufc: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/92/UFC_Logo.svg/600px-UFC_Logo.svg.png',
  dazn: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7d/DAZN_logo.svg/600px-DAZN_logo.svg.png',
  globo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/64/Rede_Globo_logo.svg/600px-Rede_Globo_logo.svg.png',
  band: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8c/Rede_Bandeirantes_logo.svg/600px-Rede_Bandeirantes_logo.svg.png',
  sky: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/Sky_Sports_logo_2020.svg/600px-Sky_Sports_logo_2020.svg.png',
  bein: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/87/BeIN_Sports_logo.svg/600px-BeIN_Sports_logo.svg.png',
  fox: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c0/FOX_Sports_logo.svg/600px-FOX_Sports_logo.svg.png',
  paramount: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a5/Paramount_Plus.svg/600px-Paramount_Plus.svg.png',
  disney: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/Disney%2B_logo.svg/600px-Disney%2B_logo.svg.png',
  prime: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/11/Amazon_Prime_Video_logo.svg/600px-Amazon_Prime_Video_logo.svg.png',
  lutas: 'https://cdn-icons-png.flaticon.com/512/2563/2563223.png',
  futebol: 'https://cdn-icons-png.flaticon.com/512/53/53283.png',
  esportes: 'https://cdn-icons-png.flaticon.com/512/857/857455.png',
};

// Filtro amplo de lutas, eventos e combate
const REGEX_LUTAS = new RegExp([
  '(',
  'combate|ufc|fight\\s*pass|fightpass|mma|pfl|bellator|one\\s*championship|one\\s*fc|',
  'ksw|rizin|cage\\s*warriors|jungle\\s*fight|oktagon|bkfc|bare\\s*knuckle|',
  'glory|muay\\s*thai|muaythai|lumpinee|rajadamnern|kickboxing|boxe|boxing|',
  'wwe|aew|fight\\s*network|fight\\s*sports?|fight\\s*club|fight|ppv|luta|lutas|artes\\s*marciais|jiu|bjj',
  ')'
].join(''), 'i');

// Filtro amplo de futebol, ligas, eventos e canais esportivos (BR e Mundo)
const REGEX_FUTEBOL_ESPORTES = new RegExp([
  '(',
  'tnt\\s*sports?|tnt|espn|premiere|sportv|caz[eé]\\s*tv|cazetv|canal\\s*goat|ge\\s*tv|getv|',
  'space|max|hbo\\s*max|prime\\s*video|paramount\\+|disney\\+|star\\+|',
  'globo|band\\s*sports?|bandsports|band|record|sbt|sportynet|nsports|xsports|',
  'nosso\\s*futebol|zapping|dazn|onefootball|fifa\\+|',
  'sky\\s*sports?|bein\\s*sports?|fox\\s*sports?|fs1|fs2|fox\\s*deportes|cbs\\s*sports?|',
  'peacock|tudn|univision|tyc\\s*sports?|sport\\s*tv|btv|movistar|laliga|',
  'eurosport|canal\\+|tsn|sportsnet|supersport|viaplay|ziggo|ssc|win\\s*sports?|golperu|l1\\s*max|',
  'futebol|football|soccer|sport|sports|esporte|esportes|',
  'brasileir[aã]o|s[eé]rie\\s*[abcd]|copa\\s*do\\s*brasil|libertadores|',
  'sul[\\s-]*americana|champions|premier\\s*league|bundesliga|ligue\\s*1|',
  'mls|liga\\s*mx|copa\\s*do\\s*nordeste|copa\\s*verde|paulist[aã]o|carioca|',
  'ga[uú]ch[aã]o|mineiro|formula\\s*1|f1|nba|nfl|tenis|tênis|volei|vôlei|basquete',
  ')'
].join(''), 'i');

function limparTextoVisual(txt = '') {
  return String(txt)
    .replace(/\biracemaflix\b/gi, 'FUTUFCTV')
    .replace(/\biracematv\b/gi, 'FUTUFCTV')
    .replace(/\biracema\s*esportes\b/gi, 'FUTUFCTV Esportes')
    .replace(/\biracema\b/gi, 'FUTUFCTV')
    .replace(/\s+/g, ' ')
    .trim();
}

function limparNomeCanal(nome = '') {
  return limparTextoVisual(nome)
    .replace(/^\d+\s*[•\-–]\s*/, '')
    .trim();
}

function ehFalsoPremiere(nome = '') {
  const n = String(nome).toLowerCase();
  return /\b(movies?\s*premiere|cinema\s*premiere|golden\s*premiere|berry\s*issoudun|bip\s*tv|sky\s*select)\b/i.test(n) ||
    (/^\[(fr|tr|de|es|it|uk|us)\]/i.test(n.trim()) && /premiere/i.test(n));
}

function logoCorretaDoCanal(nome = '') {
  const t = limparNomeCanal(nome).toLowerCase();
  if (/\b(tnt\s*sports?|tnt)\b/.test(t)) return LOGOS_POR_CANAL.tnt;
  if (/\bespn\b/.test(t)) return LOGOS_POR_CANAL.espn;
  if (/\bpremiere\b/.test(t) && !ehFalsoPremiere(t)) return LOGOS_POR_CANAL.premiere;
  if (/\bsportv\b/.test(t)) return LOGOS_POR_CANAL.sportv;
  if (/\bcombate\b/.test(t)) return LOGOS_POR_CANAL.combate;
  if (/\bufc\b/.test(t)) return LOGOS_POR_CANAL.ufc;
  if (/\bdazn\b/.test(t)) return LOGOS_POR_CANAL.dazn;
  if (/\bglobo\b/.test(t)) return LOGOS_POR_CANAL.globo;
  if (/\bband\b/.test(t)) return LOGOS_POR_CANAL.band;
  if (/\bsky\b/.test(t)) return LOGOS_POR_CANAL.sky;
  if (/\bbein\b/.test(t)) return LOGOS_POR_CANAL.bein;
  if (/\b(fox\s*sports?|fs1|fs2)\b/.test(t)) return LOGOS_POR_CANAL.fox;
  if (/\bparamount\+?\b/.test(t)) return LOGOS_POR_CANAL.paramount;
  if (/\bdisney\+?\b/.test(t)) return LOGOS_POR_CANAL.disney;
  if (/\bprime\s*video\b/.test(t)) return LOGOS_POR_CANAL.prime;
  if (REGEX_LUTAS.test(t)) return LOGOS_POR_CANAL.lutas;
  if (/\b(futebol|football|soccer|liga|copa|brasileirao|libertadores|champions)\b/.test(t)) {
    return LOGOS_POR_CANAL.futebol;
  }
  return LOGOS_POR_CANAL.esportes;
}

function parsearConteudoM3U(conteudo = '', origem = 'M3U') {
  const itens = [];
  const linhas = String(conteudo).split(/\r?\n/);
  let ultimoNome = '';

  for (const rawLine of linhas) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.startsWith('#EXTINF:')) {
      const idx = line.lastIndexOf(',');
      if (idx !== -1) ultimoNome = limparNomeCanal(line.slice(idx + 1));
      continue;
    }
    if (/^https?:\/\//i.test(line)) {
      itens.push({ name: ultimoNome || line.split('/').pop() || 'Canal', url: line, origem });
      ultimoNome = '';
    }
  }
  return itens;
}

function extrairCanaisDeObjetoJSON(obj, origem, out = []) {
  if (!obj) return out;
  if (Array.isArray(obj)) {
    for (const item of obj) extrairCanaisDeObjetoJSON(item, origem, out);
    return out;
  }
  if (typeof obj === 'object') {
    const nomeBruto = obj.name || obj.nome || obj.title || obj.channel_name || '';
    const urlBruta = obj.url || obj.streamUrl || obj.stream_url || obj.link || '';
    if (nomeBruto && typeof nomeBruto === 'string' && typeof urlBruta === 'string' && /^https?:\/\//i.test(urlBruta)) {
      out.push({ name: limparNomeCanal(nomeBruto), url: urlBruta.trim(), origem });
    }
    for (const val of Object.values(obj)) {
      if (val && typeof val === 'object') extrairCanaisDeObjetoJSON(val, origem, out);
    }
  }
  return out;
}

function ehArquivoListaRelevante(nomeArquivo = '') {
  const n = nomeArquivo.toLowerCase();
  if (n.endsWith('.m3u') || n.endsWith('.m3u8')) return true;
  if (!n.endsWith('.json')) return false;
  if (['package.json', 'package-lock.json', 'tsconfig.json', 'eas.json', 'manifest.json'].includes(n)) return false;
  return /lista|canal|esporte|fut|iptv|xtream|m3u|pronto|catalogo|provedor|stream|tv|luta|ufc|mma/i.test(n);
}

function varrerListasNoTermux() {
  const ignorarDirs = new Set([
    'node_modules', '.git', '.cache', '.npm', '.local', 'android', 'sdk', 'gradle', 'build', '.rustup', '.cargo'
  ]);
  const arquivosLista = [];

  function caminhar(dir, profundidade = 0) {
    if (profundidade > 4) return;
    let entradas = [];
    try {
      entradas = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }

    for (const ent of entradas) {
      if (ent.isDirectory()) {
        if (!ignorarDirs.has(ent.name) && !ent.name.startsWith('.')) {
          caminhar(path.join(dir, ent.name), profundidade + 1);
        }
      } else if (ent.isFile() && ehArquivoListaRelevante(ent.name)) {
        const full = path.join(dir, ent.name);
        try {
          const st = fs.statSync(full);
          if (st.size > 0 && st.size <= 15 * 1024 * 1024) {
            arquivosLista.push(full);
          }
        } catch {}
      }
    }
  }

  caminhar(HOME, 0);
  console.log(`Listas/catálogos relevantes encontrados no Termux: ${arquivosLista.length}`);

  const itens = [];
  for (const arq of arquivosLista) {
    const ext = path.extname(arq).toLowerCase();
    const origem = path.basename(arq);
    try {
      const txt = fs.readFileSync(arq, 'utf8');
      if (ext === '.m3u' || ext === '.m3u8') {
        itens.push(...parsearConteudoM3U(txt, origem));
      } else if (ext === '.json') {
        extrairCanaisDeObjetoJSON(JSON.parse(txt), origem, itens);
      }
    } catch {}
  }

  console.log(`Itens extraídos das listas do Termux: ${itens.length}`);
  return itens;
}

function normalizarBaseUrl(rawUrl = '') {
  let u = String(rawUrl || '').trim();
  if (!u) return '';
  if (!/^https?:\/\//i.test(u)) u = `http://${u}`;
  return u.replace(/\/+$/, '');
}

function extrairCredenciais(obj) {
  if (!obj || typeof obj !== 'object') return null;
  const base = normalizarBaseUrl(
    obj.baseUrl || obj.base_url || obj.url || obj.host || obj.server || obj.dns || obj.endpoint || ''
  );
  const user = obj.username || obj.user || obj.usuario || obj.login || '';
  const pass = obj.password || obj.pass || obj.senha || '';

  if (base && user && pass) {
    return { base, user, pass, nome: limparTextoVisual(obj.nome || obj.name || obj.label || base) };
  }
  for (const val of Object.values(obj)) {
    if (val && typeof val === 'object') {
      const nested = extrairCredenciais(val);
      if (nested) return nested;
    }
  }
  return null;
}

async function buscarServidoresXtream() {
  const xtPath = path.join(ADDON_DIR, 'data', 'provedores-xtream-ativos.json');
  const listaCreds = [
    { base: 'http://clbtw.net', user: 'jugatha2603', pass: '2251855Nux', nome: 'CLBTW' },
  ];

  if (fs.existsSync(xtPath)) {
    try {
      const raw = JSON.parse(fs.readFileSync(xtPath, 'utf8'));
      const arr = Array.isArray(raw)
        ? raw
        : (Array.isArray(raw.ativos) ? raw.ativos : (Array.isArray(raw.provedores) ? raw.provedores : Object.values(raw || {})));
      for (const item of arr) {
        const c = extrairCredenciais(item);
        if (c) listaCreds.push(c);
      }
    } catch {}
  }

  const unicas = [];
  const seen = new Set();
  for (const c of listaCreds) {
    const k = `${c.base}::${c.user}`;
    if (!seen.has(k)) {
      seen.add(k);
      unicas.push(c);
    }
  }

  const canais = [];
  for (const srv of unicas) {
    try {
      const apiUrl = `${srv.base}/player_api.php?username=${encodeURIComponent(srv.user)}&password=${encodeURIComponent(srv.pass)}&action=get_live_streams`;
      const res = await fetch(apiUrl, {
        headers: { 'User-Agent': 'IPTVSmartersPro', 'Accept': '*/*', 'Connection': 'keep-alive' },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) continue;
      const streams = await res.json();
      if (!Array.isArray(streams)) continue;

      for (const ch of streams) {
        if (!ch || !ch.name || !ch.stream_id) continue;
        canais.push({
          name: limparNomeCanal(ch.name),
          url: `${srv.base}/live/${srv.user}/${srv.pass}/${ch.stream_id}.ts`,
          origem: srv.nome,
        });
      }
    } catch {}
  }
  return canais;
}

async function streamAbreVideo(url) {
  if (!url || !/^https?:\/\//i.test(url)) return false;
  const perfis = [
    { 'User-Agent': 'IPTVSmartersPro', 'Accept': '*/*', 'Connection': 'keep-alive' },
    { 'User-Agent': 'VLC/3.0.20 LibVLC/3.0.20', 'Accept': '*/*' },
  ];

  for (const headers of perfis) {
    try {
      const res = await fetch(url, {
        method: 'GET',
        headers,
        redirect: 'follow',
        signal: AbortSignal.timeout(3500),
      });
      if (!res.ok || !res.body) {
        try { await res.body?.cancel(); } catch {}
        continue;
      }
      const reader = res.body.getReader();
      const { value } = await reader.read();
      try { await reader.cancel(); } catch {}

      if (value && value.byteLength > 0) {
        const inicio = Buffer.from(value.slice(0, 64)).toString('utf8');
        if (/^\s*<!doctype html|<html/i.test(inicio)) continue;
        return true;
      }
    } catch {}
  }
  return false;
}

async function testarCanais(canais, maxConcorrencia = 16) {
  let idx = 0;
  async function worker() {
    while (idx < canais.length) {
      const item = canais[idx++];
      item.abriu = await streamAbreVideo(item.url);
    }
  }
  const workers = Array.from({ length: Math.min(maxConcorrencia, canais.length) }, worker);
  await Promise.all(workers);
  return canais;
}

function espalharDuplicadosSuave(lista) {
  const resultado = [];
  const pendentes = [...lista];
  let ultimoNome = '';

  while (pendentes.length > 0) {
    let idx = pendentes.findIndex(item => item.name.toLowerCase() !== ultimoNome);
    if (idx === -1) idx = 0;
    const escolhido = pendentes.splice(idx, 1)[0];
    resultado.push(escolhido);
    ultimoNome = escolhido.name.toLowerCase();
  }
  return resultado;
}

function pesoBrasilEspnPrimeiro(nome = '', abriu = false) {
  const n = String(nome).toLowerCase();
  if (ehFalsoPremiere(n)) return 9999;
  const isEstrangeiroPrefix = /^\[(arg|au|uk|us|fr|tr|de|es|it|pt|mx|co|ar)\s*\]/i.test(n.trim());
  const isSportTvPortugal = /\bsport\s*tv\s*[1-5+]?\b/i.test(n) && !/\bsportv\b/i.test(n);

  let base = 50;
  if (/\bespn\b/i.test(n) && !isEstrangeiroPrefix) base = 1;
  else if (/\bespn\b/i.test(n)) base = 2;
  else if (/\bpremiere\b/i.test(n) && !isSportTvPortugal) base = 3;
  else if (/\bsportv\b/i.test(n) && !isSportTvPortugal) base = 4;
  else if (/\b(caz[eé]\s*tv|cazetv|canal\s*goat|ge\s*tv|getv)\b/i.test(n)) base = 5;
  else if (/\b(tnt\s*sports?|tnt|prime\s*video|paramount\+|disney\+|star\+)\b/i.test(n)) base = 6;
  else if (/\b(globo|band\s*sports?|bandsports|band|record|sbt)\b/i.test(n) && !isEstrangeiroPrefix) base = 7;
  else if (/\b(sportynet|nsports|xsports|nosso\s*futebol|dazn|onefootball|fifa\+|zapping)\b/i.test(n)) base = 8;
  else if (REGEX_LUTAS.test(n)) base = 9;
  else if (/\b(futebol|esporte|esportes|brasileirao|libertadores|champions)\b/i.test(n) && !isSportTvPortugal) base = 10;

  return base + (abriu ? 0 : 0.4);
}

function pesoLutas(nome = '', abriu = false) {
  const n = String(nome).toLowerCase();
  let base = 50;
  if (/\bcombate\b/i.test(n)) base = 1;
  else if (/\bufc\b/i.test(n)) base = 2;
  else if (/\b(bellator|pfl|mma|one\s*championship|one\s*fc|ksw|rizin|cage\s*warriors|jungle\s*fight|oktagon)\b/i.test(n)) base = 3;
  else if (/\b(boxe|boxing|bkfc|bare\s*knuckle|glory|muay\s*thai|kickboxing|wwe|aew|fight)\b/i.test(n)) base = 4;
  return base + (abriu ? 0 : 0.4);
}

function pesoMundo(nome = '', abriu = false) {
  const n = String(nome).toLowerCase();
  if (ehFalsoPremiere(n)) return 9999;
  let base = 50;
  if (/\b(sky\s*sports?|tnt\s*sports?\s*uk|bein|fox\s*sports?|fs1|fs2|cbs\s*sports?|peacock|tudn|tyc\s*sports?|sport\s*tv|movistar|eurosport|canal\+|tsn|sportsnet|supersport|viaplay|ziggo|laliga|serie\s*a|dazn|paramount\+)\b/i.test(n)) base = 1;
  else if (/\b(espn|sportv|premiere|combate|ufc)\b/i.test(n)) base = 5;
  else if (/\b(football|soccer|sport|sports|futebol|esporte)\b/i.test(n)) base = 10;
  return base + (abriu ? 0 : 0.4);
}

function montarMetas(lista, pesoFn, prefixo, genero) {
  const ordenado = [...lista].sort(
    (a, b) => pesoFn(a.name, a.abriu) - pesoFn(b.name, b.abriu) || a.name.localeCompare(b.name, 'pt-BR')
  );
  const distribuido = espalharDuplicadosSuave(ordenado);

  return distribuido.map((c, i) => {
    const logo = logoCorretaDoCanal(c.name);
    return {
      id: `${prefixo}_${i + 1}`,
      type: 'tv',
      name: c.name,
      poster: logo,
      background: logo,
      logo,
      posterShape: 'landscape',
      genres: [genero, 'FUTUFCTV'],
      description: `${c.name} — FUTUFCTV (${limparTextoVisual(c.origem || 'Ao Vivo')})`,
      url: c.url || '',
    };
  });
}

function atualizarVisualManifest() {
  const manPath = path.join(ADDON_DIR, 'manifest.json');
  if (!fs.existsSync(manPath)) return;
  try {
    const man = JSON.parse(fs.readFileSync(manPath, 'utf8'));
    if (man.name) man.name = limparTextoVisual(man.name);
    if (man.description) man.description = limparTextoVisual(man.description);
    if (Array.isArray(man.catalogs)) {
      for (const cat of man.catalogs) {
        if (cat.name) cat.name = limparTextoVisual(cat.name);
      }
    }
    fs.writeFileSync(manPath, JSON.stringify(man, null, 2));
  } catch {}
}

async function main() {
  const listasTermux = varrerListasNoTermux();
  const xtream = await buscarServidoresXtream();
  const todos = [...xtream, ...listasTermux];

  const mapa = new Map();
  for (const item of todos) {
    const nome = limparNomeCanal(item.name || '');
    if (!nome || ehFalsoPremiere(nome)) continue;
    if (!REGEX_FUTEBOL_ESPORTES.test(nome) && !REGEX_LUTAS.test(nome)) continue;

    const url = String(item.url || '').trim();
    if (!/^https?:\/\//i.test(url)) continue;

    const chave = `${nome.toLowerCase()}::${url}`;
    if (!mapa.has(chave)) {
      mapa.set(chave, {
        name: nome,
        logo: logoCorretaDoCanal(nome),
        url,
        origem: item.origem || 'FUTUFCTV',
        abriu: false,
      });
    }
  }

  const unicos = Array.from(mapa.values());
  console.log('Total de canais esportivos e lutas únicos:', unicos.length);
  console.log('Testando abertura de vídeo nos streams...');

  await testarCanais(unicos, 16);
  const queAbriram = unicos.filter(c => c.abriu);
  console.log(`Streams que abriram vídeo: ${queAbriram.length} de ${unicos.length}`);

  // Se houver streams que abriram, prioriza-os; se o teste de rede falhar em tudo, mantém o acervo com logos
  const baseCatalogo = queAbriram.length > 0 ? queAbriram : unicos;

  const futBr = montarMetas(baseCatalogo, pesoBrasilEspnPrimeiro, 'iracema_esportes_fut_br', 'Futebol Brasil');
  const lutas = montarMetas(
    baseCatalogo.filter(c => REGEX_LUTAS.test(c.name)),
    pesoLutas,
    'iracema_esportes_lutas_ppv',
    'UFC, MMA & Lutas'
  );
  const mundo = montarMetas(baseCatalogo, pesoMundo, 'iracema_esportes_mundo', 'Esportes Mundo');

  fs.mkdirSync(path.join(ADDON_DIR, 'catalog', 'tv'), { recursive: true });
  fs.mkdirSync(path.join(ADDON_DIR, 'meta', 'tv'), { recursive: true });
  fs.mkdirSync(path.join(ADDON_DIR, 'stream', 'tv'), { recursive: true });

  const destinos = [
    { file: 'catalog/tv/meu_futebol.json', metas: futBr },
    { file: 'catalog/tv/iracema_esportes_tv_combate_ppv.json', metas: lutas },
    { file: 'catalog/tv/iracema_esportes_tv.json', metas: mundo },
    { file: 'catalog/tv/iracema_esportes_pronto.json', metas: futBr },
  ];

  for (const d of destinos) {
    fs.writeFileSync(path.join(ADDON_DIR, d.file), JSON.stringify({ metas: d.metas }, null, 2));
    for (const m of d.metas) {
      fs.writeFileSync(path.join(ADDON_DIR, 'meta', 'tv', `${m.id}.json`), JSON.stringify({ meta: m }, null, 2));
      if (m.url) {
        fs.writeFileSync(
          path.join(ADDON_DIR, 'stream', 'tv', `${m.id}.json`),
          JSON.stringify({
            streams: [
              {
                name: 'FUTUFCTV • Ao Vivo',
                title: m.name,
                url: m.url,
                behaviorHints: {
                  notWebReady: false,
                  proxyHeaders: {
                    request: {
                      'User-Agent': 'IPTVSmartersPro',
                      'Accept': '*/*',
                      'Connection': 'keep-alive',
                    },
                  },
                },
              },
            ],
          }, null, 2)
        );
      }
    }
    console.log(`Salvo ${d.file}: ${d.metas.length} canais | Topo: ${d.metas.slice(0, 4).map(x => x.name).join(' | ')}`);
  }

  atualizarVisualManifest();
}

main();
