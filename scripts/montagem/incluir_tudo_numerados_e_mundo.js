const fs = require("node:fs");
const path = require("node:path");
const { resolveOfficialColorLogo } = require("./iracema_addon_core");

const catDir = path.join(process.cwd(), "catalog/tv");
const metaDir = path.join(process.cwd(), "meta/tv");
const streamDir = path.join(process.cwd(), "stream/tv");

const LIXO_OBVIO_RX = /\b(novela|serie|filme|infantil|kids|desenho|gospel|religioso|adulto|xxx|porno)\b/i;

const ESPORTE_MUNDO_RX = /(sport|esport|futebol|football|soccer|f[uú]tbol|ufc|mma|combate|fight|boxe|boxing|wwe|wrestling|premiere|sportv|espn|disney|paramount|tnt|space|max|sky|bein|fox|fs1|fs2|cbs|peacock|nbc|tudn|univision|fubo|tyc|win\s*sport|golperu|l1\s*max|movistar|laliga|canal\+|btv|eurosport|tsn|sportsnet|supersport|viaplay|ssc|dazn|onefootball|fifa|uefa|apple\s*tv|mls|caz[eé]|canal\s*goat|ge\s*tv|prime\s*video|globo|record|sbt|band|sportynet|nsports|xsports|nosso\s*futebol|zapping|copa|liga|champions|libertadores|brasileirao|premier\s*league|serie\s*a|bundesliga|ligue\s*1|ppv|ao\s*vivo|evento)/i;

const REDE_MUNDO_UFC_FUTEBOL = [
  { r: 1,  rx: /\b(ufc|combate|fight\s*pass)\b/i },
  { r: 2,  rx: /\bparamount(\+|plus)?\b/i },
  { r: 3,  rx: /\bpremiere\b/i },
  { r: 4,  rx: /\bsportv\b/i },
  { r: 5,  rx: /\b(espn|disney\+?)\b/i },
  { r: 6,  rx: /\b(caz[eé]\s*tv|canal\s*goat|ge\s*tv|prime\s*video|amazon)\b/i },
  { r: 7,  rx: /\b(tnt|space|hbo\s*max|\bmax\b)\b/i },
  { r: 8,  rx: /\b(globo|record|sbt|\bband\b|bandsports|band\s*sports)\b/i },
  { r: 9,  rx: /\b(sportynet|nsports|xsports|nosso\s*futebol|zapping|dazn|onefootball|fifa\+|uefa|apple\s*tv|mls)\b/i },
  { r: 10, rx: /(sky\s*sport|bein\s*sport|tnt\s*sports)/i },
  { r: 11, rx: /(fox\s*sport|\bfs1\b|\bfs2\b|cbs\s*sport|peacock|nbc\s*sport)/i },
  { r: 12, rx: /(movistar|laliga|canal\+|sport\s*tv|\bbtv\b)/i },
  { r: 13, rx: /(tudn|univision|fubo|tyc\s*sport|win\s*sport|golperu|l1\s*max|\bssc\b)/i },
  { r: 14, rx: /(eurosport|\btsn\b|sportsnet|supersport|viaplay|mma|pfl|bellator|jungle\s*fight|boxe|boxing|wwe)/i }
];

function rankMundo(titulo) {
  for (const item of REDE_MUNDO_UFC_FUTEBOL) {
    if (item.rx.test(titulo)) return item.r;
  }
  return ESPORTE_MUNDO_RX.test(titulo) ? 50 : 999;
}

const isEstrangeiro = t => /^\[(de|uk|ca|es|it|fr|pt|ar|mx|co|pe|sa|ae|tr|pl|ro|nl|se|no|dk|fi|gr|ru|us|usa)\]\s/i.test(t) && !/\b(premiere|sportv|espn\s*brasil|caze|canal\s*goat|ge\s*tv|globo|record|sbt|band|bandsports|nosso\s*futebol|sportynet|nsports|xsports)\b/i.test(t);

