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

const META_DIR = path.join(ADDON_DIR, 'meta', 'tv');
const STREAM_DIR = path.join(ADDON_DIR, 'stream', 'tv');
const CAT_DIR = path.join(ADDON_DIR, 'catalog', 'tv');
const LOGOS_DIR = path.join(ADDON_DIR, 'assets', 'logos');

const ARQUIVOS_OUTRAS_FONTES = [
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

// Bloqueio duro de filmes, series, musicas, shows, desenhos, adulto e [PT] Combate
const movieAndJunkRegex = /(\(\s*(19|20)\d{2}\s*\)|\b(19|20)\d{2}\b|\(\s*l\s*\)|\[pt\]\s*combate|aguia\s*de\s*aco|águia\s*de\s*aço|alita|anjo\s*de\s*combate|ultimo\s*combate|último\s*combate|pilotos\s*de\s*combate|posto\s*de\s*combate|shootfighter|combate\s*cosmico|combate\s*cósmico|lego\b|filme\b|filmes\b|movies?\b|series?\b|séries?\b|temporada\s*\d+|episodios?\b|episódios?\b|s\d{1,2}\s*e\d{1,2}|novelas?\b|animes?\b|desenhos?\b|cartoons?\b|kids?\b|infantil\b|documentarios?\b|documentários?\b|reality\b|dublado\b|legendado\b|lancamentos?\b|lançamentos?\b|dance\s*tv|simone\s*e\s*simaria|tim\s*music|monobloco|musicas?\b|músicas?\b|catolicas?\b|católicas?\b|gospel\b|sertanejo\b|funk\b|pagode\b|samba\b|rock\b|pop\b|radio\b|rádio\b|bake\s*off|cacadores?\s*de\s*dinossauros?|caçadores?\s*de\s*dinossauros?|de\s*volta\s*para\s*o\s*futuro|dra\.?\s*emma|hot\s*wheels|jurassic\s*world|operacao\s*fronteira|operação\s*fronteira|porn|xxx|adult|sex|hentai|erotic|putaria|sacanagem)/i;

const sportAllowRegex = /(combate|ufc|fms|fight\s*music\s*show|pfl|bellator|mma|boxe?|boxing|fight|luta|wwe|aew|kickboxing|muay\s*thai|jiu\s*jitsu|bjj|grappling|one\s*(championship|fc|live)?|glory|ksw|rizin|oktagon|bkfc|triller|fite|cage\s*warriors|lfa|invicta|ares|jungle\s*fight|sft|shooto|paramount\s*\+?|paramount\s*plus|premiere|sportv|sport\s*tv|sportynet|nosso\s*futebol|xsports?|band\s*sport|bandsports?|espn|caze|cazé|getv|goat|dazn|tnt|space|hbo\s*max|disney\s*\+?|prime\s*video|globoplay|jogos?\s*(do\s*dia|de\s*hoje|ao\s*vivo)|futebol|soccer|football|laliga|premier\s*league|pltv|bundesliga|serie\s*a|ligue\s*1|champions|libertadores|sul.?americana|brasileirao|brasileirão|copa|carioca|paulista|gaucho|gaúcho|mineiro|nordeste|mls|nfl|nba|mlb|nhl|f1|formula\s*1|motogp|nascar|tenis|tênis|volei|vôlei|basquete|bein\s*sport|eurosport|sky\s*sport|canal\s*\+|arena\s*sport|sport\s*klub|polsat\s*sport|viaplay|setanta|movistar|dsports|directv\s*sport|tyc|win\s*sport|tsn|sportsnet|tudn|fox\s*sport|fs\d|globo|record|sbt|band|flatv|palmeiras|corinthians|santos\s*tv)/i;

// Logo oficial local em assets/logos/ tem prioridade para canais oficiais
const OFFICIAL_LOGO_RULES = [
  { re: /\bufc\s*24\b/i, file: 'logo_ufc24.svg' },
  { re: /\b(ufc|fight\s*pass|ufctv)\b/i, file: 'logo_ufc.svg' },
  { re: /\bcombate\b/i, file: 'logo_combate.svg' },
  { re: /\bpfl\b/i, file: 'logo_pfl.svg' },
  { re: /\bbellator\b/i, file: 'logo_bellator.svg' },
  { re: /\b(fms|fight\s*music\s*show|mma|boxe|boxing|fight|luta|ksw|rizin|oktagon|bkfc|one)\b/i, file: 'logo_mma.svg' },
  { re: /\bpremiere\b/i, file: 'logo_premiere.svg' },
  { re: /\bsportv\b/i, file: 'logo_sportv.svg' },
  { re: /\bespn\b/i, file: 'logo_espn.svg' },
  { re: /\bdazn\b/i, file: 'logo_dazn.svg' },
  { re: /\b(tnt|space)\b/i, file: 'logo_tnt.svg' },
  { re: /\bparamount\b/i, file: 'logo_paramount.svg' },
  { re: /\b(bandsports?|band)\b/i, file: 'logo_band.svg' },
  { re: /\bxsports?\b/i, file: 'logo_xsport.svg' },
  { re: /\b(caze|cazé|goat|getv)\b/i, file: 'logo_caze.svg' },
  { re: /\beurosport\b/i, file: 'logo_eurosport.svg' },
  { re: /\b(laliga|premier\s*league|champions|libertadores|futebol|soccer)\b/i, file: 'logo_laliga.svg' }
];

function getPriority(name) {
  const s = String(name || '');
  // 1º lugar absoluto: Combate 4K / Combate UHD 4K
  if (/\bcombate\b/i.test(s) && /\b(4k|uhd)\b/i.test(s)) return 0;
  // 2º lugar: outros canais Combate (FHD, HD, etc.)
  if (/\bcombate\b/i.test(s)) return 1;
  // 3º lugar: UFC / MMA / Lutas
  if (/\b(ufc|fight\s*pass|ufctv|fms|fight\s*music\s*show|pfl|bellator|mma|boxe|boxing|one\s*championship|ksw|rizin|oktagon|bkfc)\b/i.test(s)) return 2;
  // 4º lugar: Jogos do Dia
  if (/(jogos?\s*(do\s*dia|de\s*hoje|ao\s*vivo)|\[\d{1,2}:\d{2}\])/i.test(s)) return 3;
  // 5º lugar: SportyNet, Xsports, SporTV, Premiere, ESPN, Paramount+, CazéTV, GeTV, Band
  if (/\b(sportynet|xsports?|sportv|sport\s*tv|premiere|espn|paramount|caze|cazé|getv|goat|bandsports?|band)\b/i.test(s)) return 4;
  // 6º lugar: demais esportivos (TNT, DAZN, Disney+, etc.)
  if (/\b(dazn|tnt|space|disney|hbo\s*max|prime\s*video|bein|eurosport|sky\s*sport|canal\+|arena\s*sport|polsat|viaplay|setanta|movistar|dsports|tyc|win\s*sport|tsn|sportsnet)\b/i.test(s)) return 5;
  return 10;
}

function resolveOfficialLogo(name, icon) {
  // Prioriza logo oficial local quando o canal bate com uma rede/liga conhecida
  for (const rule of OFFICIAL_LOGO_RULES) {
    if (rule.re.test(name) && fs.existsSync(path.join(LOGOS_DIR, rule.file))) {
      return `./assets/logos/${rule.file}`;
    }
  }
  const u = String(icon || '').trim();
  const badIcon = /(flag|bandeira|television_icon|alita|aguia|combate_final|pilotos|posto|shootfighter|lego|\b(us|uk|gb|pt|br|de|fr|es|it|ar|ca|mx|cl)\.(png|jpg|jpeg|webp|svg))/i.test(u);
  if (/^https?:\/\//i.test(u) && !badIcon) return u;
  return fs.existsSync(path.join(LOGOS_DIR, 'logo_esportes.svg')) ? './assets/logos/logo_esportes.svg' : './assets/logos/logo_tv.svg';
}

function slug(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function cleanTitle(raw) {
  return String(raw || '')
    .replace(/^\[?24\s*h\]?\s*/i, '')
    .replace(/[¹²³⁴⁵⁶⁷⁸⁹⁰]+$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function isValidUrl(u) {
  return /^https?:\/\/[^\s"'<>]+$/i.test(String(u || '').trim());
}

function isAllowedChannel(name, cat) {
  const comb = `${name || ''} ${cat || ''}`.trim();
  if (!name || movieAndJunkRegex.test(comb)) return false;
  return sportAllowRegex.test(comb);
}

function detectQuality(text) {
  const s = String(text || '');
  if (/\b(4k|uhd|2160p?)\b/i.test(s)) return { tag: '4K UHD', rank: 4 };
  if (/\b(fhd|1080p?|60fps)\b/i.test(s)) return { tag: 'FHD 1080p', rank: 3 };
  if (/\b(hd|720p?)\b/i.test(s)) return { tag: 'HD 720p', rank: 2 };
  return { tag: 'SD/AUTO', rank: 1 };
}

function buildHeaders(url, ua) {
  const headers = { 'User-Agent': ua || 'VLC/3.0.20 LibVLC/3.0.20' };
  try {
    const parsed = new URL(url);
    headers.Referer = `${parsed.origin}/`;
    headers.Origin = parsed.origin;
  } catch {}
  return headers;
}

async function fetchJsonSafe(url, ua, timeoutMs = 6000) {
  let timer = null;
  try {
    const ctrl = new AbortController();
    timer = setTimeout(() => { try { ctrl.abort(); } catch {} }, timeoutMs);
    const res = await fetch(url, { signal: ctrl.signal, headers: buildHeaders(url, ua) });
    if (timer) clearTimeout(timer);
    if (!res || !res.ok) return null;
    return await res.json();
  } catch {
    if (timer) clearTimeout(timer);
    return null;
  }
}

function parseExtraFile(fullPath, tag) {
  const rows = [];
  if (!fs.existsSync(fullPath)) return rows;
  const content = fs.readFileSync(fullPath, 'utf8');

  if (fullPath.toLowerCase().endsWith('.json')) {
    try {
      const data = JSON.parse(content);
      const walk = (node, catAcc = '') => {
        if (!node) return;
        if (Array.isArray(node)) return node.forEach((x) => walk(x, catAcc));
        if (typeof node === 'object') {
          const cat = String(node.category || node.category_name || node.group || catAcc || '');
          const url = String(node.url || node.stream_url || node.streamUrl || node.link || '').trim();
          const name = cleanTitle(node.name || node.title || node.channel || '');
          const icon = String(node.logo || node.tvg_logo || node.poster || node.stream_icon || '').trim();
          if (isValidUrl(url) && isAllowedChannel(name, cat)) {
            rows.push({ name, category: cat || tag, url, icon, src: tag });
          }
          for (const v of Object.values(node)) {
            if (v && typeof v === 'object') walk(v, cat);
          }
        }
      };
      walk(data);
    } catch {}
    return rows;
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
      if (isAllowedChannel(pName, pGroup)) {
        rows.push({ name: pName, category: pGroup || tag, url: line, icon: pIcon, src: tag });
      }
      pName = '';
      pIcon = '';
      pGroup = '';
    }
  }
  return rows;
}

(async () => {
  const collected = [];

  if (fs.existsSync(XTREAM_DIR)) {
    const files = fs.readdirSync(XTREAM_DIR).filter((f) => f.endsWith('.json')).sort();
    for (const f of files) {
      let cfg = null;
      try { cfg = JSON.parse(fs.readFileSync(path.join(XTREAM_DIR, f), 'utf8')); } catch {}
      const base = String(cfg?.base || '').replace(/\/$/, '');
      const u = encodeURIComponent(cfg?.username || '');
      const p = encodeURIComponent(cfg?.password || '');
      const tag = String(cfg?.sourceName || f.replace(/\.json$/i, '')).toUpperCase();
      if (!base || !u || !p) continue;

      const catList = await fetchJsonSafe(`${base}/player_api.php?username=${u}&password=${p}&action=get_live_categories`, cfg?.userAgent || '', 6000);
      const catMap = new Map();
      if (Array.isArray(catList)) {
        for (const c of catList) {
          if (c?.category_id) catMap.set(String(c.category_id), String(c.category_name || ''));
        }
      }

      const streams = await fetchJsonSafe(`${base}/player_api.php?username=${u}&password=${p}&action=get_live_streams`, cfg?.userAgent || '', 8000);
      if (!Array.isArray(streams) || streams.length === 0) continue;

      for (const ch of streams) {
        const sid = String(ch.stream_id ?? ch.id ?? '').trim();
        const name = cleanTitle(ch.name || ch.title || '');
        const catName = String(ch.category_name || catMap.get(String(ch.category_id || '')) || '');
        if (!sid || !isAllowedChannel(name, catName)) continue;

        collected.push({
          name,
          category: catName || tag,
          url: `${base}/live/${u}/${p}/${sid}.m3u8`,
          icon: ch.stream_icon || ch.cover || ch.logo || '',
          src: `${tag} [XTREAM]`
        });
      }
    }
  }

  for (const fname of ARQUIVOS_OUTRAS_FONTES) {
    const full = path.join(HOME, fname);
    const tag = fname.replace(/\.(m3u8?|json)$/i, '').toUpperCase();
    collected.push(...parseExtraFile(full, `${tag} [LISTA]`));
  }

  const grouped = new Map();
  for (const ch of collected) {
    const k = slug(ch.name);
    if (!k) continue;
    const q = detectQuality(`${ch.name} ${ch.category} ${ch.url}`);
    const streamObj = {
      name: `${ch.src} • ${q.tag}`,
      title: ch.name,
      url: ch.url,
      _rank: q.rank,
      behaviorHints: { proxyHeaders: { request: buildHeaders(ch.url) } }
    };

    if (!grouped.has(k)) {
      grouped.set(k, {
        name: ch.name,
        category: ch.category,
        pRank: getPriority(ch.name),
        poster: resolveOfficialLogo(ch.name, ch.icon),
        streams: [streamObj]
      });
    } else {
      const ex = grouped.get(k);
      if (!ex.streams.some((s) => s.url === ch.url) && ex.streams.length < 10) {
        ex.streams.push(streamObj);
      }
    }
  }

  for (const dir of [META_DIR, STREAM_DIR, CAT_DIR]) {
    fs.mkdirSync(dir, { recursive: true });
    for (const file of fs.readdirSync(dir)) {
      if (file.endsWith('.json')) fs.unlinkSync(path.join(dir, file));
    }
  }

  const ordered = Array.from(grouped.values()).sort((a, b) => {
    if (a.pRank !== b.pRank) return a.pRank - b.pRank;
    return a.name.localeCompare(b.name, 'pt', { numeric: true });
  });

  const metas = ordered.map((ch, idx) => {
    const id = `iracema_esportes_${idx + 1}_${slug(ch.name).slice(0, 32) || 'tv'}`;
    const sortedStreams = ch.streams.sort((a, b) => b._rank - a._rank);
    const bestQ = sortedStreams[0] ? detectQuality(sortedStreams[0].name).tag : 'SD/AUTO';
    const cleanStreams = sortedStreams.map(({ _rank, ...rest }) => rest);

    const meta = {
      id,
      type: 'tv',
      name: ch.name,
      poster: ch.poster,
      background: ch.poster,
      logo: ch.poster,
      posterShape: 'square',
      description: `${ch.category} • ${bestQ}`,
      genres: [ch.category || 'Esportes']
    };

    fs.writeFileSync(path.join(META_DIR, `${id}.json`), JSON.stringify({ meta }, null, 2));
    fs.writeFileSync(path.join(STREAM_DIR, `${id}.json`), JSON.stringify({ streams: cleanStreams }, null, 2));
    return meta;
  });

  const isFight = (m) => /\b(ufc|combate|pfl|bellator|mma|boxe|boxing|fight|fms|luta|wwe|kickboxing|muay|ksw|rizin|oktagon|bkfc|one|triller|fite)\b/i.test(`${m.name} ${m.description}`);
  const is4K = (m) => /\b(4k|uhd|fhd|1080|60fps)\b/i.test(`${m.name} ${m.description}`);
  const isBR = (m) => /\b(sportv|premiere|espn|band|bandsports|globo|sbt|record|caze|cazé|goat|getv|nosso futebol|sportynet|xsports|paramount|dazn|tnt|space|combate|fms|flatv|palmeiras|corinthians|santos|brasileirao|brasileirão|libertadores|sul-americana|copa)\b/i.test(`${m.name} ${m.description}`);

  fs.writeFileSync(path.join(CAT_DIR, 'iracema_esportes_tv.json'), JSON.stringify({ metas }, null, 2));
  fs.writeFileSync(path.join(CAT_DIR, 'iracema_esportes_tv_combate_ppv.json'), JSON.stringify({ metas: metas.filter(isFight) }, null, 2));
  fs.writeFileSync(path.join(CAT_DIR, 'iracema_esportes_tv_top_br.json'), JSON.stringify({ metas: metas.filter(isBR) }, null, 2));
  fs.writeFileSync(path.join(CAT_DIR, 'iracema_esportes_tv_ultra_4k.json'), JSON.stringify({ metas: metas.filter(is4K) }, null, 2));
  fs.writeFileSync(path.join(CAT_DIR, 'iracema_esportes_tv_td.json'), JSON.stringify({ metas }, null, 2));

  console.log(`Total de canais esportivos limpos: ${metas.length}`);
  console.log(`1º canal da grade: ${metas[0]?.name} -> ${metas[0]?.poster}`);
  console.log(`Top 6: ${metas.slice(0, 6).map((m) => m.name).join(' | ')}`);
})();
