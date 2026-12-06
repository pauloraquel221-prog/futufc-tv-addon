const { buildStreamHeaders } = require('./proxy_stream_helper');

const MIN_BUFFER_BYTES = Number(process.env.MIN_BUFFER_BYTES || 262144);
const PREFETCH_COUNT = Number(process.env.PREFETCH_COUNT || 2);

function criarRouterProxy() {
  let express;
  try {
    express = require('express');
  } catch {
    express = null;
  }

  const prefetchCache = new Map();

  function getPrefetched(url, headers) {
    const key = url;
    if (prefetchCache.has(key)) return prefetchCache.get(key);

    const promise = (async () => {
      const ac = new AbortController();
      const timer = setTimeout(() => { try { ac.abort(); } catch {} }, 12000);
      try {
        const res = await fetch(url, { headers, redirect: 'follow', signal: ac.signal });
        clearTimeout(timer);
        if (!res.ok) return null;
        const buf = Buffer.from(await res.arrayBuffer());
        return { status: res.status, contentType: res.headers.get('content-type') || '', buf };
      } catch {
        clearTimeout(timer);
        return null;
      } finally {
        setTimeout(() => prefetchCache.delete(key), 25000);
      }
    })();

    prefetchCache.set(key, promise);
    return promise;
  }

  async function handleProxyRequest(req, res) {
    const parsedUrl = new URL(req.originalUrl || req.url, `http://${req.headers.host || 'localhost'}`);
    const query = req.query || Object.fromEntries(parsedUrl.searchParams.entries());
    const targetUrl = String(query.u || '').trim();

    if (!/^https?:\/\//i.test(targetUrl)) {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      return res.end(JSON.stringify({ error: 'URL inválida em ?u=' }));
    }

    let extraHeaders = {};
    if (query.h) {
      try {
        const parsed = JSON.parse(String(query.h));
        if (parsed && typeof parsed === 'object') extraHeaders = parsed;
      } catch {}
    }

    const headers = buildStreamHeaders(targetUrl, extraHeaders);
    const ac = new AbortController();
    const timeout = setTimeout(() => { try { ac.abort(); } catch {} }, 15000);

    req.on('close', () => {
      clearTimeout(timeout);
      try { ac.abort(); } catch {}
    });

    try {
      const upstream = await fetch(targetUrl, {
        headers,
        redirect: 'follow',
        signal: ac.signal
      });
      clearTimeout(timeout);

      if (!upstream.ok || !upstream.body) {
        res.statusCode = upstream.status || 502;
        return res.end();
      }

      const contentType = upstream.headers.get('content-type') || '';
      const isM3u8 = /\.m3u8(?:$|[?#])/i.test(targetUrl) || /mpegurl/i.test(contentType);

      if (isM3u8) {
        const text = await upstream.text();
        const baseProto = req.headers['x-forwarded-proto'] || (req.socket && req.socket.encrypted ? 'https' : 'http');
        const baseHost = req.headers['x-forwarded-host'] || req.headers.host || 'localhost';
        const proxyPrefix = `${baseProto}://${baseHost}/proxy`;
        const hParam = query.h ? `&h=${encodeURIComponent(String(query.h))}` : '';

        const segmentUrls = [];
        const reescrito = text
          .split(/\r?\n/)
          .map((line) => {
            const trimmed = line.trim();
            if (!trimmed || trimmed.startsWith('#')) return line;
            try {
              const absUrl = new URL(trimmed, targetUrl).toString();
              segmentUrls.push(absUrl);
              return `${proxyPrefix}?u=${encodeURIComponent(absUrl)}${hParam}`;
            } catch {
              return line;
            }
          })
          .join('\n');

        for (const segUrl of segmentUrls.slice(0, PREFETCH_COUNT)) {
          getPrefetched(segUrl, headers).catch(() => {});
        }

        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/vnd.apple.mpegurl; charset=utf-8');
        res.setHeader('Access-Control-Allow-Origin', '*');
        return res.end(reescrito);
      }

      const cached = await getPrefetched(targetUrl, headers);
      if (cached && cached.buf && cached.buf.length > 0) {
        res.statusCode = cached.status || 200;
        if (cached.contentType) res.setHeader('Content-Type', cached.contentType);
        res.setHeader('Access-Control-Allow-Origin', '*');
        return res.end(cached.buf);
      }

      res.statusCode = upstream.status;
      if (contentType) res.setHeader('Content-Type', contentType);
      res.setHeader('Access-Control-Allow-Origin', '*');

      const chunks = [];
      let bufferedBytes = 0;
      const reader = upstream.body.getReader();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = Buffer.from(value);
        chunks.push(chunk);
        bufferedBytes += chunk.length;

        if (bufferedBytes >= MIN_BUFFER_BYTES && !res.writableEnded) {
          const flushBuf = Buffer.concat(chunks);
          chunks.length = 0;
          bufferedBytes = 0;
          const ok = res.write(flushBuf);
          if (!ok) await new Promise((resolve) => res.once('drain', resolve));
        }
      }

      if (chunks.length > 0 && !res.writableEnded) {
        res.write(Buffer.concat(chunks));
      }
      if (!res.writableEnded) res.end();
    } catch {
      clearTimeout(timeout);
      if (!res.headersSent) {
        res.statusCode = 504;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ error: 'Timeout ou falha ao conectar à origem' }));
      } else if (!res.writableEnded) {
        res.end();
      }
    }
  }

  if (express && typeof express.Router === 'function') {
    const router = express.Router();
    router.get('/proxy', handleProxyRequest);
    return router;
  }

  return function httpProxyHandler(req, res, next) {
    const pathname = new URL(req.url || '/', 'http://localhost').pathname;
    if (pathname === '/proxy') {
      return handleProxyRequest(req, res);
    }
    if (typeof next === 'function') return next();
    res.statusCode = 404;
    res.end('Not Found');
  };
}

module.exports = { criarRouterProxy };
