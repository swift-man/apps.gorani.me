import { build } from 'astro';
import { resolve } from 'node:path';
import { access } from 'node:fs/promises';
import { preview } from 'vite';

// Build the real gallery component outside the production route tree.
export async function galleryServer() {
  const root = resolve('tests/fixtures/gallery');
  const outDir = resolve('test-results/gallery');
  await build({
    root,
    configFile: false,
    outDir,
    publicDir: resolve('public'),
    vite: { resolve: { alias: { '~': resolve('src') } } },
    logLevel: 'error',
  });
  await access(resolve(outDir, 'index.html'));
  return preview({ configFile: false, build: { outDir }, preview: { host: '127.0.0.1', port: 0 } });
}
