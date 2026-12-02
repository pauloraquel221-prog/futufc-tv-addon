const fs = require('node:fs');
const path = require('node:path');

const HOME = process.env.HOME;
const ADDON_DIR = path.join(HOME, 'futufc-tv-addon');
const IRACEMA_DIR = path.join(HOME, 'iracema-esportes-render');
const XTREAM_ESPORTES_PATH = path.join(IRACEMA_DIR, 'canais-esportes-xtream.json');
const XTREAM_DIR = path.join(IRACEMA_DIR, 'provedor', 'xtream');
const CAPAS_DIR = path.join(ADDON_DIR, 'assets', 'capas');

const GITHUB_RAW_CAPAS_BASE = 'https://raw.githubusercontent.com/pauloraquel221-prog/futufc-tv-addon/main/assets/capas';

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

const movieOrVodRegex = /\b(filmes?|movies?|series?|séries?|temporada\s*\d+|episodios?|episódios?|s\d{1,2}\s*e\d{1,2}|novelas?|animes?|desenhos?|cartoons?|kids?|infantil|documentarios?|documentários?|jogos\s*mortais|dublado|legendado|lancamentos?|lançamentos?)\b/i;

const sportRegex = /(sport|esporte|desport|ufc|fight.?night|fight.?pass|ppv|pay.?per.?view|combate|bellator|pfl|one.?championship|glory|mma|fight|boxe?|boxing|kickboxing|muay.?thai|jiu.?jitsu|bjj|wwe|aew|luta|fut|soccer|football|match|nfl|nba|mlb|nhl|f1|formula.?1|motogp|nascar|indy|wrc|basquete|volei|vôlei|tenis|tênis|golfe|golf|rugby|cricket|olympic|olimp|espn|fox.?sport|sky.?sport|sportynet|bt.?sport|supersport|directv.?sport|win.?sport|gol.?tv|tyc|tsn|rds|setanta|eleven|movistar|sportv|bandsports?|band.?sport|xsport|getv|ge\s*tv|caze|cazé|goat|nsports|onefootball|nosso.?futebol|premiere|paramount|dazn|tnt|bein|euro|brasileirao|brasileirão|libertadores|champions|sul.?americana|copa|mundial|carioca|paulista|gaucho|gaúcho|mineiro|nordeste|jogos?\s*(de\s*)?(hoje|do\s*dia)|arena|campeao|campeão|torneio|liga)/i;

