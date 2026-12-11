process.on('unhandledRejection', () => {});
process.on('uncaughtException', (err) => {
  if (err && (err.name === 'AbortError' || /abort/i.test(String(err.message || '')))) return;
});

const fs = require('node:fs');
const path = require('node:path');

const HOME = process.env.HOME;
const ADDON_DIR = path.join(HOME, 'futufc-tv-addon');
const IRACEMA_DIR = path.join(HOME, 'iracema-esportes-render');
const XTREAM_ESPORTES_PATH = path.join(IRACEMA_DIR, 'canais-esportes-xtream.json');
const XTREAM_DIR = path.join(IRACEMA_DIR, 'provedor', 'xtream');
const LOGOS_DIR = path.join(ADDON_DIR, 'assets', 'logos');
const RAW_BASE = 'https://raw.githubusercontent.com/pauloraquel221-prog/futufc-tv-addon/main/assets/logos';

const LOCAL_LIST_FILES = [
  'ufc_futebol_iptv.m3u',
  'ufc_lista.m3u',
  'mma_ufc_online.m3u',
  'esportes_online.m3u',
  'esportes_unificado.m3u',
  'deportes_chile.m3u',
  'lista_argentina.m3u8',
  'sports.m3u',
  'eventos_ao_vivo.json',
  'futebol_raw.json',
  'listag.json',
  'listag.m3u'
];

const adultRegex = /(porn|xxx|adult|sex|anal|bbc|spank|babes?|milf|hentai|erotic|erotico|erótico|nude|fetish|bdsm|swinger|playboy|brazzers|xvideos|redtube|youporn|cam4|chaturbate|stripchat|onlyfans|fansly|lesbian|gay|incest|shemale|trans|escort|putaria|sacanagem|sexo|pelada|safad)/i;

const movieOrVodRegex = /\b(filmes?|movies?|series?|séries?|temporada\s*\d+|episodios?|episódios?|s\d{1,2}\s*e\d{1,2}|novelas?|animes?|desenhos?|cartoons?|kids?|infantil|documentarios?|documentários?|jogos\s*mortais|dublado|legendado|lancamentos?|lançamentos?|cinema|bluray|bdrip|brrip|web-?dl|webrip|camrip|hdcam|dvdrip|trilogia|saga)\b|[(（]\s*(19|20)\d{2}\s*[)）]|\s-\s*(19|20)\d{2}(\s*\([ld]\))?|\s\([ld]\)$/i;

const sportRegex = /(sport|esporte|desport|ufc|fight.?night|fight.?pass|ppv|pay.?per.?view|combate|bellator|pfl|one.?championship|glory|mma|fight|boxe?|boxing|kickboxing|muay.?thai|jiu.?jitsu|bjj|wwe|aew|luta|fut|soccer|football|laliga|match|nfl|nba|mlb|nhl|f1|formula.?1|motogp|nascar|indy|wrc|basquete|volei|vôlei|tenis|tênis|golfe|golf|rugby|cricket|olympic|olimp|espn|fox.?sport|sky.?sport|sportynet|bt.?sport|supersport|directv.?sport|win.?sport|gol.?tv|tyc|tsn|rds|setanta|eleven|movistar|sportv|bandsports?|band.?sport|xsport|getv|ge\s*tv|caze|cazé|goat|nsports|onefootball|nosso.?futebol|premiere|paramount|dazn|tnt|bein|euro|rmc.?sport|sport.?tv|brasileirao|brasileirão|libertadores|champions|sul.?americana|copa|mundial|carioca|paulista|gaucho|gaúcho|mineiro|nordeste|arena|campeao|campeão|torneio|liga)/i;

