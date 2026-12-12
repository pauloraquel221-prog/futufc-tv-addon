const fs = require('fs');
const path = require('path');

let core = null;
try {
  core = require('../iracema_addon_core');
} catch {}

const HOME = process.env.HOME || '/data/data/com.termux/files/home';
const ADDON_DIR = path.resolve(__dirname, '..');
const IRACEMA_DIR = path.join(HOME, 'iracema-esportes-render');

const LOGOS = {
  espn: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/ESPN_wordmark.svg/600px-ESPN_wordmark.svg.png',
  premiere: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/15/Premiere_FC_logo.svg/600px-Premiere_FC_logo.svg.png',
  sportv: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/SporTV_2021.svg/600px-SporTV_2021.svg.png',
  combate: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5e/Canal_Combate_logo.svg/600px-Canal_Combate_logo.svg.png',
  ufc: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/92/UFC_Logo.svg/600px-UFC_Logo.svg.png',
  tnt: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/45/TNT_Sports_logo.svg/600px-TNT_Sports_logo.svg.png',
  dazn: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7d/DAZN_logo.svg/600px-DAZN_logo.svg.png',
  globo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/64/Rede_Globo_logo.svg/600px-Rede_Globo_logo.svg.png',
  band: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8c/Rede_Bandeirantes_logo.svg/600px-Rede_Bandeirantes_logo.svg.png',
  lutas: 'https://cdn-icons-png.flaticon.com/512/2563/2563223.png',
  futebol: 'https://cdn-icons-png.flaticon.com/512/53/53283.png',
  esportes: 'https://cdn-icons-png.flaticon.com/512/857/857455.png',
};

const REGEX_LUTAS = new RegExp([
  '\\b(',
  'combate|ufc|fight\\s*pass|mma|pfl|bellator|one\\s*championship|one\\s*fc|',
  'ksw|rizin|cage\\s*warriors|jungle\\s*fight|oktagon|bkfc|bare\\s*knuckle|',
  'glory|muay\\s*thai|lumpinee|rajadamnern|kickboxing|boxe|boxing|wwe|aew|',
  'fight\\s*network|fight\\s*sports?|fight\\s*club|fight|ppv|luta|lutas',
  ')\\b'
].join(''), 'i');

const REGEX_FUTEBOL_ESPORTES = new RegExp([
  '\\b(',
  'espn|premiere|sportv|caz[eé]\\s*tv|canal\\s*goat|ge\\s*tv|tnt\\s*sports?|',
  'space|max|hbo\\s*max|prime\\s*video|paramount\\+|disney\\+|star\\+|',
  'globo|band\\s*sports?|band|record|sbt|sportynet|nsports|xsports|',
  'nosso\\s*futebol|zapping|dazn|onefootball|fifa\\+|',
  'sky\\s*sports?|tnt\\s*sports?\\s*uk|bein\\s*sports?|fox\\s*sports?|fs1|fs2|',
  'fox\\s*deportes|cbs\\s*sports?|peacock|tudn|univision|tyc\\s*sports?|',
  'sport\\s*tv|btv|movistar|laliga|eurosport|canal\\+|tsn|sportsnet|supersport|',
  'viaplay|ziggo|ssc|win\\s*sports?|golperu|l1\\s*max|',
  'futebol|football|soccer|sport|sports|esporte|esportes|',
  'brasileir[aã]o|s[eé]rie\\s*[abcd]|copa\\s*do\\s*brasil|libertadores|',
  'sul[\\s-]*americana|champions|premier\\s*league|bundesliga|ligue\\s*1|',
  'mls|liga\\s*mx|copa\\s*do\\s*nordeste|copa\\s*verde|paulist[aã]o|carioca|',
  'ga[uú]ch[aã]o|mineiro|formula\\s*1|f1|nba|nfl',
  ')\\b'
].join(''), 'i');

function limparNome(nome = '') {
  return String(nome)
    .replace(/\s+/g, ' ')
    .replace(/^\d+\s*[•\-–]\s*/, '')
    .trim();
}

function ehFalsoPremiere(nome = '') {
  const n = String(nome).toLowerCase();
  return /\b(movies?\s*premiere|cinema\s*premiere|golden\s*premiere|berry\s*issoudun|bip\s*tv|sky\s*select)\b/i.test(n) ||
    (/^\[(fr|tr|de|es|it|uk|us)\]/i.test(n.trim()) && /premiere/i.test(n));
}

