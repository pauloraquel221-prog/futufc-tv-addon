const { formatarNomeCanal } = require("./formatar_nome_canal");
const fs = require("node:fs");
const path = require("node:path");
const { resolveOfficialColorLogo } = require("./iracema_addon_core");

const multi = JSON.parse(fs.readFileSync("meu_futebol_multifonte.json", "utf8"));
const manifest = JSON.parse(fs.readFileSync("manifest.json", "utf8"));

// Tabela de prioridade VIP: menor número = aparece primeiro nas filas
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
  .slice(0, 42) || "canal";

// Testa o stream lendo o primeiro chunk real (MPEG-TS 0x47 ou playlist #EXTM3U)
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
        if (res.status === 404 || res.status === 410) return { ok: false, status: res.status };
        continue;
      }

      const reader = res.body.getReader();
      const { value } = await reader.read();
      await reader.cancel().catch(() => {});
      clearTimeout(timer);

      if (!value || value.length === 0) continue;

      // Verifica se é MPEG-TS (byte 0x47) ou M3U8 (#EXTM3U) ou fluxo de mídia válido
      const isTs = value[0] === 0x47 || value.includes(0x47);
      const headTxt = Buffer.from(value.slice(0, 120)).toString("utf8");
      const isM3u = headTxt.includes("#EXTM3U") || headTxt.includes("#EXT-X-");
      const isHtmlError = /<!doctype html|<html|404 not found|error/i.test(headTxt);

      if (!isHtmlError && (isTs || isM3u || value.length >= 188)) {
        return { ok: true, status: res.status };
      }
    } catch {
      clearTimeout(timer);
    }
  }
  return { ok: false, status: 0 };
}

// Fila com limite por servidor para evitar bloqueio de conexão simultânea nos painéis
async function testarTodosComLimite(tarefas) {
  const porFonte = new Map();
  for (const t of tarefas) {
    const f = t.fonte || "default";
    if (!porFonte.has(f)) porFonte.set(f, []);
    porFonte.get(f).push(t);
  }

  let concluidos = 0;
  const total = tarefas.length;

  await Promise.all([...porFonte.values()].map(async (lista) => {
    const CONCORRENCIA = 4; // 4 conexões por servidor = seguro e rápido
    let idx = 0;
    const workers = Array.from({ length: CONCORRENCIA }, async () => {
      while (idx < lista.length) {
        const atual = lista[idx++];
        const r = await testarStream(atual);
        atual._alive = r.ok;
        concluidos++;
        if (concluidos % 100 === 0 || concluidos === total) {
          process.stdout.write(`\rTestados: ${concluidos}/${total}...`);
        }
      }
    });
    await Promise.all(workers);
  }));
  console.log("");
}

