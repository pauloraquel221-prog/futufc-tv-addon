const { formatarNomeCanal } = require("./formatar_nome_canal");
const fs = require("node:fs");
const path = require("node:path");
const { resolveOfficialColorLogo } = require("./iracema_addon_core");

const manifest = JSON.parse(fs.readFileSync("manifest.json", "utf8"));
const catDir = path.join(process.cwd(), "catalog/tv");
const metaDir = path.join(process.cwd(), "meta/tv");
const streamDir = path.join(process.cwd(), "stream/tv");
const backupDir = path.join(process.env.HOME, ".backup_catalog_tv_full");

fs.mkdirSync(catDir, { recursive: true });
fs.rmSync(backupDir, { recursive: true, force: true });
fs.cpSync(catDir, backupDir, { recursive: true });

// Nomes profissionais dos 6 catálogos
const NOMES_CATALOGOS = {
  meu_futebol: "Futebol Brasil & Ao Vivo",
  iracema_esportes_tv_combate_ppv: "UFC, MMA & Lutas PPV",
  iracema_esportes_tv_top_br: "Canais Top BR (Esportes)",
  iracema_esportes_tv: "Esportes Mundo & Ligas",
  iracema_esportes_tv_ultra_4k: "Esportes Ultra 4K / UHD",
  iracema_esportes_tv_td: "Eventos & Feeds Ao Vivo"
};

manifest.catalogs = (manifest.catalogs || []).map(c => ({
  ...c,
  name: NOMES_CATALOGOS[c.id] || c.name
}));
fs.writeFileSync("manifest.json", JSON.stringify(manifest, null, 2) + "\n");

const LIXO_RX = /\b(dra\.\s*emma|street\s*fighter|popflix|fight\s*or\s*flight|futebol\s*de\s*rua|novela|filme|s[eé]rie|infantil|kids|desenho|gospel|religioso|adulto|xxx|porno)\b/i;

const PRIORIDADE_BR_FUTEBOL = [
  { rank: 1, rx: /\b(premiere)\b/i },
  { rank: 2, rx: /\b(sportv)\b/i },
  { rank: 3, rx: /\b(espn|disney)\b/i },
  { rank: 4, rx: /\b(caz[eé]|goat|ge\s*tv)\b/i },
  { rank: 5, rx: /\b(prime\s*video|amazon|tnt|space|max|hbo\s*max)\b/i },
  { rank: 6, rx: /\b(globo|record|sbt|band\b|bandsports|band\s*sport)\b/i },
  { rank: 7, rx: /\b(sportynet|nsports|xsports|nosso\s*futebol|zapping|dazn|onefootball|fifa\+|uefa|apple\s*tv|mls)\b/i },
  { rank: 8, rx: /\b(paramount|ufc|combate|fight|pfl|bellator|jungle|boxe|boxing)\b/i }
];

const PRIORIDADE_LUTAS = [
  { rank: 1, rx: /\b(paramount|ufc|combate|fight\s*pass)\b/i },
  { rank: 2, rx: /\b(pfl|bellator|jungle\s*fight|one\s*fc|one\s*championship)\b/i },
  { rank: 3, rx: /\b(boxe|boxing|fight\s*network|mma\s*network|fight\s*sport)\b/i },
  { rank: 4, rx: /\b(wwe|wrestling|ppv)\b/i }
];

const PRIORIDADE_MUNDO = [
  { rank: 1, rx: /\b(sky\s*sport|bein|espn\+|espn\s*deportes)\b/i },
  { rank: 2, rx: /\b(fox\s*sport|fs1|fs2|cbs\s*sport|peacock|nbc\s*sport)\b/i },
  { rank: 3, rx: /\b(movistar|laliga\s*tv|canal\+|sport\s*tv|btv|dazn)\b/i },
  { rank: 4, rx: /\b(tudn|univision|fubo|tyc\s*sport|win\s*sport|golperu|l1\s*max|ssc)\b/i },
  { rank: 5, rx: /\b(eurosport|tsn|sportsnet|supersport|viaplay)\b/i }
];

