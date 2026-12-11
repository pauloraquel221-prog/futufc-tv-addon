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
  premiere: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/15/Premiere_FC_logo.svg/512px-Premiere_FC_logo.svg.png',
  sportv: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/SporTV_2021.svg/512px-SporTV_2021.svg.png',
  espn: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/ESPN_wordmark.svg/512px-ESPN_wordmark.svg.png',
  combate: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5e/Canal_Combate_logo.svg/512px-Canal_Combate_logo.svg.png',
  ufc: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/92/UFC_Logo.svg/512px-UFC_Logo.svg.png',
  lutas: 'https://cdn-icons-png.flaticon.com/512/2563/2563223.png',
  futebol: 'https://cdn-icons-png.flaticon.com/512/53/53283.png',
  globo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/64/Rede_Globo_logo.svg/512px-Rede_Globo_logo.svg.png',
  band: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8c/Rede_Bandeirantes_logo.svg/512px-Rede_Bandeirantes_logo.svg.png',
  tnt: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/45/TNT_Sports_logo.svg/512px-TNT_Sports_logo.svg.png',
  dazn: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7d/DAZN_logo.svg/512px-DAZN_logo.svg.png',
  esportes: 'https://cdn-icons-png.flaticon.com/512/857/857455.png',
};

function limparNome(nome = '') {
  return String(nome)
    .replace(/\s+/g, ' ')
    .replace(/^\d+\s*[•\-–]\s*/, '')
    .trim();
}