function aplicarLogoNaHora(nome = '', logoAtual = '') {
  const limpo = limparNome(nome);
  const t = limpo.toLowerCase();

  if (/\bespn\b/.test(t)) return LOGOS.espn;
  if (/\bpremiere\b/.test(t) && !ehFalsoPremiere(t)) return LOGOS.premiere;
  if (/\bsportv\b/.test(t)) return LOGOS.sportv;
  if (/\bcombate\b/.test(t)) return LOGOS.combate;
  if (/\bufc\b/.test(t)) return LOGOS.ufc;
  if (REGEX_LUTAS.test(t)) return LOGOS.lutas;
  if (/\btnt\b/.test(t)) return LOGOS.tnt;
  if (/\bdazn\b/.test(t)) return LOGOS.dazn;
  if (/\bglobo\b/.test(t)) return LOGOS.globo;
  if (/\bband\b/.test(t)) return LOGOS.band;

  if (core && typeof core.resolveOfficialColorLogo === 'function') {
    const oficial = core.resolveOfficialColorLogo(limpo, '');
    if (oficial && /^https?:\/\//i.test(oficial) && !/error\.txt|placeholder|null/i.test(oficial)) {
      return oficial;
    }
  }

  const atual = String(logoAtual || '').trim();
  if (atual && /^https?:\/\//i.test(atual) && !/error\.txt|placeholder|blank|null/i.test(atual)) {
    return atual;
  }

  if (/\b(futebol|soccer|football|liga|copa|brasileirao|libertadores)\b/.test(t)) return LOGOS.futebol;
  return LOGOS.esportes;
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
    return { base, user, pass, nome: obj.nome || obj.name || obj.label || base };
  }

  // Caso a URL completa já contenha username e password na query string
  if (base && /username=/i.test(base) && /password=/i.test(base)) {
    try {
      const parsed = new URL(base);
      const u = parsed.searchParams.get('username');
      const p = parsed.searchParams.get('password');
      if (u && p) {
        return {
          base: `${parsed.protocol}//${parsed.host}`,
          user: u,
          pass: p,
          nome: obj.nome || obj.name || parsed.host,
        };
      }
    } catch {}
  }

  // Procura recursivamente dentro de subobjetos caso os campos estejam aninhados
  for (const val of Object.values(obj)) {
    if (val && typeof val === 'object') {
      const nested = extrairCredenciais(val);
      if (nested) return nested;
    }
  }
  return null;
}

async function buscarXtreamAtivos() {
  const xtPath = path.join(ADDON_DIR, 'data', 'provedores-xtream-ativos.json');
  if (!fs.existsSync(xtPath)) return [];

  let raw;
  try {
    raw = JSON.parse(fs.readFileSync(xtPath, 'utf8'));
  } catch {
    return [];
  }

  const listaBruta = Array.isArray(raw)
    ? raw
    : (Array.isArray(raw.ativos) ? raw.ativos : (Array.isArray(raw.provedores) ? raw.provedores : Object.values(raw || {})));

  const credenciais = [];
  for (const item of listaBruta) {
    const c = extrairCredenciais(item);
    if (c) credenciais.push(c);
  }

  // Garante CLBTW na lista também
  credenciais.unshift({
    base: 'http://clbtw.net',
    user: 'jugatha2603',
    pass: '2251855Nux',
    nome: 'CLBTW',
  });

  // Deduplica por base+user
  const unicas = [];
  const seen = new Set();
  for (const c of credenciais) {
    const k = `${c.base}::${c.user}`;
    if (!seen.has(k)) {
      seen.add(k);
      unicas.push(c);
    }
  }

  console.log(`Consultando ${unicas.length} servidores Xtream ativos...`);
  const coletados = [];

  for (const srv of unicas) {
    try {
      const apiUrl = `${srv.base}/player_api.php?username=${encodeURIComponent(srv.user)}&password=${encodeURIComponent(srv.pass)}&action=get_live_streams`;
      const res = await fetch(apiUrl, {
        headers: { 'User-Agent': 'IPTVSmartersPro', 'Accept': '*/*', 'Connection': 'keep-alive' },
        signal: AbortSignal.timeout(9000),
      });
      if (!res.ok) continue;
      const streams = await res.json();
      if (!Array.isArray(streams)) continue;

      let countSrv = 0;
      for (const ch of streams) {
        if (!ch || !ch.name || !ch.stream_id) continue;
        const nome = limparNome(ch.name);
        if (!nome || ehFalsoPremiere(nome)) continue;
        if (!REGEX_FUTEBOL_ESPORTES.test(nome) && !REGEX_LUTAS.test(nome)) continue;

        coletados.push({
          name: nome,
          logo: aplicarLogoNaHora(nome, ch.stream_icon),
          url: `${srv.base}/live/${srv.user}/${srv.pass}/${ch.stream_id}.ts`,
          origem: srv.nome,
        });
        countSrv++;
      }
      console.log(`  [${srv.nome}] -> ${countSrv} canais esportivos/lutas puxados`);
    } catch {}
  }

  return coletados;
}

