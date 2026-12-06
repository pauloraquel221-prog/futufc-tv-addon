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
const RELATORIO_DIR = path.join(IRACEMA_DIR, 'relatorios-faltantes');
const FALTANTES_FILE = path.join(RELATORIO_DIR, 'faltantes_para_outras_fontes.txt');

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

// Bloqueio duro de musicas, cantores, shows, baladas, dance, novelas, series, filmes e adulto
const hardBlockRegex = /(dance\s*tv|simone\s*e\s*simaria|tim\s*music|monobloco|musicas?|músicas?|catolicas?|católicas?|gospel|sertanejo|funk|pagode|samba|rock|pop|forro|forró|axe|axé|mpb|eletronica|eletrônica|dj\b|radio|rádio|show\s*ao\s*vivo|festival|clipes?|karaoke|bake\s*off|cacadores?\s*de\s*dinossauros?|caçadores?\s*de\s*dinossauros?|de\s*volta\s*para\s*o\s*futuro|dra\.?\s*emma|hot\s*wheels|jurassic\s*world|operacao\s*fronteira|operação\s*fronteira|novelas?|series?|séries?|temporada\s*\d+|episodios?|episódios?|s\d{1,2}\s*e\d{1,2}|animes?|desenhos?|cartoons?|kids?|infantil|documentarios?|documentários?|reality|filmes?|movies?|cinema|dublado|legendado|lancamentos?|lançamentos?|porn|xxx|adult|sex|hentai|erotic|putaria|sacanagem|sexo)/i;

// Termos de esportes, lutas, MMA, futebol e canais esportivos (incluindo numerados)
const sportAllowRegex = /(combate|ufc|fms|fight\s*music\s*show|pfl|bellator|mma|boxe?|boxing|fight|luta|wwe|aew|kickboxing|muay\s*thai|jiu\s*jitsu|bjj|grappling|one\s*(championship|fc|live)?|glory|ksw|rizin|oktagon|bkfc|triller|fite|cage\s*warriors|lfa|invicta|ares|jungle\s*fight|sft|shooto|paramount\s*\+?|paramount\s*plus|premiere|sportv|sport\s*tv|sportynet|nosso\s*futebol|xsports?|band\s*sport|bandsports?|espn|caze|cazé|getv|goat|dazn|tnt|space|hbo\s*max|disney\s*\+?|prime\s*video|globoplay|jogos?\s*(do\s*dia|de\s*hoje|ao\s*vivo)|futebol|soccer|football|laliga|premier\s*league|pltv|bundesliga|serie\s*a|ligue\s*1|champions|libertadores|sul.?americana|brasileirao|brasileirão|copa|carioca|paulista|gaucho|gaúcho|mineiro|nordeste|mls|nfl|nba|mlb|nhl|f1|formula\s*1|motogp|nascar|tenis|tênis|volei|vôlei|basquete|bein\s*sport|eurosport|sky\s*sport|canal\s*\+|arena\s*sport|sport\s*klub|polsat\s*sport|viaplay|setanta|movistar|dsports|directv\s*sport|tyc|win\s*sport|tsn|sportsnet|tudn|fox\s*sport|fs\d|globo|record|sbt|band|flatv|palmeiras|corinthians|santos\s*tv)/i;

// Prioridade no topo da grade (os mais famosos primeiro)
const PRIORITY_RULES = [
  { rank: 1, re: /\bcombate\b/i },
  { rank: 2, re: /\b(ufc|fight\s*pass|ufctv)\b/i },
  { rank: 3, re: /\b(fms|fight\s*music\s*show|pfl|bellator|mma|boxe|boxing|one\s*championship|ksw|rizin|oktagon|bkfc)\b/i },
  { rank: 4, re: /(jogos?\s*(do\s*dia|de\s*hoje|ao\s*vivo)|\[\d{1,2}:\d{2}\])/i },
  { rank: 5, re: /\bsportynet\b/i },
  { rank: 6, re: /\bxsports?\b/i },
  { rank: 7, re: /\bsportv\b/i },
  { rank: 8, re: /\bsport\s*tv\b/i },
  { rank: 9, re: /\bpremiere\b/i },
  { rank: 10, re: /\bespn\b/i },
  { rank: 11, re: /\bparamount\b/i },
  { rank: 12, re: /\b(caze|cazé|getv|goat)\b/i },
  { rank: 13, re: /\b(bandsports?|band)\b/i },
  { rank: 14, re: /\b(dazn|tnt|space|disney|hbo\s*max|prime\s*video)\b/i },
  { rank: 15, re: /\b(bein|eurosport|sky\s*sport|canal\+|arena\s*sport|polsat|viaplay|setanta|movistar|dsports|tyc|win\s*sport|tsn|sportsnet)\b/i }
];

