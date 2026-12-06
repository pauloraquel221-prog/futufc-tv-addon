const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const { buildStreamHeaders, prepararUrlStream } = require('./proxy_stream_helper');

const HOME = process.env.HOME || os.homedir();
const ADDON_DIR = __dirname;
const META_DIR = path.join(ADDON_DIR, 'meta', 'tv');
const STREAM_DIR = path.join(ADDON_DIR, 'stream', 'tv');
const CAT_DIR = path.join(ADDON_DIR, 'catalog', 'tv');

const CONFIG = Object.freeze({
  PORT: process.env.PORT || '7000',
  M3U_URL: process.env.M3U_URL || './playlist-real-full.m3u',
  TMDB_API_KEY: process.env.TMDB_API_KEY || '12a263eb78c5a66bf238a09bf48a413b',
  TMDB_LANGUAGE: process.env.TMDB_LANGUAGE || 'pt-BR',
  CONTENT_PROFILE: process.env.CONTENT_PROFILE || 'clean',
  CACHE_TTL_MS: Number(process.env.CACHE_TTL_MS || 900000),
  CATALOG_LIMIT: Number(process.env.CATALOG_LIMIT || 0),
  MAX_M3U_ITEMS: Number(process.env.MAX_M3U_ITEMS || 0),
  XTREAM_TIMEOUT_MS: Number(process.env.XTREAM_TIMEOUT_MS || 8000),
  LIVE_TV_API_BASE: String(process.env.LIVE_TV_API_BASE || 'https://api.reidoscanais.my').replace(/\/$/, ''),
  LIVE_TV_CACHE_MS: Number(process.env.LIVE_TV_CACHE_MS || 300000),
  LIVE_TV_RESOLVE_CACHE_MS: Number(process.env.LIVE_TV_RESOLVE_CACHE_MS || 600000),
  LIVE_TV_MAX_CAPTURE_PAGES: Number(process.env.LIVE_TV_MAX_CAPTURE_PAGES || 8),
  LIVE_TV_PAGE_TIMEOUT_MS: Number(process.env.LIVE_TV_PAGE_TIMEOUT_MS || 6000),
  PROVIDER_RESOLVER_TIMEOUT_MS: Number(process.env.PROVIDER_RESOLVER_TIMEOUT_MS || 12000),
  PROVIDER_RESOLVER_MAX_HTML_BYTES: Number(process.env.PROVIDER_RESOLVER_MAX_HTML_BYTES || 1000000),
  PROVIDER_RESOLVER_MAX_IFRAME_DEPTH: Number(process.env.PROVIDER_RESOLVER_MAX_IFRAME_DEPTH || 2),
  PROVIDER_RESOLVER_MAX_PAGES: Number(process.env.PROVIDER_RESOLVER_MAX_PAGES || 8),
  REI_HLS_PROXY_BASE: String(process.env.REI_HLS_PROXY_BASE || '').replace(/\/$/, ''),
  REI_HLS_DIR: path.join(os.tmpdir(), 'futufc-rei-hls')
});

