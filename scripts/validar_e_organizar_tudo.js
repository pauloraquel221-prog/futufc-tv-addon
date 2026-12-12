const fs = require('fs');
const path = require('path');

let core = null;
try {
  core = require('../iracema_addon_core');
} catch {}

const HOME = process.env.HOME || '/data/data/com.termux/files/home';
const ADDON_DIR = path.resolve(__dirname, '..');
const IRACEMA_DIR = path.join(HOME, 'iracema-esportes-render');

// Logos coloridas limpas e confiáveis (evitam cortes ou cards vazios)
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

function ehLuta(nome = '') {
  return /\b(combate|ufc|fight\s*pass|mma|pfl|bellator|jungle\s*fight|one\s*championship|boxe|boxing|muay\s*thai|wwe|luta|lutas|ppv)\b/i.test(nome);
}

function ehEsporte(nome = '') {
  if (ehFalsoPremiere(nome)) return false;
  return /\b(espn|premiere|sportv|disney\+|caz[eé]\s*tv|canal\s*goat|ge\s*tv|prime\s*video|tnt\s*sports?|space|max|hbo\s*max|globo|record|sbt|band\s*sports?|band|sportynet|nsports|xsports|nosso\s*futebol|zapping|dazn|onefootball|fifa\+|paramount\+|combate|ufc|mma|fight|pfl|boxe|boxing|sky\s*sports?|bein|fox\s*sports?|fs1|fs2|cbs\s*sports?|peacock|tudn|tyc\s*sports?|sport\s*tv|movistar|eurosport|tsn|sportsnet|supersport|formula\s*1|f1|futebol|football|soccer|sport|sports|esporte|esportes)\b/i.test(nome);
}

function aplicarLogoNaHora(nome = '', logoAtual = '') {
  const limpo = limparNome(nome);
  const atual = String(logoAtual || '').trim();

  // Evita URLs que costumam falhar ou cortar mal
  const ruim = !atual || !/^https?:\/\//i.test(atual) || /error\.txt|placeholder|blank|null/i.test(atual);
  if (!ruim) return atual;

  if (core && typeof core.resolveOfficialColorLogo === 'function') {
    const res = core.resolveOfficialColorLogo(limpo, '');
    if (res && /^https?:\/\//i.test(res)) return res;
  }

  const t = limpo.toLowerCase();
  if (/\bespn\b/.test(t)) return LOGOS.espn;
  if (/\bpremiere\b/.test(t)) return LOGOS.premiere;
  if (/\bsportv\b/.test(t)) return LOGOS.sportv;
  if (/\bcombate\b/.test(t)) return LOGOS.combate;
  if (/\bufc\b/.test(t)) return LOGOS.ufc;
  if (/\b(mma|fight|pfl|bellator|boxe|boxing|muay|wwe|luta)\b/.test(t)) return LOGOS.lutas;
  if (/\btnt\b/.test(t)) return LOGOS.tnt;
  if (/\bdazn\b/.test(t)) return LOGOS.dazn;
  if (/\bglobo\b/.test(t)) return LOGOS.globo;
  if (/\bband\b/.test(t)) return LOGOS.band;
  if (/\b(futebol|soccer|football|liga|copa|brasileirao|libertadores)\b/.test(t)) return LOGOS.futebol;
  return LOGOS.esportes;
}

async function buscarClbtwAoVivo() {
  try {
    const base = 'http://clbtw.net';
    const user = 'jugatha2603';
    const pass = '2251855Nux';
    const url = `${base}/player_api.php?username=${encodeURIComponent(user)}&password=${encodeURIComponent(pass)}&action=get_live_streams`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'IPTVSmartersPro', 'Accept': '*/*', 'Connection': 'keep-alive' },
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return [];
    const data = await res.json();
    if (!Array.isArray(data)) return [];
    return data
      .filter(ch => ch && ch.name && ch.stream_id && ehEsporte(ch.name))
      .map(ch => ({
        name: limparNome(ch.name),
        logo: aplicarLogoNaHora(ch.name, ch.stream_icon),
        url: `${base}/live/${user}/${pass}/${ch.stream_id}.ts`,
        origem: 'CLBTW',
      }));
  } catch {
    return [];
  }
}

