process.on('unhandledRejection', () => {});
process.on('uncaughtException', (err) => {
  if (err && (err.name === 'AbortError' || /abort/i.test(String(err.message || '')))) return;
});

const fs = require('node:fs');
const path = require('node:path');

const HOME = process.env.HOME;
const ADDON_DIR = path.join(HOME, 'futufc-tv-addon');
const IRACEMA_DIR = path.join(HOME, 'iracema-esportes-render');
const XTREAM_DIR = path.join(IRACEMA_DIR, 'provedor', 'xtream');
const XTREAM_ESPORTES_PATH = path.join(IRACEMA_DIR, 'canais-esportes-xtream.json');
const RELATORIO_DIR = path.join(IRACEMA_DIR, 'relatorios-faltantes');

const META_DIR = path.join(ADDON_DIR, 'meta', 'tv');
const STREAM_DIR = path.join(ADDON_DIR, 'stream', 'tv');
const CAT_DIR = path.join(ADDON_DIR, 'catalog', 'tv');

const ARQUIVOS_LISTA = [
  'm3u_totalmente_consolidada.m3u',
  'listag.json',
  'listag.m3u',
  'sports.m3u',
  'ufc_lista.m3u',
  'gerada_corrigida.m3u',
  'gerada_preview.m3u',
  'esportes_unificado.m3u',
  'futebol_raw.json',
  'deportes_chile.m3u',
  'lista_argentina.m3u8',
  'eventos_ao_vivo.json',
  'ufc_futebol_iptv.m3u',
  'esportes_online.m3u',
  'lista1.m3u'
];

const adultRegex = /(porn|xxx|adult|sex|anal|bbc|spank|babes?|milf|hentai|erotic|erotico|erótico|nude|fetish|bdsm|swinger|playboy|brazzers|xvideos|redtube|youporn|cam4|chaturbate|stripchat|onlyfans|fansly|lesbian|gay|incest|shemale|trans|escort|putaria|sacanagem|sexo|pelada|safad)/i;
const movieOrVodRegex = /\b(cine\s*premiere|filmes?|movies?|series?|séries?|temporada\s*\d+|episodios?|episódios?|s\d{1,2}\s*e\d{1,2}|novelas?|animes?|desenhos?|cartoons?|kids?|infantil|documentarios?|documentários?|dublado|legendado|lancamentos?|lançamentos?|cinema|bluray|bdrip|brrip|web-?dl|webrip|camrip|hdcam|dvdrip)\b/i;
const sportRegex = /(sport|esporte|desport|ufc|fight.?night|fight.?pass|ppv|pay.?per.?view|combate|bellator|pfl|one.?championship|glory|mma|fight|boxe?|boxing|kickboxing|muay.?thai|jiu.?jitsu|bjj|wwe|aew|luta|fut|soccer|football|laliga|match|nfl|nba|mlb|nhl|f1|formula.?1|motogp|nascar|indy|wrc|basquete|volei|vôlei|tenis|tênis|golfe|golf|rugby|cricket|olympic|olimp|espn|fox.?sport|sky.?sport|sportynet|bt.?sport|supersport|directv.?sport|win.?sport|gol.?tv|tyc|tsn|rds|setanta|eleven|movistar|sportv|bandsports?|band.?sport|xsport|getv|ge\s*tv|caze|cazé|goat|nsports|onefootball|nosso.?futebol|premiere|paramount|dazn|tnt|bein|euro|rmc.?sport|sport.?tv|brasileirao|brasileirão|libertadores|champions|sul.?americana|copa|mundial|carioca|paulista|gaucho|gaúcho|mineiro|nordeste|arena|campeao|campeão|torneio|liga|tv|canal|globo|record|sbt|band)/i;
const NEUTRAL_TV_ICON = 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/57/Television_icon.svg/512px-Television_icon.svg.png';