const BRAND_STYLES = [
  { key: 'evento_jogo', re: /^__JOGO_DIA__/i, bg: '#052316', fg: '#22c55e', label: 'JOGO DO DIA' },
  { key: 'evento_luta', re: /^__LUTA_DIA__/i, bg: '#28060a', fg: '#ff2a3c', label: 'LUTA DO DIA' },
  { key: 'ufc24', re: /ufc\s*24\s*h(rs?|oras?)?|\[24h\]\s*ufc/i, bg: '#140507', fg: '#ff2a3c', label: 'UFC 24H' },
  { key: 'combate', re: /\bcombate\b/i, bg: '#26080c', fg: '#f87171', label: 'COMBATE' },
  { key: 'pfl', re: /\bpfl(\s*mma)?\b/i, bg: '#0b1528', fg: '#38bdf8', label: 'PFL MMA' },
  { key: 'bellator', re: /\bbellator\b/i, bg: '#181028', fg: '#c084fc', label: 'BELLATOR' },
  { key: 'mma', re: /\b(ufc|mma|bjj|jiu|kombat|boxe|boxing|kickboxing|muay|wwe|aew|fight|luta)\b/i, bg: '#1f090c', fg: '#fb7185', label: 'MMA / LUTAS' },
  { key: 'premiere', re: /\bpremiere\b/i, bg: '#072214', fg: '#4ade80', label: 'PREMIERE' },
  { key: 'sportv', re: /\bsportv\b/i, bg: '#08182e', fg: '#60a5fa', label: 'SPORTV' },
  { key: 'espn', re: /\bespn\b/i, bg: '#24070b', fg: '#ef4444', label: 'ESPN' },
  { key: 'dazn', re: /\bdazn\b/i, bg: '#141414', fg: '#facc15', label: 'DAZN' },
  { key: 'tnt', re: /\btnt\s*sports?\b/i, bg: '#091326', fg: '#38bdf8', label: 'TNT SPORTS' },
  { key: 'paramount', re: /\bparamount\+?\b/i, bg: '#071936', fg: '#3b82f6', label: 'PARAMOUNT+' },
  { key: 'band', re: /\bband\s*sports?\b/i, bg: '#0a1f14', fg: '#22c55e', label: 'BAND SPORTS' },
  { key: 'xsport', re: /\bxsport(s)?\b/i, bg: '#1a1206', fg: '#fb923c', label: 'XSPORT' },
  { key: 'caze', re: /\bcaze\s*tv|cazetv\b/i, bg: '#1f0826', fg: '#e879f9', label: 'CAZÉ TV' },
  { key: 'eurosport', re: /\beurosport\b/i, bg: '#081d38', fg: '#38bdf8', label: 'EUROSPORT' },
  { key: 'laliga', re: /\blaliga\b/i, bg: '#1f0909', fg: '#f87171', label: 'LALIGA TV' }
];

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildLogoSvg(label, bg, fg) {
  const safeLabel = escapeXml(String(label || 'ESPORTES').slice(0, 15));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="44" fill="${bg}"/>
  <rect x="26" y="26" width="460" height="460" rx="34" fill="none" stroke="${fg}" stroke-opacity="0.45" stroke-width="4"/>
  <rect x="70" y="176" width="372" height="160" rx="22" fill="${fg}" fill-opacity="0.14"/>
  <text x="256" y="272" text-anchor="middle" fill="#ffffff" font-family="Arial, sans-serif" font-size="40" font-weight="bold">${safeLabel}</text>
  <text x="256" y="420" text-anchor="middle" fill="${fg}" font-family="Arial, sans-serif" font-size="20" font-weight="bold">FUTUFC • ESPORTES</text>
</svg>`;
}

function ensureLocalLogos() {
  fs.mkdirSync(LOGOS_DIR, { recursive: true });
  const map = new Map();
  for (const b of BRAND_STYLES) {
    if (b.key.startsWith('evento_')) continue;
    const file = `logo_${b.key}.svg`;
    fs.writeFileSync(path.join(LOGOS_DIR, file), buildLogoSvg(b.label, b.bg, b.fg));
    map.set(b.key, `${RAW_BASE}/${file}`);
  }
  fs.writeFileSync(path.join(LOGOS_DIR, 'logo_esportes.svg'), buildLogoSvg('ESPORTES TV', '#0e1624', '#94a3b8'));
  map.set('default', `${RAW_BASE}/logo_esportes.svg`);
  return map;
}

function createEventLogo(keySlug, title, isFight) {
  const file = `evento_${keySlug}.svg`;
  const bg = isFight ? '#28060a' : '#052316';
  const fg = isFight ? '#ff2a3c' : '#22c55e';
  const badge = isFight ? 'LUTA DO DIA' : 'JOGO DO DIA';
  const safeTitle = escapeXml(String(title || badge).slice(0, 22));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="44" fill="${bg}"/>
  <rect x="26" y="26" width="460" height="460" rx="34" fill="none" stroke="${fg}" stroke-opacity="0.5" stroke-width="4"/>
  <rect x="64" y="64" width="384" height="44" rx="12" fill="${fg}" fill-opacity="0.18"/>
  <text x="256" y="93" text-anchor="middle" fill="${fg}" font-family="Arial, sans-serif" font-size="20" font-weight="bold">${escapeXml(badge)}</text>
  <rect x="64" y="168" width="384" height="176" rx="22" fill="${fg}" fill-opacity="0.12"/>
  <text x="256" y="268" text-anchor="middle" fill="#ffffff" font-family="Arial, sans-serif" font-size="30" font-weight="bold">${safeTitle}</text>
  <text x="256" y="424" text-anchor="middle" fill="${fg}" font-family="Arial, sans-serif" font-size="19" font-weight="bold">FUTUFC • HOJE</text>
</svg>`;
  fs.writeFileSync(path.join(LOGOS_DIR, file), svg);
  return `${RAW_BASE}/${file}`;
}