function rankBR(titulo) {
  const foreign = isEstrangeiro(titulo);
  if (/\bpremiere\b/i.test(titulo) && !foreign) return 1;
  if (/\bsportv\b/i.test(titulo) && !foreign) return 2;
  if (/\b(espn|disney\+?)\b/i.test(titulo)) return foreign ? 53 : 3;
  if (/\b(caz[eé]\s*tv|canal\s*goat|ge\s*tv)\b/i.test(titulo)) return 4;
  if (/\b(prime\s*video|amazon|tnt|space|hbo\s*max|\bmax\b)\b/i.test(titulo)) return foreign ? 55 : 5;
  if (/\b(globo|record|sbt|\bband\b|bandsports|band\s*sports)\b/i.test(titulo)) return 6;
  if (/\b(sportynet|nsports|xsports|nosso\s*futebol|zapping|dazn|onefootball|fifa\+|uefa|apple\s*tv|mls)\b/i.test(titulo)) return foreign ? 57 : 7;
  if (/\b(paramount|ufc|combate|fight\s*pass|pfl|bellator|jungle\s*fight|boxe)\b/i.test(titulo)) return foreign ? 58 : 8;
  const rm = rankMundo(titulo);
  return rm < 999 ? 100 + rm : 999;
}

const todosItens = [];
let numeradosContados = 0;

for (const f of fs.readdirSync(metaDir)) {
  if (!f.startsWith("iracema_esportes_full_") || !f.endsWith(".json")) continue;
  try {
    const m = JSON.parse(fs.readFileSync(path.join(metaDir, f), "utf8"))?.meta;
    if (!m?.id || !m?.name) continue;
    const sFile = path.join(streamDir, f);
    if (!fs.existsSync(sFile)) continue;
    const streams = JSON.parse(fs.readFileSync(sFile, "utf8"))?.streams || [];
    if (!streams.length) continue;

    const nomeBruto = String(m.name).trim();
    const temNumero = /^\d+\s*[•\-–:.]?\s*/.test(nomeBruto) || /\b\d{4,}\b/.test(nomeBruto);
    const titulo = nomeBruto.replace(/^\d+\s*[•\-–:.]?\s*/, "").trim();

    if (!titulo || LIXO_OBVIO_RX.test(titulo)) continue;
    if (!ESPORTE_MUNDO_RX.test(titulo) && !temNumero) continue;

    if (temNumero) numeradosContados++;

    const logo = resolveOfficialColorLogo(titulo, m.poster || m.logo || "");
    const cleanMeta = {
      ...m,
      name: nomeBruto,
      poster: logo,
      background: logo,
      logo,
      posterShape: "landscape"
    };
    fs.writeFileSync(path.join(metaDir, f), JSON.stringify({ meta: cleanMeta }, null, 2) + "\n");
    todosItens.push({ meta: cleanMeta, titulo, temNumero });
  } catch {}
}

const porRank = (lista, fn) => [...lista]
  .sort((a, b) => {
    const d = fn(a.titulo) - fn(b.titulo);
    return d !== 0 ? d : a.meta.name.localeCompare(b.meta.name, "pt-BR");
  })
  .map(x => x.meta);

const saidas = {
  "meu_futebol.json": porRank(todosItens, x => rankBR(x.titulo)),
  "iracema_esportes_tv.json": porRank(todosItens, x => rankMundo(x.titulo)),
  "iracema_esportes_tv_top_br.json": porRank(
    todosItens.filter(x => rankBR(x.titulo) < 100 || /\b(brasil|br)\b/i.test(x.titulo) || x.temNumero),
    x => rankBR(x.titulo)
  ),
  "iracema_esportes_tv_combate_ppv.json": porRank(
    todosItens.filter(x => /(ufc|combate|fight|mma|pfl|bellator|jungle|boxe|boxing|wwe|wrestling|ppv|paramount)/i.test(x.titulo)),
    x => rankMundo(x.titulo)
  ),
  "iracema_esportes_tv_ultra_4k.json": porRank(
    todosItens.filter(x => /(4k|uhd)/i.test(x.titulo)),
    x => rankMundo(x.titulo)
  ),
  "iracema_esportes_tv_td.json": porRank(todosItens, x => rankMundo(x.titulo))
};

console.log(`Total de itens incluídos: ${todosItens.length} | Com numeração: ${numeradosContados}`);
for (const [arq, metas] of Object.entries(saidas)) {
  fs.writeFileSync(path.join(catDir, arq), JSON.stringify({ metas }, null, 2) + "\n");
  console.log(`${arq} (${metas.length}): ${metas.slice(0, 3).map(m => m.name).join(" | ")}`);
}
