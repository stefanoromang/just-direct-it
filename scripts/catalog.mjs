import { createRequire } from 'node:module';
import { writeFile } from 'node:fs/promises';
const require = createRequire(import.meta.url);
const { refreshCatalog } = require('../desktop/models.cjs');
const catalog = await refreshCatalog();
await writeFile(new URL('../assets/catalog.json', import.meta.url), JSON.stringify(catalog));
console.log(`Saved ${catalog.models.length} models; ${Object.keys(catalog.hashes).length} checksums.`);
