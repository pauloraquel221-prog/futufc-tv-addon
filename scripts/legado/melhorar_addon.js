const fs = require('node:fs');
const path = require('node:path');

const ADDON_DIR = process.cwd();
const META_DIR = path.join(ADDON_DIR, 'meta', 'tv');
const STREAM_DIR = path.join(ADDON_DIR, 'stream', 'tv');
const CAT_DIR = path.join(ADDON_DIR, 'catalog', 'tv');
const LOGOS_DIR = path.join(ADDON_DIR, 'assets', 'logos');

const LOGO_MAP = [
  { re: /\bufc\s*24\b/i, file: 'logo_ufc24.svg' },
  { re: /\b(ufc|fight\s*pass)\b/i, file: 'logo_ufc.svg' },
  { re: /\bpfl\b/i, file: 'logo_pfl.svg' },
  { re: /\bbellator\b/i, file: 'logo_bellator.svg' },
  { re: /\bcombate\b/i, file: 'logo_combate.svg' },
  { re: /\b(mma|boxe|boxing|fight|luta|ksw|rizin|oktagon|bkfc|one)\b/i, file: 'logo_mma.svg' },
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

function detectQuality(text) {
  const s = String(text || '');
  if (/\b(4k|uhd|2160p?)\b/i.test(s)) return { tag: '4K UHD', rank: 4 };
  if (/\b(fhd|1080p?|60fps)\b/i.test(s)) return { tag: 'FHD 1080p', rank: 3 };
  if (/\b(hd|720p?)\b/i.test(s)) return { tag: 'HD 720p', rank: 2 };
  return { tag: 'SD/AUTO', rank: 1 };
}

function resolveBestLogo(metaName, currentPoster) {
  const p = String(currentPoster || '').trim();
  const hasGoodRemoteLogo = /^https?:\/\//i.test(p) && !/(flag|bandeira|television_icon)/i.test(p);
  if (hasGoodRemoteLogo) return p;

  for (const item of LOGO_MAP) {
    if (item.re.test(metaName)) {
      const localPath = path.join(LOGOS_DIR, item.file);
      if (fs.existsSync(localPath)) return `./assets/logos/${item.file}`;
    }
  }

  if (fs.existsSync(path.join(LOGOS_DIR, 'logo_esportes.svg'))) return './assets/logos/logo_esportes.svg';
  return './assets/logos/logo_tv.svg';
}

function buildStreamHeaders(url) {
  try {
    const u = new URL(url);
    return {
      'User-Agent': 'VLC/3.0.20 LibVLC/3.0.20',
      'Referer': `${u.origin}/`,
      'Origin': u.origin
    };
  } catch {
    return { 'User-Agent': 'VLC/3.0.20 LibVLC/3.0.20' };
  }
}

(() => {
  if (!fs.existsSync(META_DIR) || !fs.existsSync(STREAM_DIR)) {
    console.log('Pastas meta/tv ou stream/tv nao encontradas.');
    return;
  }

  const metaFiles = fs.readdirSync(META_DIR).filter((f) => f.endsWith('.json'));
  const qualityById = new Map();
  const posterById = new Map();

  for (const f of metaFiles) {
    const id = f.replace(/\.json$/i, '');
    const mPath = path.join(META_DIR, f);
    const sPath = path.join(STREAM_DIR, f);

    let mData = null;
    try { mData = JSON.parse(fs.readFileSync(mPath, 'utf8')); } catch {}
    if (!mData?.meta) continue;

    let streams = [];
    if (fs.existsSync(sPath)) {
      try { streams = JSON.parse(fs.readFileSync(sPath, 'utf8')).streams || []; } catch {}
    }

    const enrichedStreams = streams
      .filter((st) => st?.url)
      .map((st) => {
        const q = detectQuality(`${mData.meta.name} ${st.title || ''} ${st.name || ''} ${st.url}`);
        const headers = buildStreamHeaders(st.url);
        return {
          ...st,
          name: st.name.includes(q.tag) ? st.name : `${st.name} • ${q.tag}`,
          _rank: q.rank,
          _tag: q.tag,
          behaviorHints: {
            ...(st.behaviorHints || {}),
            proxyHeaders: { request: headers }
          }
        };
      })
      .sort((a, b) => b._rank - a._rank);

    const bestQ = enrichedStreams[0]?._tag || detectQuality(mData.meta.name).tag;
    const cleanStreams = enrichedStreams.map(({ _rank, _tag, ...rest }) => rest);

    if (fs.existsSync(sPath)) {
      fs.writeFileSync(sPath, JSON.stringify({ streams: cleanStreams }, null, 2));
    }

    const bestLogo = resolveBestLogo(mData.meta.name, mData.meta.poster);
    const baseDesc = String(mData.meta.description || 'Ao vivo').replace(/\s*•\s*(4K UHD|FHD 1080p|HD 720p|SD\/AUTO)$/i, '');

    mData.meta.poster = bestLogo;
    mData.meta.background = bestLogo;
    mData.meta.logo = bestLogo;
    mData.meta.description = `${baseDesc} • ${bestQ}`;

    fs.writeFileSync(mPath, JSON.stringify(mData, null, 2));
    qualityById.set(id, bestQ);
    posterById.set(id, bestLogo);
  }

  if (fs.existsSync(CAT_DIR)) {
    for (const cf of fs.readdirSync(CAT_DIR).filter((f) => f.endsWith('.json'))) {
      const cPath = path.join(CAT_DIR, cf);
      try {
        const cData = JSON.parse(fs.readFileSync(cPath, 'utf8'));
        if (Array.isArray(cData.metas)) {
          cData.metas = cData.metas.map((m) => {
            const q = qualityById.get(m.id) || detectQuality(m.name).tag;
            const logo = posterById.get(m.id) || resolveBestLogo(m.name, m.poster);
            const baseDesc = String(m.description || 'Ao vivo').replace(/\s*•\s*(4K UHD|FHD 1080p|HD 720p|SD\/AUTO)$/i, '');
            return {
              ...m,
              poster: logo,
              background: logo,
              logo,
              description: `${baseDesc} • ${q}`
            };
          });
          fs.writeFileSync(cPath, JSON.stringify(cData, null, 2));
        }
      } catch {}
    }
  }

  console.log(`Melhorias aplicadas em ${metaFiles.length} canais (logos, resolucao e headers).`);
})();
