process.on('unhandledRejection', () => {});
process.on('uncaughtException', (err) => {
  if (err && (err.name === 'AbortError' || /abort/i.test(String(err.message || '')))) return;
});

const fs = require('node:fs');
const path = require('node:path');

const HOME = process.env.HOME;
const ADDON_DIR = path.join(HOME, 'futufc-tv-addon');
const IRACEMA_DIR = path.join(HOME, 'iracema-esportes-render');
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

const LOGO_MAP = [
  { re: /\bufc\s*24\b/i, file: 'logo_ufc24.svg' },
  { re: /\b(ufc|fight\s*pass)\b/i, file: 'logo_ufc.svg' },
  { re: /\bpfl\b/i, file: 'logo_pfl.svg' },
  { re: /\bbellator\b/i, file: 'logo_bellator.svg' },
  { re: /\bcombate\b/i, file: 'logo_combate.svg' },
  { re: /\b(fight\s*music\s*show|fms|mma|boxe|boxing|fight|luta|ksw|rizin|oktagon|bkfc|one)\b/i, file: 'logo_mma.svg' },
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

const adultRegex = /(porn|xxx|adult|sex|anal|bbc|spank|babes?|milf|hentai|erotic|erotico|erótico|nude|fetish|bdsm|swinger|playboy|brazzers|xvideos|redtube|youporn|cam4|chaturbate|stripchat|onlyfans|fansly|lesbian|gay|incest|shemale|trans|escort|putaria|sacanagem|sexo|pelada|safad)/i;
const movieOrVodRegex = /\b(cine\s*premiere|filmes?|movies?|series?|séries?|temporada\s*\d+|episodios?|episódios?|s\d{1,2}\s*e\d{1,2}|novelas?|animes?|desenhos?|cartoons?|kids?|infantil|documentarios?|documentários?|dublado|legendado|lancamentos?|lançamentos?|cinema|bluray|bdrip|brrip|web-?dl|webrip|camrip|hdcam|dvdrip)\b/i;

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

function resolveLogo(name, icon) {
  const u = String(icon || '').trim();
  const isFlag = /(flag|bandeira|television_icon|\b(us|uk|gb|de|fr|es|it|pt|br|ar|ca|mx|cl)\.(png|jpg|jpeg|webp|svg))/i.test(u);
  if (isValidUrl(u) && !isFlag) return u;
  for (const item of LOGO_MAP) {
    if (item.re.test(name) && fs.existsSync(path.join(LOGOS_DIR, item.file))) {
      return `./assets/logos/${item.file}`;
    }
  }
  return fs.existsSync(path.join(LOGOS_DIR, 'logo_esportes.svg')) ? './assets/logos/logo_esportes.svg' : './assets/logos/logo_tv.svg';
}

function detectQuality(text) {
  const s = String(text || '');
  if (/\b(4k|uhd|2160p?)\b/i.test(s)) return '4K UHD';
  if (/\b(fhd|1080p?|60fps)\b/i.test(s)) return 'FHD 1080p';
  if (/\b(hd|720p?)\b/i.test(s)) return 'HD 720p';
  return 'SD/AUTO';
}

function buildHeaders(url) {
  const headers = { 'User-Agent': 'VLC/3.0.20 LibVLC/3.0.20' };
  try {
    const parsed = new URL(url);
    headers.Referer = `${parsed.origin}/`;
    headers.Origin = parsed.origin;
  } catch {}
  return headers;
}

function parseFile(fullPath, tag) {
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
          if (isValidUrl(url) && name && !adultRegex.test(`${name} ${cat}`) && !movieOrVodRegex.test(`${name} ${cat}`)) {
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
      if (pName && !adultRegex.test(`${pName} ${pGroup}`) && !movieOrVodRegex.test(`${pName} ${pGroup}`)) {
        rows.push({ name: pName, category: pGroup || tag, url: line, icon: pIcon, src: tag });
      }
      pName = '';
      pIcon = '';
      pGroup = '';
    }
  }
  return rows;
}

