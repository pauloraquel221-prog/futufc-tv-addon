const { formatarNomeCanal } = require("./formatar_nome_canal");
const fs = require("node:fs");
const path = require("node:path");
const { resolveOfficialColorLogo } = require("./iracema_addon_core");

const multi = JSON.parse(fs.readFileSync("meu_futebol_multifonte.json", "utf8"));

const VIP_RULES = [
  { rank: 10, rx: /\b(paramount|ufc|combate|fight\s*pass|pfl|bellator|jungle\s*fight|fight\s*network|fight\s*sport|boxe|boxing)\b/i },
  { rank: 20, rx: /\b(premiere|sportv)\b/i },
  { rank: 30, rx: /\b(espn|disney)\b/i },
  { rank: 40, rx: /\b(tnt|space|max|hbo\s*max)\b/i },
  { rank: 50, rx: /\b(caz[eé]|goat|ge\s*tv|prime\s*video|amazon)\b/i },
  { rank: 60, rx: /\b(band\s*sport|bandsports|globo|record|sbt|band\b)\b/i },
  { rank: 70, rx: /\b(sportynet|nsports|xsports|nosso\s*futebol|zapping|dazn|onefootball|fifa\+|uefa|apple\s*tv|mls)\b/i },
  { rank: 80, rx: /\b(sky\s*sport|bein|movistar|laliga\s*tv|canal\+|sport\s*tv|btv|ssc)\b/i },
  { rank: 90, rx: /\b(fox\s*sport|fs1|fs2|cbs\s*sport|peacock|nbc\s*sport|tudn|univision|fubo|tyc\s*sport|win\s*sport|golperu|l1\s*max|eurosport|tsn|sportsnet|supersport|viaplay)\b/i }
];

function getVipRank(name) {
  const s = String(name || "");
  for (const r of VIP_RULES) {
    if (r.rx.test(s)) return r.rank;
  }
  return 999;
}

const slugify = s => String(s || "")
  .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, "_")
  .replace(/^_+|_+$/g, "")
  .slice(0, 40) || "canal";

async function testarStream(streamObj) {
  const url = streamObj.url;
  const reqHeaders = {
    "User-Agent": "VLC/3.0.20 LibVLC/3.0.20",
    "Accept": "*/*",
    "Connection": "close",
    ...(streamObj.behaviorHints?.proxyHeaders?.request || {})
  };

  for (let tentativa = 1; tentativa <= 2; tentativa++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      const res = await fetch(url, {
        method: "GET",
        headers: reqHeaders,
        redirect: "follow",
        signal: controller.signal
      });

      if (!res.ok || !res.body) {
        clearTimeout(timer);
        if (res.status === 404 || res.status === 410) return false;
        continue;
      }

      const reader = res.body.getReader();
      const { value } = await reader.read();
      await reader.cancel().catch(() => {});
      clearTimeout(timer);

      if (!value || value.length === 0) continue;

      const isTs = value[0] === 0x47 || value.includes(0x47);
      const headTxt = Buffer.from(value.slice(0, 120)).toString("utf8");
      const isM3u = headTxt.includes("#EXTM3U") || headTxt.includes("#EXT-X-");
      const isHtmlError = /<!doctype html|<html|404 not found|error/i.test(headTxt);

      if (!isHtmlError && (isTs || isM3u || value.length >= 188)) {
        return true;
      }
    } catch {
      clearTimeout(timer);
    }
  }
  return false;
}

async function testarTodos(tarefas) {
  const porFonte = new Map();
  for (const t of tarefas) {
    const f = t.fonte || "default";
    if (!porFonte.has(f)) porFonte.set(f, []);
    porFonte.get(f).push(t);
  }

  let feitos = 0;
  const total = tarefas.length;

  await Promise.all([...porFonte.values()].map(async (lista) => {
    const CONCORRENCIA = 4;
    let idx = 0;
    const workers = Array.from({ length: CONCORRENCIA }, async () => {
      while (idx < lista.length) {
        const atual = lista[idx++];
        atual._alive = await testarStream(atual);
        feitos++;
        if (feitos % 100 === 0 || feitos === total) {
          process.stdout.write(`\rTestando streams [Meu Futebol]: ${feitos}/${total}...`);
        }
      }
    });
    await Promise.all(workers);
  }));
  console.log("");
}

