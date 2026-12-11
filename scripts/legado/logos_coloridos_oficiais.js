const fs = require('node:fs');
const path = require('node:path');

const HOME = process.env.HOME;
const ADDON_DIR = path.join(HOME, 'futufc-tv-addon');
const IRACEMA_DIR = path.join(HOME, 'iracema-esportes-render');
const META_DIR = path.join(ADDON_DIR, 'meta', 'tv');
const CAT_DIR = path.join(ADDON_DIR, 'catalog', 'tv');

const ARQUIVOS_FONTES = [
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

// Logos coloridos de referência por canal / rede
const COLOR_LOGOS = [
  { re: /\bcombate\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/38/Canal_Combate_logo.svg/512px-Canal_Combate_logo.svg.png' },
  { re: /\bufc\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/92/UFC_Logo.svg/512px-UFC_Logo.svg.png' },
  { re: /\bsportynet\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7c/SportyNet_logo.png/512px-SportyNet_logo.png' },
  { re: /\bpremiere\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/45/Premiere_FC_logo.png/512px-Premiere_FC_logo.png' },
  { re: /\b(caze|cazé|cazetv)\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4d/Caz%C3%A9TV_logo.png/512px-Caz%C3%A9TV_logo.png' },
  { re: /\bespn\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/ESPN_wordmark.svg/512px-ESPN_wordmark.svg.png' },
  { re: /\bsportv\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/53/SporTV_logo.png/512px-SporTV_logo.png' },
  { re: /\bparamount\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a5/Paramount_Plus.svg/512px-Paramount_Plus.svg.png' },
  { re: /\bbandsports?\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6b/BandSports_logo.png/512px-BandSports_logo.png' },
  { re: /\bband\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5d/Rede_Bandeirantes_logo.svg/512px-Rede_Bandeirantes_logo.svg.png' },
  { re: /\btnt\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c8/TNT_Sports_2021_logo.svg/512px-TNT_Sports_2021_logo.svg.png' },
  { re: /\bdazn\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/71/DAZN_logo.svg/512px-DAZN_logo.svg.png' },
  { re: /\bxsports?\b/i, url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/57/Television_icon.svg/512px-Television_icon.svg.png' }
];

const cineJunkRegex = /\bcine\s*premiere\b/i;

function slug(s) {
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

function collectListLogos() {
  const map = new Map();
  const add = (name, icon) => {
    const u = String(icon || '').trim();
    if (!isValidUrl(u)) return;
    // Evita imagens monocromáticas conhecidas ou bandeiras/filmes
    if (/(faz-o-eli|bw|black_white|monochrome|flag|bandeira)/i.test(u)) return;
    const base = slug(
      String(name || '')
        .replace(/\b(4k|uhd|fhd|hd|sd|h265|hevc|60fps|1080p?|720p?|432p?)\b/gi, '')
        .replace(/[\[\]()]/g, ' ')
        .trim()
    );
    if (base && !map.has(base)) map.set(base, u);
  };

  for (const fname of ARQUIVOS_FONTES) {
    const full = path.join(HOME, fname);
    if (!fs.existsSync(full)) continue;
    const text = fs.readFileSync(full, 'utf8');
    if (fname.toLowerCase().endsWith('.json')) {
      try {
        const data = JSON.parse(text);
        const walk = (node) => {
          if (!node) return;
          if (Array.isArray(node)) return node.forEach(walk);
          if (typeof node === 'object') {
            add(node.name || node.title || node.channel, node.logo || node.tvg_logo || node.poster || node.stream_icon);
            for (const v of Object.values(node)) {
              if (v && typeof v === 'object') walk(v);
            }
          }
        };
        walk(data);
      } catch {}
    } else {
      let pName = '';
      let pIcon = '';
      for (const line of text.split(/\r?\n/)) {
        const l = line.trim();
        if (l.startsWith('#EXTINF')) {
          const lm = l.match(/tvg-logo=["']([^"']*)["']/i);
          const ci = l.indexOf(',');
          pIcon = lm ? lm[1].trim() : '';
          pName = ci >= 0 ? l.slice(ci + 1).trim() : '';
        } else if (!l.startsWith('#') && isValidUrl(l)) {
          if (pName && pIcon) add(pName, pIcon);
          pName = '';
          pIcon = '';
        }
      }
    }
  }

  const xtCache = path.join(IRACEMA_DIR, 'canais-esportes-xtream.json');
  if (fs.existsSync(xtCache)) {
    try {
      const data = JSON.parse(fs.readFileSync(xtCache, 'utf8'));
      const walk = (node) => {
        if (!node) return;
        if (Array.isArray(node)) return node.forEach(walk);
        if (typeof node === 'object') {
          add(node.name || node.title || node.channel, node.logo || node.tvg_logo || node.poster || node.stream_icon);
          for (const v of Object.values(node)) {
            if (v && typeof v === 'object') walk(v);
          }
        }
      };
      walk(data);
    } catch {}
  }

  return map;
}

function pickColoredLogo(name, listLogos) {
  for (const item of COLOR_LOGOS) {
    if (item.re.test(name)) return item.url;
  }
  const cleanKey = slug(
    String(name || '')
      .replace(/\b(4k|uhd|fhd|hd|sd|h265|hevc|60fps|1080p?|720p?|432p?)\b/gi, '')
      .replace(/[\[\]()]/g, ' ')
      .replace(/\s+\d+$/, '')
      .trim()
  );
  if (cleanKey && listLogos.has(cleanKey)) return listLogos.get(cleanKey);

  return 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/57/Television_icon.svg/512px-Television_icon.svg.png';
}

(() => {
  const listLogos = collectListLogos();
  const logoById = new Map();
  const removedIds = new Set();

  if (fs.existsSync(META_DIR)) {
    for (const f of fs.readdirSync(META_DIR).filter((x) => x.endsWith('.json'))) {
      const mPath = path.join(META_DIR, f);
      try {
        const data = JSON.parse(fs.readFileSync(mPath, 'utf8'));
        const m = data?.meta;
        if (!m) continue;
        if (cineJunkRegex.test(`${m.name} ${m.description || ''}`)) {
          removedIds.add(m.id);
          fs.unlinkSync(mPath);
          const sPath = path.join(ADDON_DIR, 'stream', 'tv', f);
          if (fs.existsSync(sPath)) fs.unlinkSync(sPath);
          continue;
        }
        const logo = pickColoredLogo(m.name, listLogos);
        m.poster = logo;
        m.background = logo;
        m.logo = logo;
        fs.writeFileSync(mPath, JSON.stringify(data, null, 2));
        logoById.set(m.id, logo);
      } catch {}
    }
  }

  if (fs.existsSync(CAT_DIR)) {
    for (const cf of fs.readdirSync(CAT_DIR).filter((x) => x.endsWith('.json'))) {
      const cPath = path.join(CAT_DIR, cf);
      try {
        const cData = JSON.parse(fs.readFileSync(cPath, 'utf8'));
        if (Array.isArray(cData.metas)) {
          cData.metas = cData.metas
            .filter((m) => !removedIds.has(m.id) && !cineJunkRegex.test(`${m.name} ${m.description || ''}`))
            .map((m) => {
              const logo = logoById.get(m.id) || pickColoredLogo(m.name, listLogos);
              return { ...m, poster: logo, background: logo, logo };
            });
          fs.writeFileSync(cPath, JSON.stringify(cData, null, 2));
        }
      } catch {}
    }
  }

  console.log(`Logos coloridos aplicados em ${logoById.size} canais (${removedIds.size} itens de Cine Premiere removidos).`);
})();