function isBlocked(text) {
  const s = String(text || '');
  return adultRegex.test(s) || movieOrVodRegex.test(s);
}

function isSport(name, category) {
  const n = String(name || "").trim();
  const c = String(category || "").trim();
  const combined = `${n} ${c}`;
  if (!n || isBlocked(combined)) return false;
  if (/\b(19\d{2}|20\d{2})\b/.test(n) && !/(ufc\s*\d+|pfl|bellator|f1|formula|motogp|nba|nfl|copa|euro)/i.test(n)) {
    return false;
  }
  return sportRegex.test(combined);
}

function cleanTitle(raw) {
  return String(raw || '')
    .replace(/[¹²³⁴⁵⁶⁷⁸⁹⁰]+$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function slugify(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48) || 'canal';
}

function isValidUrl(u) {
  return /^https?:\/\/[^\s"'<>]+$/i.test(String(u || '').trim());
}

function resolveChannelLogo(title, logoMap) {
  for (const b of BRAND_STYLES) {
    if (b.key.startsWith('evento_')) continue;
    if (b.re.test(title) && logoMap.has(b.key)) return logoMap.get(b.key);
  }
  return logoMap.get('default');
}

function parseChannelSequence(name) {
  const raw = cleanTitle(name);
  if (/ufc\s*24\s*h(rs?|oras?)?|\[24h\]\s*ufc/i.test(raw)) {
    return { family: 'UFC 24 HORAS', num: 0, hasNum: false };
  }
  if (/\bcombate\b/i.test(raw)) {
    const m = raw.match(/combate\s*(\d+)/i);
    return { family: 'COMBATE', num: m ? Number.parseInt(m[1], 10) : 0, hasNum: Boolean(m) };
  }
  if (/\bpfl(\s*mma)?\b/i.test(raw)) {
    const m = raw.match(/pfl\s*(\d+)/i);
    return { family: 'PFL MMA', num: m ? Number.parseInt(m[1], 10) : 0, hasNum: Boolean(m) };
  }
  if (/\bbellator\b/i.test(raw)) {
    const m = raw.match(/bellator\s*(\d+)/i);
    return { family: 'BELLATOR', num: m ? Number.parseInt(m[1], 10) : 0, hasNum: Boolean(m) };
  }

  const cleaned = raw
    .replace(/\b(4k|uhd|fhd|full\s*hd|hd|sd|h265|hevc|60fps)\b/gi, '')
    .replace(/\[[^\]]*\]|\([^\)]*\)/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  const numMatch = cleaned.match(/^(.*?)\s+(\d+)$/);
  if (numMatch) {
    return { family: numMatch[1].trim(), num: Number.parseInt(numMatch[2], 10), hasNum: true };
  }
  return { family: cleaned || name, num: 0, hasNum: false };
}

// Ordem exata solicitada:
// 0: Jogos/Lutas do Dia
// 1: UFC 24 Horas
// 2: Combate
// 3: PFL MMA
// 4: Bellator
// 5: Outros de MMA / Lutas / Boxe
// 10+: Demais canais esportivos da lista
function familyPriority(family) {
  const f = String(family || '');
  if (/^__EVENTO_HOJE__$/i.test(f)) return 0;
  if (/ufc\s*24\s*h(rs?|oras?)?|\[24h\]\s*ufc/i.test(f)) return 1;
  if (/\bcombate\b/i.test(f)) return 2;
  if (/\bpfl(\s*mma)?\b/i.test(f)) return 3;
  if (/\bbellator\b/i.test(f)) return 4;
  if (/\b(ufc|mma|bjj|jiu|kombat|boxe|boxing|kickboxing|muay|wwe|aew|fight|luta)\b/i.test(f)) return 5;
  if (/\bpremiere\b/i.test(f)) return 10;
  if (/\bsportv\b/i.test(f)) return 11;
  if (/\bespn\b/i.test(f)) return 12;
  if (/\bband\s*sports?\b/i.test(f)) return 13;
  if (/\bxsport(s)?\b/i.test(f)) return 14;
  if (/\bcaze\s*tv|cazetv\b/i.test(f)) return 15;
  if (/\bdazn\b/i.test(f)) return 16;
  if (/\btnt\s*sports?\b/i.test(f)) return 17;
  if (/\bparamount\+?\b/i.test(f)) return 18;
  if (/\bprime\s*video\b/i.test(f)) return 19;
  if (/\beurosport\b/i.test(f)) return 20;
  if (/\blaliga/i.test(f)) return 21;
  return 50;
}

function buildHeaders(ua, url) {
  const headers = { 'User-Agent': ua || 'VLC/3.0.20 LibVLC/3.0.20' };
  try {
    const u = new URL(url);
    headers.Referer = `${u.origin}/`;
    headers.Origin = u.origin;
  } catch {}
  return headers;
}

async function fetchJsonSafe(url, ua, timeoutMs = 6500) {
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

async function verifyStreamAlive(url, ua, timeoutMs = 3000) {
  if (!isValidUrl(url)) return { alive: false, ms: Infinity };
  let timer = null;
  let readTimer = null;
  const started = Date.now();
  try {
    const ctrl = new AbortController();
    timer = setTimeout(() => { try { ctrl.abort(); } catch {} }, timeoutMs);
    const res = await fetch(url, { method: 'GET', signal: ctrl.signal, headers: buildHeaders(ua, url) });
    if (!res || !res.ok) {
      if (timer) clearTimeout(timer);
      return { alive: false, ms: Infinity };
    }
    const reader = res.body && typeof res.body.getReader === 'function' ? res.body.getReader() : null;
    if (reader) {
      try {
        await Promise.race([
          reader.read(),
          new Promise((resolve) => { readTimer = setTimeout(resolve, 1300); })
        ]);
      } catch {}
      if (readTimer) clearTimeout(readTimer);
      try { await reader.cancel(); } catch {}
    }
    if (timer) clearTimeout(timer);
    return { alive: true, ms: Date.now() - started };
  } catch {
    if (readTimer) clearTimeout(readTimer);
    if (timer) clearTimeout(timer);
    return { alive: false, ms: Infinity };
  }
}

async function runPool(items, concurrency, fn) {
  const out = new Array(items.length);
  let i = 0;
  const workers = Array.from({ length: Math.min(concurrency, Math.max(1, items.length)) }, async () => {
    while (i < items.length) {
      const idx = i++;
      try { out[idx] = await fn(items[idx], idx); } catch { out[idx] = null; }
    }
  });
  await Promise.all(workers);
  return out;
}

function parseLocalListFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const out = [];
  if (filePath.toLowerCase().endsWith('.json')) {
    try {
      const data = JSON.parse(content);
      const walk = (node) => {
        if (!node) return;
        if (Array.isArray(node)) return node.forEach(walk);
        if (typeof node === 'object') {
          const url = node.url || node.stream_url || node.streamUrl || node.link || '';
          const name = node.name || node.title || node.channel || '';
          if (typeof url === 'string' && isValidUrl(url.trim()) && name) {
            out.push({ name: cleanTitle(name), url: url.trim() });
          }
          Object.values(node).forEach((v) => { if (v && typeof v === 'object') walk(v); });
        }
      };
      walk(data);
    } catch {}
    return out;
  }

  const lines = content.split(/\r?\n/);
  let pendingName = '';
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('#EXTINF')) {
      const ci = line.indexOf(',');
      pendingName = ci >= 0 ? cleanTitle(line.slice(ci + 1)) : '';
    } else if (!line.startsWith('#') && isValidUrl(line)) {
      if (pendingName) out.push({ name: pendingName, url: line });
      pendingName = '';
    }
  }
  return out;
}