function resolverLogo(nome = '', logoAtual = '') {
  const limpo = limparNome(nome);
  if (core && typeof core.resolveOfficialColorLogo === 'function') {
    const res = core.resolveOfficialColorLogo(limpo, logoAtual);
    if (res && /^https?:\/\//i.test(res)) return res;
  }
  if (logoAtual && /^https?:\/\//i.test(String(logoAtual).trim())) {
    return String(logoAtual).trim();
  }
  const t = limpo.toLowerCase();
  if (/\bufc\b/.test(t)) return LOGOS.ufc;
  if (/\bcombate\b/.test(t)) return LOGOS.combate;
  if (/\b(mma|fight|pfl|bellator|boxe|boxing|muay|wwe|luta)\b/.test(t)) return LOGOS.lutas;
  if (/\bpremiere\b/.test(t)) return LOGOS.premiere;
  if (/\bsportv\b/.test(t)) return LOGOS.sportv;
  if (/\bespn\b/.test(t)) return LOGOS.espn;
  if (/\btnt\b/.test(t)) return LOGOS.tnt;
  if (/\bdazn\b/.test(t)) return LOGOS.dazn;
  if (/\bglobo\b/.test(t)) return LOGOS.globo;
  if (/\bband\b/.test(t)) return LOGOS.band;
  if (/\b(futebol|soccer|football|liga|copa|brasileirao|libertadores)\b/.test(t)) return LOGOS.futebol;
  return LOGOS.esportes;
}

function ehPremiereCinemaGringo(nome = '') {
  const n = nome.toLowerCase();
  return /\b(cinema\s*premiere|select\s*premiere|sky\s*select|eagle\s*cinema)\b/i.test(n) ||
    (/^\[de\]/i.test(n.trim()) && /premiere/i.test(n));
}

function ehLuta(nome = '') {
  return /\b(combate|ufc|fight\s*pass|mma|pfl|bellator|jungle\s*fight|one\s*championship|boxe|boxing|muay\s*thai|wwe|luta|lutas|ppv)\b/i.test(nome);
}

function ehEsporte(nome = '') {
  if (ehPremiereCinemaGringo(nome)) return false;
  return /\b(premiere|sportv|espn|disney\+|caz[eé]\s*tv|canal\s*goat|ge\s*tv|prime\s*video|tnt\s*sports?|space|max|hbo\s*max|globo|record|sbt|band\s*sports?|band|sportynet|nsports|xsports|nosso\s*futebol|zapping|dazn|onefootball|fifa\+|paramount\+|combate|ufc|mma|fight|pfl|boxe|boxing|sky\s*sports?|bein|fox\s*sports?|fs1|fs2|cbs\s*sports?|peacock|tudn|tyc\s*sports?|sport\s*tv|movistar|eurosport|tsn|sportsnet|supersport|futebol|football|soccer|sport|sports|esporte|esportes)\b/i.test(nome);
}

function scoreBrasil(nome = '') {
  const n = nome.toLowerCase();
  if (ehPremiereCinemaGringo(n)) return 999;
  const isSportTvPortugal = /\bsport\s*tv\s*[1-5+]?\b/i.test(n) && !/\bsportv\b/i.test(n);

  if (/\bpremiere\b/i.test(n) && !isSportTvPortugal) return 5;
  if (/\bsportv\b/i.test(n) && !isSportTvPortugal) return 10;
  if (/\bespn\b/i.test(n)) return 15;
  if (/\bcombate\b/i.test(n)) return 20;
  if (/\bufc\b/i.test(n)) return 25;
  if (/\bdisney\+/i.test(n)) return 30;
  if (/\b(caz[eé]\s*tv|canal\s*goat|ge\s*tv)\b/i.test(n)) return 35;
  if (/\b(prime\s*video|tnt\s*sports?|space|max|hbo\s*max|paramount\+)\b/i.test(n)) return 45;
  if (/\b(globo|record|sbt|band\s*sports?|band)\b/i.test(n)) return 55;
  if (/\b(sportynet|nsports|xsports|nosso\s*futebol|zapping|dazn|onefootball|fifa\+)\b/i.test(n)) return 65;
  if (/\b(futebol|esporte|esportes)\b/i.test(n) && !isSportTvPortugal) return 75;
  return 220;
}

function scoreMundo(nome = '') {
  const n = nome.toLowerCase();
  if (ehPremiereCinemaGringo(n)) return 999;
  if (/\b(sky\s*sports?|tnt\s*sports?\s*uk|bein|fox\s*sports?|fs1|fs2|cbs\s*sports?|peacock|tudn|tyc\s*sports?|sport\s*tv|movistar|eurosport|tsn|sportsnet|supersport|dazn|paramount\+)\b/i.test(n)) return 15;
  if (/\b(espn|sportv|combate|ufc)\b/i.test(n)) return 45;
  if (/\b(football|soccer|sport|sports)\b/i.test(n)) return 70;
  return 220;
}

function scoreLutas(nome = '') {
  const n = nome.toLowerCase();
  if (/\bcombate\b/i.test(n)) return 5;
  if (/\bufc\b/i.test(n)) return 10;
  if (/\b(mma|pfl|bellator|jungle\s*fight|one)\b/i.test(n)) return 25;
  if (/\b(boxe|boxing|muay\s*thai|wwe|fight)\b/i.test(n)) return 40;
  return 100;
}

function coletarCanais() {
  const candidatos = [];

  const origensArquivos = [
    path.join(IRACEMA_DIR, 'canais_clbtw_esportes.json'),
    path.join(IRACEMA_DIR, 'catalogo-esportivo-pronto.json'),
    path.join(ADDON_DIR, 'data', 'esportes-catalogo.json'),
    path.join(ADDON_DIR, 'data', 'catalogo-esportivo-pronto.json'),
  ];

  for (const arq of origensArquivos) {
    if (!fs.existsSync(arq)) continue;
    try {
      const json = JSON.parse(fs.readFileSync(arq, 'utf8'));
      if (Array.isArray(json.canais)) {
        for (const c of json.canais) candidatos.push(c);
      }
      if (Array.isArray(json.categorias)) {
        for (const cat of json.categorias) {
          for (const c of (cat.canais || cat.channels || [])) candidatos.push(c);
        }
      }
    } catch {}
  }

  const dirsCatalogo = [
    path.join(ADDON_DIR, 'catalog', 'tv'),
    path.join(ADDON_DIR, 'catalog', 'pendentes'),
  ];

  for (const dir of dirsCatalogo) {
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.json'))) {
      if (f === 'iracema_esportes_pronto.json') continue;
      try {
        const data = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
        const lista = Array.isArray(data) ? data : (Array.isArray(data.metas) ? data.metas : []);
        for (const m of lista) {
          const nome = limparNome(m.name || m.nome || '');
          if (!nome || !ehEsporte(nome)) continue;

          let url = m.url || m.streamUrl || '';
          if (!url && m.id) {
            const stPath = path.join(ADDON_DIR, 'stream', 'tv', `${m.id}.json`);
            if (fs.existsSync(stPath)) {
              try {
                const st = JSON.parse(fs.readFileSync(stPath, 'utf8'));
                url = st?.streams?.[0]?.url || '';
              } catch {}
            }
          }

          candidatos.push({
            id: m.id,
            nome,
            logo: m.logo || m.poster || '',
            url,
            origem: f,
          });
        }
      } catch {}
    }
  }

  const vistos = new Set();
  const unicos = [];
  for (const c of candidatos) {
    const nome = limparNome(c.nome || c.name || '');
    if (!nome || !ehEsporte(nome)) continue;
    const chave = `${nome.toLowerCase()}::${String(c.url || '').trim()}`;
    if (vistos.has(chave)) continue;
    vistos.add(chave);

    const logo = resolverLogo(nome, c.logo || c.poster || '');
    unicos.push({
      name: nome,
      poster: logo,
      background: logo,
      logo,
      posterShape: 'landscape',
      genres: ['Esportes', 'Ao Vivo'],
      description: `${nome} — ${c.origem || c.server || c.servidor || 'FUTUFC'}`,
      url: c.url || c.streamUrl || '',
    });
  }

  return unicos;
}

