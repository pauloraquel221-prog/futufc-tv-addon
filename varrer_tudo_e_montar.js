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
const REPORT_DIR = path.join(IRACEMA_DIR, 'relatorios-faltantes');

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

const TODOS_CANAIS_ALVO = [
  // Lutas, UFC, Combate, PFL, Bellator, MMA, Boxe e Wrestling
  'UFC 24H', 'UFC Fight Pass', 'Combate', 'PFL', 'PFL MMA', 'Bellator', 'Bellator MMA',
  'MMA', 'Boxe', 'Boxing', 'Kickboxing', 'Muay Thai', 'Jiu Jitsu', 'BJJ',
  'Jungle Fight', 'SFT', 'WWE Network', 'WWE', 'AEW',
  'ONE Championship', 'KSW', 'Glory', 'Fight Network',

  // Brasil - Lineares, PPV, Aberta/Digital e Streaming
  'SporTV', 'SporTV 1', 'SporTV 2', 'SporTV 3', 'SporTV 4',
  'ESPN', 'ESPN 2', 'ESPN 3', 'ESPN 4', 'ESPN 5', 'ESPN 6', 'ESPN Extra',
  'BandSports', 'SportyNet', 'Nosso Futebol', 'SportyNet+', 'N Sports', 'NSports',
  'Canal Off', 'Woohoo', 'Fish TV', 'TNT', 'Space', 'TNT Sports', 'Golf Channel',
  'Premiere', 'Premiere Clubes',
  'Disney+', 'Star+', 'Max', 'Paramount+', 'Amazon Prime Video', 'Prime Video',
  'Globoplay', 'TV Globo', 'Record', 'SBT', 'Band', 'TV Brasil', 'Xsports',
  'CazéTV', 'Cazé TV', 'Canal GOAT', 'GOAT', 'Ge TV', 'GE TV',
  'Canal Rural', 'AgroMais', 'TV Turfe', 'SKY', 'SKY+', 'Claro tv+', 'Vivo Play', 'Pluto TV',

  // Canais Pagos Oficiais de Ligas, Modalidades e Clubes
  'LaLiga TV', 'LaLiga+', 'Premier League TV', 'MLS Season Pass', 'UEFA.tv', 'FIFA+',
  'Real Madrid TV', 'Barça One', 'MUTV', 'LFCTV', 'Chelsea TV', 'Arsenal TV',
  'Milan TV', 'Inter TV', 'Juventus TV', 'Benfica TV', 'BTV',
  'NBA League Pass', 'NBA TV', 'NFL Game Pass', 'NFL Network',
  'MLB.TV', 'MLB Network', 'NHL.TV', 'NHL Network',
  'F1 TV Pro', 'MotoGP VideoPass', 'WRC+',
  'Tennis TV', 'WTA TV', 'PGA Tour Live', 'Eurosport Player', 'discovery+',

  // Américas - EUA
  'ESPN2', 'ESPNU', 'ESPNews', 'ESPN Deportes', 'ESPN+',
  'SEC Network', 'ACC Network', 'Longhorn Network',
  'Fox Sports 1', 'FS1', 'Fox Sports 2', 'FS2', 'Fox Deportes', 'Big Ten Network',
  'NBC Sports', 'Peacock', 'USA Network', 'CBS Sports Network', 'CBS',
  'TBS', 'truTV', 'TUDN', 'Univision Deportes', 'ViX', 'ViX+',
  'Telemundo', 'Universo', 'Tennis Channel',
  'beIN Sports USA', 'beIN Sports en Español', 'Willow TV',
  'Marquee Sports Network', 'YES Network', 'NESN', 'MSG Network',
  'Altitude Sports', 'Spectrum SportsNet', 'Apple TV', 'ABC', 'Fox', 'NBC',

  // Américas - Canadá
  'TSN', 'TSN 1', 'TSN 2', 'TSN 3', 'TSN 4', 'TSN 5',
  'Sportsnet', 'Sportsnet One', 'Sportsnet 360', 'Sportsnet World', 'Sportsnet+',
  'TVA Sports', 'TVA Sports 1', 'TVA Sports 2',
  'RDS', 'RDS 1', 'RDS 2', 'DAZN Canadá', 'FuboTV', 'OneSoccer',

  // Américas - México, América Central, América do Sul e Caribe
  'Fox Sports México', 'ESPN México', 'Sky Sports México', 'TNT Sports México',
  'Claro Sports', 'Caliente TV', 'TVC Deportes', 'AYM Sports', 'Tigo Sports',
  'TyC Sports', 'ESPN Sur', 'ESPN Argentina', 'ESPN Chile', 'ESPN Colombia',
  'Fox Sports Argentina', 'TNT Sports Argentina', 'TNT Sports Chile',
  'DSports', 'DirecTV Sports', 'DSports 2', 'DSports+', 'DSports Fight',
  'Win Sports', 'Win Sports+', 'GolTV', 'VTV', 'VTV+',
  'Liga 1 Max', 'El Canal del Fútbol', 'Meridiano TV', 'SimpleTV Sports',
  'Flow Sports', 'Rush Sports', 'ESPN Caribbean', 'Canal 5', 'TV Azteca', 'Azteca 7',
  'Cinemax', 'Telefe', 'Chilevisión', 'Caracol', 'RCN',

  // Europa - Reino Unido e Irlanda
  'Sky Sports', 'Sky Sports Main Event', 'Sky Sports Premier League',
  'Sky Sports Football', 'Sky Sports+', 'Sky Sports F1', 'Sky Sports Cricket',
  'Sky Sports Golf', 'Sky Sports Tennis', 'Sky Sports NFL', 'Sky Sports Action',
  'Sky Sports Arena', 'Sky Sports News', 'Sky Sports Mix', 'Sky Sports Racing',
  'Sky Sports Box Office',
  'TNT Sports 1', 'TNT Sports 2', 'TNT Sports 3', 'TNT Sports 4',
  'TNT Sports Ultimate', 'TNT Sports Box Office',
  'Premier Sports', 'Premier Sports 1', 'Premier Sports 2',
  'Viaplay UK', 'Racing TV', 'Amazon Prime Video UK', 'BBC', 'ITV', 'Channel 4',

  // Europa - Portugal
  'Sport TV', 'Sport TV+', 'Sport TV NBA',
  'DAZN Portugal', 'Eleven Sports', 'Sporting TV', 'Porto Canal', 'A Bola TV',
  'RTP', 'SIC', 'TVI',

  // Europa - Espanha e Andorra
  'Movistar Plus+', 'Liga de Campeones', 'DAZN España', 'DAZN LaLiga',
  'DAZN F1', 'DAZN MotoGP', 'Eurosport', 'Eurosport 1', 'Eurosport 2',
  'Esport3', 'GOL Play', 'RTVE', 'Teledeporte', 'Mediaset', 'HBO Max',

  // Europa - França e Mônaco
  'Canal+', 'Canal+ Sport', 'Canal+ Foot', 'Canal+ Sport 360',
  'beIN Sports França', 'RMC Sport', 'RMC Sport 1', 'RMC Sport 2',
  'DAZN França', 'Eurosport França', 'Infosport+', 'Equidia', 'Automoto La Chaîne',
  'L\'Équipe', 'TF1', 'M6', 'France Télévisions',

  // Europa - Itália, San Marino e Vaticano
  'Sky Sport Itália', 'Sky Sport Uno', 'Sky Sport Calcio', 'Sky Sport Arena',
  'Sky Sport Max', 'Sky Sport F1', 'Sky Sport MotoGP', 'Sky Sport Tennis',
  'Sky Sport NBA', 'Sky Sport Golf', 'DAZN Italia', 'SuperTennis',
  'RAI', 'RAI Sport', 'Canale 5', 'Italia 1',

  // Europa - Alemanha, Áustria, Suíça, Liechtenstein e Luxemburgo
  'Sky Sport Alemanha', 'Sky Sport Áustria', 'DAZN', 'DAZN 1', 'DAZN 2',
  'Sport1', 'Sport1+', 'Sportdigital Fussball', 'MagentaSport', 'Dyn',
  'Motorvision+', 'Blue Sport', 'Sky Sport Switzerland', 'MySports',
  'RTL', 'ARD', 'ZDF', 'Sat.1', 'ProSieben', 'ServusTV', 'SRF', 'RTS', 'RSI', 'RTL Club',

  // Europa - Países Baixos e Bélgica
  'Ziggo Sport', 'ESPN Nederland', 'Viaplay', 'DAZN Bélgica',
  'Play Sports', 'VOOsport World', 'VOOsport', 'NOS', 'RTBF', 'VRT',

  // Europa - Países Nórdicos
  'TV2 Sport', 'C More', 'TV4 Sport', 'Síminn Sport', 'SVT', 'NRK', 'DR', 'Yle',

  // Europa - Leste Europeu, Bálcãs e Eurásia
  'Canal+ Sport Polônia', 'Polsat Sport', 'Eleven Sports', 'Motowizja', 'TVP Sport',
  'beIN Sports Turkey', 'S Sport', 'S Sport 2', 'S Sport Plus',
  'Tivibu Spor', 'Spor Smart', 'Exxen', 'TV8', 'TRT Spor',
  'Cosmote Sport', 'Nova Sports', 'Cytavision Sports', 'Cablenet Sports', 'Alfa Sports',
  'Digi Sport', 'Prima Sport', 'Orange Sport', 'Pro Arena', 'Voyo',
  'Max Sport', 'Diema Sport', 'Nova Sport Bulgária',
  'Arena Sport', 'Arena Premium', 'Arena Fight', 'Arena Esport',
  'Sport Klub', 'SK Fight', 'SK Golf',
  'Setanta Sports', 'Go3 Sport', 'Megogo', 'Nova Sport', 'O2 TV Sport',
  'O2 TV Fotbal', 'Canal+ Sport CZ/SK', 'Arena4', 'Match4', 'Net4+',
  'Spíler1 TV', 'Spíler2 TV', 'Tring Sport', 'SuperSport Albânia',
  'TSN', 'GO Sports', 'Match TV', 'Match! Premier', 'Match! Futbol',
  'Match! Fighter', 'Match! Arena', 'Match! Igra', 'KHL TV', 'Okko Sport', 'Belarus 5',

  // Oriente Médio e África
  'beIN Sports', 'beIN Sports 4K', 'beIN Sports NBA',
  'SSC', 'Abu Dhabi Sports', 'Dubai Sports', 'Alkass Sports',
  'STARZPLAY', 'OnTime Sports', 'Sharjah Sports', 'Kuwait Sports', 'Oman Sports',
  'Sport 1', 'Sport 2', 'Sport 3', 'Sport 4', 'Sport 5', '5PLUS', '5LIVE', '5GOLD', '5STARS',
  'SuperSport', 'Canal+ Sport Afrique', 'StarTimes Sports', 'Azam Sports', 'SABC Sport',

  // Ásia e Oceania
  'DAZN Japan', 'U-NEXT', 'WOWOW', 'J Sports', 'Sky A', 'Gaora Sports',
  'Nippon TV G+', 'Fuji TV ONE', 'Fuji TV TWO', 'Abema', 'Rakuten TV',
  'SPOTV', 'SPOTV2', 'SPOTV Prime', 'SPOTV NOW', 'tvN SPORTS', 'TVING',
  'Coupang Play', 'KBS N Sports', 'MBC Sports+', 'SBS Sports', 'SBS Golf', 'JTBC Golf&Sports',
  'Migu Video', 'Tencent Sports', 'iQIYI Sports', 'CCTV-5', 'CCTV-5+',
  'Guangdong Sports', 'Now Sports', 'TDM Desporto',
  'Star Sports', 'Disney+ Hotstar', 'Sony Sports Network', 'SonyLIV',
  'Sports18', 'JioCinema', 'Eurosport India', 'DD Sports', 'FanCode',
  'beIN Sports Asia', 'Astro SuperSport', 'Astro Arena', 'TrueVisions',
  'Vidio', 'Champions TV', 'Mola TV', 'K+', 'FPT Play',
  'StarHub', 'Singtel', 'One Sports+', 'Premier Football',
  'KinoPoisk', 'Qazsport', 'Silk Sport', 'CBC Sport', 'Idman TV', 'Futbol TV', 'Sport UZ',
  'Fox Sports Austrália', 'Kayo Sports', 'Main Event', 'Optus Sport',
  'Stan Sport', 'Paramount+ Austrália', 'beIN Sports Austrália', 'ESPN Austrália', 'Racing.com',
  'Sky Sport Nova Zelândia', 'Sky Arena', 'Sky Sport Now',
  'ESPN Nova Zelândia', 'Digicel TV', 'Sky Pacific', 'TVNZ DUKE', 'TVNZ+'
];