async function fetchTodayMatchesAndFights(liveChannels) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const endpoints = [
    `https://www.thesportsdb.com/api/v1/json/3/eventsday.php?d=${todayStr}&s=Soccer`,
    `https://www.thesportsdb.com/api/v1/json/3/eventsday.php?d=${todayStr}&s=Fighting`,
    'https://site.api.espn.com/apis/site/v2/sports/soccer/all/scoreboard',
    'https://site.api.espn.com/apis/site/v2/sports/mma/ufc/scoreboard'
  ];

  const rawEvents = [];
  for (const ep of endpoints) {
    const data = await fetchJsonSafe(ep, 'Mozilla/5.0', 3500);
    if (Array.isArray(data?.events)) {
      for (const ev of data.events) {
        const title = cleanTitle(ev.strEvent || ev.name || ev.shortName || '');
        if (!title || isBlocked(title)) continue;
        const isFight = /ufc|pfl|bellator|mma|fight|combat|boxe|boxing/i.test(`${title} ${ev.strSport || ''} ${ep}`);
        rawEvents.push({ title, isFight });
      }
    }
  }

  const eventEntries = [];
  const seen = new Set();

  for (const ev of rawEvents.slice(0, 16)) {
    const key = slugify(ev.title);
    if (seen.has(key)) continue;
    seen.add(key);

    const words = ev.title.toLowerCase().split(/\s+(?:x|vs\.?|-)\s+/i).filter((w) => w.length >= 3);
    const matched = liveChannels.filter((ch) => words.some((w) => ch.name.toLowerCase().includes(w)));
    const streams = matched.flatMap((ch) => ch.streams).slice(0, 4);
    if (streams.length === 0) continue;

    eventEntries.push({
      name: ev.title,
      category: ev.isFight ? 'Lutas do Dia' : 'Jogos do Dia',
      poster: createEventLogo(key, ev.title, ev.isFight),
      streams,
      ms: 1,
      _forceFamily: '__EVENTO_HOJE__',
      _forceOrder: eventEntries.length
    });
  }

  return eventEntries;
}

