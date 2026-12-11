const fs = require('node:fs');
const path = require('node:path');

const HOME = process.env.HOME;
const ADDON_DIR = path.join(HOME, 'futufc-tv-addon');
const IRACEMA_DIR = path.join(HOME, 'iracema-esportes-render');
const EMBED_JSON = path.join(IRACEMA_DIR, 'embedTV.json');
const META_DIR = path.join(ADDON_DIR, 'meta', 'tv');
const CAT_DIR = path.join(ADDON_DIR, 'catalog', 'tv');
const RAW_BASE = 'https://raw.githubusercontent.com/pauloraquel221-prog/futufc-tv-addon/main/assets/logos';

function normKey(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '');
}

function loadEmbedMap() {
  const map = new Map();
  if (!fs.existsSync(EMBED_JSON)) return map;
  try {
    const raw = JSON.parse(fs.readFileSync(EMBED_JSON, 'utf8'));
    const walk = (node) => {
      if (!node) return;
      if (Array.isArray(node)) return node.forEach(walk);
      if (typeof node === 'object') {
        const img = String(node.image || node.logo || node.poster || '').trim();
        if (/^https?:\/\/img\.faz-o-eli\.online\/.+\.(png|jpg|jpeg|webp)$/i.test(img)) {
          for (const k of [node.id, node.name, node.title, node.channel]) {
            const nk = normKey(k);
            if (nk && !map.has(nk)) map.set(nk, img);
          }
        }
        for (const v of Object.values(node)) {
          if (v && typeof v === 'object') walk(v);
        }
      }
    };
    walk(raw);
  } catch {}
  return map;
}

const SLUG_TO_IRACEMA_IMG = [
  { re: /\bcombate\b/i, url: 'https://img.faz-o-eli.online/combate.png' },
  { re: /\b(caze|caze1|caze2|caze3|cazetv)\b/i, url: 'https://img.faz-o-eli.online/cazetv.png' },
  { re: /\bbandsports?\b/i, url: 'https://img.faz-o-eli.online/bandsports.png' },
  { re: /\bband\b/i, url: 'https://img.faz-o-eli.online/band.png' },
  { re: /\bpremiere\b/i, url: 'https://img.faz-o-eli.online/premiere.png' },
  { re: /\bsportv\b/i, url: 'https://img.faz-o-eli.online/sportv.png' },
  { re: /\bespn\b/i, url: 'https://img.faz-o-eli.online/espn.png' },
  { re: /\bufc\b/i, url: 'https://img.faz-o-eli.online/ufc.png' },
  { re: /\bdazn\b/i, url: 'https://img.faz-o-eli.online/dazn.png' },
  { re: /\bparamount\b/i, url: 'https://img.faz-o-eli.online/paramount.png' },
  { re: /\btnt\b/i, url: 'https://img.faz-o-eli.online/tnt.png' },
  { re: /\bspace\b/i, url: 'https://img.faz-o-eli.online/space.png' },
  { re: /\bsportynet\b/i, url: 'https://img.faz-o-eli.online/sportynet.png' },
  { re: /\bxsports?\b/i, url: 'https://img.faz-o-eli.online/xsports.png' },
  { re: /\bglobo\b/i, url: 'https://img.faz-o-eli.online/globo.png' },
  { re: /\bsbt\b/i, url: 'https://img.faz-o-eli.online/sbt.png' },
  { re: /\brecord\b/i, url: 'https://img.faz-o-eli.online/record.png' }
];

function resolveIracemaLogo(name, currentLogo, embedMap) {
  const cleanName = String(name || '')
    .replace(/\b(4k|uhd|fhd|hd|sd|h265|hevc|60fps|1080p?|720p?)\b/gi, '')
    .replace(/[\[\]()]/g, ' ')
    .replace(/\s+\d+$/, '')
    .trim();

  const nk = normKey(cleanName);
  if (nk && embedMap.has(nk)) {
    return embedMap.get(nk);
  }

  for (const item of SLUG_TO_IRACEMA_IMG) {
    if (item.re.test(cleanName)) return item.url;
  }

  const cur = String(currentLogo || '').trim();
  const bad = !cur || /(flag|bandeira|television_icon|alita|aguia|combate_final|pilotos|posto|shootfighter|lego|dance\s*tv|simone|tim\s*music)/i.test(cur);
  if (!bad && /^https?:\/\//i.test(cur)) return cur;

  return `${RAW_BASE}/logo_esportes.svg`;
}

(() => {
  const embedMap = loadEmbedMap();
  const logoById = new Map();

  if (fs.existsSync(META_DIR)) {
    for (const f of fs.readdirSync(META_DIR).filter((x) => x.endsWith('.json'))) {
      const mPath = path.join(META_DIR, f);
      try {
        const data = JSON.parse(fs.readFileSync(mPath, 'utf8'));
        if (data?.meta) {
          const logo = resolveIracemaLogo(data.meta.name, data.meta.poster || data.meta.logo, embedMap);
          data.meta.poster = logo;
          data.meta.background = logo;
          data.meta.logo = logo;
          fs.writeFileSync(mPath, JSON.stringify(data, null, 2));
          logoById.set(data.meta.id, logo);
        }
      } catch {}
    }
  }

  if (fs.existsSync(CAT_DIR)) {
    for (const cf of fs.readdirSync(CAT_DIR).filter((x) => x.endsWith('.json'))) {
      const cPath = path.join(CAT_DIR, cf);
      try {
        const cData = JSON.parse(fs.readFileSync(cPath, 'utf8'));
        if (Array.isArray(cData.metas)) {
          cData.metas = cData.metas.map((m) => {
            const logo = logoById.get(m.id) || resolveIracemaLogo(m.name, m.poster || m.logo, embedMap);
            return { ...m, poster: logo, background: logo, logo };
          });
          fs.writeFileSync(cPath, JSON.stringify(cData, null, 2));
        }
      } catch {}
    }
  }

  console.log(`Logos do Iracema aplicados em ${logoById.size} canais.`);
  const main = JSON.parse(fs.readFileSync(path.join(CAT_DIR, 'iracema_esportes_tv.json'), 'utf8'));
  console.log('1º canal:', main.metas?.[0]?.name, '->', main.metas?.[0]?.poster);
})();