(async () => {
  const canais = multi.canais || [];
  const tarefas = [];
  for (const ch of canais) {
    for (const st of (ch.streams || [])) tarefas.push(st);
  }

  await testarTodos(tarefas);

  const vivos = canais
    .map(ch => {
      const okStreams = (ch.streams || []).filter(s => s._alive);
      return { ...ch, streams: okStreams, total_servidores: okStreams.length };
    })
    .filter(ch => ch.streams.length > 0);

  vivos.sort((a, b) => {
    const nA = String(a.nome_numerado || "").replace(/^\d+\s*•\s*/, "");
    const nB = String(b.nome_numerado || "").replace(/^\d+\s*•\s*/, "");
    const rA = getVipRank(nA);
    const rB = getVipRank(nB);
    if (rA !== rB) return rA - rB;
    return nA.localeCompare(nB, "pt-BR");
  });

  const metaDir = path.join(process.cwd(), "meta/tv");
  const streamDir = path.join(process.cwd(), "stream/tv");
  const catDir = path.join(process.cwd(), "catalog/tv");
  fs.mkdirSync(metaDir, { recursive: true });
  fs.mkdirSync(streamDir, { recursive: true });
  fs.mkdirSync(catDir, { recursive: true });

  for (const dir of [metaDir, streamDir]) {
    for (const f of fs.readdirSync(dir)) {
      if (f.startsWith("iracema_esportes_mf_") || f.startsWith("futufc:")) {
        fs.unlinkSync(path.join(dir, f));
      }
    }
  }

  const qWeight = n => /\b4k\b/i.test(n) ? 1 : /\buhd\b/i.test(n) ? 2 : /\bfhd\b/i.test(n) ? 3 : /\bhd\b/i.test(n) ? 4 : 5;
  const novasMetas = [];

  vivos.forEach((ch, idx) => {
    const codigo = String(idx + 1).padStart(3, "0");
    const tituloLimpo = String(ch.nome_numerado || "").replace(/^\d+\s*•\s*/, "").trim();
    const id = `iracema_esportes_mf_${codigo}_${slugify(tituloLimpo)}`;
    const logo = resolveOfficialColorLogo(tituloLimpo, ch.logo || "");

    const metaObj = {
      id,
      type: "tv",
      name: formatarNomeCanal(String(tituloLimpo)),
      poster: logo,
      background: logo,
      logo,
      posterShape: "landscape",
      description: `${ch.categoria} • ${ch.streams.length} fonte(s) online`,
      genres: [ch.categoria]
    };

    fs.writeFileSync(path.join(metaDir, `${id}.json`), JSON.stringify({ meta: metaObj }, null, 2) + "\n");

    const streamsOrdenados = [...ch.streams]
      .sort((a, b) => qWeight(a.nome_original) - qWeight(b.nome_original))
      .map(({ _alive, ...v }) => ({
        name: formatarNomeCanal(String(v.nome_original)) + " [${v.fonte}]",
        url: v.url,
        behaviorHints: v.behaviorHints || {
          notWebReady: true,
          proxyHeaders: { request: { "User-Agent": "VLC/3.0.20 LibVLC/3.0.20" } }
        }
      }));

    fs.writeFileSync(path.join(streamDir, `${id}.json`), JSON.stringify({ streams: streamsOrdenados }, null, 2) + "\n");
    novasMetas.push(metaObj);
  });

  const meuFutebolPath = path.join(catDir, "meu_futebol.json");
  let baseAntiga = [];
  if (fs.existsSync(meuFutebolPath)) {
    try {
      const prev = JSON.parse(fs.readFileSync(meuFutebolPath, "utf8"));
      baseAntiga = Array.isArray(prev.metas)
        ? prev.metas.filter(m => !String(m.id || "").startsWith("iracema_esportes_mf_") && !String(m.id || "").startsWith("futufc:"))
        : [];
    } catch {}
  }

  const finalMetas = [...new Map([...novasMetas, ...baseAntiga].map(x => [x.id, x])).values()].map(m => {
    const l = resolveOfficialColorLogo(m.name, m.poster || m.logo || "");
    return { ...m, poster: l, background: l, logo: l, posterShape: "landscape" };
  });

  fs.writeFileSync(meuFutebolPath, JSON.stringify({ metas: finalMetas }, null, 2) + "\n");
  console.log(`\nConcluído! Meu Futebol: ${novasMetas.length} canais testados e vivos (Total no catálogo meu_futebol: ${finalMetas.length})`);
  console.log("Top 15 na fila Meu Futebol:", novasMetas.slice(0, 15).map(m => m.name));
})();
