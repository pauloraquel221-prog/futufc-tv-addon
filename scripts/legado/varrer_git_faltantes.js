process.on('unhandledRejection', () => {});
process.on('uncaughtException', (err) => {
  if (err && (err.name === 'AbortError' || /abort/i.test(String(err.message || '')))) return;
});

const fs = require('node:fs');
const path = require('node:path');

const HOME = process.env.HOME;
const ADDON_DIR = path.join(HOME, 'futufc-tv-addon');
const IRACEMA_DIR = path.join(HOME, 'iracema-esportes-render');
const REPORT_DIR = path.join(IRACEMA_DIR, 'relatorios-faltantes');
const FALTANTES_TXT = path.join(REPORT_DIR, 'faltantes_esportes_futebol_ufc.txt');
const FALTANTES_LIMPO_TXT = path.join(REPORT_DIR, 'faltantes_sem_numeros.txt');
const GIT_ACHADOS_JSON = path.join(REPORT_DIR, 'git_achados_faltantes.json');
const GIT_ACHADOS_M3U = path.join(REPORT_DIR, 'git_achados_faltantes.m3u');

const TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';

const adultRegex = /(porn|xxx|adult|sex|anal|bbc|spank|babes?|milf|hentai|erotic|erotico|erótico|nude|fetish|bdsm|swinger|playboy|brazzers|xvideos|redtube|youporn|cam4|chaturbate|stripchat|onlyfans|fansly|lesbian|gay|incest|shemale|trans|escort|putaria|sacanagem|sexo|pelada|safad)/i;
const movieOrVodRegex = /\b(cine\s*premiere|filmes?|movies?|series?|séries?|temporada\s*\d+|episodios?|episódios?|s\d{1,2}\s*e\d{1,2}|novelas?|animes?|desenhos?|cartoons?|kids?|infantil|documentarios?|documentários?|dublado|legendado|lancamentos?|lançamentos?|cinema|bluray|bdrip|brrip|web-?dl|webrip|camrip|hdcam|dvdrip)\b/i;

function isValidUrl(u) {
  return /^https?:\/\/[^\s"'<>]+\.(m3u8?|ts|mpd|mp4)(\?[^\s"'<>]*)?$/i.test(String(u || '').trim());
}

function cleanTitle(raw) {
  return String(raw || '').replace(/[¹²³⁴⁵⁶⁷⁸⁹⁰]+$/g, '').replace(/\s{2,}/g, ' ').trim();
}

function buildGhHeaders() {
  const h = {
    'User-Agent': 'iracema-esportes-scanner',
    'Accept': 'application/vnd.github+json'
  };
  if (TOKEN) h.Authorization = `Bearer ${TOKEN}`;
  return h;
}

async function fetchTextSafe(url, timeoutMs = 7000, headers = {}) {
  let timer = null;
  try {
    const ctrl = new AbortController();
    timer = setTimeout(() => { try { ctrl.abort(); } catch {} }, timeoutMs);
    const res = await fetch(url, { signal: ctrl.signal, headers });
    if (timer) clearTimeout(timer);
    if (!res || !res.ok) return { ok: false, status: res ? res.status : 0, text: '' };
    const text = await res.text();
    return { ok: true, status: res.status, text };
  } catch {
    if (timer) clearTimeout(timer);
    return { ok: false, status: 0, text: '' };
  }
}

function toRawUrl(htmlUrl) {
  if (!htmlUrl) return '';
  return htmlUrl
    .replace('https://github.com/', 'https://raw.githubusercontent.com/')
    .replace('/blob/', '/');
}

function extractStreamsFromText(content, targetNorm, sourceLabel) {
  const hits = [];
  const lines = String(content || '').split(/\r?\n/);
  let pendingName = '';
  let pendingLogo = '';

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    if (!line) continue;

    if (line.startsWith('#EXTINF')) {
      const lm = line.match(/tvg-logo=["']([^"']*)["']/i);
      const ci = line.indexOf(',');
      pendingLogo = lm ? lm[1].trim() : '';
      pendingName = ci >= 0 ? cleanTitle(line.slice(ci + 1)) : '';
      continue;
    }

    if (!line.startsWith('#') && isValidUrl(line)) {
      const nome = pendingName || targetNorm.toUpperCase();
      const comb = `${nome} ${line}`;
      const matchNome = nome.toLowerCase().includes(targetNorm.toLowerCase()) ||
        line.toLowerCase().includes(targetNorm.toLowerCase().replace(/\s+/g, ''));
      if (matchNome && !adultRegex.test(comb) && !movieOrVodRegex.test(comb)) {
        hits.push({
          alvo: targetNorm,
          name: nome,
          url: line,
          logo: pendingLogo,
          fonte: sourceLabel
        });
      }
      pendingName = '';
      pendingLogo = '';
    }
  }
  return hits;
}