const NUMERADOS_PREFIXOS = [
  'Paramount+', 'Paramount', 'Premiere', 'SporTV', 'ESPN', 'Combate',
  'SportyNet', 'CazéTV', 'Cazé TV', 'Canal GOAT', 'GOAT', 'DAZN',
  'TNT Sports', 'Sky Sports', 'Sport TV', 'Eurosport', 'RMC Sport',
  'beIN Sports', 'Arena Sport', 'Sport Klub', 'Digi Sport', 'Prima Sport',
  'SPOTV', 'Sony TEN', 'TSN', 'Fox Sports', 'SuperSport', 'Max Sport', 'Diema Sport'
];

for (const prefix of NUMERADOS_PREFIXOS) {
  for (let n = 1; n <= 1000; n += 1) {
    TODOS_CANAIS_ALVO.push(`${prefix} ${n}`);
  }
}

const adultRegex = /(porn|xxx|adult|sex|anal|bbc|spank|babes?|milf|hentai|erotic|erotico|erótico|nude|fetish|bdsm|swinger|playboy|brazzers|xvideos|redtube|youporn|cam4|chaturbate|stripchat|onlyfans|fansly|lesbian|gay|incest|shemale|trans|escort|putaria|sacanagem|sexo|pelada|safad)/i;
const movieOrVodRegex = /\b(cine\s*premiere|filmes?|movies?|series?|séries?|temporada\s*\d+|episodios?|episódios?|s\d{1,2}\s*e\d{1,2}|novelas?|animes?|desenhos?|cartoons?|kids?|infantil|documentarios?|documentários?|dublado|legendado|lancamentos?|lançamentos?|cinema|bluray|bdrip|brrip|web-?dl|webrip|camrip|hdcam|dvdrip)\b|[(（]\s*(19|20)\d{2}\s*[)）]|\s-\s*(19|20)\d{2}(\s*\([ld]\))?|\s\([ld]\)$/i;
const sportRegex = /(sport|esporte|desport|ufc|fight.?night|fight.?pass|ppv|pay.?per.?view|combate|bellator|pfl|one.?championship|glory|mma|fight|boxe?|boxing|kickboxing|muay.?thai|jiu.?jitsu|bjj|wwe|aew|luta|fut|soccer|football|laliga|match|nfl|nba|mlb|nhl|f1|formula.?1|motogp|nascar|indy|wrc|basquete|volei|vôlei|tenis|tênis|golfe|golf|rugby|cricket|olympic|olimp|espn|fox.?sport|sky.?sport|sportynet|bt.?sport|supersport|directv.?sport|win.?sport|gol.?tv|tyc|tsn|rds|setanta|eleven|movistar|sportv|bandsports?|band.?sport|xsport|getv|ge\s*tv|caze|cazé|goat|nsports|onefootball|nosso.?futebol|premiere|paramount|dazn|tnt|bein|euro|rmc.?sport|sport.?tv|brasileirao|brasileirão|libertadores|champions|sul.?americana|copa|mundial|carioca|paulista|gaucho|gaúcho|mineiro|nordeste|arena|campeao|campeão|torneio|liga|tv|canal|globo|record|sbt|band)/i;
const NEUTRAL_TV_ICON = 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/57/Television_icon.svg/512px-Television_icon.svg.png';

