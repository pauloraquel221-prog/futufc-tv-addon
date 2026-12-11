const fs = require('fs');
const path = require('path');
const BASE = (process.env.STREAM_PROXY_URL || '').replace(/\/+$/, '');
const KEY = process.env.STREAM_PROXY_KEY || '';
const filtro = (process.argv[2] || 'combate').toLowerCase();
const idx = parseInt(process.argv[3] || '0', 10);
const dir = path.join(__dirname, 'stream', 'tv');
const f = fs.readdirSync(dir).find((x) => x.toLowerCase().includes(filtro));
const data = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
const o = data.streams[idx];
const h = o.behaviorHints?.proxyHeaders?.request || {};
console.log('Arquivo:', f, '| fonte:', o.name);

const via = (u) => BASE + '/px?' + new URLSearchParams({ k: KEY, h: JSON.stringify(h), u });

async function get(u, headers) {
  const t0 = Date.now();
  const r = await fetch(u, { headers, redirect: 'follow', signal: AbortSignal.timeout(30000) });
  const ttfb = Date.now() - t0;
  const buf = Buffer.from(await r.arrayBuffer());
  return { r, ttfb, ms: Date.now() - t0, buf };
}

async function medir(nome, url, headers) {
  console.log('\n== ' + nome + ' ==');
  try {
    let p = await get(url, headers);
    console.log('playlist: HTTP', p.r.status, '|', p.ms + 'ms');
    let txt = p.buf.toString('utf8');
    if (/#EXT-X-STREAM-INF/.test(txt)) {
      const l = txt.split('\n').map((x) => x.trim()).filter((x) => x && !x.startsWith('#'))[0];
      p = await get(new URL(l, p.r.url || url).href, headers);
      txt = p.buf.toString('utf8');
      console.log('sub-playlist: HTTP', p.r.status, '|', p.ms + 'ms');
    }
    const lines = txt.split('\n').map((x) => x.trim());
    const segs = [];
    for (let i = 0; i < lines.length; i++) {
      const m = /^#EXTINF:([\d.]+)/.exec(lines[i]);
      if (m) segs.push({ d: parseFloat(m[1]), u: new URL(lines[i + 1], p.r.url || url).href });
    }
    console.log('segmentos na playlist:', segs.length);
    for (const [i, s] of segs.slice(0, 6).entries()) {
      const g = await get(s.u, nome === 'DIRETO' ? headers : {});
      const kbps = Math.round((g.buf.length * 8) / 1000 / (g.ms / 1000));
      const ok = g.ms / 1000 < s.d ? 'ok' : 'LENTO (nao acompanha)';
      console.log(`seg${i + 1}: HTTP ${g.r.status} | dur ${s.d}s | 1o byte ${g.ttfb}ms | total ${g.ms}ms | ${(g.buf.length / 1024) | 0}KB | ${kbps}kbps | ${ok}`);
    }
  } catch (e) {
    console.log('ERRO:', e.name, e.message);
  }
}

(async () => {
  await medir('DIRETO', o.url, h);
  if (BASE && KEY) await medir('VIA PX', via(o.url), {});
})();
