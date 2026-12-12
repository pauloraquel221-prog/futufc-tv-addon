const fs = require('fs');
const path = require('path');

const HOME = process.env.HOME || '/data/data/com.termux/files/home';
const ADDON_DIR = path.resolve(__dirname, '..');
const IRACEMAFLIX_DIR = path.join(HOME, 'Iracemaflix');

const LOGOS = {
  tnt: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/45/TNT_Sports_logo.svg/600px-TNT_Sports_logo.svg.png',
  espn: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/ESPN_wordmark.svg/600px-ESPN_wordmark.svg.png',
  premiere: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/15/Premiere_FC_logo.svg/600px-Premiere_FC_logo.svg.png',
  sportv: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/SporTV_2021.svg/600px-SporTV_2021.svg.png',
  combate: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5e/Canal_Combate_logo.svg/600px-Canal_Combate_logo.svg.png',
  ufc: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/92/UFC_Logo.svg/600px-UFC_Logo.svg.png',
  dazn: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7d/DAZN_logo.svg/600px-DAZN_logo.svg.png',
  globo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/64/Rede_Globo_logo.svg/600px-Rede_Globo_logo.svg.png',
  band: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8c/Rede_Bandeirantes_logo.svg/600px-Rede_Bandeirantes_logo.svg.png',
  sky: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/Sky_Sports_logo_2020.svg/600px-Sky_Sports_logo_2020.svg.png',
  bein: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/87/BeIN_Sports_logo.svg/600px-BeIN_Sports_logo.svg.png',
  fox: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c0/FOX_Sports_logo.svg/600px-FOX_Sports_logo.svg.png',
  paramount: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a5/Paramount_Plus.svg/600px-Paramount_Plus.svg.png',
  disney: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/Disney%2B_logo.svg/600px-Disney%2B_logo.svg.png',
  prime: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/11/Amazon_Prime_Video_logo.svg/600px-Amazon_Prime_Video_logo.svg.png',
  canalplus: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1a/Canal%2B_logo_2013.svg/600px-Canal%2B_logo_2013.svg.png',
  eurosport: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0a/Eurosport_1_2015.svg/600px-Eurosport_1_2015.svg.png',
  supersport: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1b/SuperSport_logo.svg/600px-SuperSport_logo.svg.png',
  setanta: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7d/Setanta_Sports_logo.svg/600px-Setanta_Sports_logo.svg.png',
  sporttv: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e0/Sport_TV_logo.svg/600px-Sport_TV_logo.svg.png',
  cbs: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4e/CBS_logo.svg/600px-CBS_logo.svg.png',
  pluto: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c3/Pluto_TV_logo_2020.svg/600px-Pluto_TV_logo_2020.svg.png',
  lutas: 'https://cdn-icons-png.flaticon.com/512/2563/2563223.png',
  futebol: 'https://cdn-icons-png.flaticon.com/512/53/53283.png',
  esportes: 'https://cdn-icons-png.flaticon.com/512/857/857455.png',
};