const REAL_LOGOS = [
  { re: /ufc\s*24\s*h(rs?)?|\bufc\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/92/UFC_Logo.svg/512px-UFC_Logo.svg.png' },
  { re: /\bpfl(\s*mma)?\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3c/Professional_Fighters_League_logo.svg/512px-Professional_Fighters_League_logo.svg.png' },
  { re: /\bcombate\b/i, url: 'https://img.onetv.plus/icones_channels/COMBATE_HD.png' },
  { re: /\bpremiere\b/i, url: 'https://img.onetv.plus/icones_channels/PREMIERE_CLUBES_1_HD.png' },
  { re: /\bsportv\b/i, url: 'https://img.onetv.plus/icones_channels/SPORTV_HD.png' },
  { re: /\bespn\b/i, url: 'https://img.onetv.plus/icones_channels/ESPN_HD.png' },
  { re: /\bband\s*sports?\b/i, url: 'https://img.onetv.plus/icones_channels/BAND_Sports_HD.png' },
  { re: /\bxsport(s)?\b/i, url: 'https://img.onetv.plus/icones_channels/BAND_Sports_HD.png' },
  { re: /\bcaze\s*tv|cazetv\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2d/Caz%C3%A9TV_logo.svg/512px-Caz%C3%A9TV_logo.svg.png' },
  { re: /\bdazn\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/71/DAZN_logo.svg/512px-DAZN_logo.svg.png' },
  { re: /\btnt\s*sports?\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5c/TNT_Sports_logo.svg/512px-TNT_Sports_logo.svg.png' },
  { re: /\beurosport\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0a/Eurosport_1_logo.svg/512px-Eurosport_1_logo.svg.png' },
  { re: /\bparamount\+?\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a5/Paramount_Plus.svg/512px-Paramount_Plus.svg.png' },
  { re: /\bprime\s*video\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/11/Amazon_Prime_Video_logo.svg/512px-Amazon_Prime_Video_logo.svg.png' },
  { re: /\btyc\s*sports?\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/85/TyC_Sports_logo.svg/512px-TyC_Sports_logo.svg.png' },
  { re: /\bsky\s*sports?\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/34/Sky_Sports_logo_2020.svg/512px-Sky_Sports_logo_2020.svg.png' },
  { re: /\bfox\s*sports?\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0c/Fox_Sports_logo.svg/512px-Fox_Sports_logo.svg.png' },
  { re: /\bbein\s*sports?\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/9e/BeIN_Sports_logo.svg/512px-BeIN_Sports_logo.svg.png' },
  { re: /\bsupersport\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/50/SuperSport_logo.svg/512px-SuperSport_logo.svg.png' },
  { re: /\bnba\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/35/NBA_logo.svg/512px-NBA_logo.svg.png' },
  { re: /\bnfl\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a2/National_Football_League_logo.svg/512px-National_Football_League_logo.svg.png' },
  { re: /\b(mma|bjj|kombat|boxe|boxing|fight|luta)\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/92/UFC_Logo.svg/512px-UFC_Logo.svg.png' }
];

const NEUTRAL_TV_ICON = 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/57/Television_icon.svg/512px-Television_icon.svg.png';

function isBlocked(text) {
  const s = String(text || '');
  return adultRegex.test(s) || movieOrVodRegex.test(s);
}

function isSport(name, category) {
  const combined = `${name || ''} ${category || ''}`;
  if (isBlocked(combined)) return false;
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
    .slice(0, 48) || 'item';
}

function isValidUrl(u) {
  return /^https?:\/\/[^\s"'<>]+$/i.test(String(u || '').trim());
}

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function createEventCoverSvg(title, subtitle, mode = 'futebol') {
  const isFight = mode === 'luta';
  const bgTop = isFight ? '#2b0608' : '#062418';
  const bgBottom = isFight ? '#0b0b0e' : '#07131f';
  const accent = isFight ? '#ff2a3c' : '#00e676';
  const badgeText = isFight ? 'LUTA DO DIA • MMA / UFC / PFL' : 'JOGO DO DIA • FUTEBOL AO VIVO';

  const safeTitle = escapeXml(title.slice(0, 36));
  const safeSub = escapeXml(subtitle.slice(0, 44));

  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bgTop}"/>
      <stop offset="100%" stop-color="${bgBottom}"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="36" fill="url(#g)"/>
  <rect x="24" y="24" width="464" height="464" rx="28" fill="none" stroke="${accent}" stroke-opacity="0.35" stroke-width="3"/>
  <rect x="44" y="48" width="424" height="42" rx="10" fill="${accent}" fill-opacity="0.18"/>
  <text x="256" y="75" text-anchor="middle" fill="${accent}" font-family="Arial, sans-serif" font-size="18" font-weight="bold">${escapeXml(badgeText)}</text>
  <circle cx="256" cy="205" r="76" fill="${accent}" fill-opacity="0.14" stroke="${accent}" stroke-width="3"/>
  <text x="256" y="222" text-anchor="middle" fill="#ffffff" font-family="Arial, sans-serif" font-size="44" font-weight="bold">${isFight ? 'VS' : '⚽'}</text>
  <text x="256" y="335" text-anchor="middle" fill="#ffffff" font-family="Arial, sans-serif" font-size="28" font-weight="bold">${safeTitle}</text>
  <text x="256" y="380" text-anchor="middle" fill="#cbd5e1" font-family="Arial, sans-serif" font-size="19">${safeSub}</text>
  <text x="256" y="446" text-anchor="middle" fill="${accent}" font-family="Arial, sans-serif" font-size="17" font-weight="bold">FUTUFC • AO VIVO</text>
</svg>`;
}

function resolveRealLogo(title, rawLogo) {
  const candidate = String(rawLogo || '').trim();
  const isFlagLike = /(flag|bandeira|\b(us|uk|gb|de|fr|es|it|pt|br|ar|ca|mx|cl)\.(png|jpg|jpeg|webp|svg))/i.test(candidate);
  if (isValidUrl(candidate) && !isFlagLike) return candidate;
  for (const item of REAL_LOGOS) {
    if (item.re.test(title)) return item.url;
  }
  return NEUTRAL_TV_ICON;
}

function parseChannelSequence(name) {
  const cleaned = cleanTitle(name)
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

function familyPriority(family) {
  const f = String(family || '');
  if (/ufc\s*24\s*h(rs?)?/i.test(f)) return 1;
  if (/\bpfl(\s*mma)?\b/i.test(f)) return 2;
  if (/\bcombate\b/i.test(f)) return 3;
  if (/\bespn\b/i.test(f)) return 4;
  if (/\bpremiere\b/i.test(f)) return 5;
  if (/\bxsport(s)?\b/i.test(f)) return 6;
  if (/\bsportynet\b/i.test(f)) return 7;
  if (/\bsportv\b/i.test(f)) return 8;
  if (/\b(ge\s*tv|getv)\b/i.test(f)) return 9;
  if (/\bband\s*sports?\b/i.test(f)) return 10;
  if (/\bparamount\+?\b/i.test(f)) return 11;
  if (/\bprime\s*video\b/i.test(f)) return 12;
  if (/\bdazn\b/i.test(f)) return 13;
  if (/\btnt\s*sports?\b/i.test(f)) return 14;
  if (/\beurosport\b/i.test(f)) return 15;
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

async function fetchJsonSafe(url, ua, timeoutMs = 9000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: buildHeaders(ua, url) });
    clearTimeout(timer);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    clearTimeout(timer);
    return null;
  }
}

async function verifyStreamAlive(url, ua, timeoutMs = 2500) {
  if (!isValidUrl(url)) return { alive: false, ms: Infinity };
  for (let attempt = 0; attempt < 2; attempt++) {
    const started = Date.now();
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        method: 'GET',
        signal: ctrl.signal,
        headers: buildHeaders(ua, url)
      });
      if (!res.ok) {
        clearTimeout(timer);
        continue;
      }
      const reader = res.body && typeof res.body.getReader === 'function' ? res.body.getReader() : null;
      if (reader) {
        await Promise.race([
          reader.read(),
          new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 1300))
        ]).catch(() => null);
        try { reader.cancel(); } catch {}
      }
      clearTimeout(timer);
      return { alive: true, ms: Date.now() - started };
    } catch {
      clearTimeout(timer);
    }
  }
  return { alive: false, ms: Infinity };
}

async function runPool(items, concurrency, fn) {
  const out = new Array(items.length);
  let i = 0;
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (i < items.length) {
      const idx = i++;
      out[idx] = await fn(items[idx], idx);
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
          const logo = node.logo || node.tvg_logo || node.poster || node.stream_icon || '';
          if (typeof url === 'string' && isValidUrl(url.trim()) && name) {
            out.push({ name: cleanTitle(name), url: url.trim(), logo: String(logo || '').trim() });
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
  let pendingLogo = '';
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('#EXTINF')) {
      const lm = line.match(/tvg-logo=["']([^"']*)["']/i);
      const ci = line.indexOf(',');
      pendingLogo = lm ? lm[1].trim() : '';
      pendingName = ci >= 0 ? cleanTitle(line.slice(ci + 1)) : '';
    } else if (!line.startsWith('#') && isValidUrl(line)) {
      if (pendingName) out.push({ name: pendingName, url: line, logo: pendingLogo });
      pendingName = '';
      pendingLogo = '';
    }
  }
  return out;
}

async function fetchTodayScheduleEvents() {
  const todayStr = new Date().toISOString().slice(0, 10);
  const events = [];

  const endpoints = [
    `https://www.thesportsdb.com/api/v1/json/3/eventsday.php?d=${todayStr}&s=Soccer`,
    `https://www.thesportsdb.com/api/v1/json/3/eventsday.php?d=${todayStr}&s=Fighting`,
    'https://site.api.espn.com/apis/site/v2/sports/soccer/all/scoreboard',
    'https://site.api.espn.com/apis/site/v2/sports/mma/ufc/scoreboard'
  ];

  for (const ep of endpoints) {
    const data = await fetchJsonSafe(ep, 'Mozilla/5.0', 3500);
    if (Array.isArray(data?.events)) {
      for (const ev of data.events) {
        const title = cleanTitle(ev.strEvent || ev.name || ev.shortName || '');
        if (!title || isBlocked(title)) continue;
        const isFight = /ufc|pfl|mma|fight|combat|boxe|boxing/i.test(`${title} ${ev.strSport || ''} ${ep}`);
        const sub = cleanTitle(ev.strLeague || ev.season?.slug || (isFight ? 'Luta do Dia' : 'Jogo do Dia'));
        events.push({
          title,
          subtitle: sub || (isFight ? 'Luta do Dia' : 'Jogo do Dia'),
          mode: isFight ? 'luta' : 'futebol'
        });
      }
    }
  }

  return events;
}

(async () => {
  fs.mkdirSync(CAPAS_DIR, { recursive: true });
  const catDir = path.join(ADDON_DIR, 'catalog', 'tv');
  const metaDir = path.join(ADDON_DIR, 'meta', 'tv');
  const streamDir = path.join(ADDON_DIR, 'stream', 'tv');
  fs.mkdirSync(catDir, { recursive: true });
  fs.mkdirSync(metaDir, { recursive: true });
  fs.mkdirSync(streamDir, { recursive: true });

  const grouped = new Map();

  function addCandidate(rawName, rawCategory, rawUrl, rawLogo, sourceTag, ua = '') {
    const name = cleanTitle(rawName);
    const category = String(rawCategory || '').trim();
    const url = String(rawUrl || '').trim();
    if (!name || !isValidUrl(url) || !isSport(name, category)) return;

    const normKey = `${slugify(name)}_${slugify(category)}`;
    const poster = resolveRealLogo(name, rawLogo);
    const streamEntry = { name: `${sourceTag} [AO VIVO]`, title: name, url };

    if (!grouped.has(normKey)) {
      grouped.set(normKey, {
        name,
        category,
        poster,
        ua,
        streams: [streamEntry]
      });
    } else {
      const existing = grouped.get(normKey);
      if (existing.poster === NEUTRAL_TV_ICON && poster !== NEUTRAL_TV_ICON) {
        existing.poster = poster;
      }
      if (!existing.streams.some((s) => s.url === url)) {
        existing.streams.push(streamEntry);
      }
    }
  }

  // 1. Varre canais-esportes-xtream.json
  if (fs.existsSync(XTREAM_ESPORTES_PATH)) {
    try {
      const rawList = JSON.parse(fs.readFileSync(XTREAM_ESPORTES_PATH, 'utf8'));
      if (Array.isArray(rawList)) {
        for (const ch of rawList) {
          addCandidate(
            ch.name || ch.title || '',
            ch.category || ch.category_name || '',
            ch.streamUrl || ch.url || '',
            ch.stream_icon || ch.logo || ch.poster || '',
            ch.sourceId || ch.providerFile || 'ESPORTES'
          );
        }
      }
    } catch {}
  }

  // 2. Varre TODOS os servidores Xtream configurados (Novo Mundo, 4KPlay, etc.)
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
          fetchJsonSafe(`${base}/player_api.php?username=${u}&password=${p}&action=get_live_streams`, ua, 9000),
          fetchJsonSafe(`${base}/player_api.php?username=${u}&password=${p}&action=get_live_categories`, ua, 6000)
        ]);

        if (!Array.isArray(streams)) continue;
        const catMap = new Map((Array.isArray(cats) ? cats : []).map((c) => [String(c.category_id), String(c.category_name || '')]));

        for (const ch of streams) {
          const sid = String(ch.stream_id ?? ch.id ?? '').trim();
          if (!sid) continue;
          const catName = catMap.get(String(ch.category_id || '')) || String(ch.category_name || '');
          const url = `${base}/live/${u}/${p}/${sid}.m3u8`;
          addCandidate(ch.name || ch.title || '', catName, url, ch.stream_icon || ch.cover || ch.logo || '', tag, ua);
        }
      } catch {}
    }
  }

  // 3. Varre listas locais (.m3u / .m3u8 / .json)
  for (const fname of LOCAL_LIST_FILES) {
    const full = path.join(HOME, fname);
    if (!fs.existsSync(full)) continue;
    for (const localItem of parseLocalListFile(full)) {
      addCandidate(localItem.name, 'Esportes / Lutas', localItem.url, localItem.logo, 'LOCAL');
    }
  }

  const candidates = Array.from(grouped.values());
  console.log(`Testando ${candidates.length} canais de todos os servidores para remover quem esta fora do ar...`);

  await runPool(candidates, 32, async (entry) => {
    const aliveStreams = [];
    let bestMs = Infinity;

    for (const st of entry.streams.slice(0, 4)) {
      const check = await verifyStreamAlive(st.url, entry.ua || '', 2400);
      if (check.alive) {
        aliveStreams.push(st);
        if (check.ms < bestMs) bestMs = check.ms;
      }
    }

    entry.streams = aliveStreams;
    entry.alive = aliveStreams.length > 0;
    entry.ms = bestMs;
  });

  const liveEntries = candidates.filter((e) => e.alive);

  // Coleta eventos/jogos/lutas do dia para o topo com capa SVG
  const scheduleEvents = await fetchTodayScheduleEvents();
  const matchLikeRegex = /(\s+x\s+|\s+vs\.?\s+|jogos?\s*(de\s*)?(hoje|do\s*dia)|lutas?\s*(de\s*)?(hoje|do\s*dia)|ufc|pfl|combate)/i;

  const topEventEntries = [];
  const seenEventKeys = new Set();

  const fallbackLiveStreams = liveEntries
    .filter((e) => /(premiere|sportv|espn|combate|ufc|pfl|dazn|tnt|paramount|band|caze|xsport)/i.test(e.name))
    .slice(0, 14)
    .flatMap((e) => e.streams);

  for (const ev of scheduleEvents.slice(0, 20)) {
    const evKey = slugify(ev.title);
    if (seenEventKeys.has(evKey)) continue;
    seenEventKeys.add(evKey);

    const matchingStreams = liveEntries
      .filter((e) => {
        const parts = ev.title.toLowerCase().split(/\s+(?:x|vs\.?|-)\s+/i).filter((p) => p.length >= 3);
        return parts.some((p) => e.name.toLowerCase().includes(p));
      })
      .flatMap((e) => e.streams);

    const chosenStreams = matchingStreams.length > 0 ? matchingStreams.slice(0, 4) : fallbackLiveStreams.slice(0, 3);
    if (chosenStreams.length === 0) continue;

    const svgName = `evento_${evKey}.svg`;
    fs.writeFileSync(path.join(CAPAS_DIR, svgName), createEventCoverSvg(ev.title, ev.subtitle, ev.mode));

    topEventEntries.push({
      name: ev.title,
      category: ev.mode === 'luta' ? 'Lutas do Dia' : 'Jogos do Dia',
      poster: `${GITHUB_RAW_CAPAS_BASE}/${svgName}`,
      streams: chosenStreams,
      isTopEvent: true
    });
  }

  for (const entry of liveEntries) {
    if (!matchLikeRegex.test(entry.name)) continue;
    const evKey = slugify(entry.name);
    if (seenEventKeys.has(evKey)) continue;
    seenEventKeys.add(evKey);

    const isFight = /ufc|pfl|mma|luta|combate|boxe|fight/i.test(entry.name);
    const svgName = `evento_${evKey}.svg`;
    fs.writeFileSync(
      path.join(CAPAS_DIR, svgName),
      createEventCoverSvg(entry.name, isFight ? 'Evento de Lutas Ao Vivo' : 'Partida Ao Vivo', isFight ? 'luta' : 'futebol')
    );

    topEventEntries.push({
      name: entry.name,
      category: isFight ? 'Lutas do Dia' : 'Jogos do Dia',
      poster: `${GITHUB_RAW_CAPAS_BASE}/${svgName}`,
      streams: entry.streams,
      isTopEvent: true
    });
    if (topEventEntries.length >= 28) break;
  }

  // Agrupa canais por família e numeração (ex.: PARAMOUNT+, PARAMOUNT+ 1, PARAMOUNT+ 2...)
  const familyBuckets = new Map();
  for (const entry of liveEntries) {
    const seq = parseChannelSequence(entry.name);
    entry._seq = seq;
    const famKey = slugify(seq.family) || slugify(entry.name);
    if (!familyBuckets.has(famKey)) {
      familyBuckets.set(famKey, {
        famKey,
        family: seq.family,
        prio: familyPriority(seq.family),
        bestMs: Infinity,
        items: []
      });
    }
    const bucket = familyBuckets.get(famKey);
    if (entry.ms < bucket.bestMs) bucket.bestMs = entry.ms;
    bucket.items.push(entry);
  }

  const orderedFamilies = Array.from(familyBuckets.values()).sort((a, b) => {
    if (a.prio !== b.prio) return a.prio - b.prio;
    if (a.bestMs !== b.bestMs) return a.bestMs - b.bestMs;
    return a.family.localeCompare(b.family);
  });

  const channelSequence = [];
  for (const bucket of orderedFamilies) {
    const seqItems = bucket.items.slice().sort((a, b) => {
      if (a._seq.num !== b._seq.num) return a._seq.num - b._seq.num;
      if (a._seq.hasNum !== b._seq.hasNum) return a._seq.hasNum ? 1 : -1;
      if (a.ms !== b.ms) return a.ms - b.ms;
      return a.name.localeCompare(b.name);
    });
    channelSequence.push(...seqItems);
  }

  const finalOrdered = [...topEventEntries, ...channelSequence];

  for (const dir of [metaDir, streamDir]) {
    for (const f of fs.readdirSync(dir)) {
      if (f.endsWith('.json')) fs.unlinkSync(path.join(dir, f));
    }
  }

  const usedIds = new Set();
  const metas = [];

  for (const entry of finalOrdered) {
    let id = `iracema_esportes_${slugify(entry.name)}_${Math.random().toString(36).slice(2, 6)}`;
    while (usedIds.has(id)) id = `${id}_${Math.random().toString(36).slice(2, 4)}`;
    usedIds.add(id);

    const poster = entry.isTopEvent ? entry.poster : resolveRealLogo(entry.name, entry.poster);
    const meta = {
      id,
      type: 'tv',
      name: entry.name,
      poster,
      background: poster,
      logo: poster,
      posterShape: 'square',
      description: entry.isTopEvent ? `${entry.category} • FUTUFC Canais` : 'FUTUFC Canais ao vivo',
      genres: [entry.category || 'Esportes']
    };

    metas.push(meta);
    fs.writeFileSync(path.join(metaDir, `${id}.json`), JSON.stringify({ meta }, null, 2));
    fs.writeFileSync(path.join(streamDir, `${id}.json`), JSON.stringify({ streams: entry.streams }, null, 2));
  }

  fs.writeFileSync(path.join(catDir, 'iracema_esportes_tv.json'), JSON.stringify({ metas }, null, 2));

  console.log(`Concluido: ${metas.length} itens ativos (${topEventEntries.length} jogos/lutas no topo + ${channelSequence.length} canais na sequencia) | ${candidates.length - liveEntries.length} fora do ar removidos.`);
  console.log('Topo do catalogo:', metas.slice(0, 12).map((m) => m.name));
})();