function slug(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function isValidUrl(u) {
  return /^https?:\/\/[^\s"'<>]+$/i.test(String(u || '').trim());
}

function cleanTitle(raw) {
  return String(raw || '').replace(/[¹²³⁴⁵⁶⁷⁸⁹⁰]+$/g, '').replace(/\s{2,}/g, ' ').trim();
}

function isAllowed(name, cat) {
  const n = String(name || '').trim();
  const c = String(cat || '').trim();
  const comb = `${n} ${c}`;
  if (!n || adultRegex.test(comb) || movieOrVodRegex.test(comb)) return false;
  return sportRegex.test(comb);
}

function sanitizePoster(icon) {
  const u = String(icon || '').trim();
  const isFlag = /(flag|bandeira|\b(us|uk|gb|de|fr|es|it|pt|br|ar|ca|mx|cl)\.(png|jpg|jpeg|webp|svg))/i.test(u);
  return (!isValidUrl(u) || isFlag) ? NEUTRAL_TV_ICON : u;
}

function buildHeaders(ua, url) {
  const headers = { 'User-Agent': ua || 'VLC/3.0.20 LibVLC/3.0.20' };
  try {
    const parsed = new URL(url);
    headers.Referer = `${parsed.origin}/`;
    headers.Origin = parsed.origin;
  } catch {}
  return headers;
}

async function fetchJsonSafe(url, ua, timeoutMs = 4500) {
  let timer = null;
  try {
    const ctrl = new AbortController();
    timer = setTimeout(() => { try { ctrl.abort(); } catch {} }, timeoutMs);
    const res = await fetch(url, { signal: ctrl.signal, headers: buildHeaders(ua, url) });
    if (timer) clearTimeout(timer);
    if (!res || !res.ok) return null;
    return await res.json();
  } catch {
    if (timer) clearTimeout(timer);
    return null;
  }
}

async function checkAlive(url, timeoutMs = 4500) {
  let timer = null;
  try {
    const ctrl = new AbortController();
    timer = setTimeout(() => { try { ctrl.abort(); } catch {} }, timeoutMs);
    const res = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      signal: ctrl.signal,
      headers: buildHeaders('VLC/3.0.20 LibVLC/3.0.20', url)
    });
    if (timer) clearTimeout(timer);
    if (!res) return false;
    const ok = (res.status >= 200 && res.status < 400) || res.status === 403;
    try { await res.arrayBuffer(); } catch {}
    return ok;
  } catch {
    if (timer) clearTimeout(timer);
    return false;
  }
}

async function runPool(items, concurrency = 32, fn) {
  const out = new Array(items.length);
  let cursor = 0;
  async function worker() {
    while (true) {
      const idx = cursor++;
      if (idx >= items.length) break;
      if (idx > 0 && idx % 1500 === 0) {
        console.log(` - progresso: ${idx}/${items.length}...`);
      }
      out[idx] = await fn(items[idx], idx);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => worker()));
  return out;
}

function parseLocalFile(fullPath, srcLabel) {
  const list = [];
  if (!fs.existsSync(fullPath)) return list;
  const content = fs.readFileSync(fullPath, 'utf8');

  if (fullPath.toLowerCase().endsWith('.json')) {
    try {
      const parsed = JSON.parse(content);
      const walk = (node, catAcc = '') => {
        if (!node) return;
        if (Array.isArray(node)) return node.forEach((n) => walk(n, catAcc));
        if (typeof node === 'object') {
          const cat = String(node.category || node.category_name || node.group || catAcc || '');
          const url = String(node.url || node.stream_url || node.streamUrl || node.link || '').trim();
          const name = cleanTitle(node.name || node.title || node.channel || '');
          const icon = String(node.logo || node.tvg_logo || node.poster || node.stream_icon || '').trim();
          if (isValidUrl(url) && name && isAllowed(name, cat)) {
            list.push({ name, category: cat || 'Esportes', url, icon, src: srcLabel });
          }
          for (const v of Object.values(node)) {
            if (v && typeof v === 'object') walk(v, cat);
          }
        }
      };
      walk(parsed);
    } catch {}
    return list;
  }

  let pName = '';
  let pIcon = '';
  let pGroup = '';
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.startsWith('#EXTINF')) {
      const lm = line.match(/tvg-logo=["']([^"']*)["']/i);
      const gm = line.match(/group-title=["']([^"']*)["']/i);
      const ci = line.indexOf(',');
      pIcon = lm ? lm[1].trim() : '';
      pGroup = gm ? gm[1].trim() : '';
      pName = ci >= 0 ? cleanTitle(line.slice(ci + 1)) : '';
    } else if (!line.startsWith('#') && isValidUrl(line)) {
      if (pName && isAllowed(pName, pGroup)) {
        list.push({ name: pName, category: pGroup || 'Esportes', url: line, icon: pIcon, src: srcLabel });
      }
      pName = '';
      pIcon = '';
      pGroup = '';
    }
  }
  return list;
}