function coletarFontesLocais() {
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

async function testarUrlStream(url) {
  if (!url || !/^https?:\/\//i.test(url)) return false;
  const perfis = [
    { 'User-Agent': 'IPTVSmartersPro', 'Accept': '*/*', 'Connection': 'keep-alive' },
    { 'User-Agent': 'VLC/3.0.20 LibVLC/3.0.20', 'Accept': '*/*' },
  ];
  for (const headers of perfis) {
    try {
      const r = await fetch(url, {
        method: 'GET',
        headers,
        redirect: 'follow',
        signal: AbortSignal.timeout(4500),
      });
      try { await r.body?.cancel(); } catch {}
      if (r.status >= 200 && r.status < 400) return true;
    } catch {}
  }
  return false;
}

async function validarEmLotes(canais, maxConcorrencia = 8) {
  let idx = 0;
  async function worker() {
    while (idx < canais.length) {
      const atual = canais[idx++];
      atual.vivo = await testarUrlStream(atual.url);
    }
  }
  const workers = Array.from({ length: Math.min(maxConcorrencia, canais.length) }, worker);
  await Promise.all(workers);
  return canais;
}

// Catalogo 1: ESPN primeiro e depois os mais conhecidos para transmitir no Brasil (sem cortes)
function pesoEspnEResto(nome = '', vivo = false) {
  const n = String(nome).toLowerCase();
  if (ehFalsoPremiere(n)) return 9999;
  const isSportTvPortugal = /\bsport\s*tv\s*[1-5+]?\b/i.test(n) && !/\bsportv\b/i.test(n);

  let base = 80;
  if (/\bespn\b/i.test(n)) base = 1;
  else if (/\bpremiere\b/i.test(n) && !isSportTvPortugal) base = 2;
  else if (/\bsportv\b/i.test(n) && !isSportTvPortugal) base = 3;
  else if (/\b(caz[eé]\s*tv|canal\s*goat|ge\s*tv)\b/i.test(n)) base = 4;
  else if (/\b(tnt\s*sports?|prime\s*video|paramount\+|disney\+)\b/i.test(n)) base = 5;
  else if (/\b(globo|band\s*sports?|band|record|sbt)\b/i.test(n)) base = 6;
  else if (/\b(sportynet|nsports|xsports|nosso\s*futebol|dazn|onefootball|fifa\+)\b/i.test(n)) base = 7;
  else if (/\b(combate|ufc)\b/i.test(n)) base = 8;
  else if (/\b(futebol|esporte|esportes)\b/i.test(n) && !isSportTvPortugal) base = 9;
  else if (/\b(sky\s*sports?|bein|fox\s*sports?|fs1|fs2|cbs\s*sports?|tudn|tyc\s*sports?|sport\s*tv|movistar|eurosport|football|soccer|sport|sports)\b/i.test(n)) base = 20;

  // Canais com stream vivo/testado ganham preferência dentro do mesmo grupo
  return base + (vivo ? 0 : 0.5);
}

function pesoLutas(nome = '', vivo = false) {
  const n = String(nome).toLowerCase();
  let base = 60;
  if (/\bcombate\b/i.test(n)) base = 1;
  else if (/\bufc\b/i.test(n)) base = 2;
  else if (/\b(mma|pfl|bellator|jungle\s*fight|one)\b/i.test(n)) base = 3;
  else if (/\b(boxe|boxing|muay\s*thai|wwe|fight)\b/i.test(n)) base = 4;
  return base + (vivo ? 0 : 0.5);
}

function pesoMundo(nome = '', vivo = false) {
  const n = String(nome).toLowerCase();
  if (ehFalsoPremiere(n)) return 9999;
  let base = 60;
  if (/\b(sky\s*sports?|tnt\s*sports?\s*uk|bein|fox\s*sports?|fs1|fs2|cbs\s*sports?|peacock|tudn|tyc\s*sports?|sport\s*tv|movistar|eurosport|tsn|sportsnet|supersport|dazn|paramount\+)\b/i.test(n)) base = 1;
  else if (/\b(espn|sportv|combate|ufc)\b/i.test(n)) base = 5;
  else if (/\b(football|soccer|sport|sports)\b/i.test(n)) base = 10;
  return base + (vivo ? 0 : 0.5);
}

function montarLista(canais, pesoFn, prefixo, genero) {
  return [...canais]
    .sort((a, b) => pesoFn(a.name, a.vivo) - pesoFn(b.name, b.vivo) || a.name.localeCompare(b.name, 'pt-BR'))
    .map((c, i) => ({
      id: `${prefixo}_${i + 1}`,
      type: 'tv',
      name: c.name,
      poster: c.logo,
      background: c.logo,
      logo: c.logo,
      posterShape: 'landscape',
      genres: [genero, 'Ao Vivo'],
      description: `${c.name} — ${c.origem || 'FUTUFC'}${c.vivo ? ' • Online' : ''}`,
      url: c.url || '',
    }));
}

async function main() {
  console.log('Coletando canais locais + CLBTW ao vivo...');
  const locais = coletarFontesLocais();
  const clbtw = await buscarClbtwAoVivo();
  const combinados = [...clbtw, ...locais];

  const mapa = new Map();
  for (const item of combinados) {
    const nome = limparNome(item.name || item.nome || '');
    if (!nome || !ehEsporte(nome)) continue;
    const url = String(item.url || item.streamUrl || '').trim();
    const chave = `${nome.toLowerCase()}::${url}`;
    if (!mapa.has(chave)) {
      mapa.set(chave, {
        name: nome,
        logo: aplicarLogoNaHora(nome, item.logo || item.poster || ''),
        url,
        origem: item.origem || item.server || 'FUTUFC',
        vivo: false,
      });
    }
  }

  const unicos = Array.from(mapa.values());
  console.log('Total de canais esportivos únicos:', unicos.length);

  // Testa streams em lotes controlados (para não estourar memória nem demorar demais)
  const amostraParaTeste = unicos.filter(c => c.url).slice(0, 260);
  console.log(`Testando ${amostraParaTeste.length} streams em lotes...`);
  await validarEmLotes(amostraParaTeste, 8);

  const vivosCount = unicos.filter(c => c.vivo).length;
  console.log(`Streams confirmados vivos neste teste: ${vivosCount}`);

  // Mantém todos os canais sem limite arbitrário; quem tiver stream vivo fica na frente de cada faixa
  const futBr = montarLista(unicos, pesoEspnEResto, 'iracema_esportes_fut_br', 'Futebol Brasil');
  const lutas = montarLista(unicos.filter(c => ehLuta(c.name)), pesoLutas, 'iracema_esportes_lutas_ppv', 'UFC, MMA & Lutas');
  const mundo = montarLista(unicos, pesoMundo, 'iracema_esportes_mundo', 'Esportes Mundo');

  fs.mkdirSync(path.join(ADDON_DIR, 'catalog', 'tv'), { recursive: true });
  fs.mkdirSync(path.join(ADDON_DIR, 'meta', 'tv'), { recursive: true });
  fs.mkdirSync(path.join(ADDON_DIR, 'stream', 'tv'), { recursive: true });

  const destinos = [
    { file: 'catalog/tv/meu_futebol.json', metas: futBr },
    { file: 'catalog/tv/iracema_esportes_tv_combate_ppv.json', metas: lutas },
    { file: 'catalog/tv/iracema_esportes_tv.json', metas: mundo },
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

  if (core && typeof core.applyOfficialLogosEverywhere === 'function') {
    core.applyOfficialLogosEverywhere();
  }
}

main();
