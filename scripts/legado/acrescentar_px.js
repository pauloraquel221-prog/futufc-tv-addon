const fs = require('fs');
const path = require('path');
const BASE = process.env.STREAM_PROXY_URL;
const KEY = process.env.STREAM_PROXY_KEY;
if (!BASE || !KEY) { console.log('Defina STREAM_PROXY_URL e STREAM_PROXY_KEY'); process.exit(1); }
const filtro = (process.argv[2] || '').toLowerCase();
const dir = path.join(__dirname, 'stream', 'tv');
let n = 0;
for (const f of fs.readdirSync(dir)) {
  if (!f.endsWith('.json') || (filtro && !f.toLowerCase().includes(filtro))) continue;
  const p = path.join(dir, f);
  const data = JSON.parse(fs.readFileSync(p, 'utf8'));
  const list = data.streams || [];
  if (!list.length || list.some((s) => /\[PX\]/.test(s.name || ''))) continue;
  const o = list[0];
  const h = o.behaviorHints?.proxyHeaders?.request || {};
  const qs = new URLSearchParams({ k: KEY, u: o.url });
  if (Object.keys(h).length) qs.set('h', JSON.stringify(h));
  list.push({ name: '[PX] ' + (o.name || ''), title: o.title, url: BASE.replace(/\/+$/, '') + '/px?' + qs });
  data.streams = list;
  fs.writeFileSync(p, JSON.stringify(data, null, 2));
  n++;
}
console.log('Arquivos com [PX] acrescentado:', n);