const OFFICIAL_COLOR_LOGOS = [
  { re: /\bcombate\b/i, url: 'https://img.faz-o-eli.online/combate.png' },
  { re: /\b(caze|cazé|cazetv)\b/i, url: 'https://img.faz-o-eli.online/cazetv.png' },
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

function isAllowedReiMediaUrl(value) {
  try {
    const host = new URL(value).hostname.toLowerCase();
    return /^(atlas\.mediastream\.best|asgard\.fastimg\.live)$/i.test(host);
  } catch {
    return false;
  }
}

function decodeBase64Url(value) {
  return Buffer.from(String(value || ''), 'base64url').toString('utf8');
}

function encodeBase64Url(value) {
  return Buffer.from(String(value || ''), 'utf8').toString('base64url');
}

function extractReiTransportStream(segment) {
  const buf = Buffer.isBuffer(segment) ? segment : Buffer.from(segment);
  const pngEnd = buf.indexOf(Buffer.from('IEND'));
  if (pngEnd < 0) return null;
  const payload = buf.subarray(pngEnd + 8);
  if (payload[0] !== 0x47 || payload.length < 188 * 2 || payload[188] !== 0x47) return null;
  return payload;
}

function reiPlaylistSegments(playlist, sourceUrl) {
  const lines = String(playlist || '').split(/\r?\n/);
  const segments = [];
  for (let i = 0; i + 1 < lines.length; i += 1) {
    if (!lines[i].startsWith('#EXTINF:') || !lines[i + 1].trim()) continue;
    segments.push(new URL(lines[i + 1].trim(), sourceUrl).toString());
    i += 1;
  }
  return segments;
}

function reiProxyUrl(option) {
  if (!CONFIG.REI_HLS_PROXY_BASE || !/rei\s*emb/i.test(String(option?.label || ''))) {
    return null;
  }
  const source = encodeURIComponent(encodeBase64Url(option.url || ''));
  const referer = encodeURIComponent(encodeBase64Url(option.referer || ''));
  return `${CONFIG.REI_HLS_PROXY_BASE}/rei-hls.m3u8?source=${source}&referer=${referer}`;
}

function prioritizeEmbedCanais(options) {
  return [...(options || [])].sort((a, b) => {
    const aRank = /emb\s*canais/i.test(String(a?.label || '')) ? 0 : 1;
    const bRank = /emb\s*canais/i.test(String(b?.label || '')) ? 0 : 1;
    return aRank - bRank;
  });
}

function createReiJobId() {
  return crypto.randomBytes(12).toString('hex');
}

function resolveOfficialColorLogo(name, currentLogo) {
  const cur = String(currentLogo || '').trim();
  const isValid = /^https?:\/\/[^\s"'<>]+$/i.test(cur);
  const isBad = /(cine\s*premiere|flag|bandeira|television_icon|bw|black_white|monochrome)/i.test(cur);

  if (isValid && !isBad) return cur;

  for (const item of OFFICIAL_COLOR_LOGOS) {
    if (item.re.test(String(name || ''))) return item.url;
  }
  return 'https://img.faz-o-eli.online/combate.png';
}

function applyOfficialLogosEverywhere() {
  const logoById = new Map();

  if (fs.existsSync(META_DIR)) {
    for (const f of fs.readdirSync(META_DIR).filter((x) => x.endsWith('.json'))) {
      const full = path.join(META_DIR, f);
      try {
        const data = JSON.parse(fs.readFileSync(full, 'utf8'));
        if (!data?.meta) continue;
        const logo = resolveOfficialColorLogo(data.meta.name, data.meta.poster || data.meta.logo);
        data.meta.poster = logo;
        data.meta.background = logo;
        data.meta.logo = logo;
        fs.writeFileSync(full, JSON.stringify(data, null, 2));
        logoById.set(data.meta.id, logo);
      } catch {}
    }
  }

  if (fs.existsSync(CAT_DIR)) {
    for (const cf of fs.readdirSync(CAT_DIR).filter((x) => x.endsWith('.json'))) {
      const full = path.join(CAT_DIR, cf);
      try {
        const cData = JSON.parse(fs.readFileSync(full, 'utf8'));
        if (Array.isArray(cData.metas)) {
          cData.metas = cData.metas.map((m) => {
            const logo = logoById.get(m.id) || resolveOfficialColorLogo(m.name, m.poster || m.logo);
            return { ...m, poster: logo, background: logo, logo };
          });
          fs.writeFileSync(full, JSON.stringify(cData, null, 2));
        }
      } catch {}
    }
  }

  return logoById.size;
}

module.exports = {
  HOME,
  ADDON_DIR,
  META_DIR,
  STREAM_DIR,
  CAT_DIR,
  CONFIG,
  isAllowedReiMediaUrl,
  decodeBase64Url,
  encodeBase64Url,
  extractReiTransportStream,
  reiPlaylistSegments,
  reiProxyUrl,
  prioritizeEmbedCanais,
  createReiJobId,
  resolveOfficialColorLogo,
  applyOfficialLogosEverywhere,
  buildStreamHeaders,
  prepararUrlStream
};
