const fs = require("node:fs");
const path = require("node:path");
const { resolveOfficialColorLogo } = require("../../iracema_addon_core");

const catDir = path.join(process.cwd(), "catalog/tv");
const metaDir = path.join(process.cwd(), "meta/tv");

function limparNomeCanal(nome = "") {
  let s = String(nome).trim();
  s = s.replace(/like Gecko\)[^,"]*["']?\s*(?:group-title="[^"]*",?)?/gi, "").trim();
  return s || String(nome).trim();
}

function isPremiereEstrangeiro(titulo) {
  return /(\[(uk|fr|tr|es|it|de|pt|ar|mx|co|us|usa|ca)\]\s*|\b(sky\s*select|bein\s*movies|bip\s*tv|golden\s*premiere)\b)/i.test(titulo);
}

function isSportTvPortugal(titulo) {
  return /\bsport\s*tv\s*[1-6+]?\b/i.test(titulo) && !/\bsportv\b/i.test(titulo);
}

const isEstrangeiro = (t) =>
  isSportTvPortugal(t) ||
  isPremiereEstrangeiro(t) ||
  (/^\[(de|uk|ca|es|it|fr|pt|ar|mx|co|pe|sa|ae|tr|pl|ro|nl|se|no|dk|fi|gr|ru|us|usa)\]\s/i.test(t) &&
    !/\b(sportv|espn\s*brasil|caze|canal\s*goat|ge\s*tv|globo|record|sbt|band|bandsports|band\s*sports|sportynet|nsports|xsports|nosso\s*futebol)\b/i.test(t));

const PRIORIDADE_BR = [
  { r: 1, rx: /\bpremiere\b/i, check: (t) => !isPremiereEstrangeiro(t) },
  { r: 2, rx: /\bsportv\b/i, check: (t) => !isEstrangeiro(t) },
  { r: 3, rx: /\b(espn|disney\+?)\b/i, check: (t) => !isEstrangeiro(t) },
  { r: 4, rx: /\b(caz[eé]\s*tv|canal\s*goat|ge\s*tv)\b/i },
  { r: 5, rx: /\b(bandsports|band\s*sports|sportynet|nsports|xsports|nosso\s*futebol)\b/i },
  { r: 6, rx: /\b(prime\s*video|amazon|tnt|space|hbo\s*max|\bmax\b|paramount\+|paramount)\b/i },
  { r: 7, rx: /\b(tv\s*globo|\bglobo\b|record|sbt|\bband\b)\b/i, check: (t) => !isEstrangeiro(t) },
  { r: 8, rx: /\b(combate|ufc|fight\s*pass|pfl|bellator|jungle\s*fight|dazn|onefootball|fifa\+)\b/i }
];

function rankBR(nome) {
  const titulo = limparNomeCanal(nome).replace(/^\d+\s*[•\-–:.]?\s*/, "").trim();
  const foreign = isEstrangeiro(titulo);

  for (const item of PRIORIDADE_BR) {
    if (!item.rx.test(titulo)) continue;
    if (typeof item.check === "function" && !item.check(titulo)) continue;
    return foreign ? item.r + 80 : item.r;
  }

  if (/\b(brasil|br)\b/i.test(titulo) && !foreign) return 20;
  return foreign ? 500 : 100;
}

for (const f of fs.readdirSync(catDir)) {
  if (!f.endsWith(".json")) continue;
  const p = path.join(catDir, f);
  const data = JSON.parse(fs.readFileSync(p, "utf8"));
  if (!Array.isArray(data.metas) || !data.metas.length) continue;

  data.metas = data.metas
    .map((m) => {
      const nomeLimpo = limparNomeCanal(m.name);
      const titulo = nomeLimpo.replace(/^\d+\s*[•\-–:.]?\s*/, "").trim();
      const logo = resolveOfficialColorLogo(titulo, m.poster || m.logo || "");
      return {
        ...m,
        name: nomeLimpo,
        poster: logo,
        background: logo,
        logo,
        posterShape: "landscape"
      };
    })
    .sort((a, b) => {
      const d = rankBR(a.name) - rankBR(b.name);
      return d !== 0 ? d : String(a.name || "").localeCompare(String(b.name || ""), "pt-BR");
    });

  fs.writeFileSync(p, JSON.stringify(data, null, 2) + "\n");
  console.log(`${f} (${data.metas.length}): ${data.metas.slice(0, 4).map((m) => m.name).join(" | ")}`);
}

if (fs.existsSync(metaDir)) {
  for (const f of fs.readdirSync(metaDir)) {
    if (!f.endsWith(".json")) continue;
    const p = path.join(metaDir, f);
    const d = JSON.parse(fs.readFileSync(p, "utf8"));
    if (!d?.meta?.name) continue;
    const nomeLimpo = limparNomeCanal(d.meta.name);
    const titulo = nomeLimpo.replace(/^\d+\s*[•\-–:.]?\s*/, "").trim();
    const logo = resolveOfficialColorLogo(titulo, d.meta.poster || d.meta.logo || "");
    d.meta.name = nomeLimpo;
    d.meta.poster = logo;
    d.meta.background = logo;
    d.meta.logo = logo;
    d.meta.posterShape = "landscape";
    fs.writeFileSync(p, JSON.stringify(d, null, 2) + "\n");
  }
}
