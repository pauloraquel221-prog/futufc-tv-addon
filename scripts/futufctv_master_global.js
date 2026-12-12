const fs = require('fs');
const path = require('path');

const HOME = process.env.HOME || '/data/data/com.termux/files/home';
const ADDON_DIR = path.resolve(__dirname, '..');
const IRACEMAFLIX_DIR = path.join(HOME, 'Iracemaflix');

// Logos oficiais coloridas por emissora / rede
const LOGOS_OFICIAIS = [
  { re: /\btnt\s*sports?\b|\btnt\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/45/TNT_Sports_logo.svg/600px-TNT_Sports_logo.svg.png' },
  { re: /\bespn\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/ESPN_wordmark.svg/600px-ESPN_wordmark.svg.png' },
  { re: /\bpremiere\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/15/Premiere_FC_logo.svg/600px-Premiere_FC_logo.svg.png' },
  { re: /\bsportv\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/SporTV_2021.svg/600px-SporTV_2021.svg.png' },
  { re: /\bcombate\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5e/Canal_Combate_logo.svg/600px-Canal_Combate_logo.svg.png' },
  { re: /\bufc\b|\bfight\s*pass\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/92/UFC_Logo.svg/600px-UFC_Logo.svg.png' },
  { re: /\bparamount\+?\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a5/Paramount_Plus.svg/600px-Paramount_Plus.svg.png' },
  { re: /\bdazn\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7d/DAZN_logo.svg/600px-DAZN_logo.svg.png' },
  { re: /\bsky\s*sports?\b|\bsky\s*sport\b|\bsky\s*arena\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/Sky_Sports_logo_2020.svg/600px-Sky_Sports_logo_2020.svg.png' },
  { re: /\bbein\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/87/BeIN_Sports_logo.svg/600px-BeIN_Sports_logo.svg.png' },
  { re: /\bfox\s*sports?\b|\bfs1\b|\bfs2\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c0/FOX_Sports_logo.svg/600px-FOX_Sports_logo.svg.png' },
  { re: /\bcanal\+\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1a/Canal%2B_logo_2013.svg/600px-Canal%2B_logo_2013.svg.png' },
  { re: /\beurosport\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0a/Eurosport_1_2015.svg/600px-Eurosport_1_2015.svg.png' },
  { re: /\bsupersport\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1b/SuperSport_logo.svg/600px-SuperSport_logo.svg.png' },
  { re: /\bsetanta\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7d/Setanta_Sports_logo.svg/600px-Setanta_Sports_logo.svg.png' },
  { re: /\bsport\s*tv\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e0/Sport_TV_logo.svg/600px-Sport_TV_logo.svg.png' },
  { re: /\bdisney\+?\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/Disney%2B_logo.svg/600px-Disney%2B_logo.svg.png' },
  { re: /\bprime\s*video\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/11/Amazon_Prime_Video_logo.svg/600px-Amazon_Prime_Video_logo.svg.png' },
  { re: /\bglobo\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/64/Rede_Globo_logo.svg/600px-Rede_Globo_logo.svg.png' },
  { re: /\bband\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8c/Rede_Bandeirantes_logo.svg/600px-Rede_Bandeirantes_logo.svg.png' },
  { re: /\bcbs\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4e/CBS_logo.svg/600px-CBS_logo.svg.png' },
  { re: /\bpluto\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c3/Pluto_TV_logo_2020.svg/600px-Pluto_TV_logo_2020.svg.png' },
];

const FALLBACK_LOGOS = {
  lutas: 'https://cdn-icons-png.flaticon.com/512/2563/2563223.png',
  futebol: 'https://cdn-icons-png.flaticon.com/512/53/53283.png',
  esportes: 'https://cdn-icons-png.flaticon.com/512/857/857455.png',
};

// Filtro global completo de lutas, MMA, UFC, Bellator, PFL, Boxe e eventos
const REGEX_LUTAS = new RegExp([
  '(',
  'combate|ufc|fight\\s*pass|fightpass|mma|pfl|bellator|one\\s*championship|one\\s*fc|',
  'ksw|rizin|cage\\s*warriors|jungle\\s*fight|oktagon|bkfc|bare\\s*knuckle|',
  'glory|muay\\s*thai|muaythai|lumpinee|rajadamnern|kickboxing|boxe|boxing|box\\s*office|',
  'wwe|aew|fight\\s*network|fight\\s*sports?|fight\\s*club|match!?\\s*fighter|arena\\s*fight|',
  'polsat\\s*sport\\s*fight|main\\s*event|sky\\s*arena|fight|ppv|luta|lutas|artes\\s*marciais|jiu|bjj',
  ')'
].join(''), 'i');

// Filtro global de todas as emissoras esportivas, futebol e plataformas do mundo (incluindo UFC_335_CANAIS)
const REGEX_ESPORTES_MUNDO = new RegExp([
  '(',
  // Brasil & Américas
  'espn|premiere|sportv|paramount\\+|pluto\\s*tv|caz[eé]\\s*tv|cazetv|canal\\s*goat|ge\\s*tv|getv|',
  'tnt\\s*sports?|tnt|space|hbo\\s*max|max|prime\\s*video|disney\\+|star\\+|',
  'globo|band\\s*sports?|bandsports|band|record|sbt|sportynet|nsports|xsports|',
  'nosso\\s*futebol|zapping|dazn|onefootball|fifa\\+|cbs|sportsnet|tva\\s*sports|rds|',
  'canal\\+|sportsmax|flow\\s*sports|tyc\\s*sports?|tudn|univision|fox\\s*sports?|fs1|fs2|',
  // Europa
  'discovery\\+|sport\\s*tv|btv|rmc\\s*sport|eurosport|eleven\\s*sports|polsat\\s*sport|',
  'viaplay|v\\s*sport|nova\\s*sport|net4\\+|arena4|match4|arena\\s*sport|cosmote\\s*sport|',
  's\\s*sport|prima\\s*sport|max\\s*sport|setanta|match\\s*tv|tring\\s*sport|tsn|art\\s*sport|k\\s*sport|',
  'sky\\s*sports?|movistar|laliga|supersport|ziggo|',
  // Ásia, Oriente Médio & Oceania
  'sony\\s*sports?|ten\\s*sports|u-next|tvn\\s*sports|migu|videoland|utv|astro\\s*supersport|',
  'unifi\\s*tv|hub\\s*sports|mio\\s*sports|vidio|true\\s*sports|fpt\\s*play|premier\\s*sports|',
  'starzplay|abu\\s*dhabi\\s*sports|sport\\s*5|5plus|5live|5sport|5stars|kayo\\s*sports|',
  'sky\\s*sport|sky\\s*pacific|digicel\\s*tv|ssc|bein|',
  // Termos genéricos de futebol, ligas e esportes
  'futebol|football|soccer|sport|sports|esporte|esportes|',
  'brasileir[aã]o|s[eé]rie\\s*[abcd]|copa\\s*do\\s*brasil|libertadores|sul[\\s-]*americana|',
  'champions|premier\\s*league|bundesliga|ligue\\s*1|mls|liga\\s*mx|formula\\s*1|f1|nba|nfl',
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

function logoCorretaDoCanal(nome = '', logoServidor = '') {
  const limpo = limparNomeCanal(nome);
  if (!ehFalsoPremiere(limpo)) {
    for (const item of LOGOS_OFICIAIS) {
      if (item.re.test(limpo)) return item.url;
    }
  }

  const srvLogo = String(logoServidor || '').trim();
  if (srvLogo && /^https?:\/\//i.test(srvLogo) && !/error\.txt|placeholder|null|blank|sem_imagem/i.test(srvLogo)) {
    return srvLogo;
  }

  if (REGEX_LUTAS.test(limpo)) return FALLBACK_LOGOS.lutas;
  if (/\b(futebol|football|soccer|liga|copa|brasileirao|libertadores|champions)\b/i.test(limpo)) {
    return FALLBACK_LOGOS.futebol;
  }
  return FALLBACK_LOGOS.esportes;
}

function normalizarBaseUrl(rawUrl = '') {
  let u = String(rawUrl || '').trim();
  if (!u) return '';
  if (!/^https?:\/\//i.test(u)) u = `http://${u}`;
  return u.replace(/\/+$/, '');
}

function extrairTodasCredenciais(obj, nomePadrao = 'Xtream', acc = []) {
  if (!obj || typeof obj !== 'object') return acc;
  if (Array.isArray(obj)) {
    for (const item of obj) extrairTodasCredenciais(item, nomePadrao, acc);
    return acc;
  }

  const base = normalizarBaseUrl(
    obj.baseUrl || obj.base_url || obj.url || obj.host || obj.server || obj.dns || obj.endpoint || obj.servidor || ''
  );
  const user = obj.username || obj.user || obj.usuario || obj.login || '';
  const pass = obj.password || obj.pass || obj.senha || '';

  if (base && user && pass) {
    acc.push({
      base,
      user: String(user).trim(),
      pass: String(pass).trim(),
      nome: limparTextoVisual(obj.nome || obj.name || obj.label || nomePadrao),
    });
  } else if (base && /username=/i.test(base) && /password=/i.test(base)) {
    try {
      const parsed = new URL(base);
      const u = parsed.searchParams.get('username');
      const p = parsed.searchParams.get('password');
      if (u && p) {
        acc.push({
          base: `${parsed.protocol}//${parsed.host}`,
          user: u,
          pass: p,
          nome: limparTextoVisual(obj.nome || obj.name || nomePadrao),
        });
      }
    } catch {}
  }

  for (const val of Object.values(obj)) {
    if (val && typeof val === 'object') {
      extrairTodasCredenciais(val, nomePadrao, acc);
    }
  }
  return acc;
}

function coletarServidoresXtream() {
  const creds = [
    // Provedor novo informado pelo usuário
    { base: 'http://clbtw.net', user: 'jugatha2603', pass: '2251855Nux', nome: 'CLBTW' },
  ];

  // 1. Varre todos os JSONs dentro de ~/Iracemaflix
  if (fs.existsSync(IRACEMAFLIX_DIR)) {
    const walk = (dir) => {
      for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
        if (ent.name === '.git' || ent.name === 'node_modules') continue;
        const full = path.join(dir, ent.name);
        if (ent.isDirectory()) walk(full);
        else if (ent.name.endsWith('.json')) {
          try {
            const raw = JSON.parse(fs.readFileSync(full, 'utf8'));
            extrairTodasCredenciais(raw, path.basename(ent.name, '.json'), creds);
          } catch {}
        }
      }
    };
    walk(IRACEMAFLIX_DIR);
  }

  // 2. Varre também data/provedores-xtream-ativos.json local
  const xtLocal = path.join(ADDON_DIR, 'data', 'provedores-xtream-ativos.json');
  if (fs.existsSync(xtLocal)) {
    try {
      extrairTodasCredenciais(JSON.parse(fs.readFileSync(xtLocal, 'utf8')), 'XtreamAtivo', creds);
    } catch {}
  }

  const unicos = [];
  const seen = new Set();
  for (const c of creds) {
    const key = `${c.base.toLowerCase()}::${c.user}`;
    if (!seen.has(key)) {
      seen.add(key);
      unicos.push(c);
    }
  }
  return unicos;
}

async function puxarCanaisDosServidores(servidores) {
  console.log(`Consultando ${servidores.length} servidores Xtream (Iracemaflix + CLBTW)...`);
  const coletados = [];

  for (const srv of servidores) {
    try {
      const apiUrl = `${srv.base}/player_api.php?username=${encodeURIComponent(srv.user)}&password=${encodeURIComponent(srv.pass)}&action=get_live_streams`;
      const res = await fetch(apiUrl, {
        headers: { 'User-Agent': 'IPTVSmartersPro', 'Accept': '*/*', 'Connection': 'keep-alive' },
        signal: AbortSignal.timeout(9000),
      });
      if (!res.ok) continue;
      const lista = await res.json();
      if (!Array.isArray(lista)) continue;

      let qtd = 0;
      for (const ch of lista) {
        if (!ch || !ch.name || !ch.stream_id) continue;
        const nome = limparNomeCanal(ch.name);
        if (!nome || ehFalsoPremiere(nome)) continue;
        if (!REGEX_ESPORTES_MUNDO.test(nome) && !REGEX_LUTAS.test(nome)) continue;

        coletados.push({
          name: nome,
          logo: logoCorretaDoCanal(nome, ch.stream_icon),
          url: `${srv.base}/live/${srv.user}/${srv.pass}/${ch.stream_id}.ts`,
          origem: srv.nome,
        });
        qtd++;
      }
      console.log(`  [${srv.nome}] (${srv.base}) -> ${qtd} canais esportivos/lutas`);
    } catch {}
  }
  return coletados;
}

function parsearM3U(conteudo = '', origem = 'M3U') {
  const out = [];
  const linhas = String(conteudo).split(/\r?\n/);
  let ultimoNome = '';
  let ultimaLogo = '';

  for (const raw of linhas) {
    const l = raw.trim();
    if (!l) continue;
    if (l.startsWith('#EXTINF:')) {
      const logoMatch = l.match(/tvg-logo="([^"]+)"/i);
      ultimaLogo = logoMatch ? logoMatch[1] : '';
      const idx = l.lastIndexOf(',');
      if (idx !== -1) ultimoNome = limparNomeCanal(l.slice(idx + 1));
    } else if (/^https?:\/\//i.test(l)) {
      if (ultimoNome) {
        out.push({
          name: ultimoNome,
          logo: logoCorretaDoCanal(ultimoNome, ultimaLogo),
          url: l,
          origem,
        });
      }
      ultimoNome = '';
      ultimaLogo = '';
    }
  }
  return out;
}

function coletarListasM3ULocais() {
  const ignorar = new Set(['node_modules', '.git', '.cache', '.npm', '.local', 'android', 'sdk', 'gradle', 'build']);
  const itens = [];

  const walk = (dir, depth = 0) => {
    if (depth > 4) return;
    let entries = [];
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const ent of entries) {
      if (ent.isDirectory()) {
        if (!ignorar.has(ent.name) && !ent.name.startsWith('.')) walk(path.join(dir, ent.name), depth + 1);
      } else if (ent.isFile() && /\.(m3u|m3u8)$/i.test(ent.name)) {
        const full = path.join(dir, ent.name);
        try {
          const st = fs.statSync(full);
          if (st.size > 0 && st.size <= 15 * 1024 * 1024) {
            itens.push(...parsearM3U(fs.readFileSync(full, 'utf8'), ent.name));
          }
        } catch {}
      }
    }
  };

  walk(HOME, 0);
  console.log(`Itens extraídos de listas M3U locais no Termux: ${itens.length}`);
  return itens;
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

function pesoBrasil(nome = '', abriu = false) {
  const n = String(nome).toLowerCase();
  if (ehFalsoPremiere(n)) return 9999;
  const isEstrangeiroPrefix = /^\[(arg|au|uk|us|fr|tr|de|es|it|pt|mx|co|ar)\s*\]/i.test(n.trim());
  const isSportTvPortugal = /\bsport\s*tv\s*[1-6+]?\b/i.test(n) && !/\bsportv\b/i.test(n);

  let base = 50;
  if (/\bespn\b/i.test(n) && !isEstrangeiroPrefix) base = 1;
  else if (/\bpremiere\b/i.test(n) && !isSportTvPortugal) base = 2;
  else if (/\bsportv\b/i.test(n) && !isSportTvPortugal) base = 3;
  else if (/\b(paramount\+|caz[eé]\s*tv|cazetv|canal\s*goat|ge\s*tv)\b/i.test(n)) base = 4;
  else if (/\b(tnt\s*sports?|tnt|prime\s*video|disney\+|star\+)\b/i.test(n)) base = 5;
  else if (/\b(globo|band\s*sports?|bandsports|band|record|sbt)\b/i.test(n) && !isEstrangeiroPrefix) base = 6;
  else if (REGEX_LUTAS.test(n)) base = 7;
  else if (/\b(futebol|esporte|esportes|brasileirao|libertadores|champions)\b/i.test(n) && !isSportTvPortugal) base = 8;
  return base + (abriu ? 0 : 0.4);
}

function pesoLutas(nome = '', abriu = false) {
  const n = String(nome).toLowerCase();
  let base = 50;
  if (/\bcombate\b/i.test(n)) base = 1;
  else if (/\bufc\b|\bfight\s*pass\b/i.test(n)) base = 2;
  else if (/\b(bellator|pfl|mma|one\s*championship|one\s*fc|ksw|rizin|cage\s*warriors|jungle\s*fight|oktagon)\b/i.test(n)) base = 3;
  else if (/\b(boxe|boxing|box\s*office|bkfc|glory|muay\s*thai|kickboxing|wwe|aew|fight)\b/i.test(n)) base = 4;
  return base + (abriu ? 0 : 0.4);
}

function pesoMundo(nome = '', abriu = false) {
  const n = String(nome).toLowerCase();
  if (ehFalsoPremiere(n)) return 9999;
  let base = 50;
  if (/\b(sky\s*sports?|tnt\s*sports?|bein|fox\s*sports?|fs1|fs2|cbs|sportsnet|tva\s*sports|rds|sport\s*tv|rmc\s*sport|dazn|eleven\s*sports|polsat|viaplay|v\s*sport|nova\s*sport|arena\s*sport|cosmote|s\s*sport|prima\s*sport|setanta|match\s*tv|sony\s*sports|astro\s*supersport|abu\s*dhabi|supersport|canal\+)\b/i.test(n)) base = 1;
  else if (/\b(espn|sportv|premiere|combate|ufc|paramount\+)\b/i.test(n)) base = 5;
  else if (/\b(football|soccer|sport|sports|futebol|esporte)\b/i.test(n)) base = 10;
  return base + (abriu ? 0 : 0.4);
}

function montarMetas(lista, pesoFn, prefixo, genero) {
  const ordenado = [...lista].sort(
    (a, b) => pesoFn(a.name, a.abriu) - pesoFn(b.name, b.abriu) || a.name.localeCompare(b.name, 'pt-BR')
  );
  const distribuido = espalharDuplicadosSuave(ordenado);

  return distribuido.map((c, i) => ({
    id: `${prefixo}_${i + 1}`,
    type: 'tv',
    name: c.name,
    poster: c.logo,
    background: c.logo,
    logo: c.logo,
    posterShape: 'landscape',
    genres: [genero, 'FUTUFCTV'],
    description: `${c.name} — FUTUFCTV (${c.origem})`,
    url: c.url,
  }));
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
  const servidores = coletarServidoresXtream();
  const dosServidores = await puxarCanaisDosServidores(servidores);
  const dasListas = coletarListasM3ULocais();
  const todos = [...dosServidores, ...dasListas];

  const mapa = new Map();
  for (const item of todos) {
    const nome = limparNomeCanal(item.name || '');
    if (!nome || ehFalsoPremiere(nome)) continue;
    if (!REGEX_ESPORTES_MUNDO.test(nome) && !REGEX_LUTAS.test(nome)) continue;
    const url = String(item.url || '').trim();
    if (!/^https?:\/\//i.test(url)) continue;

    const chave = `${nome.toLowerCase()}::${url}`;
    if (!mapa.has(chave)) {
      mapa.set(chave, {
        name: nome,
        logo: logoCorretaDoCanal(nome, item.logo),
        url,
        origem: item.origem || 'FUTUFCTV',
        abriu: false,
      });
    }
  }

  const unicos = Array.from(mapa.values());
  console.log('Total de canais esportivos, futebol e lutas únicos:', unicos.length);
  console.log('Testando abertura de vídeo nos streams...');
  await testarCanais(unicos, 16);

  const queAbriram = unicos.filter(c => c.abriu);
  console.log(`Streams que abriram vídeo: ${queAbriram.length} de ${unicos.length}`);
  const baseCatalogo = queAbriram.length > 0 ? queAbriram : unicos;

  const futBr = montarMetas(baseCatalogo, pesoBrasil, 'iracema_esportes_fut_br', 'Futebol Brasil');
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
    console.log(`Salvo ${d.file}: ${d.metas.length} canais | Topo: ${d.metas.slice(0, 4).map(x => x.name).join(' | ')}`);
  }

  atualizarVisualManifest();
}

main();
