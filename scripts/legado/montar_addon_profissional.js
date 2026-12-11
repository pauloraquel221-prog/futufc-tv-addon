process.on('unhandledRejection', () => {});
process.on('uncaughtException', (err) => {
  if (err && (err.name === 'AbortError' || /abort/i.test(String(err.message || '')))) return;
  console.error('Aviso tratado:', err && err.message ? err.message : err);
});

const fs = require('node:fs');
const path = require('node:path');

const HOME = process.env.HOME;
const ADDON_DIR = path.join(HOME, 'futufc-tv-addon');
const IRACEMA_DIR = path.join(HOME, 'iracema-esportes-render');
const XTREAM_ESPORTES_PATH = path.join(IRACEMA_DIR, 'canais-esportes-xtream.json');
const XTREAM_DIR = path.join(IRACEMA_DIR, 'provedor', 'xtream');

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

const sportRegex = /(sport|esporte|desport|ufc|fight.?night|fight.?pass|ppv|pay.?per.?view|combate|bellator|pfl|one.?championship|glory|mma|fight|boxe?|boxing|kickboxing|muay.?thai|jiu.?jitsu|bjj|wwe|aew|luta|fut|soccer|football|laliga|match|nfl|nba|mlb|nhl|f1|formula.?1|motogp|nascar|indy|wrc|basquete|volei|vôlei|tenis|tênis|golfe|golf|rugby|cricket|olympic|olimp|espn|fox.?sport|sky.?sport|sportynet|bt.?sport|supersport|directv.?sport|win.?sport|gol.?tv|tyc|tsn|rds|setanta|eleven|movistar|sportv|bandsports?|band.?sport|xsport|getv|ge\s*tv|caze|cazé|goat|nsports|onefootball|nosso.?futebol|premiere|paramount|dazn|tnt|bein|euro|rmc.?sport|sport.?tv|brasileirao|brasileirão|libertadores|champions|sul.?americana|copa|mundial|carioca|paulista|gaucho|gaúcho|mineiro|nordeste|arena|campeao|campeão|torneio|liga)/i;

