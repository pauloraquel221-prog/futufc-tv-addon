const fs = require('node:fs');
const path = require('node:path');

const ADDON_DIR = process.cwd();
const META_DIR = path.join(ADDON_DIR, 'meta', 'tv');
const CAT_DIR = path.join(ADDON_DIR, 'catalog', 'tv');
const LOGOS_DIR = path.join(ADDON_DIR, 'assets', 'logos');

const RAW_BASE = 'https://raw.githubusercontent.com/pauloraquel221-prog/futufc-tv-addon/main/assets/logos';

const OFFICIAL_LOGO_RULES = [
  { re: /\bufc\s*24\b/i, file: 'logo_ufc24.svg' },
  { re: /\b(ufc|fight\s*pass|ufctv)\b/i, file: 'logo_ufc.svg' },
  { re: /\bcombate\b/i, file: 'logo_combate.svg' },
  { re: /\bpfl\b/i, file: 'logo_pfl.svg' },
  { re: /\bbellator\b/i, file: 'logo_bellator.svg' },
  { re: /\b(fms|fight\s*music\s*show|mma|boxe|boxing|fight|luta|ksw|rizin|oktagon|bkfc|one)\b/i, file: 'logo_mma.svg' },
  { re: /\bpremiere\b/i, file: 'logo_premiere.svg' },
  { re: /\bsportv\b/i, file: 'logo_sportv.svg' },
  { re: /\bespn\b/i, file: 'logo_espn.svg' },
  { re: /\bdazn\b/i, file: 'logo_dazn.svg' },
  { re: /\b(tnt|space)\b/i, file: 'logo_tnt.svg' },
  { re: /\bparamount\b/i, file: 'logo_paramount.svg' },
  { re: /\b(bandsports?|band)\b/i, file: 'logo_band.svg' },
  { re: /\bxsports?\b/i, file: 'logo_xsport.svg' },
  { re: /\b(caze|cazé|goat|getv)\b/i, file: 'logo_caze.svg' },
  { re: /\beurosport\b/i, file: 'logo_eurosport.svg' },
  { re: /\b(laliga|premier\s*league|champions|libertadores|futebol|soccer)\b/i, file: 'logo_laliga.svg' }
];

function getOfficialRawUrl(name) {
  for (const rule of OFFICIAL_LOGO_RULES) {
    if (rule.re.test(name) && fs.existsSync(path.join(LOGOS_DIR, rule.file))) {
      return `${RAW_BASE}/${rule.file}`;
    }
  }
  if (fs.existsSync(path.join(LOGOS_DIR, 'logo_esportes.svg'))) {
    return `${RAW_BASE}/logo_esportes.svg`;
  }
  return `${RAW_BASE}/logo_tv.svg`;
}

function fixLogoValue(name, currentVal) {
  // Para redes/ligas principais, garante sempre o SVG oficial via HTTPS
  const hasOfficialMatch = OFFICIAL_LOGO_RULES.some(
    (r) => r.re.test(name) && fs.existsSync(path.join(LOGOS_DIR, r.file))
  );
  if (hasOfficialMatch) {
    return getOfficialRawUrl(name);
  }

  const v = String(currentVal || '').trim();
  const isBad =
    !v ||
    v.startsWith('./') ||
    v.startsWith('../') ||
    /(flag|bandeira|television_icon|alita|aguia|combate_final|pilotos|posto|shootfighter|lego|dance\s*tv|simone|tim\s*music|\b(us|uk|gb|pt|br|de|fr|es|it|ar|ca|mx|cl)\.(png|jpg|jpeg|webp|svg))/i.test(v);

  if (!isBad && /^https?:\/\//i.test(v)) {
    return v;
  }
  return getOfficialRawUrl(name);
}

(() => {
  const logoById = new Map();

  if (fs.existsSync(META_DIR)) {
    for (const f of fs.readdirSync(META_DIR).filter((x) => x.endsWith('.json'))) {
      const mPath = path.join(META_DIR, f);
      try {
        const data = JSON.parse(fs.readFileSync(mPath, 'utf8'));
        if (data?.meta) {
          const fixed = fixLogoValue(data.meta.name, data.meta.poster || data.meta.logo);
          data.meta.poster = fixed;
          data.meta.background = fixed;
          data.meta.logo = fixed;
          fs.writeFileSync(mPath, JSON.stringify(data, null, 2));
          logoById.set(data.meta.id, fixed);
        }
      } catch {}
    }
  }

  if (fs.existsSync(CAT_DIR)) {
    for (const cf of fs.readdirSync(CAT_DIR).filter((x) => x.endsWith('.json'))) {
      const cPath = path.join(CAT_DIR, cf);
      try {
        const cData = JSON.parse(fs.readFileSync(cPath, 'utf8'));
        if (Array.isArray(cData.metas)) {
          cData.metas = cData.metas.map((m) => {
            const fixed = logoById.get(m.id) || fixLogoValue(m.name, m.poster || m.logo);
            return { ...m, poster: fixed, background: fixed, logo: fixed };
          });
          fs.writeFileSync(cPath, JSON.stringify(cData, null, 2));
        }
      } catch {}
    }
  }

  console.log(`URLs de logos atualizadas para HTTPS em ${logoById.size} canais.`);
  const sample = JSON.parse(fs.readFileSync(path.join(CAT_DIR, 'iracema_esportes_tv.json'), 'utf8'));
  console.log('Exemplo 1º canal:', sample.metas?.[0]?.name, '->', sample.metas?.[0]?.poster);
})();