async function isReachable(url, timeoutMs = 4000) {
  let timer = null;
  try {
    const ctrl = new AbortController();
    timer = setTimeout(() => { try { ctrl.abort(); } catch {} }, timeoutMs);
    const res = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      signal: ctrl.signal,
      headers: buildHeaders(url)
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

(async () => {
  console.log('====================================================');
  console.log('PASSO 2: BUSCANDO FALTANTES + FIGHT MUSIC SHOW (FMS)');
  console.log('====================================================');

  fs.mkdirSync(RELATORIO_DIR, { recursive: true });
  const baseFaltantes = fs.existsSync(FALTANTES_FILE)
    ? fs.readFileSync(FALTANTES_FILE, 'utf8').split(/\r?\n/).map((s) => s.trim()).filter(Boolean)
    : [];

  for (const extraTerm of ['Fight Music Show', 'FMS']) {
    if (!baseFaltantes.some((x) => slug(x) === slug(extraTerm))) {
      baseFaltantes.unshift(extraTerm);
    }
  }

  const poolExtra = [];
  for (const fname of ARQUIVOS_OUTRAS_FONTES) {
    const full = path.join(HOME, fname);
    const tag = fname.replace(/\.(m3u8?|json)$/i, '').toUpperCase();
    const parsed = parseFile(full, tag);
    if (parsed.length > 0) poolExtra.push(...parsed);
  }

  const espXtream = path.join(IRACEMA_DIR, 'canais-esportes-xtream.json');
  if (fs.existsSync(espXtream)) {
    poolExtra.push(...parseFile(espXtream, 'XTREAM_CACHE'));
  }

  const candidatos = [];
  const seenUrl = new Set();
  for (const row of poolExtra) {
    if (seenUrl.has(row.url)) continue;
    const sRow = slug(row.name);
    const matchedAlvo = baseFaltantes.find((alvo) => {
      const sAlvo = slug(alvo);
      if (sAlvo === 'fms') {
        return /\b(fms|fight\s*music\s*show)\b/i.test(`${row.name} ${row.category}`);
      }
      return sAlvo.length >= 2 && (sRow === sAlvo || sRow.includes(sAlvo));
    });
    if (matchedAlvo) {
      seenUrl.add(row.url);
      candidatos.push({ ...row, matchedAlvo });
    }
  }

  console.log(`Candidatos encontrados nas outras fontes: ${candidatos.length}. Testando links...`);
  const flags = await runPool(candidatos, 24, (c) => isReachable(c.url, 4000));
  const vivosExtra = candidatos.filter((_, i) => flags[i]);
  console.log(`Links vivos resgatados: ${vivosExtra.length}`);

  const mainCatPath = path.join(CAT_DIR, 'iracema_esportes_tv.json');
  const mainData = fs.existsSync(mainCatPath) ? JSON.parse(fs.readFileSync(mainCatPath, 'utf8')) : { metas: [] };
  const metas = Array.isArray(mainData.metas) ? [...mainData.metas] : [];
  const existingNameSlugs = new Set(metas.map((m) => slug(m.name)));

  const resgatados = [];
  let addedCount = 0;

  for (const item of vivosExtra) {
    const baseName = item.name;
    const nSlug = slug(baseName) || 'canal_extra';
    const id = `iracema_esportes_extra_${addedCount + 1}_${nSlug.slice(0, 26)}`;
    const poster = resolveLogo(baseName, item.icon);
    const q = detectQuality(`${baseName} ${item.url}`);
    const meta = {
      id,
      type: 'tv',
      name: baseName,
      poster,
      background: poster,
      logo: poster,
      posterShape: 'square',
      description: `${item.category} • ${item.src} • ${q}`,
      genres: [item.category || 'Esportes']
    };
    const streams = [{
      name: `${item.src} [RESGATADO] • ${q}`,
      title: baseName,
      url: item.url,
      behaviorHints: { proxyHeaders: { request: buildHeaders(item.url) } }
    }];

    fs.writeFileSync(path.join(META_DIR, `${id}.json`), JSON.stringify({ meta }, null, 2));
    fs.writeFileSync(path.join(STREAM_DIR, `${id}.json`), JSON.stringify({ streams }, null, 2));
    metas.push(meta);
    existingNameSlugs.add(nSlug);
    addedCount += 1;
    if (!resgatados.includes(item.matchedAlvo)) resgatados.push(item.matchedAlvo);
  }

  const aindaFaltantes = baseFaltantes.filter((alvo) => {
    const sAlvo = slug(alvo);
    if (sAlvo === 'fms') {
      return !metas.some((m) => /\b(fms|fight\s*music\s*show)\b/i.test(`${m.name} ${m.description}`));
    }
    return !Array.from(existingNameSlugs).some((k) => k === sAlvo || k.includes(sAlvo));
  });

  const isFight = (m) => /\b(ufc|combate|pfl|bellator|mma|boxe|boxing|fight|fight\s*music\s*show|fms|luta|wwe|kickboxing|muay|ksw|rizin|oktagon|bkfc|one|triller|fite)\b/i.test(`${m.name} ${m.description}`);
  const is4K = (m) => /\b(4k|uhd|fhd|1080|60fps)\b/i.test(`${m.name} ${m.description}`);
  const isBR = (m) => /\b(sportv|premiere|espn|band|bandsports|globo|sbt|record|caze|cazé|goat|getv|nosso futebol|sportynet|xsports|paramount|dazn|tnt|space|combate|fight\s*music\s*show|fms|flatv|palmeiras|corinthians|santos|brasileirao|brasileirão|libertadores|sul-americana|copa)\b/i.test(`${m.name} ${m.description}`);

  fs.writeFileSync(mainCatPath, JSON.stringify({ metas }, null, 2));
  fs.writeFileSync(path.join(CAT_DIR, 'iracema_esportes_tv_combate_ppv.json'), JSON.stringify({ metas: metas.filter(isFight) }, null, 2));
  fs.writeFileSync(path.join(CAT_DIR, 'iracema_esportes_tv_top_br.json'), JSON.stringify({ metas: metas.filter(isBR) }, null, 2));
  fs.writeFileSync(path.join(CAT_DIR, 'iracema_esportes_tv_ultra_4k.json'), JSON.stringify({ metas: metas.filter(is4K) }, null, 2));
  fs.writeFileSync(path.join(CAT_DIR, 'iracema_esportes_tv_td.json'), JSON.stringify({ metas }, null, 2));

  fs.writeFileSync(path.join(RELATORIO_DIR, 'resgatados_outras_fontes.txt'), resgatados.join('\n') + '\n');
  fs.writeFileSync(FALTANTES_FILE, aindaFaltantes.join('\n') + '\n');

  console.log('\n====================================================');
  console.log('RESUMO DO PASSO 2 (COM FMS / FIGHT MUSIC SHOW)');
  console.log('====================================================');
  console.log(`Total geral de canais nos catalogos: ${metas.length} (+${addedCount} adicionados)`);
  console.log(`Itens da lista resgatados: ${resgatados.length}`);
  console.log(`Ainda faltantes: ${aindaFaltantes.length}`);
  console.log(`FMS / Fight Music Show presente nos catalogos: ${metas.some((m) => /\b(fms|fight\s*music\s*show)\b/i.test(`${m.name} ${m.description}`)) ? 'SIM' : 'NAO (entrou na lista de faltantes)'}`);
})();