function rankByRules(name, rules) {
  const s = String(name || "");
  for (const r of rules) if (r.rx.test(s)) return r.rank;
  return 999;
}

const normKey = s => String(s || "")
  .replace(/^\d+\s*•\s*/, "")
  .replace(/\b(4k|uhd|fhd|hd|sd|h265|hevc|1080p|720p|480p)\b/gi, "")
  .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, " ")
  .trim();

const slugify = s => String(s || "")
  .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, "_")
  .replace(/^_+|_+$/g, "")
  .slice(0, 38) || "canal";

function detectFonte(url, fallback) {
  try {
    const h = new URL(url).hostname.toLowerCase();
    if (h.includes("clbtw")) return "clbtw";
    if (h.includes("oneplay")) return "oneplay";
    if (h.includes("vaiagora")) return "vaiagora";
    if (h.includes("azqkdk")) return "azqkdk";
    if (h.includes("4kplay")) return "4kplay";
    if (h.includes("afg")) return "afg";
    return h.split(".").slice(-2, -1)[0] || fallback || "stream";
  } catch {
    return fallback || "stream";
  }
}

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
    const timer = setTimeout(() => controller.abort(), 9000);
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
      const isHtml = /<!doctype html|<html|404 not found|error/i.test(headTxt);
      if (!isHtml && (isTs || isM3u || value.length >= 188)) return true;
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
    const CONCORRENCIA = 5;
    let idx = 0;
    const workers = Array.from({ length: CONCORRENCIA }, async () => {
      while (idx < lista.length) {
        const st = lista[idx++];
        st._alive = await testarStream(st);
        feitos++;
        if (feitos % 200 === 0 || feitos === total) {
          process.stdout.write(`\rTestando streams: ${feitos}/${total}...`);
        }
      }
    });
    await Promise.all(workers);
  }));
  console.log("");
}