const REAL_LOGOS = [
  { re: /ufc\s*24\s*h(rs?)?|\bufc\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/92/UFC_Logo.svg/512px-UFC_Logo.svg.png' },
  { re: /\bpfl(\s*mma)?\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3c/Professional_Fighters_League_logo.svg/512px-Professional_Fighters_League_logo.svg.png' },
  { re: /\bcombate\b/i, url: 'https://img.onetv.plus/icones_channels/COMBATE_HD.png' },
  { re: /\bpremiere\b/i, url: 'https://img.onetv.plus/icones_channels/PREMIERE_CLUBES_1_HD.png' },
  { re: /\bsportv\b/i, url: 'https://img.onetv.plus/icones_channels/SPORTV_HD.png' },
  { re: /\bespn\b/i, url: 'https://img.onetv.plus/icones_channels/ESPN_HD.png' },
  { re: /\blaliga\s*tv|\blaliga\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0f/LaLiga_logo_2023.svg/512px-LaLiga_logo_2023.svg.png' },
  { re: /\beurosport\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0a/Eurosport_1_logo.svg/512px-Eurosport_1_logo.svg.png' },
  { re: /\bband\s*sports?\b/i, url: 'https://img.onetv.plus/icones_channels/BAND_Sports_HD.png' },
  { re: /\bxsport(s)?\b/i, url: 'https://img.onetv.plus/icones_channels/BAND_Sports_HD.png' },
  { re: /\bcaze\s*tv|cazetv\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2d/Caz%C3%A9TV_logo.svg/512px-Caz%C3%A9TV_logo.svg.png' },
  { re: /\bdazn\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/71/DAZN_logo.svg/512px-DAZN_logo.svg.png' },
  { re: /\btnt\s*sports?\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5c/TNT_Sports_logo.svg/512px-TNT_Sports_logo.svg.png' },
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

function detectQualityTag(text) {
  const s = String(text || '');
  if (/\b(4k|uhd)\b/i.test(s)) return '4K';
  if (/\b(fhd|full\s*hd|1080p?)\b/i.test(s)) return 'FHD';
  if (/\b(hd|720p?)\b/i.test(s)) return 'HD';
  if (/\b(sd|480p?)\b/i.test(s)) return 'SD';
  return '';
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

function sanitizePoster(title, rawPoster) {
  const poster = String(rawPoster || '').trim();
  const isFlagLike = /(flag|bandeira|\b(us|uk|gb|de|fr|es|it|pt|br|ar|ca|mx|cl)\.(png|jpg|jpeg|webp|svg))/i.test(poster);
  if (/espn/i.test(poster) && !/\bespn\b/i.test(title)) {
    for (const item of REAL_LOGOS) {
      if (item.re.test(title)) return item.url;
    }
    return NEUTRAL_TV_ICON;
  }
  if (isValidUrl(poster) && !isFlagLike) return poster;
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
  if (/\blaliga/i.test(f)) return 16;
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
    timer = setTimeout(() => {
      try { ctrl.abort(); } catch {}
    }, timeoutMs);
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
  for (let attempt = 0; attempt < 2; attempt++) {
    const started = Date.now();
    let timer = null;
    let readTimer = null;
    try {
      const ctrl = new AbortController();
      timer = setTimeout(() => {
        try { ctrl.abort(); } catch {}
      }, timeoutMs);

      const res = await fetch(url, {
        method: 'GET',
        signal: ctrl.signal,
        headers: buildHeaders(ua, url)
      });

      if (!res || !res.ok) {
        if (timer) clearTimeout(timer);
        continue;
      }

      const reader = res.body && typeof res.body.getReader === 'function' ? res.body.getReader() : null;
      if (reader) {
        try {
          await Promise.race([
            reader.read(),
            new Promise((resolve) => {
              readTimer = setTimeout(resolve, 1400);
            })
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
    }
  }
  return { alive: false, ms: Infinity };
}

async function runPool(items, concurrency, fn) {
  const out = new Array(items.length);
  let i = 0;
  const workers = Array.from({ length: Math.min(concurrency, Math.max(1, items.length)) }, async () => {
    while (i < items.length) {
      const idx = i++;
      try {
        out[idx] = await fn(items[idx], idx);
      } catch {
        out[idx] = null;
      }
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

function orderSequentially(list) {
  const buckets = new Map();
  for (const item of list) {
    const seq = parseChannelSequence(item.name);
    item._seq = seq;
    const famKey = slugify(seq.family) || slugify(item.name);
    if (!buckets.has(famKey)) {
      buckets.set(famKey, {
        famKey,
        family: seq.family,
        prio: familyPriority(seq.family),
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
    const sortedItems = b.items.slice().sort((a, b) => {
      if (a._seq.num !== b._seq.num) return a._seq.num - b._seq.num;
      if (a._seq.hasNum !== b._seq.hasNum) return a._seq.hasNum ? 1 : -1;
      if (a.ms !== b.ms) return a.ms - b.ms;
      return a.name.localeCompare(b.name);
    });
    out.push(...sortedItems);
  }
  return out;
}

(async () => {
  const catDir = path.join(ADDON_DIR, 'catalog', 'tv');
  const metaDir = path.join(ADDON_DIR, 'meta', 'tv');
  const streamDir = path.join(ADDON_DIR, 'stream', 'tv');
  fs.mkdirSync(catDir, { recursive: true });
  fs.mkdirSync(metaDir, { recursive: true });
  fs.mkdirSync(streamDir, { recursive: true });

  const preservedStreamsByTitle = new Map();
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
        if (!preservedStreamsByTitle.has(key)) preservedStreamsByTitle.set(key, []);
        for (const st of arr) {
          if (st?.url && isValidUrl(st.url) && !preservedStreamsByTitle.get(key).some((x) => x.url === st.url)) {
            preservedStreamsByTitle.get(key).push(st);
          }
        }
      }
    } catch {}
  }

  const grouped = new Map();
  const providerCounts = new Map();

  function addCandidate(rawName, rawCategory, rawUrl, rawLogo, sourceTag, ua = '') {
    const name = cleanTitle(rawName);
    const category = String(rawCategory || '').trim();
    const url = String(rawUrl || '').trim();
    if (!name || !isValidUrl(url) || !isSport(name, category)) return;

    const normKey = slugify(name);
    const poster = sanitizePoster(name, rawLogo);
    const qTag = detectQualityTag(`${name} ${category}`);
    const label = qTag ? `${sourceTag} • ${qTag} [AO VIVO]` : `${sourceTag} [AO VIVO]`;
    const streamEntry = { name: label, title: name, url };

    providerCounts.set(sourceTag, (providerCounts.get(sourceTag) || 0) + 1);

    if (!grouped.has(normKey)) {
      const oldStreams = preservedStreamsByTitle.get(normKey) || [];
      const merged = [streamEntry, ...oldStreams.filter((o) => o.url !== url)].slice(0, 5);
      grouped.set(normKey, {
        name,
        category,
        poster,
        ua,
        streams: merged
      });
    } else {
      const ex = grouped.get(normKey);
      if (ex.poster === NEUTRAL_TV_ICON && poster !== NEUTRAL_TV_ICON) ex.poster = poster;
      if (!ex.streams.some((s) => s.url === url) && ex.streams.length < 5) {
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
            ch.stream_icon || ch.logo || ch.poster || '',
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
          addCandidate(ch.name || ch.title || '', catName, url, ch.stream_icon || ch.cover || ch.logo || '', tag, ua);
        }
      } catch {}
    }
  }

  for (const fname of LOCAL_LIST_FILES) {
    const full = path.join(HOME, fname);
    if (!fs.existsSync(full)) continue;
    for (const localItem of parseLocalListFile(full)) {
      addCandidate(localItem.name, 'Esportes / Lutas', localItem.url, localItem.logo, 'LOCAL');
    }
  }

  const candidates = Array.from(grouped.values());
  console.log(`Fontes coletadas: ${candidates.length} canais unicos | Testando streams ativos...`);

  await runPool(candidates, 16, async (entry) => {
    const aliveStreams = [];
    let bestMs = Infinity;

    for (const st of entry.streams.slice(0, 4)) {
      const check = await verifyStreamAlive(st.url, entry.ua || '', 3000);
      if (check.alive) {
        aliveStreams.push(st);
        if (check.ms < bestMs) bestMs = check.ms;
      }
    }

    entry.streams = aliveStreams;
    entry.alive = aliveStreams.length > 0;
    entry.ms = bestMs;
  });

  const liveAll = orderSequentially(candidates.filter((e) => e.alive));

  const topBrList = orderSequentially(
    liveAll.filter((e) => /(premiere|sportv|espn|combate|band\s*sports?|xsport|caze|cazé|ge\s*tv|getv|dazn|tnt\s*sports?|paramount|prime\s*video|ufc|pfl|nosso\s*futebol|brasileirao|brasileirão|copa\s*do\s*brasil|libertadores)/i.test(`${e.name} ${e.category}`))
  );

  const combatePpvList = orderSequentially(
    liveAll.filter((e) => /(ufc|pfl|combate|mma|boxe?|boxing|kickboxing|muay|bjj|jiu|wwe|aew|luta|fight|ppv|pay.?per.?view)/i.test(`${e.name} ${e.category}`))
  );

  const ultra4kList = orderSequentially(
    liveAll.filter((e) => /\b(4k|uhd|fhd|full\s*hd)\b/i.test(`${e.name} ${e.category}`))
  );

  const tdList = orderSequentially(
    liveAll.filter((e) => !topBrList.some((x) => x.name === e.name) || /(eurosport|laliga|tyc|sky\s*sports?|fox\s*sports?|bein|supersport|nba|nfl|f1|formula|motogp|tenis|tênis|golfe|golf|rugby|volei|vôlei)/i.test(`${e.name} ${e.category}`))
  );

  const catalogDefinitions = [
    { file: 'iracema_esportes_tv.json', items: liveAll, desc: 'FUTUFC Canais ao vivo' },
    { file: 'iracema_esportes_tv_top_br.json', items: topBrList.length ? topBrList : liveAll, desc: 'FUTUFC TV Top BR • Esportes ao vivo' },
    { file: 'iracema_esportes_tv_combate_ppv.json', items: combatePpvList.length ? combatePpvList : liveAll, desc: 'FUTUFC Combate, UFC, PFL & PPV' },
    { file: 'iracema_esportes_tv_ultra_4k.json', items: ultra4kList.length ? ultra4kList : liveAll, desc: 'FUTUFC Ultra 4K / FHD Esportes' },
    { file: 'iracema_esportes_tv_td.json', items: tdList.length ? tdList : liveAll, desc: 'FUTUFC TD • Esportes & Ligas' }
  ];

  const masterMap = new Map();
  const usedIds = new Set();

  for (const entry of liveAll) {
    const id = `iracema_esportes_${slugify(entry.name)}_${slugify(entry.category).slice(0, 12) || 'tv'}`;
    let finalId = id;
    let counter = 2;
    while (usedIds.has(finalId)) {
      finalId = `${id}_${counter++}`;
    }
    usedIds.add(finalId);
    entry._id = finalId;
    entry._poster = sanitizePoster(entry.name, entry.poster);
    masterMap.set(entry.name, entry);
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
      description: 'FUTUFC Canais ao vivo',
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
    const espnCount = metas.filter((m) => /espn/i.test(String(m.poster || '')) && !/\bespn\b/i.test(m.name)).length;
    console.log(`${def.file.padEnd(35)} -> ativos: ${metas.length} | logo espn indevido: ${espnCount}`);
  }

  console.log('Por provedor/fonte:', Object.fromEntries(providerCounts));
  console.log(`Total canais vivos: ${liveAll.length} | Fora do ar removidos: ${candidates.length - liveAll.length}`);
})();
