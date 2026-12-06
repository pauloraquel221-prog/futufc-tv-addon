const fs = require('node:fs');
const path = require('node:path');

const ADDON_DIR = process.cwd();
const META_DIR = path.join(ADDON_DIR, 'meta', 'tv');
const STREAM_DIR = path.join(ADDON_DIR, 'stream', 'tv');
const CAT_DIR = path.join(ADDON_DIR, 'catalog', 'tv');

function mapId(oldId) {
  if (oldId.startsWith('iracema_esportes_')) return oldId;
  if (oldId.startsWith('futufc_extra_')) return 'iracema_esportes_extra_' + oldId.slice('futufc_extra_'.length);
  if (oldId.startsWith('futufc_')) return 'iracema_esportes_' + oldId.slice('futufc_'.length);
  return 'iracema_esportes_' + oldId;
}

(() => {
  const idMap = new Map();
  const metaFiles = fs.existsSync(META_DIR) ? fs.readdirSync(META_DIR).filter((f) => f.endsWith('.json')) : [];

  for (const f of metaFiles) {
    const oldId = f.replace(/\.json$/i, '');
    const newId = mapId(oldId);
    idMap.set(oldId, newId);
  }

  // Atualiza meta/tv
  for (const f of metaFiles) {
    const oldId = f.replace(/\.json$/i, '');
    const newId = idMap.get(oldId);
    const oldMetaPath = path.join(META_DIR, f);
    const newMetaPath = path.join(META_DIR, `${newId}.json`);

    try {
      const data = JSON.parse(fs.readFileSync(oldMetaPath, 'utf8'));
      if (data?.meta) {
        data.meta.id = newId;
        fs.writeFileSync(newMetaPath, JSON.stringify(data, null, 2));
        if (oldMetaPath !== newMetaPath && fs.existsSync(oldMetaPath)) {
          fs.unlinkSync(oldMetaPath);
        }
      }
    } catch {}
  }

  // Atualiza stream/tv
  const streamFiles = fs.existsSync(STREAM_DIR) ? fs.readdirSync(STREAM_DIR).filter((f) => f.endsWith('.json')) : [];
  for (const f of streamFiles) {
    const oldId = f.replace(/\.json$/i, '');
    const newId = mapId(oldId);
    const oldStreamPath = path.join(STREAM_DIR, f);
    const newStreamPath = path.join(STREAM_DIR, `${newId}.json`);

    try {
      const content = fs.readFileSync(oldStreamPath, 'utf8');
      fs.writeFileSync(newStreamPath, content);
      if (oldStreamPath !== newStreamPath && fs.existsSync(oldStreamPath)) {
        fs.unlinkSync(oldStreamPath);
      }
    } catch {}
  }

  // Atualiza catalog/tv/*.json
  if (fs.existsSync(CAT_DIR)) {
    for (const cf of fs.readdirSync(CAT_DIR).filter((f) => f.endsWith('.json'))) {
      const cPath = path.join(CAT_DIR, cf);
      try {
        const cData = JSON.parse(fs.readFileSync(cPath, 'utf8'));
        if (Array.isArray(cData.metas)) {
          cData.metas = cData.metas.map((m) => ({
            ...m,
            id: idMap.get(m.id) || mapId(m.id)
          }));
          fs.writeFileSync(cPath, JSON.stringify(cData, null, 2));
        }
      } catch {}
    }
  }

  console.log(`IDs padronizados para iracema_esportes_: ${idMap.size} canais atualizados.`);
})();