function orderChannels(list) {
  const buckets = new Map();
  for (const item of list) {
    const famName = item._forceFamily || parseChannelSequence(item.name).family;
    const seq = item._forceFamily ? { family: famName, num: item._forceOrder || 0, hasNum: true } : parseChannelSequence(item.name);
    item._seq = seq;
    const famKey = slugify(famName) || slugify(item.name);
    if (!buckets.has(famKey)) {
      buckets.set(famKey, {
        famKey,
        family: famName,
        prio: familyPriority(famName),
        bestMs: Infinity,
        items: []
      });
    }
    const b = buckets.get(famKey);
    if (item.ms < b.bestMs) b.bestMs = item.ms;
    b.items.push(item);
  }

  const sortedFamilies = Array.from(buckets.values()).sort((a, b) => {
    if (a.prio !== b.prio) return a.prio - b.prio;
    if (a.bestMs !== b.bestMs) return a.bestMs - b.bestMs;
    return a.family.localeCompare(b.family);
  });

  const out = [];
  for (const b of sortedFamilies) {
    const sortedItems = b.items.slice().sort((a, bItem) => {
      if (a._seq.num !== bItem._seq.num) return a._seq.num - bItem._seq.num;
      if (a._seq.hasNum !== bItem._seq.hasNum) return a._seq.hasNum ? 1 : -1;
      if (a.ms !== bItem.ms) return a.ms - bItem.ms;
      return a.name.localeCompare(bItem.name);
    });
    out.push(...sortedItems);
  }
  return out;
}