const LISTA_ALVO_COMPLETA = [
  'Combate', 'UFC', 'UFC Fight Pass', 'UFCTV', 'Fight Music Show', 'FMS', 'PFL', 'Bellator',
  'Jogos do Dia', 'SportyNet', 'Nosso Futebol', 'Xsports', 'SporTV', 'SporTV 2', 'SporTV 3', 'SporTV 4K',
  'Sport TV1', 'Sport TV2', 'Sport TV3', 'Sport TV4', 'Sport TV5', 'Sport TV6', 'Sport TV7', 'Sport TV+', 'Sport TV NBA',
  'Premiere', 'Premiere 2', 'Premiere 3', 'Premiere 4', 'Premiere 5', 'Premiere 6', 'Premiere 7', 'Premiere 8', 'Premiere Clubes',
  'ESPN', 'ESPN 2', 'ESPN 3', 'ESPN 4', 'ESPN 5', 'ESPN 6',
  'Paramount+', 'Paramount+ 1', 'Paramount+ 2', 'Paramount+ 3', 'Paramount+ 4', 'Paramount+ 5', 'Paramount+ 6', 'Paramount+ 7', 'Paramount+ 8',
  'CazeTV', 'GeTV', 'Goat', 'BandSports', 'Band', 'TNT', 'Space', 'TNT Sports', 'DAZN', 'Disney+', 'HBO Max', 'Prime Video', 'Globoplay',
  'N Sports', 'Canal Off', 'Woohoo', 'Fish TV', 'Canal do Boi', 'AgroMais', 'Canal Rural',
  'FlaTV', 'TV Palmeiras', 'Corinthians TV', 'Santos TV', 'OneFootball', 'FIFA+', 'NBA League Pass', 'NFL Game Pass', 'F1 TV',
  'Globo', 'Record', 'SBT', 'ONE Live', 'KSW', 'RIZIN', 'TrillerTV', 'FITE',
  'LaLiga TV', 'Premier League TV', 'PLTV',
  'beIN Sports 1', 'beIN Sports 2', 'beIN Sports 3', 'beIN Sports Max', 'beIN Sports Xtra', 'beIN Sports English', 'beIN Sports French', 'beIN Sports USA',
  'Eurosport 1', 'Eurosport 2', 'Eurosport 4K', 'Setanta Sports 1', 'Setanta Sports 2', 'Setanta Sports+',
  'Canal+ Sport', 'Canal+ Foot', 'Canal+ Sport 360', 'Canal+ Live',
  'CBS Sports Network', 'ESPNU', 'ESPNews', 'ESPN Deportes', 'ESPN+',
  'FS1', 'FS2', 'Fox Deportes', 'NBC Sports', 'USA Network', 'Peacock', 'TBS', 'truTV', 'Apple TV MLS',
  'TUDN', 'Univision', 'UniMas', 'Fanatiz', 'GolTV', 'Willow TV', 'NBA TV', 'NFL Network', 'NFL RedZone', 'MLB Network', 'NHL Network', 'Golf Channel', 'Tennis Channel',
  'TSN 1', 'TSN 2', 'TSN 3', 'TSN 4', 'TSN 5', 'RDS', 'RDS 2', 'Sportsnet', 'Sportsnet One', 'Sportsnet 360', 'TVA Sports', 'OneSoccer',
  'Fox Sports Mexico', 'Fox Sports 2 Mexico', 'Fox Sports 3 Mexico', 'Claro Sports', 'Sky Sports Mexico', 'Afizzionados', 'TVC Deportes', 'Hi Sports', 'Azteca 7',
  'DSports', 'DSports 2', 'DSports+', 'DSports Fight', 'TyC Sports', 'Fox Sports Argentina', 'DeporTV', 'Zapping Sports',
  'Win Sports', 'Win Sports+', 'Liga 1 Max', 'GolPeru', 'Movistar Deportes', 'El Canal del Futbol', 'Tigo Sports', 'Flow Sports', 'Rush Sports', 'SportsMax',
  'Sky Sports Main Event', 'Sky Sports Premier League', 'Sky Sports Football', 'Sky Sports Action', 'Sky Sports Arena', 'Sky Sports F1', 'Sky Sports Cricket', 'Sky Sports Golf', 'Sky Sports Tennis', 'Sky Sports Mix', 'Sky Sports News',
  'TNT Sports 1', 'TNT Sports 2', 'TNT Sports 3', 'TNT Sports 4', 'TNT Sports Ultimate', 'Premier Sports 1', 'Premier Sports 2', 'Viaplay', 'Racing TV',
  'DAZN 1', 'DAZN 2', 'DAZN 3', 'DAZN 4', 'DAZN 5', 'DAZN 6', 'BTV', 'Sporting TV', 'Porto Canal', 'A Bola TV',
  'Movistar LaLiga', 'Liga de Campeones', 'Movistar Deportes', 'Vamos', 'DAZN LaLiga', 'DAZN F1', 'DAZN MotoGP', 'Gol Play', 'Esport3', 'Real Madrid TV', 'Barca One',
  'RMC Sport 1', 'RMC Sport 2', 'L Equipe', 'Zona DAZN', 'Sky Sport Uno', 'Sky Sport Calcio', 'Sky Sport Arena', 'Sky Sport Max', 'Sky Sport F1', 'Sky Sport MotoGP', 'Sky Sport Tennis', 'Sky Sport NBA', 'Sky Sport 24', 'Sportitalia', 'SuperTennis',
  'Sky Sport Bundesliga', 'MagentaSport', 'RTL+', 'Sport1', 'Sport1+', 'Sportdigital Fussball', 'Dyn', 'Sky Sport Austria', 'ServusTV', 'Blue Sport',
  'Ziggo Sport', 'ESPN Nederland', 'Eleven Sports 1', 'Eleven Sports 2', 'Eleven Sports 3', 'Play Sports', 'VOOsport', 'Pickx+ Sports',
  'V Sport 1', 'V Sport Football', 'V Sport Premier League', 'V Sport Ultra HD', 'TV 2 Sport', 'TV4 Play', 'MTV Katsomo', 'Telia Play', 'Ruutu+',
  'Polsat Sport 1', 'Polsat Sport 2', 'Polsat Sport 3', 'Polsat Sport Fight', 'Polsat Sport Premium', 'TVP Sport',
  'Arena Sport 1', 'Arena Sport 2', 'Arena Sport 3', 'Arena Sport 4', 'Arena Sport 5', 'Sport Klub 1', 'Sport Klub 2', 'Sport Klub 3',
  'Digi Sport 1', 'Digi Sport 2', 'Digi Sport 3', 'Digi Sport 4', 'Prima Sport 1', 'Prima Sport 2', 'Orange Sport', 'Pro Arena',
  'Cosmote Sport 1', 'Cosmote Sport 2', 'Nova Sports 1', 'Nova Sports Prime', 'Cytavision Sports', 'O2 TV Sport',
  'Arena4', 'Match4', 'S Sport', 'S Sport 2', 'S Sport+', 'Exxen', 'Tivibu Spor', 'Smart Spor', 'Go3 Sport', 'MEGOGO',
  'Match TV', 'Match Fighter', 'Match Premier', 'UDAR', 'Okko Sport', 'STARZPLAY', 'UFC Arabia'
];