(async () => {
  // 1. Lê metas existentes para reaproveitar nomes e posters
  const metaMap = new Map();
  for (const f of fs.readdirSync(metaDir)) {
    if (!f.endsWith(".json")) continue;
    try {
      const m = JSON.parse(fs.readFileSync(path.join(metaDir, f), "utf8"))?.meta;
      if (m?.id) metaMap.set(m.id, m);
    } catch {}
  }

  // 2. Coleta todos os streams de stream/tv/*.json e agrupa por canal limpo
  const grupos = new Map();
  for (const f of fs.readdirSync(streamDir)) {
    if (!f.endsWith(".json")) continue;
    const baseId = f.replace(/\.json$/, "");
    let arr = [];
    try {
      arr = JSON.parse(fs.readFileSync(path.join(streamDir, f), "utf8"))?.streams || [];
    } catch {}
    if (!arr.length) continue;

    const m = metaMap.get(baseId);
    const nomeBase = m?.name || arr[0]?.name || baseId;
    const tituloLimpo = String(nomeBase).replace(/^\d+\s*•\s*/, "").replace(/\s*\[[^\]]+\]\s*$/, "").trim();
    if (!tituloLimpo || LIXO_RX.test(tituloLimpo)) continue;

    const chave = normKey(tituloLimpo) || baseId;
    if (!grupos.has(chave)) {
      const posterBruto = m?.poster || m?.logo || "";
      const posterLimpo = /\/w\d+_and_h\d+_bestv2\//i.test(posterBruto) ? "" : posterBruto;
      grupos.set(chave, {
        titulo: tituloLimpo,
        poster: posterLimpo,
        genre: (Array.isArray(m?.genres) && m.genres[0]) || "Esportes",
        streams: []
      });
    }

    const g = grupos.get(chave);
    for (const st of arr) {
      if (!st?.url) continue;
      if (LIXO_RX.test(`${tituloLimpo} ${st.name || ""}`)) continue;
      if (g.streams.some(x => x.url === st.url)) continue;
      g.streams.push({
        url: st.url,
        nome_original: st.name || tituloLimpo,
        fonte: detectFonte(st.url, st.fonte),
        behaviorHints: st.behaviorHints
      });
    }
  }

  const todosGrupos = [...grupos.values()].filter(g => g.streams.length > 0);
  const todasTarefas = [];
  for (const g of todosGrupos) {
    for (const s of g.streams) todasTarefas.push(s);
  }

  console.log(`Consolidados ${todosGrupos.length} canais e ${todasTarefas.length} streams únicos de stream/tv. Testando...`);
  await testarTodos(todasTarefas);

  const vivos = todosGrupos
    .map(g => {
      const ok = g.streams.filter(s => s._alive);
      return { ...g, streams: ok };
    })
    .filter(g => g.streams.length > 0);

  const qWeight = n => /\b4k\b/i.test(n) ? 1 : /\buhd\b/i.test(n) ? 2 : /\bfhd\b/i.test(n) ? 3 : /\bhd\b/i.test(n) ? 4 : 5;

  const itens = vivos.map((g, idx) => {
    const codigo = String(idx + 1).padStart(4, "0");
    const id = `iracema_esportes_full_${codigo}_${slugify(g.titulo)}`;
    const logo = resolveOfficialColorLogo(g.titulo, g.poster);

    const isLuta = /\b(ufc|mma|combate|fight\s*pass|pfl|bellator|jungle\s*fight|one\s*fc|boxe|boxing|fight\s*network|fight\s*sport|wwe)\b/i.test(g.titulo);
    const is4k = /\b(4k|uhd)\b/i.test(g.titulo);
    const isBr = /\b(br|premiere|sportv|espn|disney|caz[eé]|goat|ge\s*tv|prime\s*video|amazon|tnt|space|max|globo|record|sbt|band|bandsports|sportynet|nsports|xsports|nosso\s*futebol|dazn|onefootball|fifa\+|paramount|combate)\b/i.test(g.titulo);
    const isFutebol = /\b(futebol|football|soccer|premiere|sportv|espn|disney|caz[eé]|goat|ge\s*tv|prime\s*video|tnt|space|max|globo|record|sbt|band|sportynet|nsports|xsports|nosso\s*futebol|dazn|onefootball|fifa\+|uefa|apple\s*tv|mls|sky\s*sport|bein|fox\s*sport|laliga|premier\s*league|libertadores|champions|brasileirao|serie\s*a)\b/i.test(g.titulo);

    const meta = {
      id,
      type: "tv",
      name: formatarNomeCanal(String(g.titulo)),
      poster: logo,
      background: logo,
      logo,
      posterShape: "landscape",
      description: `${g.genre} • ${g.streams.length} fonte(s) online`,
      genres: [g.genre]
    };

    const streams = [...g.streams]
      .sort((a, b) => qWeight(a.nome_original) - qWeight(b.nome_original))
      .map(({ _alive, ...v }) => ({
        name: formatarNomeCanal(String(v.nome_original)) + " [${v.fonte}]",
        url: v.url,
        behaviorHints: v.behaviorHints || {
          notWebReady: true,
          proxyHeaders: { request: { "User-Agent": "VLC/3.0.20 LibVLC/3.0.20" } }
        }
      }));

    return { id, meta, streams, titulo: g.titulo, isLuta, is4k, isBr, isFutebol };
  });

  // Grava meta e stream apenas dos itens vivos consolidados
  const idsVivos = new Set(itens.map(x => x.id));
  for (const dir of [metaDir, streamDir]) {
    for (const f of fs.readdirSync(dir)) {
      if (f.startsWith("iracema_esportes_full_") || f.startsWith("iracema_esportes_mf_") || f.startsWith("futufc:")) {
        const base = f.replace(/\.json$/, "");
        if (!idsVivos.has(base)) fs.unlinkSync(path.join(dir, f));
      }
    }
  }
  for (const it of itens) {
    fs.writeFileSync(path.join(metaDir, `${it.id}.json`), JSON.stringify({ meta: it.meta }, null, 2) + "\n");
    fs.writeFileSync(path.join(streamDir, `${it.id}.json`), JSON.stringify({ streams: it.streams }, null, 2) + "\n");
  }

  const meuFutebol = [...itens]
    .filter(x => x.isFutebol || x.isBr || !x.isLuta)
    .sort((a, b) => {
      const rA = rankByRules(a.titulo, PRIORIDADE_BR_FUTEBOL);
      const rB = rankByRules(b.titulo, PRIORIDADE_BR_FUTEBOL);
      if (rA !== rB) return rA - rB;
      return a.titulo.localeCompare(b.titulo, "pt-BR");
    })
    .map(x => x.meta);

  const lutasPpv = [...itens]
    .filter(x => x.isLuta || /\bppv\b/i.test(x.titulo))
    .sort((a, b) => {
      const rA = rankByRules(a.titulo, PRIORIDADE_LUTAS);
      const rB = rankByRules(b.titulo, PRIORIDADE_LUTAS);
      if (rA !== rB) return rA - rB;
      return a.titulo.localeCompare(b.titulo, "pt-BR");
    })
    .map(x => x.meta);

  const topBr = [...itens]
    .filter(x => x.isBr)
    .sort((a, b) => {
      const rA = rankByRules(a.titulo, PRIORIDADE_BR_FUTEBOL);
      const rB = rankByRules(b.titulo, PRIORIDADE_BR_FUTEBOL);
      if (rA !== rB) return rA - rB;
      return a.titulo.localeCompare(b.titulo, "pt-BR");
    })
    .map(x => x.meta);

  const mundoCanais = [...itens]
    .sort((a, b) => {
      const rA = rankByRules(a.titulo, PRIORIDADE_MUNDO);
      const rB = rankByRules(b.titulo, PRIORIDADE_MUNDO);
      if (rA !== rB) return rA - rB;
      return a.titulo.localeCompare(b.titulo, "pt-BR");
    })
    .map(x => x.meta);

  const ultra4k = [...itens]
    .filter(x => x.is4k)
    .sort((a, b) => {
      const rA = rankByRules(a.titulo, PRIORIDADE_BR_FUTEBOL);
      const rB = rankByRules(b.titulo, PRIORIDADE_BR_FUTEBOL);
      if (rA !== rB) return rA - rB;
      return a.titulo.localeCompare(b.titulo, "pt-BR");
    })
    .map(x => x.meta);

  const tdEventos = [...itens]
    .filter(x => /\b(td|evento|ao\s*vivo|ppv|copa|liga|champions|libertadores|ufc|futebol)\b/i.test(x.titulo))
    .map(x => x.meta);

  const saidas = {
    "meu_futebol.json": meuFutebol.length ? meuFutebol : itens.map(x => x.meta),
    "iracema_esportes_tv_combate_ppv.json": lutasPpv.length ? lutasPpv : itens.map(x => x.meta),
    "iracema_esportes_tv_top_br.json": topBr.length ? topBr : itens.map(x => x.meta),
    "iracema_esportes_tv.json": mundoCanais,
    "iracema_esportes_tv_ultra_4k.json": ultra4k.length ? ultra4k : itens.map(x => x.meta),
    "iracema_esportes_tv_td.json": tdEventos.length ? tdEventos : itens.map(x => x.meta)
  };

  for (const [arq, metas] of Object.entries(saidas)) {
    fs.writeFileSync(path.join(catDir, arq), JSON.stringify({ metas }, null, 2) + "\n");
    console.log(`${arq}: ${metas.length} itens | Topo: ${metas.slice(0, 3).map(m => m.name).join(" | ")}`);
  }
})();