function coletarLocais() {
  const itens = [];
  const arquivos = [
    path.join(IRACEMA_DIR, 'canais_clbtw_esportes.json'),
    path.join(IRACEMA_DIR, 'catalogo-esportivo-pronto.json'),
    path.join(ADDON_DIR, 'data', 'esportes-catalogo.json'),
    path.join(ADDON_DIR, 'data', 'catalogo-esportivo-pronto.json'),
  ];

  for (const arq of arquivos) {
    if (!fs.existsSync(arq)) continue;
    try {
      const json = JSON.parse(fs.readFileSync(arq, 'utf8'));
      if (Array.isArray(json.canais)) {
        for (const c of json.canais) itens.push(c);
      }
      if (Array.isArray(json.categorias)) {
        for (const cat of json.categorias) {
          for (const c of (cat.canais || cat.channels || [])) itens.push(c);
        }
      }
    } catch {}
  }

  for (const dir of [path.join(ADDON_DIR, 'catalog', 'tv'), path.join(ADDON_DIR, 'catalog', 'pendentes')]) {
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.json'))) {
      try {
        const raw = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
        const arr = Array.isArray(raw) ? raw : (Array.isArray(raw.metas) ? raw.metas : []);
        for (const m of arr) {
          let url = m.url || m.streamUrl || '';
          if (!url && m.id) {
            const stFile = path.join(ADDON_DIR, 'stream', 'tv', `${m.id}.json`);
            if (fs.existsSync(stFile)) {
              try {
                const st = JSON.parse(fs.readFileSync(stFile, 'utf8'));
                url = st?.streams?.[0]?.url || '';
              } catch {}
            }
          }
          itens.push({
            name: m.name || m.nome || '',
            logo: m.logo || m.poster || '',
            url,
            origem: f,
          });
        }
      } catch {}
    }
  }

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
        signal: AbortSignal.timeout(4000),
      });
      if (!res.ok || !res.body) {
        try { await res.body?.cancel(); } catch {}
        continue;
      }
      const reader = res.body.getReader();
      const { value } = await reader.read();
      try { await reader.cancel(); } catch {}

      if (value && value.byteLength > 0) {
        const textoInicio = Buffer.from(value.slice(0, 64)).toString('utf8');
        if (/^\s*<!doctype html|<html/i.test(textoInicio)) continue;
        return true;
      }
    } catch {}
  }
  return false;
}