(async () => {
  const canais = multi.canais || [];
  const todasTarefas = [];
  for (const ch of canais) {
    for (const st of (ch.streams || [])) {
      todasTarefas.push(st);
    }
  }

  console.log(`Iniciando teste real de vídeo em ${todasTarefas.length} streams nos 4 servidores...`);
  await testarTodosComLimite(todasTarefas);

  // Mantém apenas streams aprovados no teste real
  const canaisVivos = canais
    .map(ch => {
      const vivos = (ch.streams || []).filter(s => s._alive);
      return { ...ch, streams: vivos, total_servidores: vivos.length };
    })
    .filter(ch => ch.streams.length > 0);

  // Ordena: VIP rank primeiro, depois ordem alfabética limpa
  canaisVivos.sort((a, b) => {
    const nameA = String(a.nome_numerado || "").replace(/^\d+\s*•\s*/, "");
    const nameB = String(b.nome_numerado || "").replace(/^\d+\s*•\s*/, "");
    const rankA = getVipRank(nameA);
    const rankB = getVipRank(nameB);
    if (rankA !== rankB) return rankA - rankB;
    return nameA.localeCompare(nameB, "pt-BR");
  });

  // Limpa arquivos antigos gerados (2000+) para não sobrar lixo morto
  const metaDir = path.join(process.cwd(), "meta/tv");
  const streamDir = path.join(process.cwd(), "stream/tv");
  const catDir = path.join(process.cwd(), "catalog/tv");
  fs.mkdirSync(metaDir, { recursive: true });
  fs.mkdirSync(streamDir, { recursive: true });
  fs.mkdirSync(catDir, { recursive: true });

  for (const dir of [metaDir, streamDir]) {
    for (const f of fs.readdirSync(dir)) {
      if (f.startsWith("iracema_esportes_2") || f.startsWith("futufc:")) {
        fs.unlinkSync(path.join(dir, f));
      }
    }
  }

  const novosMetas = [];
  const lutasMetas = [];
  const topBrMetas = [];
  const combatePpvMetas = [];
  const ultra4kMetas = [];
  const channelsFinal = [];

  canaisVivos.forEach((ch, idx) => {
    const codigo = String(idx + 1).padStart(3, "0");
    const num = 2000 + idx;
    const tituloLimpo = String(ch.nome_numerado || "").replace(/^\d+\s*•\s*/, "").trim();
    const id = `iracema_esportes_${num}_${slugify(tituloLimpo)}`;

    // Resolve logo oficial padronizada
    const logoOficial = resolveOfficialColorLogo(tituloLimpo, ch.logo || "");

    const metaObj = {
      id,
      type: "tv",
      name: formatarNomeCanal(String(tituloLimpo)),
      poster: logoOficial,
      background: logoOficial,
      logo: logoOficial,
      posterShape: "landscape",
      description: `${ch.categoria} • ${ch.streams.length} fonte(s) online`,
      genres: [ch.categoria]
    };

    fs.writeFileSync(path.join(metaDir, `${id}.json`), JSON.stringify({ meta: metaObj }, null, 2) + "\n");

    // Ordena qualidade dentro do mesmo canal: 4K > UHD > FHD > HD > SD
    const qWeight = n => /\b4k\b/i.test(n) ? 1 : /\buhd\b/i.test(n) ? 2 : /\bfhd\b/i.test(n) ? 3 : /\bhd\b/i.test(n) ? 4 : 5;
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

    novosMetas.push(metaObj);
    if (ch.isFight || /\b(ufc|mma|combate|fight|pfl|bellator|jungle|boxe|boxing|wwe)\b/i.test(tituloLimpo)) {
      lutasMetas.push(metaObj);
      combatePpvMetas.push(metaObj);
    }
    if (/\bppv\b/i.test(tituloLimpo)) combatePpvMetas.push(metaObj);
    if (/\b(4k|uhd)\b/i.test(tituloLimpo)) ultra4kMetas.push(metaObj);
    if (/\b(br|paramount|premiere|sportv|espn|disney|tnt|space|max|caz[eé]|goat|ge\s*tv|prime|band|globo|record|sbt|sportynet|nsports|xsports|nosso\s*futebol|dazn)\b/i.test(tituloLimpo)) {
      topBrMetas.push(metaObj);
    }

    channelsFinal.push({
      numero: idx + 1,
      codigo,
      id,
      nome_numerado: formatarNomeCanal(String(tituloLimpo)),
      categoria: ch.categoria,
      logo: logoOficial,
      total_servidores: streamsOrdenados.length,
      streams: ch.streams.map(({ _alive, ...rest }) => rest)
    });
  });

  // Atualiza os catálogos oficiais do manifest.json colocando os canais testados e VIP na frente
  const dedup = arr => [...new Map(arr.map(x => [x.id, x])).values()];

  for (const cat of (manifest.catalogs || [])) {
    const catPath = path.join(catDir, `${cat.id}.json`);
    let antigos = [];
    if (fs.existsSync(catPath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(catPath, "utf8"));
        antigos = Array.isArray(parsed.metas)
          ? parsed.metas.filter(m => !String(m.id || "").startsWith("iracema_esportes_2") && !String(m.id || "").startsWith("futufc:"))
          : [];
      } catch {}
    }

    let selecionados = novosMetas;
    if (cat.id === "iracema_esportes_tv_combate_ppv") selecionados = dedup([...lutasMetas, ...combatePpvMetas]);
    else if (cat.id === "iracema_esportes_tv_ultra_4k") selecionados = dedup(ultra4kMetas);
    else if (cat.id === "iracema_esportes_tv_top_br") selecionados = dedup(topBrMetas);

    const finalCat = dedup([...selecionados, ...antigos]).map(m => {
      const l = resolveOfficialColorLogo(m.name, m.poster || m.logo || "");
      return { ...m, poster: l, background: l, logo: l, posterShape: "landscape" };
    });

    fs.writeFileSync(catPath, JSON.stringify({ metas: finalCat }, null, 2) + "\n");
    console.log(`Catálogo [${cat.id}] (${cat.name}): ${finalCat.length} itens`);
  }

  fs.writeFileSync("meu_futebol_multifonte.json", JSON.stringify({
    atualizado_em: new Date().toISOString(),
    total_itens: channelsFinal.length,
    total_streams_vivos: channelsFinal.reduce((acc, c) => acc + c.total_servidores, 0),
    canais: channelsFinal
  }, null, 2) + "\n");

  console.log(`\nConcluído! Canais 100% testados e online: ${channelsFinal.length}`);
  console.log("Top 15 na fila principal:", channelsFinal.slice(0, 15).map(c => c.nome_numerado));
})();