async function loadXtreamProviders() {
  const out = [];
  if (!fs.existsSync(XTREAM_DIR)) return out;
  const files = fs.readdirSync(XTREAM_DIR).filter((f) => f.endsWith('.json')).sort();
  for (const f of files) {
    let cfg = null;
    try { cfg = JSON.parse(fs.readFileSync(path.join(XTREAM_DIR, f), 'utf8')); } catch {}
    const base = String(cfg?.base || '').replace(/\/$/, '');
    const u = encodeURIComponent(cfg?.username || '');
    const p = encodeURIComponent(cfg?.password || '');
    if (!base || !u || !p) continue;
    const tag = String(cfg?.sourceName || f.replace(/\.json$/i, '')).toUpperCase();
    const streams = await fetchJsonSafe(`${base}/player_api.php?username=${u}&password=${p}&action=get_live_streams`, cfg?.userAgent || '', 5000);
    if (!Array.isArray(streams)) continue;
    let count = 0;
    for (const ch of streams) {
      const sid = String(ch.stream_id ?? ch.id ?? '').trim();
      const name = cleanTitle(ch.name || ch.title || '');
      const cat = String(ch.category_name || '');
      if (!sid || !isAllowed(name, cat)) continue;
      out.push({
        name,
        category: cat || tag,
        url: `${base}/live/${u}/${p}/${sid}.m3u8`,
        icon: ch.stream_icon || ch.cover || ch.logo || '',
        src: tag
      });
      count += 1;
    }
    if (count > 0) console.log(` - provedor ${tag}: ${count} canais esportivos`);
  }

  if (fs.existsSync(XTREAM_ESPORTES_PATH)) {
    try {
      const arr = JSON.parse(fs.readFileSync(XTREAM_ESPORTES_PATH, 'utf8'));
      for (const ch of (Array.isArray(arr) ? arr : [])) {
        const name = cleanTitle(ch.name || ch.title || '');
        const cat = String(ch.category || ch.category_name || '');
        const url = String(ch.streamUrl || ch.url || '').trim();
        if (isAllowed(name, cat) && isValidUrl(url)) {
          out.push({
            name,
            category: cat || 'XTREAM',
            url,
            icon: ch.stream_icon || ch.logo || '',
            src: String(ch.sourceId || 'XTREAM').toUpperCase()
          });
        }
      }
    } catch {}
  }
  return out;
}