function norm(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\+/g, ' plus ')
    .replace(/([a-z])(\d+)/g, '$1 $2')
    .replace(/\b0+(\d+)\b/g, '$1')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isValidUrl(u) {
  return /^https?:\/\/[^\s"'<>]+$/i.test(String(u || '').trim());
}

function cleanTitle(raw) {
  return String(raw || '').replace(/[¹²³⁴⁵⁶⁷⁸⁹⁰]+$/g, '').replace(/\s{2,}/g, ' ').trim();
}

function isAllowedItem(name, cat) {
  const n = String(name || '').trim();
  const c = String(cat || '').trim();
  const comb = `${n} ${c}`;
  if (!n || adultRegex.test(comb) || movieOrVodRegex.test(comb)) return false;
  if (/\b(19\d{2}|20\d{2})\b/.test(n) && !/(ufc\s*\d+|pfl|bellator|f1|formula|motogp|nba|nfl|copa|euro)/i.test(n)) return false;
  return sportRegex.test(comb);
}

function sanitizePoster(title, icon) {
  const u = String(icon || '').trim();
  const isFlag = /(flag|bandeira|\b(us|uk|gb|de|fr|es|it|pt|br|ar|ca|mx|cl)\.(png|jpg|jpeg|webp|svg))/i.test(u);
  if (!isValidUrl(u) || isFlag) return NEUTRAL_TV_ICON;
  if (/espn/i.test(u) && !/\bespn\b/i.test(title)) return NEUTRAL_TV_ICON;
  return u;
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

function parseLocalFile(filePath) {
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
          const icon = node.logo || node.tvg_logo || node.poster || node.stream_icon || '';
          if (typeof url === 'string' && isValidUrl(url.trim()) && name) {
            out.push({ name: cleanTitle(name), url: url.trim(), icon: String(icon || '').trim(), src: 'LOCAL' });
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
  let pendingIcon = '';
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('#EXTINF')) {
      const lm = line.match(/tvg-logo=["']([^"']*)["']/i);
      const ci = line.indexOf(',');
      pendingIcon = lm ? lm[1].trim() : '';
      pendingName = ci >= 0 ? cleanTitle(line.slice(ci + 1)) : '';
    } else if (!line.startsWith('#') && isValidUrl(line)) {
      if (pendingName) out.push({ name: pendingName, url: line, icon: pendingIcon, src: 'LOCAL' });
      pendingName = '';
      pendingIcon = '';
    }
  }
  return out;
}

function parseSeq(name) {
  const n = norm(name)
    .replace(/\b(4k|uhd|fhd|full hd|hd|sd|h265|hevc|60fps)\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const m = n.match(/^(.*?)\s+(\d+)$/);
  if (m) return { base: m[1].trim(), num: Number.parseInt(m[2], 10), hasNum: true };
  return { base: n, num: 0, hasNum: false };
}

function matchesTarget(itemNorm, targetNorm) {
  if (!itemNorm || !targetNorm) return false;
  if (itemNorm === targetNorm) return true;
  const escaped = targetNorm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|\\s)${escaped}(\\s|$)`).test(itemNorm);
}

(async () => {
  console.log('[1/4] Varrendo provedores Xtream, JSONs e listas locais...');
  fs.mkdirSync(REPORT_DIR, { recursive: true });
  const allItems = [];

  if (fs.existsSync(XTREAM_ESPORTES_PATH)) {
    try {
      const list = JSON.parse(fs.readFileSync(XTREAM_ESPORTES_PATH, 'utf8'));
      let c = 0;
      for (const ch of (Array.isArray(list) ? list : [])) {
        const name = cleanTitle(ch.name || ch.title || '');
        const cat = String(ch.category || ch.category_name || '');
        const url = String(ch.streamUrl || ch.url || '').trim();
        if (isAllowedItem(name, cat) && isValidUrl(url)) {
          allItems.push({
            name,
            category: cat || 'Esportes',
            url,
            icon: ch.stream_icon || ch.logo || ch.poster || '',
            src: String(ch.sourceId || ch.providerFile || 'XTREAM').toUpperCase()
          });
          c += 1;
        }
      }
      console.log(` - canais-esportes-xtream.json: ${c}`);
    } catch {}
  }

  if (fs.existsSync(XTREAM_DIR)) {
    const files = fs.readdirSync(XTREAM_DIR).filter((f) => f.endsWith('.json')).sort();
    for (const file of files) {
      try {
        const cfg = JSON.parse(fs.readFileSync(path.join(XTREAM_DIR, file), 'utf8'));
        const base = String(cfg.base || '').replace(/\/$/, '');
        const u = encodeURIComponent(cfg.username || '');
        const p = encodeURIComponent(cfg.password || '');
        const ua = cfg.userAgent || '';
        const src = String(cfg.sourceName || file.replace(/\.json$/i, '')).toUpperCase();
        if (!base || !u || !p) continue;
        const streams = await fetchJsonSafe(`${base}/player_api.php?username=${u}&password=${p}&action=get_live_streams`, ua, 4500);
        if (!Array.isArray(streams)) {
          console.log(` - provedor ${file}: sem resposta/timeout`);
          continue;
        }
        let c = 0;
        for (const ch of streams) {
          const sid = String(ch.stream_id ?? ch.id ?? '').trim();
          const name = cleanTitle(ch.name || ch.title || '');
          const cat = String(ch.category_name || '');
          if (!sid || !isAllowedItem(name, cat)) continue;
          allItems.push({
            name,
            category: cat || 'Esportes',
            url: `${base}/live/${u}/${p}/${sid}.m3u8`,
            icon: ch.stream_icon || ch.cover || ch.logo || '',
            src
          });
          c += 1;
        }
        console.log(` - provedor ${file}: ${c}`);
      } catch {}
    }
  }

  for (const fname of LOCAL_LIST_FILES) {
    const full = path.join(HOME, fname);
    if (!fs.existsSync(full)) continue;
    let c = 0;
    for (const item of parseLocalFile(full)) {
      if (isAllowedItem(item.name, 'Esportes')) {
        allItems.push({ name: item.name, category: 'Esportes', url: item.url, icon: item.icon, src: 'LOCAL' });
        c += 1;
      }
    }
    console.log(` - lista ${fname}: ${c}`);
  }

  const streamDir = path.join(ADDON_DIR, 'stream', 'tv');
  const metaDir = path.join(ADDON_DIR, 'meta', 'tv');
  const catDir = path.join(ADDON_DIR, 'catalog', 'tv');
  fs.mkdirSync(streamDir, { recursive: true });
  fs.mkdirSync(metaDir, { recursive: true });
  fs.mkdirSync(catDir, { recursive: true });

  if (fs.existsSync(metaDir) && fs.existsSync(streamDir)) {
    for (const f of fs.readdirSync(metaDir)) {
      if (!f.endsWith('.json')) continue;
      try {
        const m = JSON.parse(fs.readFileSync(path.join(metaDir, f), 'utf8')).meta || {};
        const sPath = path.join(streamDir, f);
        if (m.name && fs.existsSync(sPath)) {
          const sList = JSON.parse(fs.readFileSync(sPath, 'utf8')).streams || [];
          for (const st of sList) {
            if (st?.url && isValidUrl(st.url) && isAllowedItem(m.name, 'Esportes')) {
              allItems.push({ name: cleanTitle(m.name), category: 'Esportes', url: st.url, icon: m.poster || '', src: 'ADDON' });
            }
          }
        }
      } catch {}
    }
  }

  console.log('[2/4] Auditando canais encontrados e faltantes...');
  const normSet = new Set(allItems.map((it) => norm(it.name)).filter(Boolean));
  const normArr = Array.from(normSet);
  const encontrados = [];
  const faltantes = [];

  for (const alvo of TODOS_CANAIS_ALVO) {
    const aNorm = norm(alvo);
    if (!aNorm) continue;
    const achou = normArr.some((itemNorm) => matchesTarget(itemNorm, aNorm));
    if (achou) encontrados.push(alvo);
    else faltantes.push(alvo);
  }

  fs.writeFileSync(path.join(REPORT_DIR, 'encontrados.json'), JSON.stringify(encontrados, null, 2));
  fs.writeFileSync(path.join(REPORT_DIR, 'faltantes_esportes_futebol_ufc.json'), JSON.stringify(faltantes, null, 2));
  fs.writeFileSync(path.join(REPORT_DIR, 'faltantes_esportes_futebol_ufc.txt'), faltantes.join('\n') + '\n');

  console.log('[3/4] Agrupando, ordenando numerados e preservando logos originais...');
  const grouped = new Map();
  for (const ch of allItems) {
    const key = norm(ch.name).replace(/\s+/g, '_') || 'canal';
    if (!grouped.has(key)) {
      grouped.set(key, {
        name: ch.name,
        category: ch.category,
        poster: sanitizePoster(ch.name, ch.icon),
        streams: [{ name: `${ch.src} [AO VIVO]`, title: ch.name, url: ch.url }]
      });
    } else {
      const ex = grouped.get(key);
      if (ex.poster === NEUTRAL_TV_ICON) {
        const p = sanitizePoster(ch.name, ch.icon);
        if (p !== NEUTRAL_TV_ICON) ex.poster = p;
      }
      if (!ex.streams.some((s) => s.url === ch.url) && ex.streams.length < 6) {
        ex.streams.push({ name: `${ch.src} [AO VIVO]`, title: ch.name, url: ch.url });
      }
    }
  }

  const rank = (name) => {
    if (/ufc\s*24\s*h(rs?|oras?)?|\[24h\]\s*ufc/i.test(name)) return 0;
    if (/\bcombate\b/i.test(name)) return 1;
    if (/\bpfl(\s*mma)?\b/i.test(name)) return 2;
    if (/\bbellator\b/i.test(name)) return 3;
    if (/\b(ufc|mma|bjj|kombat|boxe|boxing|kickboxing|muay|fight|luta)\b/i.test(name)) return 4;
    if (/\b(paramount|caze|cazé|goat|sportynet|xsport|premiere|sportv|espn|band|dazn|tnt)\b/i.test(name)) return 5;
    return 10;
  };

  const ordered = Array.from(grouped.values()).sort((a, b) => {
    const ra = rank(a.name);
    const rb = rank(b.name);
    if (ra !== rb) return ra - rb;
    const sa = parseSeq(a.name);
    const sb = parseSeq(b.name);
    if (sa.base !== sb.base) return sa.base.localeCompare(sb.base);
    if (sa.num !== sb.num) return sa.num - sb.num;
    return a.name.localeCompare(b.name);
  });

  for (const dir of [metaDir, streamDir]) {
    for (const f of fs.readdirSync(dir)) {
      if (f.endsWith('.json')) fs.unlinkSync(path.join(dir, f));
    }
  }

  const metas = ordered.map((ch, idx) => {
    const id = `futufc_${idx + 1}_${norm(ch.name).replace(/\s+/g, '_').slice(0, 32) || 'tv'}`;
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
    fs.writeFileSync(path.join(metaDir, `${id}.json`), JSON.stringify({ meta }, null, 2));
    fs.writeFileSync(path.join(streamDir, `${id}.json`), JSON.stringify({ streams: ch.streams }, null, 2));
    return meta;
  });

  fs.writeFileSync(path.join(catDir, 'iracema_esportes_tv.json'), JSON.stringify({ metas }, null, 2));
  fs.writeFileSync(path.join(catDir, 'iracema_esportes_tv_combate_ppv.json'), JSON.stringify({ metas: metas.filter((m) => rank(m.name) <= 4) }, null, 2));
  fs.writeFileSync(path.join(catDir, 'iracema_esportes_tv_top_br.json'), JSON.stringify({ metas: metas.filter((m) => rank(m.name) <= 5) }, null, 2));

  console.log('[4/4] Concluido!');
  console.log(`Total de canais montados nos catalogos: ${metas.length}`);
  console.log(`Alvos encontrados: ${encontrados.length} | Faltantes: ${faltantes.length}`);
  console.log(`Relatorio de faltantes: ${path.join(REPORT_DIR, 'faltantes_esportes_futebol_ufc.txt')}`);
})();
