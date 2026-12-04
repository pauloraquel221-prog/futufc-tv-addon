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
const META_DIR = path.join(ADDON_DIR, 'meta', 'tv');
const STREAM_DIR = path.join(ADDON_DIR, 'stream', 'tv');
const CAT_DIR = path.join(ADDON_DIR, 'catalog', 'tv');

// Cada catalogo recebe EXATAMENTE 1 fonte (provedor Xtream ou arquivo local)
const CATALOGOS_EXCLUSIVOS = [
  { file: 'iracema_esportes_tv.json', title: 'FUTUFC Canais', fonteChave: 'novomundo' },
  { file: 'iracema_esportes_tv_top_br.json', title: 'FUTUFC TV Top BR', fonteChave: 'oneplayfastpro' },
  { file: 'iracema_esportes_tv_combate_ppv.json', title: 'FUTUFC TV Combate & PPV', fonteChave: 'vaiagora' },
  { file: 'iracema_esportes_tv_ultra_4k.json', title: 'FUTUFC TV Ultra 4K', fonteChave: '4kplay' },
  { file: 'iracema_esportes_tv_td.json', title: 'FUTUFC TD', fonteChave: 'afg154' }
];

const adultRegex = /(porn|xxx|adult|sex|anal|bbc|spank|babes?|milf|hentai|erotic|erotico|erótico|nude|fetish|bdsm|swinger|playboy|brazzers|xvideos|redtube|youporn|cam4|chaturbate|stripchat|onlyfans|fansly|lesbian|gay|incest|shemale|trans|escort|putaria|sacanagem|sexo|pelada|safad)/i;
const movieOrVodRegex = /\b(cine\s*premiere|filmes?|movies?|series?|séries?|temporada\s*\d+|episodios?|episódios?|s\d{1,2}\s*e\d{1,2}|novelas?|animes?|desenhos?|cartoons?|kids?|infantil|documentarios?|documentários?|dublado|legendado|lancamentos?|lançamentos?|cinema|bluray|bdrip|brrip|web-?dl|webrip|camrip|hdcam|dvdrip)\b/i;
const sportRegex = /(sport|esporte|desport|ufc|fight.?night|fight.?pass|ppv|pay.?per.?view|combate|bellator|pfl|one.?championship|glory|mma|fight|boxe?|boxing|kickboxing|muay.?thai|jiu.?jitsu|bjj|wwe|aew|luta|fut|soccer|football|laliga|match|nfl|nba|mlb|nhl|f1|formula.?1|motogp|nascar|indy|wrc|basquete|volei|vôlei|tenis|tênis|golfe|golf|rugby|cricket|olympic|olimp|espn|fox.?sport|sky.?sport|sportynet|bt.?sport|supersport|directv.?sport|win.?sport|gol.?tv|tyc|tsn|rds|setanta|eleven|movistar|sportv|bandsports?|band.?sport|xsport|getv|ge\s*tv|caze|cazé|goat|nsports|onefootball|nosso.?futebol|premiere|paramount|dazn|tnt|bein|euro|rmc.?sport|sport.?tv|brasileirao|brasileirão|libertadores|champions|sul.?americana|copa|mundial|carioca|paulista|gaucho|gaúcho|mineiro|nordeste|arena|campeao|campeão|torneio|liga|tv|canal|globo|record|sbt|band)/i;
const NEUTRAL_TV_ICON = 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/57/Television_icon.svg/512px-Television_icon.svg.png';

