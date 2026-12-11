process.on('unhandledRejection', () => {});
process.on('uncaughtException', (err) => {
  if (err && (err.name === 'AbortError' || /abort/i.test(String(err.message || '')))) return;
});

const fs = require('node:fs');
const path = require('node:path');
const { buildStreamHeaders, prepararUrlStream } = require('./proxy_stream_helper');
const { IRACEMA_CONFIG, prioritizeEmbedCanais } = require('./integracao_iracema_completa');

const STREAM_DIR = path.join(process.cwd(), 'stream', 'tv');
const CONCURRENCY = 12;
const TIMEOUT_MS = Math.min(Number(IRACEMA_CONFIG.LIVE_TV_PAGE_TIMEOUT_MS) || 6000, 5000);

async function probeStream(streamObj) {
  const rawUrl = String(streamObj?.url || '').trim();
  if (!/^https?:\/\//i.test(rawUrl)) return { ok: false, ms: 99999, stream: streamObj };

  const headers = buildStreamHeaders(rawUrl, streamObj?.behaviorHints?.proxyHeaders?.request || {});
  const t0 = Date.now();
  let timer = null;

  try {
    const ctrl = new AbortController();
    timer = setTimeout(() => { try { ctrl.abort(); } catch {} }, TIMEOUT_MS);

    const res = await fetch(rawUrl, {
      signal: ctrl.signal,
      headers,
      redirect: 'follow'
    });
    if (timer) clearTimeout(timer);

    const elapsed = Date.now() - t0;
    if (!res || res.status === 404 || res.status === 410 || res.status >= 500) {
      return { ok: false, ms: elapsed, stream: streamObj };
    }

    const isPlaylist = /\.m3u8(?:$|[?#])/i.test(rawUrl);
    if (isPlaylist) {
      const txt = await res.text();
      if (!txt.includes('#EXTM3U')) {
        return { ok: false, ms: elapsed, stream: streamObj };
      }
    }

    const finalUrl = prepararUrlStream(rawUrl, headers);
    return {
      ok: true,
      ms: elapsed,
      stream: {
        ...streamObj,
        url: finalUrl,
        behaviorHints: {
          ...(streamObj.behaviorHints || {}),
          proxyHeaders: { request: headers }
        }
      }
    };
  } catch {
    if (timer) clearTimeout(timer);
    return { ok: false, ms: TIMEOUT_MS, stream: streamObj };
  }
}

(async () => {
  if (!fs.existsSync(STREAM_DIR)) {
    console.log('Pasta stream/tv não encontrada.');
    return;
  }

  const files = fs.readdirSync(STREAM_DIR).filter((f) => f.endsWith('.json')).sort();
  let totalFiles = 0;
  let totalAlive = 0;
  let totalDeadRemoved = 0;

  let index = 0;
  async function worker() {
    while (index < files.length) {
      const i = index++;
      const file = files[i];
      const fullPath = path.join(STREAM_DIR, file);
      let data;
      try {
        data = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
      } catch {
        continue;
      }

      const list = Array.isArray(data.streams) ? data.streams : [];
      if (!list.length) continue;

      const prioritized = prioritizeEmbedCanais(list);
      const results = await Promise.all(prioritized.map((s) => probeStream(s)));
      const alive = results
        .filter((r) => r.ok)
        .sort((a, b) => a.ms - b.ms)
        .map((r) => r.stream);

      const deadCount = list.length - alive.length;
      totalFiles++;
      totalAlive += alive.length;
      totalDeadRemoved += deadCount;

      if (alive.length > 0) {
        data.streams = alive;
      } else {
        data.streams = prioritized.map((s) => {
          const h = buildStreamHeaders(s.url, s?.behaviorHints?.proxyHeaders?.request || {});
          return {
            ...s,
            url: prepararUrlStream(s.url, h),
            behaviorHints: { ...(s.behaviorHints || {}), proxyHeaders: { request: h } }
          };
        });
      }

      fs.writeFileSync(fullPath, JSON.stringify(data, null, 2));
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
  console.log(`Arquivos processados: ${totalFiles} | Streams vivos ordenados: ${totalAlive} | Mortos/404 removidos: ${totalDeadRemoved}`);
})();
