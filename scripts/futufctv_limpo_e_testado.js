const fs = require('fs');
const path = require('path');

const HOME = process.env.HOME || '/data/data/com.termux/files/home';
const ADDON_DIR = path.resolve(__dirname, '..');
const IRACEMA_DIR = path.join(HOME, 'iracema-esportes-render');

// Logos coloridas específicas por canal / modalidade (evita logo errada ou card escuro)
const LOGOS_POR_CANAL = {
  tnt: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/45/TNT_Sports_logo.svg/600px-TNT_Sports_logo.svg.png',
  espn: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/ESPN_wordmark.svg/600px-ESPN_wordmark.svg.png',
  premiere: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/15/Premiere_FC_logo.svg/600px-Premiere_FC_logo.svg.png',
  sportv: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/SporTV_2021.svg/600px-SporTV_2021.svg.png',
  combate: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5e/Canal_Combate_logo.svg/600px-Canal_Combate_logo.svg.png',
  ufc: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/92/UFC_Logo.svg/600px-UFC_Logo.svg.png',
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
  'tnt\\s*sports?|tnt|espn|premiere|sportv|caz[eé]\\s*tv|canal\\s*goat|ge\\s*tv|',
  'space|max|hbo\\s*max|prime\\s*video|paramount\\+|disney\\+|star\\+|',
  'globo|band\\s*sports?|band|record|sbt|sportynet|nsports|xsports|',
  'nosso\\s*futebol|zapping|dazn|onefootball|fifa\\+|',
  'sky\\s*sports?|bein\\s*sports?|fox\\s*sports?|fs1|fs2|fox\\s*deportes|cbs\\s*sports?|',
  'peacock|tudn|univision|tyc\\s*sports?|sport\\s*tv|btv|movistar|laliga|',
  'eurosport|canal\\+|tsn|sportsnet|supersport|viaplay|ziggo|ssc|win\\s*sports?|',
  'futebol|football|soccer|sport|sports|esporte|esportes|',
  'brasileir[aã]o|s[eé]rie\\s*[abcd]|copa\\s*do\\s*brasil|libertadores|',
  'sul[\\s-]*americana|champions|premier\\s*league|bundesliga|ligue\\s*1|',
  'mls|liga\\s*mx|copa\\s*do\\s*nordeste|copa\\s*verde|paulist[aã]o|carioca|',
  'ga[uú]ch[aã]o|mineiro|formula\\s*1|f1|nba|nfl',
  ')\\b'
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

// Aplica a logo exata de acordo com o canal/evento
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
  if (REGEX_LUTAS.test(t)) return LOGOS_POR_CANAL.lutas;
  if (/\b(futebol|football|soccer|liga|copa|brasileirao|libertadores|champions)\b/.test(t)) {
    return LOGOS_POR_CANAL.futebol;
  }
  return LOGOS_POR_CANAL.esportes;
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
          nome: limparTextoVisual(obj.nome || obj.name || parsed.host),
        };
      }
    } catch {}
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
        signal: AbortSignal.timeout(9000),
      });
      if (!res.ok) continue;
      const streams = await res.json();
      if (!Array.isArray(streams)) continue;

      for (const ch of streams) {
        if (!ch || !ch.name || !ch.stream_id) continue;
        const nome = limparNomeCanal(ch.name);
        if (!nome || ehFalsoPremiere(nome)) continue;
        if (!REGEX_FUTEBOL_ESPORTES.test(nome) && !REGEX_LUTAS.test(nome)) continue;

        canais.push({
          name: nome,
          logo: logoCorretaDoCanal(nome),
          url: `${srv.base}/live/${srv.user}/${srv.pass}/${ch.stream_id}.ts`,
          origem: srv.nome,
        });
      }
    } catch {}
  }
  return canais;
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
          const nome = limparNomeCanal(m.name || m.nome || '');
          itens.push({
            name: nome,
            logo: logoCorretaDoCanal(nome),
            url,
            origem: limparTextoVisual(f),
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
        const inicio = Buffer.from(value.slice(0, 64)).toString('utf8');
        if (/^\s*<!doctype html|<html/i.test(inicio)) continue;
        return true;
      }
    } catch {}
  }
  return false;
}

async function filtrarApenasQueAbrem(canais, maxConcorrencia = 14) {
  const aprovados = [];
  let idx = 0;

  async function worker() {
    while (idx < canais.length) {
      const item = canais[idx++];
      if (await streamAbreVideo(item.url)) {
        aprovados.push(item);
      }
    }
  }

  const workers = Array.from({ length: Math.min(maxConcorrencia, canais.length) }, worker);
  await Promise.all(workers);
  return aprovados;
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
  if (/\b(tnt\s*sports?|tnt|prime\s*video|paramount\+|disney\+|star\+)\b/i.test(n)) return 6;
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
    console.log('manifest.json atualizado para identidade visual FUTUFCTV.');
  } catch {}
}

async function main() {
  const xtream = await buscarServidoresXtream();
  const locais = coletarLocais();
  const todos = [...xtream, ...locais];

  const mapa = new Map();
  for (const item of todos) {
    const nome = limparNomeCanal(item.name || item.nome || '');
    if (!nome || ehFalsoPremiere(nome)) continue;
    if (!REGEX_FUTEBOL_ESPORTES.test(nome) && !REGEX_LUTAS.test(nome)) continue;

    const url = String(item.url || item.streamUrl || '').trim();
    const chave = `${nome.toLowerCase()}::${url}`;
    if (!mapa.has(chave)) {
      mapa.set(chave, {
        name: nome,
        logo: logoCorretaDoCanal(nome),
        url,
        origem: item.origem || 'FUTUFCTV',
      });
    }
  }

  const unicos = Array.from(mapa.values());
  console.log('Total de canais únicos candidatos:', unicos.length);
  console.log('Testando streams e mantendo apenas os que abrem vídeo...');

  const apenasQueAbrem = await filtrarApenasQueAbrem(unicos, 14);
  console.log(`Canais aprovados que abrem vídeo: ${apenasQueAbrem.length}`);

  if (apenasQueAbrem.length === 0) {
    console.log('AVISO: Nenhum stream respondeu neste teste de rede (verifique conexão/bloqueio). Catálogos não foram sobrescritos com lista vazia.');
    return;
  }

  const futBr = montarMetas(apenasQueAbrem, pesoBrasilEspnPrimeiro, 'iracema_esportes_fut_br', 'Futebol Brasil');
  const lutas = montarMetas(
    apenasQueAbrem.filter(c => REGEX_LUTAS.test(c.name)),
    pesoLutas,
    'iracema_esportes_lutas_ppv',
    'UFC, MMA & Lutas'
  );
  const mundo = montarMetas(apenasQueAbrem, pesoMundo, 'iracema_esportes_mundo', 'Esportes Mundo');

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
    console.log(`Salvo ${d.file}: ${d.metas.length} canais vivos | Topo: ${d.metas.slice(0, 4).map(x => x.name).join(' | ')}`);
  }

  atualizarVisualManifest();
}

main();
