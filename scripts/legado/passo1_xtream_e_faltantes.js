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

const META_DIR = path.join(ADDON_DIR, 'meta', 'tv');
const STREAM_DIR = path.join(ADDON_DIR, 'stream', 'tv');
const CAT_DIR = path.join(ADDON_DIR, 'catalog', 'tv');

const NEUTRAL_TV_ICON = 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/57/Television_icon.svg/512px-Television_icon.svg.png';

const adultRegex = /(porn|xxx|adult|sex|anal|bbc|spank|babes?|milf|hentai|erotic|erotico|erótico|nude|fetish|bdsm|swinger|playboy|brazzers|xvideos|redtube|youporn|cam4|chaturbate|stripchat|onlyfans|fansly|lesbian|gay|incest|shemale|trans|escort|putaria|sacanagem|sexo|pelada|safad)/i;
const movieOrVodRegex = /\b(cine\s*premiere|filmes?|movies?|series?|séries?|temporada\s*\d+|episodios?|episódios?|s\d{1,2}\s*e\d{1,2}|novelas?|animes?|desenhos?|cartoons?|kids?|infantil|documentarios?|documentários?|dublado|legendado|lancamentos?|lançamentos?|cinema|bluray|bdrip|brrip|web-?dl|webrip|camrip|hdcam|dvdrip)\b/i;

const sportAndFightRegex = /(sport|esporte|desport|ufc|fight.?night|fight.?pass|ppv|pay.?per.?view|combate|bellator|pfl|one.?championship|one.?live|glory|ksw|rizin|oktagon|bkfc|triller|fite|cage.?warriors|lfa|invicta|ares.?fc|pancrase|fury.?fc|uae.?warriors|jungle.?fight|sft|shooto|aca|rcc|hardcore.?fc|udAR|mma|fight|boxe?|boxing|matchroom|golden.?boy|queensberry|misfits|top.?rank|pbc|kickboxing|muay.?thai|jiu.?jitsu|bjj|grappling|wwe|aew|luta|fut|soccer|football|laliga|premier.?league|pltv|bundesliga|serie.?a|ligue.?1|champions|libertadores|sul.?americana|brasileirao|brasileirão|copa|mundial|carioca|paulista|gaucho|gaúcho|mineiro|nordeste|mls|nfl|nba|mlb|nhl|f1|formula.?1|motogp|nascar|indy|wrc|basquete|volei|vôlei|tenis|tênis|golfe|golf|rugby|cricket|willow|olympic|olimp|espn|fox.?sport|fs1|fs2|sky.?sport|sportynet|nosso.?futebol|bt.?sport|supersport|dsports|directv.?sport|win.?sport|gol.?tv|golperu|gol.?play|tyc|tsn|rds|sportsnet|tva.?sports|onesoccer|setanta|eleven|movistar|vamos|sportv|bandsports?|band.?sport|xsport|getv|ge\s*tv|caze|cazé|goat|nsports|onefootball|premiere|paramount|dazn|tnt|space|hbo.?max|prime.?video|disney|globoplay|bein|euro|rmc.?sport|sport.?tv|btv|benfica|sporting|porto.?canal|a.?bola|real.?madrid|barca|esport3|l.?equipe|sportitalia|supertennis|magentasport|rtl|sport1|sportdigital|dyn|servustv|blue.?sport|ziggo|viaplay|play.?sports|voosport|proximus|v.?sport|tv.?2.?sport|tv4|mtv.?katsomo|telia|ruutu|polsat|canal\+|tvp.?sport|arena.?sport|sport.?klub|digi.?sport|prima.?sport|orange.?sport|pro.?arena|cosmote|nova.?sport|cytavision|o2.?tv|arena4|match4|s.?sport|exxen|tivibu|smart.?spor|go3|megogo|match.?tv|match.?fighter|okko|starzplay|tudn|univision|unimas|fanatiz|claro.?sports|afizzionados|vix|tvc.?deportes|hi.?sports|deportv|zapping|liga.?1.?max|canal.?del.?futbol|tigo.?sports|flow.?sports|rush.?sports|sportsmax|flatv|palmeiras|corinthians|santos.?tv|fish.?tv|canal.?do.?boi|agromais|canal.?rural|off|woohoo|globo|record|sbt|band|azteca|rtp|sic|tvi|bbc|itv)/i;