(async () => {
  console.log('[1/4] Coletando provedores Xtream ativos e listas consolidadas...');
  const rawAll = [];
  rawAll.push(...await loadXtreamProviders());

  for (const fname of ARQUIVOS_LISTA) {
    const full = path.join(HOME, fname);
    const items = parseLocalFile(full, fname.replace(/\.(m3u8?|json)$/i, '').toUpperCase());
    if (items.length > 0) {
      console.log(` - ${fname}: ${items.length} canais esportivos`);
      rawAll.push(...items);
    }
  }

  const dedupUrls = [];
  const seenU = new Set();
  for (const item of rawAll) {
    if (!seenU.has(item.url)) {
      seenU.add(item.url);
      dedupUrls.push(item);
    }
  }

  console.log(`[2/4] Testando ${dedupUrls.length} URLs unicas para manter apenas streams vivos...`);
  const flags = await runPool(dedupUrls, 32, (it) => checkAlive(it.url, 4500));
  const vivos = dedupUrls.filter((_, i) => flags[i]);
  console.log(` - streams vivos confirmados: ${vivos.length}`);

  for (const dir of [META_DIR, STREAM_DIR, CAT_DIR]) {
    fs.mkdirSync(dir, { recursive: true });
    for (const f of fs.readdirSync(dir)) {
      if (f.endsWith('.json')) fs.unlinkSync(path.join(dir, f));
    }
  }

  const grouped = new Map();
  for (const ch of vivos) {
    const k = slug(ch.name) || 'canal';
    if (!grouped.has(k)) {
      grouped.set(k, {
        name: ch.name,
        category: ch.category,
        poster: sanitizePoster(ch.icon),
        streams: [{ name: `${ch.src} [VIVO]`, title: ch.name, url: ch.url }]
      });
    } else {
      const ex = grouped.get(k);
      if (ex.poster === NEUTRAL_TV_ICON) {
        const p = sanitizePoster(ch.icon);
        if (p !== NEUTRAL_TV_ICON) ex.poster = p;
      }
      if (!ex.streams.some((s) => s.url === ch.url) && ex.streams.length < 8) {
        ex.streams.push({ name: `${ch.src} [VIVO]`, title: ch.name, url: ch.url });
      }
    }
  }

  const ordered = Array.from(grouped.values()).sort((a, b) => a.name.localeCompare(b.name));
  const metas = ordered.map((ch, idx) => {
    const id = `futufc_${idx + 1}_${slug(ch.name).slice(0, 28) || 'tv'}`;
    const meta = {
      id,
      type: 'tv',
      name: ch.name,
      poster: ch.poster,
      background: ch.poster,
      logo: ch.poster,
      posterShape: 'square',
      description: `${ch.category} • Ao vivo`,
      genres: [ch.category || 'Esportes']
    };
    fs.writeFileSync(path.join(META_DIR, `${id}.json`), JSON.stringify({ meta }, null, 2));
    fs.writeFileSync(path.join(STREAM_DIR, `${id}.json`), JSON.stringify({ streams: ch.streams }, null, 2));
    return meta;
  });

  console.log('[3/4] Montando catalogos...');
  const isFight = (m) => /\b(ufc|combate|pfl|bellator|mma|boxe|boxing|fight|luta|wwe|kickboxing|muay)\b/i.test(`${m.name} ${m.description}`);
  const is4K = (m) => /\b(4k|uhd|fhd|1080|60fps)\b/i.test(`${m.name} ${m.description}`);
  const isBR = (m) => /\b(sportv|premiere|espn|band|globo|sbt|record|caze|cazé|goat|nosso futebol|paramount|dazn|tnt|brasileirao|brasileirão|libertadores|sul-americana|copa)\b/i.test(`${m.name} ${m.description}`);

  fs.writeFileSync(path.join(CAT_DIR, 'iracema_esportes_tv.json'), JSON.stringify({ metas }, null, 2));
  fs.writeFileSync(path.join(CAT_DIR, 'iracema_esportes_tv_combate_ppv.json'), JSON.stringify({ metas: metas.filter(isFight) }, null, 2));
  fs.writeFileSync(path.join(CAT_DIR, 'iracema_esportes_tv_top_br.json'), JSON.stringify({ metas: metas.filter(isBR) }, null, 2));
  fs.writeFileSync(path.join(CAT_DIR, 'iracema_esportes_tv_ultra_4k.json'), JSON.stringify({ metas: metas.filter(is4K) }, null, 2));
  fs.writeFileSync(path.join(CAT_DIR, 'iracema_esportes_tv_td.json'), JSON.stringify({ metas: metas.slice(0, 600) }, null, 2));

  console.log('[4/4] Verificando canais faltantes da base esperada...');
  const expectedCandidates = [
    'UFCTV', 'COMBATE', 'PFL', 'BELLATOR', 'ESPN', 'ESPN 2', 'ESPN 3', 'ESPN 4',
    'SPORTV', 'SPORTV 2', 'SPORTV 3', 'PREMIERE', 'PREMIERE 2', 'PREMIERE 3',
    'BANDSPORTS', 'CAZE TV', 'GOAT', 'GETV', 'DAZN', 'PARAMOUNT', 'TNT SPORTS',
    'FOX SPORTS', 'TYC SPORTS', 'DIRECTV SPORTS', 'BEIN SPORTS', 'SKY SPORTS'
  ];
  const foundSlugs = new Set(ordered.map((x) => slug(x.name)));
  const faltantes = expectedCandidates.filter((cand) => {
    const s = slug(cand);
    return !Array.from(foundSlugs).some((fsName) => fsName.includes(s));
  });

  fs.mkdirSync(RELATORIO_DIR, { recursive: true });
  fs.writeFileSync(
    path.join(RELATORIO_DIR, 'faltantes_atuais.txt'),
    faltantes.length ? faltantes.join('\n') : 'Nenhum canal da lista base ficou faltando.\n'
  );

  console.log(`Concluido! Canais vivos montados: ${metas.length} | Faltantes registrados: ${faltantes.length}`);
})();
