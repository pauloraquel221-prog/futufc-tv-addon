const fs = require('node:fs');
const path = require('node:path');
const DIR = path.join(process.cwd(), 'stream', 'tv');
const RE = new RegExp(process.argv[2] || 'combate|ufc|mma|fight', 'i');
const MAX = Number(process.argv[3] || 60);
const alvo = [];
for (const f of fs.readdirSync(DIR).filter((x) => x.endsWith('.json')).sort()) {
  if (alvo.length >= MAX) break;
  try {
    const l = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')).streams || [];
    if (l.some((s) => RE.test((s.name || '') + ' ' + (s.title || '')))) alvo.push({ f, l });
  } catch {}
}
async function sonda(s) {
  const h = (s.behaviorHints && s.behaviorHints.proxyHeaders && s.behaviorHints.proxyHeaders.request) || {};
  try {
    const r = await fetch(s.url, { headers: { 'User-Agent': 'VLC/3.0.20 LibVLC/3.0.20', ...h }, signal: AbortSignal.timeout(6000), redirect: 'follow' });
    let tipo = String(r.status), ok = r.ok;
    if (r.ok && /\.m3u8(\?|#|$)/i.test(s.url)) { if (!(await r.text()).includes('#EXTM3U')) { tipo = 'sem-EXTM3U'; ok = false; } }
    else { try { r.body && r.body.cancel(); } catch {} }
    return { tipo, ok };
  } catch { return { tipo: 'sem-resposta', ok: false }; }
}
(async () => {
  const t = [];
  for (const a of alvo) a.l.forEach((s) => t.push({ a, s }));
  let k = 0;
  await Promise.all(Array.from({ length: 8 }, async () => { while (k < t.length) { const x = t[k++]; x.r = await sonda(x.s); } }));
  const cont = {}; let atualPassa = 0, estritoPassa = 0;
  for (const x of t) {
    cont[x.r.tipo] = (cont[x.r.tipo] || 0) + 1;
    if (x.r.ok) estritoPassa++;
    if (!/^(404|410|5\d\d|sem-resposta|sem-EXTM3U)$/.test(x.r.tipo)) atualPassa++;
  }
  console.log('itens:', alvo.length, '| streams testados:', t.length);
  console.log('por resultado:', JSON.stringify(cont));
  console.log('passam no filtro atual:', atualPassa, '| passam no estrito (200-299):', estritoPassa);
  const zerados = alvo.filter((a) => !t.some((x) => x.a === a && x.r.ok));
  console.log('itens sem nenhuma fonte boa:', zerados.length);
  for (const a of zerados.slice(0, 8)) console.log(' -', a.f.slice(0, 45), '|', (a.l[0].name || '').slice(0, 30));
})();