// Lista mestre extraida do seu catalogo completo Brasil + Mundo (UFC, MMA, Lutas, Futebol e Streamings)
const LISTA_ALVO_COMPLETA = [
  // BRASIL
  'SporTV', 'SporTV 2', 'SporTV 3', 'SporTV 4K',
  'ESPN', 'ESPN 2', 'ESPN 3', 'ESPN 4', 'ESPN 5', 'ESPN 6',
  'TNT', 'Space', 'TNT Sports',
  'SportyNet', 'Nosso Futebol', 'Xsports', 'BandSports', 'N Sports',
  'Canal Off', 'Woohoo', 'Fish TV', 'Canal do Boi', 'AgroMais', 'Canal Rural',
  'FlaTV', 'TV Palmeiras', 'Corinthians TV', 'Santos TV',
  'Premiere', 'Premiere 2', 'Premiere 3', 'Premiere 4', 'Premiere Clubes',
  'Combate', 'Paramount+', 'Disney+', 'Globoplay', 'HBO Max', 'Prime Video', 'DAZN',
  'CazeTV', 'Goat', 'GeTV', 'OneFootball', 'FIFA+', 'NBA League Pass', 'NFL Game Pass', 'F1 TV',
  'Globo', 'Record', 'SBT', 'Band',

  // REDES GLOBAIS & LUTAS
  'UFC Fight Pass', 'UFCTV', 'ONE Live', 'KSW', 'RIZIN', 'TrillerTV', 'FITE',
  'LaLiga TV', 'Premier League TV', 'PLTV',
  'beIN Sports 1', 'beIN Sports 2', 'beIN Sports 3', 'beIN Sports Max', 'beIN Sports Xtra', 'beIN Sports English', 'beIN Sports French', 'beIN Sports USA',
  'Eurosport 1', 'Eurosport 2', 'Eurosport 4K',
  'Setanta Sports 1', 'Setanta Sports 2', 'Setanta Sports+',
  'Canal+ Sport', 'Canal+ Foot', 'Canal+ Sport 360', 'Canal+ Live',

  // AMERICAS
  'CBS Sports Network', 'ESPNU', 'ESPNews', 'ESPN Deportes', 'ESPN+',
  'FS1', 'FS2', 'Fox Deportes', 'NBC Sports', 'USA Network', 'Peacock',
  'TBS', 'truTV', 'Apple TV MLS', 'TUDN', 'Univision', 'UniMas', 'Fanatiz', 'GolTV', 'Willow TV',
  'NBA TV', 'NFL Network', 'NFL RedZone', 'MLB Network', 'NHL Network', 'Golf Channel', 'Tennis Channel',
  'TSN 1', 'TSN 2', 'TSN 3', 'TSN 4', 'TSN 5', 'RDS', 'RDS 2', 'Sportsnet', 'Sportsnet One', 'Sportsnet 360', 'TVA Sports', 'OneSoccer',
  'Fox Sports Mexico', 'Fox Sports 2 Mexico', 'Fox Sports 3 Mexico', 'Claro Sports', 'Sky Sports Mexico', 'Afizzionados', 'TVC Deportes', 'Hi Sports', 'Azteca 7',
  'DSports', 'DSports 2', 'DSports+', 'DSports Fight', 'TyC Sports', 'Fox Sports Argentina', 'DeporTV', 'Zapping Sports',
  'Win Sports', 'Win Sports+', 'Liga 1 Max', 'GolPeru', 'Movistar Deportes', 'El Canal del Futbol', 'Tigo Sports', 'Flow Sports', 'Rush Sports', 'SportsMax',

  // EUROPA
  'Sky Sports Main Event', 'Sky Sports Premier League', 'Sky Sports Football', 'Sky Sports Action', 'Sky Sports Arena', 'Sky Sports F1', 'Sky Sports Cricket', 'Sky Sports Golf', 'Sky Sports Tennis', 'Sky Sports Mix', 'Sky Sports News',
  'TNT Sports 1', 'TNT Sports 2', 'TNT Sports 3', 'TNT Sports 4', 'TNT Sports Ultimate',
  'Premier Sports 1', 'Premier Sports 2', 'Viaplay', 'Racing TV',
  'Sport TV1', 'Sport TV2', 'Sport TV3', 'Sport TV4', 'Sport TV5', 'Sport TV6', 'Sport TV7', 'Sport TV+', 'Sport TV NBA',
  'DAZN 1', 'DAZN 2', 'DAZN 3', 'DAZN 4', 'DAZN 5', 'DAZN 6', 'BTV', 'Sporting TV', 'Porto Canal', 'A Bola TV',
  'Movistar LaLiga', 'Liga de Campeones', 'Movistar Deportes', 'Vamos', 'DAZN LaLiga', 'DAZN F1', 'DAZN MotoGP', 'Gol Play', 'Esport3', 'Real Madrid TV', 'Barca One',
  'RMC Sport 1', 'RMC Sport 2', 'L Equipe',
  'Zona DAZN', 'Sky Sport Uno', 'Sky Sport Calcio', 'Sky Sport Arena', 'Sky Sport Max', 'Sky Sport F1', 'Sky Sport MotoGP', 'Sky Sport Tennis', 'Sky Sport NBA', 'Sky Sport 24', 'Sportitalia', 'SuperTennis',
  'Sky Sport Bundesliga', 'MagentaSport', 'RTL+', 'Sport1', 'Sport1+', 'Sportdigital Fussball', 'Dyn', 'Sky Sport Austria', 'ServusTV', 'Blue Sport',
  'Ziggo Sport', 'ESPN Nederland', 'Eleven Sports 1', 'Eleven Sports 2', 'Eleven Sports 3', 'Play Sports', 'VOOsport', 'Pickx+ Sports',
  'V Sport 1', 'V Sport Football', 'V Sport Premier League', 'V Sport Ultra HD', 'TV 2 Sport', 'TV4 Play', 'MTV Katsomo', 'Telia Play', 'Ruutu+',
  'Polsat Sport 1', 'Polsat Sport 2', 'Polsat Sport 3', 'Polsat Sport Fight', 'Polsat Sport Premium', 'TVP Sport',
  'Arena Sport 1', 'Arena Sport 2', 'Arena Sport 3', 'Arena Sport 4', 'Arena Sport 5', 'Sport Klub 1', 'Sport Klub 2', 'Sport Klub 3',
  'Digi Sport 1', 'Digi Sport 2', 'Digi Sport 3', 'Digi Sport 4', 'Prima Sport 1', 'Prima Sport 2', 'Orange Sport', 'Pro Arena',
  'Cosmote Sport 1', 'Cosmote Sport 2', 'Nova Sports 1', 'Nova Sports Prime', 'Cytavision Sports', 'O2 TV Sport', 'Nova Sport 1',
  'Arena4', 'Match4', 'S Sport', 'S Sport 2', 'S Sport+', 'Exxen', 'Tivibu Spor', 'Smart Spor', 'Go3 Sport', 'MEGOGO',
  'Match TV', 'Match Fighter', 'Match Premier', 'UDAR', 'Okko Sport', 'STARZPLAY', 'UFC Arabia'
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
  return String(raw || '').replace(/[¹²³⁴⁵⁶⁷⁸⁹⁰]+$/g, '').replace(/\s{2,}/g, ' ').trim();
}

