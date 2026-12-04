process.on('unhandledRejection', () => {});
process.on('uncaughtException', (err) => {
  if (err && (err.name === 'AbortError' || /abort/i.test(String(err.message || '')))) return;
});

const fs = require('node:fs');
const path = require('node:path');

const ADDON_DIR = process.cwd();
const STREAM_DIR = path.join(ADDON_DIR, 'stream', 'tv');
const META_DIR = path.join(ADDON_DIR, 'meta', 'tv');
const CAT_DIR = path.join(ADDON_DIR, 'catalog', 'tv');

function buildHeaders(url) {
  const headers = { 'User-Agent': 'VLC/3.0.20 LibVLC/3.0.20' };
  try {
    const parsed = new URL(url);
    headers.Referer = `${parsed.origin}/`;
    headers.Origin = parsed.origin;
  } catch {}
  return headers;
}

async function isAlive(url, timeoutMs = 3500) {
  let timer = null;
  try {
    const ctrl = new AbortController();
    timer = setTimeout(() => { try { ctrl.abort(); } catch {} }, timeoutMs);
    const headers = buildHeaders(url);
    headers.Range = 'bytes=0-1024';

    let res = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      signal: ctrl.signal,
      headers
    });

    if (res && (res.status === 416 || res.status === 405)) {
      res = await fetch(url, {
        method: 'GET',
        redirect: 'follow',
        signal: ctrl.signal,
        headers: buildHeaders(url)
      });
    }

    if (timer) clearTimeout(timer);
    if (!res) return false;
    if (res.status === 200 || res.status === 206) {
      try { await res.arrayBuffer(); } catch {}
      return true;
    }
    return false;
  } catch {
    if (timer) clearTimeout(timer);
    return false;
  }
}

async function runPool(items, concurrency = 24, fn) {
  const results = new Array(items.length);
  let cursor = 0;

  async function worker() {
    while (true) {
      const idx = cursor++;
      if (idx >= items.length) break;
      if (idx > 0 && idx % 1000 === 0) {
        console.log(` - progresso: ${idx}/${items.length} testados...`);
      }
      results[idx] = await fn(items[idx], idx);
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, items.length) }, () => worker());
  await Promise.all(workers);
  return results;
}

(async () => {
  if (!fs.existsSync(STREAM_DIR) || !fs.existsSync(META_DIR)) {
    console.log('Pastas stream/tv ou meta/tv nao encontradas.');
    return;
  }

  const streamFiles = fs.readdirSync(STREAM_DIR).filter((f) => f.endsWith('.json')).sort();
  const uniqueUrls = [];
  const seen = new Set();

  const fileEntries = streamFiles.map((file) => {
    const full = path.join(STREAM_DIR, file);
    let streams = [];
    try {
      streams = JSON.parse(fs.readFileSync(full, 'utf8')).streams || [];
    } catch {}
    for (const st of streams) {
      if (st?.url && !seen.has(st.url)) {
        seen.add(st.url);
        uniqueUrls.push(st.url);
      }
    }
    return { file, full, streams };
  });

  console.log(`Testando ${uniqueUrls.length} URLs unicas nos streams ja montados...`);
  const flags = await runPool(uniqueUrls, 24, (u) => isAlive(u, 3500));
  const aliveSet = new Set(uniqueUrls.filter((_, i) => flags[i]));

  let keptFiles = 0;
  let removedFiles = 0;
  let totalAliveStreams = 0;
  let totalRemovedStreams = 0;

  for (const entry of fileEntries) {
    const before = entry.streams.length;
    const aliveStreams = entry.streams.filter((st) => st?.url && aliveSet.has(st.url));
    totalAliveStreams += aliveStreams.length;
    totalRemovedStreams += Math.max(0, before - aliveStreams.length);

    const metaFile = path.join(META_DIR, entry.file);
    if (aliveStreams.length > 0) {
      fs.writeFileSync(entry.full, JSON.stringify({ streams: aliveStreams }, null, 2));
      keptFiles += 1;
    } else {
      if (fs.existsSync(entry.full)) fs.unlinkSync(entry.full);
      if (fs.existsSync(metaFile)) fs.unlinkSync(metaFile);
      removedFiles += 1;
    }
  }

  const aliveIds = new Set(
    fs.readdirSync(META_DIR)
      .filter((f) => f.endsWith('.json'))
      .map((f) => f.replace(/\.json$/i, ''))
  );

  const catFiles = fs.existsSync(CAT_DIR)
    ? fs.readdirSync(CAT_DIR).filter((f) => f.endsWith('.json'))
    : [];

  for (const cf of catFiles) {
    const cPath = path.join(CAT_DIR, cf);
    try {
      const data = JSON.parse(fs.readFileSync(cPath, 'utf8'));
      if (Array.isArray(data.metas)) {
        data.metas = data.metas.filter((m) => aliveIds.has(m.id));
        fs.writeFileSync(cPath, JSON.stringify(data, null, 2));
      }
    } catch {}
  }

  console.log('--- LIMPEZA CONCLUIDA ---');
  console.log(`Canais vivos mantidos: ${keptFiles}`);
  console.log(`Canais mortos removidos: ${removedFiles}`);
  console.log(`Streams vivos mantidos: ${totalAliveStreams} | Streams mortos removidos: ${totalRemovedStreams}`);
})();