const LOGO_MAP = [
  { re: /\bufc\s*24\b/i, file: 'logo_ufc24.svg' },
  { re: /\b(ufc|fight\s*pass|ufctv)\b/i, file: 'logo_ufc.svg' },
  { re: /\bpfl\b/i, file: 'logo_pfl.svg' },
  { re: /\bbellator\b/i, file: 'logo_bellator.svg' },
  { re: /\bcombate\b/i, file: 'logo_combate.svg' },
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

function isSportItem(name, cat) {
  const comb = `${name || ''} ${cat || ''}`.trim();
  if (!name || hardBlockRegex.test(comb)) return false;
  return sportAllowRegex.test(comb);
}

function getPriorityRank(name, cat) {
  const comb = `${name || ''} ${cat || ''}`;
  for (const rule of PRIORITY_RULES) {
    if (rule.re.test(comb)) return rule.rank;
  }
  return 99;
}

function resolveLogo(name, icon) {
  const u = String(icon || '').trim();
  const isFlag = /(flag|bandeira|television_icon|\b(us|uk|gb|de|fr|es|it|pt|br|ar|ca|mx|cl)\.(png|jpg|jpeg|webp|svg))/i.test(u);
  if (isValidUrl(u) && !isFlag && !hardBlockRegex.test(u)) return u;
  for (const item of LOGO_MAP) {
    if (item.re.test(name) && fs.existsSync(path.join(LOGOS_DIR, item.file))) {
      return `./assets/logos/${item.file}`;
    }
  }
  return fs.existsSync(path.join(LOGOS_DIR, 'logo_esportes.svg')) ? './assets/logos/logo_esportes.svg' : './assets/logos/logo_tv.svg';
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
          if (isValidUrl(url) && isSportItem(name, cat)) {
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
      if (isSportItem(pName, pGroup)) {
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
  console.log('==============================================================');
  console.log('MONTANDO GRADE ESPORTIVA COM FAMOSOS NO TOPO + NUMERADOS');
  console.log('==============================================================');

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
        if (!sid || !isSportItem(name, catName)) continue;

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

  // Preserva cada canal numerado como item proprio (Paramount+ 1, 2, 3, 5, 6, 7, 8...)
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
        pRank: getPriorityRank(ch.name, ch.category),
        poster: resolveLogo(ch.name, ch.icon),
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

  // Ordena pelos mais famosos primeiro e depois em ordem numerica/alfabetica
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

  const allSlugs = ordered.map((x) => slug(x.name));
  const encontrados = [];
  const faltantes = [];

  for (const alvo of LISTA_ALVO_COMPLETA) {
    const s = slug(alvo);
    const achou = allSlugs.some((k) => k === s || k.includes(s));
    if (achou) encontrados.push(alvo);
    else faltantes.push(alvo);
  }

  fs.mkdirSync(RELATORIO_DIR, { recursive: true });
  fs.writeFileSync(FALTANTES_FILE, faltantes.join('\n') + '\n');

  console.log(`\nTotal de canais esportivos montados: ${metas.length}`);
  console.log(`Primeiros canais da grade: ${metas.slice(0, 8).map((m) => m.name).join(' | ')}`);
  console.log(`Itens da lista alvo encontrados: ${encontrados.length} | Faltantes: ${faltantes.length}`);
})();