function isValidUrl(u) {
  return /^https?:\/\/[^\s"'<>]+$/i.test(String(u || '').trim());
}

function sanitizePoster(icon) {
  const u = String(icon || '').trim();
  const isFlag = /(flag|bandeira|\b(us|uk|gb|de|fr|es|it|pt|br|ar|ca|mx|cl)\.(png|jpg|jpeg|webp|svg))/i.test(u);
  return (!isValidUrl(u) || isFlag) ? NEUTRAL_TV_ICON : u;
}

function isAllowedChannel(name, cat) {
  const comb = `${name || ''} ${cat || ''}`.trim();
  if (!name || adultRegex.test(comb) || movieOrVodRegex.test(comb)) return false;
  return sportAndFightRegex.test(comb);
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

async function fetchJsonSafe(url, ua, timeoutMs = 6000) {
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

(async () => {
  console.log('====================================================');
  console.log('PASSO 1: TESTANDO PROVEDORES XTREAM NO IRACEMA');
  console.log('====================================================');

  if (!fs.existsSync(XTREAM_DIR)) {
    console.log('ERRO: Pasta ~/iracema-esportes-render/provedor/xtream nao encontrada.');
    process.exit(1);
  }

  const files = fs.readdirSync(XTREAM_DIR).filter((f) => f.endsWith('.json')).sort();
  const activeProviders = [];
  const deadProviders = [];
  const allChannels = [];

  for (const f of files) {
    let cfg = null;
    try { cfg = JSON.parse(fs.readFileSync(path.join(XTREAM_DIR, f), 'utf8')); } catch {}
    const base = String(cfg?.base || '').replace(/\/$/, '');
    const u = encodeURIComponent(cfg?.username || '');
    const p = encodeURIComponent(cfg?.password || '');
    const tag = String(cfg?.sourceName || f.replace(/\.json$/i, '')).toUpperCase();

    if (!base || !u || !p) {
      deadProviders.push(`${f} (incompleto)`);
      continue;
    }

    const catList = await fetchJsonSafe(`${base}/player_api.php?username=${u}&password=${p}&action=get_live_categories`, cfg?.userAgent || '', 6000);
    const catMap = new Map();
    if (Array.isArray(catList)) {
      for (const c of catList) {
        if (c?.category_id) catMap.set(String(c.category_id), String(c.category_name || ''));
      }
    }

    const streams = await fetchJsonSafe(`${base}/player_api.php?username=${u}&password=${p}&action=get_live_streams`, cfg?.userAgent || '', 8000);
    if (!Array.isArray(streams) || streams.length === 0) {
      deadProviders.push(`${tag} (${f})`);
      console.log(` [OFFLINE] ${tag} (${f})`);
      continue;
    }

    let kept = 0;
    for (const ch of streams) {
      const sid = String(ch.stream_id ?? ch.id ?? '').trim();
      const name = cleanTitle(ch.name || ch.title || '');
      const catName = String(ch.category_name || catMap.get(String(ch.category_id || '')) || '');
      if (!sid || !isAllowedChannel(name, catName)) continue;

      allChannels.push({
        name,
        category: catName || tag,
        url: `${base}/live/${u}/${p}/${sid}.m3u8`,
        icon: ch.stream_icon || ch.cover || ch.logo || '',
        src: tag
      });
      kept += 1;
    }

    activeProviders.push(`${tag} (${kept} canais esportivos / ${streams.length} totais)`);
    console.log(` [ATIVO]   ${tag}: ${kept} canais de esportes/lutas/futebol (de ${streams.length} totais)`);
  }

  // Agrupa canais encontrados nos Xtream ativos
  const grouped = new Map();
  for (const ch of allChannels) {
    const k = slug(ch.name) || 'canal';
    if (!grouped.has(k)) {
      grouped.set(k, {
        name: ch.name,
        category: ch.category,
        poster: sanitizePoster(ch.icon),
        streams: [{ name: `${ch.src} [XTREAM]`, title: ch.name, url: ch.url }]
      });
    } else {
      const ex = grouped.get(k);
      if (ex.poster === NEUTRAL_TV_ICON) {
        const p = sanitizePoster(ch.icon);
        if (p !== NEUTRAL_TV_ICON) ex.poster = p;
      }
      if (!ex.streams.some((s) => s.url === ch.url) && ex.streams.length < 8) {
        ex.streams.push({ name: `${ch.src} [XTREAM]`, title: ch.name, url: ch.url });
      }
    }
  }

  // Limpa e recria meta/tv, stream/tv e catalog/tv apenas com o que veio dos Xtream ativos
  for (const dir of [META_DIR, STREAM_DIR, CAT_DIR]) {
    fs.mkdirSync(dir, { recursive: true });
    for (const file of fs.readdirSync(dir)) {
      if (file.endsWith('.json')) fs.unlinkSync(path.join(dir, file));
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

  const isFight = (m) => /\b(ufc|combate|pfl|bellator|mma|boxe|boxing|fight|luta|wwe|kickboxing|muay|ksw|rizin|oktagon|bkfc|one)\b/i.test(`${m.name} ${m.description}`);
  const is4K = (m) => /\b(4k|uhd|fhd|1080|60fps)\b/i.test(`${m.name} ${m.description}`);
  const isBR = (m) => /\b(sportv|premiere|espn|band|globo|sbt|record|caze|cazé|goat|getv|nosso futebol|sportynet|xsports|paramount|dazn|tnt|space|combate|brasileirao|brasileirão|libertadores|sul-americana|copa)\b/i.test(`${m.name} ${m.description}`);

  fs.writeFileSync(path.join(CAT_DIR, 'iracema_esportes_tv.json'), JSON.stringify({ metas }, null, 2));
  fs.writeFileSync(path.join(CAT_DIR, 'iracema_esportes_tv_combate_ppv.json'), JSON.stringify({ metas: metas.filter(isFight) }, null, 2));
  fs.writeFileSync(path.join(CAT_DIR, 'iracema_esportes_tv_top_br.json'), JSON.stringify({ metas: metas.filter(isBR) }, null, 2));
  fs.writeFileSync(path.join(CAT_DIR, 'iracema_esportes_tv_ultra_4k.json'), JSON.stringify({ metas: metas.filter(is4K) }, null, 2));
  fs.writeFileSync(path.join(CAT_DIR, 'iracema_esportes_tv_td.json'), JSON.stringify({ metas }, null, 2));

  // Gera a lista exata dos canais da Lista Completa que NAO vieram nos Xtream
  const foundSlugs = ordered.map((x) => slug(x.name));
  const encontrados = [];
  const faltantes = [];

  for (const alvo of LISTA_ALVO_COMPLETA) {
    const s = slug(alvo);
    const achou = foundSlugs.some((fsName) => fsName === s || fsName.includes(s));
    if (achou) encontrados.push(alvo);
    else faltantes.push(alvo);
  }

  fs.mkdirSync(RELATORIO_DIR, { recursive: true });
  fs.writeFileSync(path.join(RELATORIO_DIR, 'xtream_ativos.txt'), activeProviders.join('\n') + '\n');
  fs.writeFileSync(path.join(RELATORIO_DIR, 'xtream_offline.txt'), deadProviders.join('\n') + '\n');
  fs.writeFileSync(path.join(RELATORIO_DIR, 'encontrados_no_xtream.txt'), encontrados.join('\n') + '\n');
  fs.writeFileSync(path.join(RELATORIO_DIR, 'faltantes_para_outras_fontes.txt'), faltantes.join('\n') + '\n');

  console.log('\n====================================================');
  console.log('RESUMO DO PASSO 1 (XTREAM + FALTANTES)');
  console.log('====================================================');
  console.log(`Provedores Xtream ativos: ${activeProviders.length} | Offline: ${deadProviders.length}`);
  console.log(`Canais unicos montados do Xtream: ${metas.length}`);
  console.log(`Da sua lista alvo: ${encontrados.length} encontrados | ${faltantes.length} faltantes`);
  console.log(`Arquivo de faltantes salvo em: ${path.join(RELATORIO_DIR, 'faltantes_para_outras_fontes.txt')}`);
})();
