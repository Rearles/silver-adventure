/** Usage: npm run build && node preview/build.mjs <output folder> */
import { build } from 'esbuild';
import { cp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const here = import.meta.dirname;
const out = process.argv[2];
await cp(join(here, '../dist/frontend/browser'), out, { recursive: true });
await build({
  entryPoints: [join(here, 'main.ts')],
  outfile: join(out, 'preview.js'),
  bundle: true,
  format: 'esm',
  alias: { 'cloudflare:workers': join(here, '../worker/testing/cloudflare-workers.ts') },
});
const pictures = join(out, 'silhouettes');
const packed = {};
for (const name of await readdir(pictures)) packed[name] = await readFile(join(pictures, name), 'base64');
await writeFile(join(out, 'silhouettes.json'), JSON.stringify(packed));
await rm(pictures, { recursive: true });
const page = await readFile(join(out, 'index.html'), 'utf8');
await writeFile(
  join(out, 'index.html'),
  page
    .replace('<base href="/">', '')
    .replace(/<title>.*?<\/title>/, '<title>Player site preview</title><meta name="claude:search" content="A private, clickable preview of a family tree website for a tabletop game, with cut-paper silhouettes on cream paper. Sign in as the GM or one of the players to compare what each one sees. It holds made-up test people and forgets every change on reload.">')
    .replace('<app-root></app-root>', '<p style="margin:0;padding:8px 16px;text-align:center;background:#1d1915;color:#f5ecd6">Preview with test people. Sign in as GM, Seraf, Winnie, Bex or Luna with the password <b>test-site</b>. Changes disappear when you reload.</p><app-root style="height:calc(100% - 42px)"></app-root>')
    .replace(/<script src="main/, '<script type="module" src="preview.js"></script><script src="main'),
);
