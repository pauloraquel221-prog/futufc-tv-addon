const fs = require('node:fs');
const path = require('node:path');
const { buildStreamHeaders, prepararUrlStream } = require('./proxy_stream_helper');
const { applyOfficialLogosEverywhere, prioritizeEmbedCanais } = require('./iracema_addon_core');

const STREAM_DIR = path.join(process.cwd(), 'stream', 'tv');
const KNOWN_DEAD_RE = /(canal231\.com|23\.237\.104\.106:8080\/DAZN_[56])/i;

let updated = 0;
let removed = 0;

if (fs.existsSync(STREAM_DIR)) {
  const files = fs.readdirSync(STREAM_DIR).filter((f) => f.endsWith('.json')).sort();
  for (const file of files) {
    const fullPath = path.join(STREAM_DIR, file);
    let data;
    try {
      data = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
    } catch {
      continue;
    }

    const list = Array.isArray(data.streams) ? data.streams : [];
    if (!list.length) continue;

    const filtered = list.filter((s) => {
      const u = String(s?.url || '').trim();
      const dead = !/^https?:\/\//i.test(u) || KNOWN_DEAD_RE.test(u);
      if (dead) removed++;
      return !dead;
    });

    const baseList = filtered.length > 0 ? filtered : list;
    const prioritized = prioritizeEmbedCanais(baseList).map((s) => {
      const h = buildStreamHeaders(s.url, s?.behaviorHints?.proxyHeaders?.request || {});
      return {
        ...s,
        url: prepararUrlStream(s.url, h),
        behaviorHints: {
          ...(s.behaviorHints || {}),
          proxyHeaders: { request: h }
        }
      };
    });

    data.streams = prioritized;
    fs.writeFileSync(fullPath, JSON.stringify(data, null, 2));
    updated++;
  }
}

const logosCount = applyOfficialLogosEverywhere();
console.log(`Concluído sem travar! Streams atualizados: ${updated} | Mortos conhecidos removidos: ${removed} | Logos aplicados: ${logosCount}`);
