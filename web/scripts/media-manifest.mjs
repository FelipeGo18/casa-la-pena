// Genera public/media/manifest.json a partir de las carpetas de multimedia.
// Uso: npm run media  (también corre antes de cada build)
import { readdirSync, statSync, writeFileSync, existsSync, mkdirSync, copyFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const media = join(root, 'public', 'media');
const folders = ['planos', 'renders', 'videos', 'modelos'];

// El modelo SketchUp vive en /modelo del repo; se copia para poder descargarlo desde la web.
const skpDir = join(root, '..', 'modelo');
if (existsSync(skpDir)) {
  mkdirSync(join(media, 'modelos'), { recursive: true });
  for (const f of readdirSync(skpDir)) if (f.endsWith('.skp')) copyFileSync(join(skpDir, f), join(media, 'modelos', f));
}

const title = (f) => f.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim()
  .replace(/^./, (c) => c.toUpperCase());

const manifest = {};
for (const folder of folders) {
  const dir = join(media, folder);
  if (!existsSync(dir)) continue;
  manifest[folder] = readdirSync(dir)
    .filter((f) => !f.startsWith('.'))
    .map((f) => ({ file: f, title: title(f), size: statSync(join(dir, f)).size, mtime: statSync(join(dir, f)).mtimeMs }))
    .sort((a, b) => b.mtime - a.mtime)
    .map(({ mtime, ...rest }) => rest);
}
writeFileSync(join(media, 'manifest.json'), JSON.stringify(manifest, null, 2));
console.log('manifest.json:', Object.entries(manifest).map(([k, v]) => `${k}=${v.length}`).join(', '));
