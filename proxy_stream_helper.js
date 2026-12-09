const DEFAULT_UA = 'VLC/3.0.20 LibVLC/3.0.20';
const PROXY_URL = String(process.env.STREAM_PROXY_URL || '').replace(/\/+$/, '');
const PROXY_KEY = String(process.env.STREAM_PROXY_KEY || '');
const PRECISA_PROXY = /papacito\.cfd|highfly\.to|oneplayfastpro\.xyz/i;

function originOf(rawUrl) {
  try {
    return new URL(rawUrl).origin;
  } catch {
    return '';
  }
}

function buildStreamHeaders(rawUrl, extra = {}) {
  const origin = originOf(rawUrl);
  const headers = {
    'User-Agent': extra['User-Agent'] || DEFAULT_UA,
    ...(origin ? { Referer: `${origin}/`, Origin: origin } : {}),
    ...extra
  };
  return headers;
}

function prepararUrlStream(rawUrl, headers = null) {
  let u = String(rawUrl || '').trim();
  if (!u) return u;
  if (/minhamelhordns\.vip/i.test(u) && !/\.m3u8(\?|$)/i.test(u)) {
    u += '.m3u8';
  }
  const hs = headers && Object.keys(headers).length ? headers : null;
  if (PROXY_URL && (hs || PRECISA_PROXY.test(u))) {
    const qs = new URLSearchParams();
    if (PROXY_KEY) qs.set('k', PROXY_KEY);
    if (hs) qs.set('h', JSON.stringify(hs));
    qs.set('u', u);
    return `${PROXY_URL}/px?${qs.toString()}`;
  }
  return u;
}

module.exports = {
  DEFAULT_UA,
  originOf,
  buildStreamHeaders,
  prepararUrlStream
};