// Base alargada de canais e eventos esportivos/combate/futebol do mundo inteiro
const BASE_GLOBAL_CANAIS_EVENTOS = [
  // Lutas, UFC, MMA, Bellator, PFL, Boxe, Muay Thai, Kickboxing, Wrestling
  'UFC Fight Pass', 'Canal Combate', 'UFC PPV', 'Bellator MMA', 'PFL MMA', 'ONE Championship',
  'KSW', 'Rizin FF', 'Cage Warriors', 'Jungle Fight', 'Oktagon MMA', 'BKFC Bare Knuckle',
  'Glory Kickboxing', 'Boxe Mundial', 'Boxing PPV', 'WBC / WBA / IBF / WBO Boxing',
  'Lumpinee Muay Thai', 'Rajadamnern Muay Thai', 'WWE Raw / SmackDown / PLE', 'AEW Dynamite / Collision',
  'Match! Fighter', 'Arena Fight', 'Polsat Sport Fight', 'TNT Sports Box Office',
  // Futebol / Soccer & Esportes Brasil e Mundo
  'ESPN Brasil', 'ESPN 2', 'ESPN 3', 'ESPN 4', 'ESPN 5', 'ESPN 6',
  'Premiere Clubes', 'Premiere 2', 'Premiere 3', 'Premiere 4', 'Premiere 5', 'Premiere 6', 'Premiere 7', 'Premiere 8',
  'SporTV', 'SporTV 2', 'SporTV 3', 'TNT Sports Brasil', 'CazéTV', 'Canal GOAT', 'GE TV',
  'Paramount+ Brasil', 'Disney+ Esportes', 'Prime Video Esportes', 'Globo', 'BandSports', 'Band',
  'Record', 'SBT', 'NSports', 'X-Sports', 'Nosso Futebol', 'DAZN', 'FIFA+', 'OneFootball',
  // Emissoras globais (Américas, Europa, Ásia, Oriente Médio, África, Oceania)
  'Sportsnet 1', 'Sportsnet 360', 'Sportsnet+', 'TVA Sports', 'RDS', 'CBS Sports', 'FOX Sports 1', 'FOX Sports 2',
  'FOX Deportes', 'TUDN', 'Univision', 'TyC Sports', 'ESPN Caribbean', 'SportsMax 1', 'SportsMax 2', 'Flow Sports',
  'TNT Sports 1 UK', 'TNT Sports 2 UK', 'TNT Sports 3 UK', 'TNT Sports 4 UK', 'Discovery+',
  'Sport TV 1', 'Sport TV 2', 'Sport TV 3', 'Sport TV 4', 'Sport TV 5', 'Sport TV 6',
  'RMC Sport 1', 'RMC Sport 2', 'HBO Max Esportes', 'Eurosport 1', 'Eurosport 2',
  'DAZN 1', 'DAZN 2', 'DAZN 3', 'Eleven Sports', 'Polsat Sport 1', 'Polsat Sport 2', 'Polsat Sport 3',
  'Viaplay', 'V Sport 1', 'V Sport Ultra HD', 'Nova Sport 1', 'Nova Sport 2', 'Nova Sport 3',
  'NET4+', 'Arena4', 'Match4', 'Arena Sport 1', 'Arena Sport 2', 'Arena Sport 3',
  'Cosmote Sport 1', 'Cosmote Sport 2', 'S Sport 1', 'S Sport 2', 'Prima Sport 1', 'Prima Sport 2',
  'Max Sport 1', 'Max Sport 2', 'Setanta Sports 1', 'Setanta Sports 2', 'Setanta Sports+', 'Match TV',
  'Tring Sport 1', 'TSN 1', 'TSN 2', 'Art Sport 1', 'K Sport 1',
  'Sony Sports Ten 1', 'Sony Sports Ten 2', 'Sony Sports Ten 3', 'Sony Sports Ten 4', 'Sony Sports Ten 5', 'SonyLIV',
  'U-NEXT', 'tvN SPORTS', 'TVING', 'Migu Video', 'Videoland Sports', 'Astro SuperSport 1', 'Astro SuperSport 2',
  'Hub Sports 1', 'mio Sports 1', 'Vidio', 'True Sports 1', 'True Sports 2', 'True Sports 3', 'FPT Play',
  'STARZPLAY', 'Abu Dhabi Sports 1', 'Abu Dhabi Sports 2', 'Sport 5', '5PLUS', '5LIVE',
  'SuperSport Máximo 1', 'SuperSport Action', 'SuperSport Variety 1', 'Canal+ Sport 1', 'Canal+ Sport 2',
  'Main Event Foxtel', 'Kayo Sports', 'SKY Arena', 'Sky Sport 1', 'Sky Sport 2', 'Sky Pacific', 'Digicel TV',
  'beIN Sports 1', 'beIN Sports 2', 'beIN Sports 3', 'beIN Sports MENA',
  // Modalidades e competições
  'Brasileirão Série A', 'Brasileirão Série B', 'Copa do Brasil', 'CONMEBOL Libertadores',
  'CONMEBOL Sul-Americana', 'UEFA Champions League', 'UEFA Europa League', 'UEFA Conference League',
  'Premier League', 'La Liga', 'Bundesliga', 'Serie A Italiana', 'Ligue 1', 'MLS',
  'Fórmula 1', 'MotoGP', 'NBA', 'NFL', 'MLB', 'NHL', 'ATP / WTA Tênis', 'Vôlei Mundial', 'Pluto TV Esportes'
];