async function testarCanais(canais, maxConcorrencia = 12) {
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

function pesoBrasilEspnPrimeiro(nome = '') {
  const n = String(nome).toLowerCase();
  if (ehFalsoPremiere(n)) return 9999;
  const isEstrangeiroPrefix = /^\[(arg|au|uk|us|fr|tr|de|es|it|pt|mx|co|ar)\s*\]/i.test(n.trim());
  const isSportTvPortugal = /\bsport\s*tv\s*[1-5+]?\b/i.test(n) && !/\bsportv\b/i.test(n);

  if (/\bespn\b/i.test(n) && !isEstrangeiroPrefix) return 1;
  if (/\bespn\b/i.test(n)) return 2;
  if (/\bpremiere\b/i.test(n) && !isSportTvPortugal) return 3;
  if (/\bsportv\b/i.test(n) && !isSportTvPortugal) return 4;
  if (/\b(caz[eé]\s*tv|canal\s*goat|ge\s*tv)\b/i.test(n)) return 5;
  if (/\b(tnt\s*sports?|prime\s*video|paramount\+|disney\+|star\+)\b/i.test(n)) return 6;
  if (/\b(globo|band\s*sports?|band|record|sbt)\b/i.test(n) && !isEstrangeiroPrefix) return 7;
  if (/\b(sportynet|nsports|xsports|nosso\s*futebol|dazn|onefootball|fifa\+|zapping)\b/i.test(n)) return 8;
  if (REGEX_LUTAS.test(n)) return 9;
  if (/\b(futebol|esporte|esportes|brasileirao|libertadores|champions)\b/i.test(n) && !isSportTvPortugal) return 10;
  return 50;
}

function pesoLutas(nome = '') {
  const n = String(nome).toLowerCase();
  if (/\bcombate\b/i.test(n)) return 1;
  if (/\bufc\b/i.test(n)) return 2;
  if (/\b(bellator|pfl|mma|one\s*championship|one\s*fc|ksw|rizin|cage\s*warriors|jungle\s*fight|oktagon)\b/i.test(n)) return 3;
  if (/\b(boxe|boxing|bkfc|bare\s*knuckle|glory|muay\s*thai|kickboxing|wwe|aew|fight)\b/i.test(n)) return 4;
  return 50;
}

function pesoMundo(nome = '') {
  const n = String(nome).toLowerCase();
  if (ehFalsoPremiere(n)) return 9999;
  if (/\b(sky\s*sports?|tnt\s*sports?\s*uk|bein|fox\s*sports?|fs1|fs2|cbs\s*sports?|peacock|tudn|tyc\s*sports?|sport\s*tv|movistar|eurosport|canal\+|tsn|sportsnet|supersport|viaplay|ziggo|laliga|serie\s*a|dazn|paramount\+)\b/i.test(n)) return 1;
  if (/\b(espn|sportv|premiere|combate|ufc)\b/i.test(n)) return 5;
  if (/\b(football|soccer|sport|sports|futebol|esporte)\b/i.test(n)) return 10;
  return 50;
}

function montarMetas(lista, pesoFn, prefixo, genero) {
  const ordenado = [...lista].sort(
    (a, b) => pesoFn(a.name) - pesoFn(b.name) || a.name.localeCompare(b.name, 'pt-BR')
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
    genres: [genero, 'Ao Vivo'],
    description: `${c.name} — ${c.origem || 'FUTUFC'}`,
    url: c.url || '',
  }));
}

async function main() {
  const xtreamCanais = await buscarXtreamAtivos();
  const locais = coletarLocais();
  const combinados = [...xtreamCanais, ...locais];

  const mapa = new Map();
  for (const item of combinados) {
    const nome = limparNome(item.name || item.nome || '');
    if (!nome || ehFalsoPremiere(nome)) continue;
    if (!REGEX_FUTEBOL_ESPORTES.test(nome) && !REGEX_LUTAS.test(nome)) continue;

    const url = String(item.url || item.streamUrl || '').trim();
    const chave = `${nome.toLowerCase()}::${url}`;
    if (!mapa.has(chave)) {
      mapa.set(chave, {
        name: nome,
        logo: aplicarLogoNaHora(nome, item.logo || item.poster || ''),
        url,
        origem: item.origem || item.server || 'FUTUFC',
        abriu: false,
      });
    }
  }

  const unicos = Array.from(mapa.values());
  console.log('Total de canais esportivos e lutas únicos:', unicos.length);
  console.log('Testando streams para deixar apenas os que abrem vídeo...');
  await testarCanais(unicos, 12);

  const apenasQueAbrem = unicos.filter(c => c.abriu);
  console.log(`Canais que abriram vídeo: ${apenasQueAbrem.length} de ${unicos.length}`);
  const baseFinal = apenasQueAbrem.length > 0 ? apenasQueAbrem : unicos;

  const futBr = montarMetas(baseFinal, pesoBrasilEspnPrimeiro, 'iracema_esportes_fut_br', 'Futebol Brasil');
  const lutas = montarMetas(
    baseFinal.filter(c => REGEX_LUTAS.test(c.name)),
    pesoLutas,
    'iracema_esportes_lutas_ppv',
    'UFC, MMA & Lutas'
  );
  const mundo = montarMetas(baseFinal, pesoMundo, 'iracema_esportes_mundo', 'Esportes Mundo');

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
                name: 'FUTUFC • Ao Vivo',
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
}

main();