function norm(s) {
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

async function isAlive(url, timeoutMs = 3500) {
  let timer = null;
  try {
    const ctrl = new AbortController();
    timer = setTimeout(() => { try { ctrl.abort(); } catch {} }, timeoutMs);
    const headers = buildHeaders('VLC/3.0.20 LibVLC/3.0.20', url);
    headers.Range = 'bytes=0-1024';
    let res = await fetch(url, { method: 'GET', redirect: 'follow', signal: ctrl.signal, headers });
    if (res && (res.status === 416 || res.status === 405)) {
      res = await fetch(url, { method: 'GET', redirect: 'follow', signal: ctrl.signal, headers: buildHeaders('VLC/3.0.20 LibVLC/3.0.20', url) });
    }
    if (timer) clearTimeout(timer);
    if (!res) return false;
    if (res.status === 200 || res.status === 206) {
      try { await res.arrayBuffer(); } catch {}
      return true;
    }
    return false;
  } catch {
    if (timer) clearTimeout(timer);
    return false;
  }
}

async function runPool(items, concurrency = 24, fn) {
  const out = new Array(items.length);
  let cursor = 0;
  async function worker() {
    while (true) {
      const idx = cursor++;
      if (idx >= items.length) break;
      out[idx] = await fn(items[idx], idx);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => worker()));
  return out;
}

async function loadItemsForSource(chave) {
  const keyNorm = chave.toLowerCase();
  const items = [];

  if (fs.existsSync(XTREAM_DIR)) {
    const files = fs.readdirSync(XTREAM_DIR).filter((f) => f.endsWith('.json')).sort();
    for (const file of files) {
      const matchFile = file.toLowerCase().includes(keyNorm);
      let cfg = null;
      try { cfg = JSON.parse(fs.readFileSync(path.join(XTREAM_DIR, file), 'utf8')); } catch {}
      const srcName = String(cfg?.sourceName || file).toLowerCase();
      const baseHost = String(cfg?.base || '').toLowerCase();
      if (!matchFile && !srcName.includes(keyNorm) && !baseHost.includes(keyNorm)) continue;

      const base = String(cfg?.base || '').replace(/\/$/, '');
      const u = encodeURIComponent(cfg?.username || '');
      const p = encodeURIComponent(cfg?.password || '');
      if (!base || !u || !p) continue;

      const streams = await fetchJsonSafe(`${base}/player_api.php?username=${u}&password=${p}&action=get_live_streams`, cfg?.userAgent || '', 5000);
      if (!Array.isArray(streams)) continue;
      for (const ch of streams) {
        const sid = String(ch.stream_id ?? ch.id ?? '').trim();
        const name = cleanTitle(ch.name || ch.title || '');
        const cat = String(ch.category_name || '');
        if (!sid || !isAllowed(name, cat)) continue;
        items.push({
          name,
          category: cat || chave,
          url: `${base}/live/${u}/${p}/${sid}.m3u8`,
          icon: ch.stream_icon || ch.cover || ch.logo || '',
          src: chave.toUpperCase()
        });
      }
    }
  }

  if (items.length === 0 && fs.existsSync(XTREAM_ESPORTES_PATH)) {
    try {
      const list = JSON.parse(fs.readFileSync(XTREAM_ESPORTES_PATH, 'utf8'));
      for (const ch of (Array.isArray(list) ? list : [])) {
        const metaStr = `${ch.sourceId || ''} ${ch.providerFile || ''} ${ch.streamUrl || ''} ${ch.url || ''}`.toLowerCase();
        if (!metaStr.includes(keyNorm)) continue;
        const name = cleanTitle(ch.name || ch.title || '');
        const cat = String(ch.category || ch.category_name || '');
        const url = String(ch.streamUrl || ch.url || '').trim();
        if (isAllowed(name, cat) && isValidUrl(url)) {
          items.push({ name, category: cat || chave, url, icon: ch.stream_icon || ch.logo || '', src: chave.toUpperCase() });
        }
      }
    } catch {}
  }

  return items;
}

(async () => {
  fs.mkdirSync(META_DIR, { recursive: true });
  fs.mkdirSync(STREAM_DIR, { recursive: true });
  fs.mkdirSync(CAT_DIR, { recursive: true });

  const allMetasMap = new Map();

  for (const cfgCat of CATALOGOS_EXCLUSIVOS) {
    console.log(`\nMontando [${cfgCat.title}] exclusivamente com fonte "${cfgCat.fonteChave}"...`);
    const raw = await loadItemsForSource(cfgCat.fonteChave);
    const dedup = [];
    const seenU = new Set();
    for (const r of raw) {
      if (!seenU.has(r.url)) {
        seenU.add(r.url);
        dedup.push(r);
      }
    }

    const flags = await runPool(dedup, 24, (it) => isAlive(it.url, 3500));
    const alive = dedup.filter((_, i) => flags[i]);
    console.log(` - ${cfgCat.title}: ${alive.length} vivos de ${dedup.length} encontrados na fonte`);

    const catSlug = norm(cfgCat.fonteChave);
    const metas = alive.map((ch, idx) => {
      const id = `futufc_${catSlug}_${idx + 1}_${norm(ch.name).slice(0, 28) || 'tv'}`;
      const poster = sanitizePoster(ch.icon);
      const meta = {
        id,
        type: 'tv',
        name: ch.name,
        poster,
        background: poster,
        logo: poster,
        posterShape: 'square',
        description: `${cfgCat.title} • ${ch.category}`,
        genres: [cfgCat.title, ch.category]
      };
      allMetasMap.set(id, { meta, streams: [{ name: `${ch.src} [AO VIVO]`, title: ch.name, url: ch.url }] });
      return meta;
    });

    fs.writeFileSync(path.join(CAT_DIR, cfgCat.file), JSON.stringify({ metas }, null, 2));
  }

  for (const [id, payload] of allMetasMap.entries()) {
    fs.writeFileSync(path.join(META_DIR, `${id}.json`), JSON.stringify({ meta: payload.meta }, null, 2));
    fs.writeFileSync(path.join(STREAM_DIR, `${id}.json`), JSON.stringify({ streams: payload.streams }, null, 2));
  }

  console.log('\nConcluido! Cada catalogo agora corresponde a uma fonte isolada.');
})();