(async () => {
  fs.mkdirSync(REPORT_DIR, { recursive: true });

  if (!fs.existsSync(FALTANTES_TXT)) {
    console.log('Arquivo de faltantes nao encontrado:', FALTANTES_TXT);
    return;
  }

  const rawFaltantes = fs.readFileSync(FALTANTES_TXT, 'utf8')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const semNumeros = Array.from(new Set(rawFaltantes.filter((item) => !/\s+\d+$/.test(item))));
  fs.writeFileSync(FALTANTES_LIMPO_TXT, semNumeros.join('\n') + '\n');

  console.log(`Total de faltantes sem numero para varrer no GitHub: ${semNumeros.length}`);
  if (!TOKEN) {
    console.log('Aviso: sem GITHUB_TOKEN — a API de busca do GitHub pode limitar consultas por minuto.');
  }

  const encontradosGit = [];
  const aindaFaltando = [];
  const seenUrls = new Set();

  for (let idx = 0; idx < semNumeros.length; idx += 1) {
    const canal = semNumeros[idx];
    const q = encodeURIComponent(`"${canal}" (m3u OR m3u8)`);
    const searchUrl = `https://api.github.com/search/code?q=${q}&per_page=5`;

    const resp = await fetchTextSafe(searchUrl, 7000, buildGhHeaders());
    if (resp.status === 403 || resp.status === 429) {
      console.log(`[Limite API GitHub atingido em "${canal}"] Salvando progresso e parando busca remota.`);
      aindaFaltando.push(...semNumeros.slice(idx));
      break;
    }

    let achouCanal = false;
    if (resp.ok && resp.text) {
      try {
        const data = JSON.parse(resp.text);
        const items = Array.isArray(data.items) ? data.items : [];
        for (const it of items) {
          const rawUrl = toRawUrl(it.html_url || '');
          if (!rawUrl) continue;
          const fileRes = await fetchTextSafe(rawUrl, 6000, { 'User-Agent': 'iracema-esportes-scanner' });
          if (!fileRes.ok || !fileRes.text) continue;
          const extraidos = extractStreamsFromText(fileRes.text, canal, it.repository?.full_name || rawUrl);
          for (const ex of extraidos) {
            if (!seenUrls.has(ex.url)) {
              seenUrls.add(ex.url);
              encontradosGit.push(ex);
              achouCanal = true;
            }
          }
          if (encontradosGit.filter((x) => x.alvo === canal).length >= 5) break;
        }
      } catch {}
    }

    if (achouCanal) {
      const qtd = encontradosGit.filter((x) => x.alvo === canal).length;
      console.log(`[ACHADO NO GIT] ${canal} -> ${qtd} stream(s)`);
    } else {
      aindaFaltando.push(canal);
    }

    // Pausa curta para respeitar rate limit da API do GitHub
    await new Promise((r) => setTimeout(r, TOKEN ? 450 : 2200));
  }

  fs.writeFileSync(GIT_ACHADOS_JSON, JSON.stringify(encontradosGit, null, 2));

  const m3uLines = ['#EXTM3U'];
  for (const item of encontradosGit) {
    const logoAttr = item.logo ? ` tvg-logo="${item.logo.replace(/"/g, '')}"` : '';
    m3uLines.push(`#EXTINF:-1${logoAttr} group-title="GitHub Scan",${item.name}`);
    m3uLines.push(item.url);
  }
  fs.writeFileSync(GIT_ACHADOS_M3U, m3uLines.join('\n') + '\n');

  const finalFaltantes = Array.from(new Set(aindaFaltando));
  fs.writeFileSync(FALTANTES_LIMPO_TXT, finalFaltantes.join('\n') + '\n');

  console.log('--- RESULTADO DA VARREDURA NA API DO GITHUB ---');
  console.log(`Streams novos achados no GitHub: ${encontradosGit.length}`);
  console.log(`Canais ainda faltando: ${finalFaltantes.length}`);
  console.log(`M3U gerado: ${GIT_ACHADOS_M3U}`);
  console.log(`Faltantes atualizados: ${FALTANTES_LIMPO_TXT}`);
})();