(async () => {
  const logoMap = ensureLocalLogos();
  const catDir = path.join(ADDON_DIR, 'catalog', 'tv');
  const metaDir = path.join(ADDON_DIR, 'meta', 'tv');
  const streamDir = path.join(ADDON_DIR, 'stream', 'tv');
  fs.mkdirSync(catDir, { recursive: true });
  fs.mkdirSync(metaDir, { recursive: true });
  fs.mkdirSync(streamDir, { recursive: true });

  const preservedByTitle = new Map();
  for (const f of fs.readdirSync(metaDir)) {
    if (!f.endsWith('.json')) continue;
    try {
      const mData = JSON.parse(fs.readFileSync(path.join(metaDir, f), 'utf8'));
      const meta = mData.meta || mData;
      const sPath = path.join(streamDir, f);
      if (meta?.name && fs.existsSync(sPath)) {
        const sData = JSON.parse(fs.readFileSync(sPath, 'utf8'));
        const key = slugify(cleanTitle(meta.name));
        const arr = Array.isArray(sData.streams) ? sData.streams : [];
        if (!preservedByTitle.has(key)) preservedByTitle.set(key, []);
        for (const st of arr) {
          if (st?.url && isValidUrl(st.url) && !preservedByTitle.get(key).some((x) => x.url === st.url)) {
            preservedByTitle.get(key).push(st);
          }
        }
      }
    } catch {}
  }

  let pinnedUfc24 = [];
  if (fs.existsSync(XTREAM_ESPORTES_PATH)) {
    try {
      const rawXt = JSON.parse(fs.readFileSync(XTREAM_ESPORTES_PATH, 'utf8'));
      pinnedUfc24 = (Array.isArray(rawXt) ? rawXt : [])
        .filter((ch) => /ufc\s*24\s*h(rs?|oras?)?|\[24h\]\s*ufc/i.test(String(ch.name || ch.title || '')))
        .map((ch, idx) => ({
          name: `${String(ch.sourceId || ch.providerFile || 'XTREAM').toUpperCase()} #${idx + 1} [AO VIVO]`,
          title: String(ch.name || ch.title || '[24H] UFC 24H').trim(),
          url: String(ch.streamUrl || ch.url || '').trim()
        }))
        .filter((s) => isValidUrl(s.url));
    } catch {}
  }

  const grouped = new Map();

  function addCandidate(rawName, rawCategory, rawUrl, sourceTag, ua = '') {
    const name = cleanTitle(rawName);
    const category = String(rawCategory || '').trim();
    const url = String(rawUrl || '').trim();
    if (!name || !isValidUrl(url) || !isSport(name, category)) return;

    const normKey = slugify(name);
    const streamEntry = { name: `${sourceTag} [AO VIVO]`, title: name, url };

    if (!grouped.has(normKey)) {
      const oldStreams = preservedByTitle.get(normKey) || [];
      const merged = [streamEntry, ...oldStreams.filter((o) => o.url !== url)].slice(0, 6);
      grouped.set(normKey, { name, category, ua, streams: merged });
    } else {
      const ex = grouped.get(normKey);
      if (!ex.streams.some((s) => s.url === url) && ex.streams.length < 6) {
        ex.streams.push(streamEntry);
      }
    }
  }

  if (fs.existsSync(XTREAM_ESPORTES_PATH)) {
    try {
      const rawList = JSON.parse(fs.readFileSync(XTREAM_ESPORTES_PATH, 'utf8'));
      if (Array.isArray(rawList)) {
        for (const ch of rawList) {
          addCandidate(
            ch.name || ch.title || '',
            ch.category || ch.category_name || '',
            ch.streamUrl || ch.url || '',
            String(ch.sourceId || ch.providerFile || 'ESPORTES').toUpperCase().slice(0, 16)
          );
        }
      }
    } catch {}
  }

  if (fs.existsSync(XTREAM_DIR)) {
    const provFiles = fs.readdirSync(XTREAM_DIR).filter((f) => f.endsWith('.json')).sort();
    for (const pfile of provFiles) {
      const pfull = path.join(XTREAM_DIR, pfile);
      try {
        const cfg = JSON.parse(fs.readFileSync(pfull, 'utf8'));
        const base = String(cfg.base || '').replace(/\/$/, '');
        const u = encodeURIComponent(cfg.username || '');
        const p = encodeURIComponent(cfg.password || '');
        const ua = cfg.userAgent || '';
        const tag = String(cfg.sourceName || pfile.replace(/\.json$/i, '')).toUpperCase().slice(0, 16);
        if (!base || !u || !p) continue;

        const [streams, cats] = await Promise.all([
          fetchJsonSafe(`${base}/player_api.php?username=${u}&password=${p}&action=get_live_streams`, ua, 6500),
          fetchJsonSafe(`${base}/player_api.php?username=${u}&password=${p}&action=get_live_categories`, ua, 4500)
        ]);

        if (!Array.isArray(streams)) continue;
        const catMap = new Map((Array.isArray(cats) ? cats : []).map((c) => [String(c.category_id), String(c.category_name || '')]));

        for (const ch of streams) {
          const sid = String(ch.stream_id ?? ch.id ?? '').trim();
          if (!sid) continue;
          const catName = catMap.get(String(ch.category_id || '')) || String(ch.category_name || '');
          const url = `${base}/live/${u}/${p}/${sid}.m3u8`;
          addCandidate(ch.name || ch.title || '', catName, url, tag, ua);
        }
      } catch {}
    }
  }

  for (const fname of LOCAL_LIST_FILES) {
    const full = path.join(HOME, fname);
    if (!fs.existsSync(full)) continue;
    for (const localItem of parseLocalListFile(full)) {
      addCandidate(localItem.name, 'Esportes', localItem.url, 'LOCAL');
    }
  }

  const candidates = Array.from(grouped.values());
  console.log(`Testando ${candidates.length} canais esportivos e organizando fila...`);

  await runPool(candidates, 16, async (entry) => {
    const alive = [];
    const fallback = [];
    let bestMs = Infinity;

    for (const st of entry.streams.slice(0, 6)) {
      const check = await verifyStreamAlive(st.url, entry.ua || '', 3000);
      if (check.alive) {
        alive.push(st);
        if (check.ms < bestMs) bestMs = check.ms;
      } else {
        fallback.push(st);
      }
    }

    if (/ufc\s*24\s*h(rs?|oras?)?|\[24h\]\s*ufc/i.test(entry.name) && pinnedUfc24.length > 0) {
      const rest = [...alive, ...fallback].filter((s) => !pinnedUfc24.some((p) => p.url === s.url));
      entry.streams = [...pinnedUfc24, ...rest].slice(0, 6);
    } else {
      entry.streams = [...alive, ...fallback].slice(0, 5);
    }

    entry.ms = alive.length > 0 ? bestMs : 9999;
  });

  const validChannels = candidates.filter((e) => e.streams.length > 0);
  const todayEvents = await fetchTodayMatchesAndFights(validChannels);
  const allOrdered = orderChannels([...todayEvents, ...validChannels]);

  const topBrList = orderChannels(
    allOrdered.filter((e) => e._forceFamily === '__EVENTO_HOJE__' || /(premiere|sportv|espn|combate|band\s*sports?|xsport|caze|cazé|ge\s*tv|getv|dazn|tnt\s*sports?|paramount|prime\s*video|ufc|pfl|bellator|nosso\s*futebol|brasileirao|brasileirão|copa\s*do\s*brasil|libertadores)/i.test(`${e.name} ${e.category}`))
  );

  const combatePpvList = orderChannels(
    allOrdered.filter((e) => (e._forceFamily === '__EVENTO_HOJE__' && e.category === 'Lutas do Dia') || /(ufc|pfl|bellator|combate|mma|boxe?|boxing|kickboxing|muay|bjj|jiu|wwe|aew|luta|fight|ppv|pay.?per.?view)/i.test(`${e.name} ${e.category}`))
  );

  const ultra4kList = orderChannels(
    allOrdered.filter((e) => /\b(4k|uhd|fhd|full\s*hd)\b/i.test(`${e.name} ${e.category}`))
  );

  const tdList = orderChannels(
    allOrdered.filter((e) => e._forceFamily !== '__EVENTO_HOJE__' && (!topBrList.some((x) => x.name === e.name) || /(eurosport|laliga|tyc|sky\s*sports?|fox\s*sports?|bein|supersport|nba|nfl|f1|formula|motogp|tenis|tênis|golfe|golf|rugby|volei|vôlei)/i.test(`${e.name} ${e.category}`)))
  );

  const catalogDefinitions = [
    { file: 'iracema_esportes_tv.json', items: allOrdered, desc: 'FUTUFC Canais • Esportes ao vivo' },
    { file: 'iracema_esportes_tv_top_br.json', items: topBrList.length ? topBrList : allOrdered, desc: 'FUTUFC TV Top BR • Esportes ao vivo' },
    { file: 'iracema_esportes_tv_combate_ppv.json', items: combatePpvList.length ? combatePpvList : allOrdered, desc: 'FUTUFC Lutas, UFC 24H, Combate, PFL & Bellator' },
    { file: 'iracema_esportes_tv_ultra_4k.json', items: ultra4kList.length ? ultra4kList : allOrdered, desc: 'FUTUFC Ultra 4K / FHD Esportes' },
    { file: 'iracema_esportes_tv_td.json', items: tdList.length ? tdList : allOrdered, desc: 'FUTUFC TD • Esportes & Ligas' }
  ];

  const masterMap = new Map();
  const usedIds = new Set();

  for (const entry of allOrdered) {
    const id = `iracema_esportes_${slugify(entry.name)}_${slugify(entry.category).slice(0, 12) || 'tv'}`;
    let finalId = id;
    let counter = 2;
    while (usedIds.has(finalId)) {
      finalId = `${id}_${counter++}`;
    }
    usedIds.add(finalId);
    entry._id = finalId;
    entry._poster = entry.poster || resolveChannelLogo(entry.name, logoMap);
    masterMap.set(finalId, entry);
  }

  for (const dir of [metaDir, streamDir]) {
    for (const f of fs.readdirSync(dir)) {
      if (f.endsWith('.json')) fs.unlinkSync(path.join(dir, f));
    }
  }

  for (const entry of masterMap.values()) {
    const meta = {
      id: entry._id,
      type: 'tv',
      name: entry.name,
      poster: entry._poster,
      background: entry._poster,
      logo: entry._poster,
      posterShape: 'square',
      description: 'FUTUFC • Esportes ao vivo',
      genres: [entry.category || 'Esportes']
    };
    fs.writeFileSync(path.join(metaDir, `${entry._id}.json`), JSON.stringify({ meta }, null, 2));
    fs.writeFileSync(path.join(streamDir, `${entry._id}.json`), JSON.stringify({ streams: entry.streams }, null, 2));
  }

  for (const def of catalogDefinitions) {
    const metas = def.items.map((entry) => ({
      id: entry._id,
      type: 'tv',
      name: entry.name,
      poster: entry._poster,
      background: entry._poster,
      logo: entry._poster,
      posterShape: 'square',
      description: def.desc,
      genres: [entry.category || 'Esportes']
    }));

    fs.writeFileSync(path.join(catDir, def.file), JSON.stringify({ metas }, null, 2));
    console.log(`${def.file.padEnd(35)} -> itens: ${metas.length}`);
  }

  console.log('Inicio da fila:', allOrdered.slice(0, 10).map((x) => x.name));
})();