function construirMetas(lista, prefixo) {
  return lista.map((item, i) => ({
    id: `${prefixo}_${i + 1}`,
    type: 'tv',
    name: item.name,
    poster: item.poster,
    background: item.background,
    logo: item.logo,
    posterShape: 'landscape',
    genres: item.genres,
    description: item.description,
    url: item.url,
  }));
}

function main() {
  const todos = coletarCanais();
  console.log('Total de canais esportivos únicos coletados (sem corte):', todos.length);

  // 1. Futebol Brasil & Ao Vivo -> TODOS os canais com prioridade BR/Premiere/SporTV/ESPN/Combate/UFC
  const brasilOrdenado = [...todos].sort(
    (a, b) => scoreBrasil(a.name) - scoreBrasil(b.name) || a.name.localeCompare(b.name, 'pt-BR')
  );
  const metasFutebolBr = construirMetas(brasilOrdenado, 'iracema_esportes_fut_br');

  // 2. UFC, MMA & Lutas PPV -> TODOS os canais de lutas (ou todos se não houver luta específica)
  const lutasLista = todos
    .filter(c => ehLuta(c.name))
    .sort((a, b) => scoreLutas(a.name) - scoreLutas(b.name) || a.name.localeCompare(b.name, 'pt-BR'));
  const metasLutas = construirMetas(lutasLista.length ? lutasLista : todos, 'iracema_esportes_lutas_ppv');

  // 3. Esportes Mundo & Ligas -> TODOS os canais com prioridade internacional/mundo
  const mundoOrdenado = [...todos].sort(
    (a, b) => scoreMundo(a.name) - scoreMundo(b.name) || a.name.localeCompare(b.name, 'pt-BR')
  );
  const metasMundo = construirMetas(mundoOrdenado, 'iracema_esportes_mundo');

  const saidas = [
    { file: 'catalog/tv/meu_futebol.json', metas: metasFutebolBr },
    { file: 'catalog/tv/iracema_esportes_tv_combate_ppv.json', metas: metasLutas },
    { file: 'catalog/tv/iracema_esportes_tv.json', metas: metasMundo },
  ];

  for (const s of saidas) {
    const full = path.join(ADDON_DIR, s.file);
    fs.writeFileSync(full, JSON.stringify({ metas: s.metas }, null, 2));

    for (const m of s.metas) {
      fs.writeFileSync(
        path.join(ADDON_DIR, 'meta', 'tv', `${m.id}.json`),
        JSON.stringify({ meta: m }, null, 2)
      );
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
    console.log(`Salvo ${s.file}: ${s.metas.length} canais (topo: ${s.metas.slice(0, 4).map(x => x.name).join(' | ')})`);
  }

  const combates = todos.filter(c => /\bcombate\b/i.test(c.name)).map(c => c.name);
  const premieres = todos.filter(c => /\bpremiere\b/i.test(c.name) && !ehPremiereCinemaGringo(c.name)).map(c => c.name);
  console.log('Total Combate:', combates.length, '| Total Premiere:', premieres.length);

  if (core && typeof core.applyOfficialLogosEverywhere === 'function') {
    const nLogos = core.applyOfficialLogosEverywhere();
    console.log('Logos aplicadas via iracema_addon_core:', nLogos);
  }
}

main();