const REGRAS_LOGO = [
  { re: /\btnt\s*sports?\b|\btnt\b/i, url: LOGOS.tnt },
  { re: /\bespn\b/i, url: LOGOS.espn },
  { re: /\bpremiere\b/i, url: LOGOS.premiere },
  { re: /\bsportv\b/i, url: LOGOS.sportv },
  { re: /\bcombate\b/i, url: LOGOS.combate },
  { re: /\bufc\b|\bfight\s*pass\b/i, url: LOGOS.ufc },
  { re: /\bdazn\b/i, url: LOGOS.dazn },
  { re: /\bglobo\b/i, url: LOGOS.globo },
  { re: /\bband\b/i, url: LOGOS.band },
  { re: /\bsky\b/i, url: LOGOS.sky },
  { re: /\bbein\b/i, url: LOGOS.bein },
  { re: /\bfox\b|\bfs1\b|\bfs2\b/i, url: LOGOS.fox },
  { re: /\bparamount\b/i, url: LOGOS.paramount },
  { re: /\bdisney\b/i, url: LOGOS.disney },
  { re: /\bprime\s*video\b/i, url: LOGOS.prime },
  { re: /\bcanal\+\b/i, url: LOGOS.canalplus },
  { re: /\beurosport\b/i, url: LOGOS.eurosport },
  { re: /\bsupersport\b/i, url: LOGOS.supersport },
  { re: /\bsetanta\b/i, url: LOGOS.setanta },
  { re: /\bsport\s*tv\b/i, url: LOGOS.sporttv },
  { re: /\bcbs\b/i, url: LOGOS.cbs },
  { re: /\bpluto\b/i, url: LOGOS.pluto },
];

const REGEX_LUTAS = /\b(combate|ufc|fight\s*pass|fightpass|mma|pfl|bellator|one\s*championship|one\s*fc|ksw|rizin|cage\s*warriors|jungle\s*fight|oktagon|bkfc|bare\s*knuckle|glory|muay\s*thai|kickboxing|boxe|boxing|wwe|aew|fight|luta|lutas|artes\s*marciais)\b/i;

function limparVisual(txt = '') {
  return String(txt)
    .replace(/\biracemaflix\b/gi, 'FUTUFCTV')
    .replace(/\biracematv\b/gi, 'FUTUFCTV')
    .replace(/\biracema\s*esportes\b/gi, 'FUTUFCTV Esportes')
    .replace(/\biracema\b/gi, 'FUTUFCTV')
    .replace(/\s+/g, ' ')
    .trim();
}

function limparNome(nome = '') {
  return limparVisual(nome).replace(/^\d+\s*[•\-–]\s*/, '').trim();
}

function logoDoCanal(nome = '', iconeServidor = '') {
  const limpo = limparNome(nome);
  for (const r of REGRAS_LOGO) {
    if (r.re.test(limpo)) return r.url;
  }
  const icon = String(iconeServidor || '').trim();
  if (icon && /^https?:\/\//i.test(icon) && !/error\.txt|placeholder|null|blank/i.test(icon)) {
    return icon;
  }
  if (REGEX_LUTAS.test(limpo)) return LOGOS.lutas;
  if (/\b(futebol|football|soccer|liga|copa|brasileirao|libertadores|champions|premier\s*league)\b/i.test(limpo)) {
    return LOGOS.futebol;
  }
  return LOGOS.esportes;
}

function normBase(u = '') {
  let s = String(u || '').trim();
  if (!s) return '';
  if (!/^https?:\/\//i.test(s)) s = `http://${s}`;
  return s.replace(/\/+$/, '');
}

function extrairCreds(obj, nomePadrao = 'Xtream', acc = []) {
  if (!obj) return acc;
  if (typeof obj === 'string') {
    const m = obj.match(/https?:\/\/[^\s"']+player_api\.php[^\s"']*/i) ||
              obj.match(/https?:\/\/[^\s"']+get\.php[^\s"']*/i);
    if (m) {
      try {
        const p = new URL(m[0]);
        const u = p.searchParams.get('username');
        const pw = p.searchParams.get('password');
        if (u && pw) acc.push({ base: `${p.protocol}//${p.host}`, user: u, pass: pw, nome: nomePadrao });
      } catch {}
    }
    return acc;
  }
  if (Array.isArray(obj)) {
    for (const item of obj) extrairCreds(item, nomePadrao, acc);
    return acc;
  }
  if (typeof obj === 'object') {
    const rawBase = obj.base || obj.baseUrl || obj.base_url || obj.url || obj.host || obj.server || obj.dns || obj.endpoint || obj.servidor || obj.api || obj.playlistUrl || '';
    const user = obj.username || obj.user || obj.usuario || obj.login || '';
    const pass = obj.password || obj.pass || obj.senha || '';
    const base = normBase(rawBase);
    const nome = limparVisual(obj.sourceName || obj.nome || obj.name || obj.label || obj.id || nomePadrao);

    if (base && user && pass) {
      acc.push({ base, user: String(user).trim(), pass: String(pass).trim(), nome });
    } else if (rawBase && /username=/i.test(String(rawBase)) && /password=/i.test(String(rawBase))) {
      try {
        const p = new URL(String(rawBase).startsWith('http') ? String(rawBase) : `http://${rawBase}`);
        const u = p.searchParams.get('username');
        const pw = p.searchParams.get('password');
        if (u && pw) acc.push({ base: `${p.protocol}//${p.host}`, user: u, pass: pw, nome });
      } catch {}
    }

    for (const v of Object.values(obj)) {
      if (v && typeof v === 'object') extrairCreds(v, nomePadrao, acc);
      else if (typeof v === 'string' && /username=|password=|player_api\.php/i.test(v)) extrairCreds(v, nomePadrao, acc);
    }
  }
  return acc;
}

function coletarServidores() {
  const creds = [
    { base: 'http://clbtw.net', user: 'jugatha2603', pass: '2251855Nux', nome: 'CLBTW' },
  ];

  if (fs.existsSync(IRACEMAFLIX_DIR)) {
    const walk = (dir) => {
      for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
        if (ent.name === '.git' || ent.name === 'node_modules') continue;
        const full = path.join(dir, ent.name);
        if (ent.isDirectory()) walk(full);
        else if (ent.name.endsWith('.json')) {
          try {
            extrairCreds(JSON.parse(fs.readFileSync(full, 'utf8')), path.basename(ent.name, '.json'), creds);
          } catch {}
        }
      }
    };
    walk(IRACEMAFLIX_DIR);
  }

  const xtLocal = path.join(ADDON_DIR, 'data', 'provedores-xtream-ativos.json');
  if (fs.existsSync(xtLocal)) {
    try {
      extrairCreds(JSON.parse(fs.readFileSync(xtLocal, 'utf8')), 'XtreamAtivo', creds);
    } catch {}
  }

  const unicas = [];
  const seen = new Set();
  for (const c of creds) {
    const k = `${c.base.toLowerCase()}::${c.user}`;
    if (!seen.has(k)) {
      seen.add(k);
      unicas.push(c);
    }
  }
  return unicas;
}

async function puxarServidoresCompletos(servidores) {
  const estruturaServidores = [];
  const todosCanais = [];

  for (const srv of servidores) {
    let categorias = [];
    let streams = [];

    try {
      const catUrl = `${srv.base}/player_api.php?username=${encodeURIComponent(srv.user)}&password=${encodeURIComponent(srv.pass)}&action=get_live_categories`;
      const rCat = await fetch(catUrl, {
        headers: { 'User-Agent': 'IPTVSmartersPro', 'Accept': '*/*' },
        signal: AbortSignal.timeout(7000),
      });
      if (rCat.ok) {
        const jCat = await rCat.json();
        if (Array.isArray(jCat)) categorias = jCat;
      }
    } catch {}

    try {
      const stUrl = `${srv.base}/player_api.php?username=${encodeURIComponent(srv.user)}&password=${encodeURIComponent(srv.pass)}&action=get_live_streams`;
      const rSt = await fetch(stUrl, {
        headers: { 'User-Agent': 'IPTVSmartersPro', 'Accept': '*/*' },
        signal: AbortSignal.timeout(10000),
      });
      if (rSt.ok) {
        const jSt = await rSt.json();
        if (Array.isArray(jSt)) streams = jSt;
      }
    } catch {}

    console.log(`  [${srv.nome}] (${srv.base}) -> ${categorias.length} categorias | ${streams.length} canais ao vivo`);

    estruturaServidores.push({
      nome: srv.nome,
      base: srv.base,
      totalCategorias: categorias.length,
      totalCanais: streams.length,
      categorias: categorias.map(c => ({ id: c.category_id, nome: limparVisual(c.category_name || '') })),
    });

    for (const ch of streams) {
      if (!ch || !ch.name || !ch.stream_id) continue;
      const nome = limparNome(ch.name);
      todosCanais.push({
        name: nome,
        logo: logoDoCanal(nome, ch.stream_icon),
        url: `${srv.base}/live/${srv.user}/${srv.pass}/${ch.stream_id}.ts`,
        origem: srv.nome,
        categoriaId: ch.category_id || '',
      });
    }
  }

  return { estruturaServidores, todosCanais };
}

function parseM3U(conteudo = '', origem = 'M3U') {
  const out = [];
  const linhas = String(conteudo).split(/\r?\n/);
  let nome = '';
  let logo = '';
  for (const raw of linhas) {
    const l = raw.trim();
    if (!l) continue;
    if (l.startsWith('#EXTINF:')) {
      const m = l.match(/tvg-logo="([^"]+)"/i);
      logo = m ? m[1] : '';
      const idx = l.lastIndexOf(',');
      if (idx !== -1) nome = limparNome(l.slice(idx + 1));
    } else if (/^https?:\/\//i.test(l)) {
      if (nome) out.push({ name: nome, logo: logoDoCanal(nome, logo), url: l, origem, categoriaId: '' });
      nome = '';
      logo = '';
    }
  }
  return out;
}

function coletarListasLocais() {
  const ignorar = new Set(['node_modules', '.git', '.cache', '.npm', '.local', 'android', 'sdk', 'gradle', 'build']);
  const itens = [];
  const walk = (dir, depth = 0) => {
    if (depth > 4) return;
    let entries = [];
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const ent of entries) {
      if (ent.isDirectory()) {
        if (!ignorar.has(ent.name) && !ent.name.startsWith('.')) walk(path.join(dir, ent.name), depth + 1);
      } else if (ent.isFile() && /\.(m3u|m3u8)$/i.test(ent.name)) {
        const full = path.join(dir, ent.name);
        try {
          const st = fs.statSync(full);
          if (st.size > 0 && st.size <= 15 * 1024 * 1024) {
            itens.push(...parseM3U(fs.readFileSync(full, 'utf8'), ent.name));
          }
        } catch {}
      }
    }
  };
  walk(HOME, 0);
  console.log(`Itens extraídos de listas M3U locais: ${itens.length}`);
  return itens;
}

function montarMeta(item, id, genero) {
  const logo = logoDoCanal(item.name, item.logo);
  return {
    id,
    type: 'tv',
    name: item.name,
    poster: logo,
    background: logo,
    logo,
    posterShape: 'landscape',
    genres: [genero, 'FUTUFCTV'],
    description: `${item.name} — FUTUFCTV (${item.origem || 'Global'})`,
    url: item.url || '',
  };
}

function atualizarManifest() {
  const manPath = path.join(ADDON_DIR, 'manifest.json');
  if (!fs.existsSync(manPath)) return;
  try {
    const man = JSON.parse(fs.readFileSync(manPath, 'utf8'));
    if (man.name) man.name = limparVisual(man.name);
    if (man.description) man.description = limparVisual(man.description);
    if (Array.isArray(man.catalogs)) {
      for (const c of man.catalogs) {
        if (c.name) c.name = limparVisual(c.name);
      }
    }
    fs.writeFileSync(manPath, JSON.stringify(man, null, 2));
  } catch {}
}

async function main() {
  const servidores = coletarServidores();
  console.log(`Servidores Xtream detectados (Iracemaflix + CLBTW): ${servidores.length}`);
  const { estruturaServidores, todosCanais } = await puxarServidoresCompletos(servidores);
  const listasLocais = coletarListasLocais();

  // Inclui a base alargada global de canais e eventos esportivos/combate/futebol
  const itensBaseGlobal = BASE_GLOBAL_CANAIS_EVENTOS.map(nome => ({
    name: nome,
    logo: logoDoCanal(nome),
    url: '',
    origem: 'Guia Global FUTUFCTV',
    categoriaId: 'global-sports',
  }));

  const combinados = [...todosCanais, ...listasLocais, ...itensBaseGlobal];
  const mapa = new Map();
  for (const c of combinados) {
    const nome = limparNome(c.name);
    if (!nome) continue;
    const chave = `${nome.toLowerCase()}::${c.url || ''}`;
    if (!mapa.has(chave)) {
      mapa.set(chave, {
        ...c,
        name: nome,
        logo: logoDoCanal(nome, c.logo),
      });
    }
  }

  const unicos = Array.from(mapa.values());
  const lutasLista = unicos.filter(c => REGEX_LUTAS.test(c.name));
  const esportesLista = unicos.filter(c =>
    /\b(espn|premiere|sportv|tnt|combate|ufc|mma|bellator|pfl|boxe|boxing|futebol|football|soccer|sport|sports|esporte|esportes|dazn|sky|bein|fox|paramount|disney|prime|canal\+|eurosport|supersport|setanta|sportsnet|cbs|nba|nfl|f1|formula|champions|libertadores|brasileirao|premier\s*league|laliga|bundesliga)\b/i.test(c.name)
  );

  fs.mkdirSync(path.join(ADDON_DIR, 'data'), { recursive: true });
  fs.mkdirSync(path.join(ADDON_DIR, 'catalog', 'tv'), { recursive: true });
  fs.mkdirSync(path.join(ADDON_DIR, 'meta', 'tv'), { recursive: true });
  fs.mkdirSync(path.join(ADDON_DIR, 'stream', 'tv'), { recursive: true });

  // Salva estrutura completa de servidores e categorias
  fs.writeFileSync(
    path.join(ADDON_DIR, 'data', 'estrutura-servidores-futufctv.json'),
    JSON.stringify({ atualizadoEm: new Date().toISOString(), servidores: estruturaServidores }, null, 2)
  );

  const futMetas = esportesLista.map((c, i) => montarMeta(c, `futufctv_esp_${i + 1}`, 'Esportes & Futebol'));
  const lutasMetas = lutasLista.map((c, i) => montarMeta(c, `futufctv_lutas_${i + 1}`, 'UFC, MMA & Lutas'));
  const todosMetas = unicos.map((c, i) => montarMeta(c, `futufctv_all_${i + 1}`, 'Ao Vivo Global'));

  const destinos = [
    { file: 'catalog/tv/meu_futebol.json', metas: futMetas },
    { file: 'catalog/tv/iracema_esportes_tv_combate_ppv.json', metas: lutasMetas },
    { file: 'catalog/tv/iracema_esportes_tv.json', metas: todosMetas },
    { file: 'catalog/tv/iracema_esportes_pronto.json', metas: futMetas },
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
                name: 'FUTUFCTV • Ao Vivo',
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
    console.log(`Salvo ${d.file}: ${d.metas.length} itens com logos`);
  }

  atualizarManifest();
}

main();
