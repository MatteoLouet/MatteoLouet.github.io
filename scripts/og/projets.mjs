// Une image de partage (Open Graph, 1200 × 630) par étude de cas, en FR et EN.
// Reprend le titre et la vignette du projet tels qu'ils sont sur l'accueil construit :
//   npx astro build && node scripts/og/projets.mjs && npx astro build
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { execFile } from 'node:child_process'; import { promisify } from 'node:util';
import sharp from 'sharp';
const run = promisify(execFile);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const dist = path.join(root, 'dist'), out = path.join(root, 'public/og');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
fs.mkdirSync(out, { recursive: true });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'og-'));
const base = encodeURI('file://' + dist) + '/';

const jobs = [];
for (const lang of ['fr', 'en']) {
  const home = fs.readFileSync(path.join(dist, lang === 'fr' ? 'index.html' : 'en/index.html'), 'utf8');
  const css = [...home.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => fs.readFileSync(path.join(dist, m[1]), 'utf8')).join('\n')
    + [...home.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
  const abs = (s) => s.replace(/url\((["']?)\//g, (_, q) => `url(${q}${base}`).replace(/src="\//g, `src="${base}`);
  for (const [, slug, article] of home.matchAll(/<article[^>]*aria-labelledby="p-([a-z]+)"[^>]*>([\s\S]*?)<\/article>/g)) {
    const link = article.match(/<a [^>]*class="e__figlink"[^>]*>([\s\S]*?)<\/a>/);
    const title = article.match(/<h3[^>]*>[\s\S]*?<a [^>]*>([\s\S]*?)<\/a>/)[1]
      .replace(/\S+-\S+/g, '<span style="white-space:nowrap">$&</span>');
    const cat = article.match(/<p class="e__cat[^>]*>([\s\S]*?)<\/p>/)[1];
    if (!link) throw new Error('vignette introuvable : ' + slug);
    const html = `<!doctype html><html lang="${lang}" data-theme="light"><meta charset="utf-8"><style>${abs(css)}</style><style>
html,body{margin:0;width:1200px;height:630px;overflow:hidden;background:#f5f3ee}
.og{position:absolute;inset:0;border-top:8px solid #cc1505;display:grid;grid-template-columns:500px 1fr;gap:44px;padding:56px 52px 52px 64px;box-sizing:border-box}
.og__t{display:flex;flex-direction:column;min-width:0}
.og__c{font:500 17px/1.4 'IBM Plex Mono',monospace;color:#66645f}
.og__h{font:650 ${title.replace(/<[^>]+>/g, '').length > 48 ? 48 : 56}px/1.04 'Inter Tight Variable',sans-serif;letter-spacing:-.035em;color:#181818;margin-top:20px;text-wrap:balance}
.og__n{margin-top:auto;font:600 26px/1.3 'Inter Tight Variable',sans-serif;color:#181818}
.og__u{display:block;font-weight:500;font-size:22px;color:#66645f}
.og__f{align-self:center;min-width:0}.og__f>*{width:100%}
</style><div class="og"><div class="og__t"><p class="og__c">${cat}</p><p class="og__h">${title}</p><p class="og__n">Mattéo Louet<span class="og__u">matteolouet.github.io</span></p></div><div class="og__f">${abs(link[1])}</div></div></html>`;
    const f = path.join(tmp, `${slug}-${lang}.html`);
    fs.writeFileSync(f, html);
    jobs.push({ f, name: `${slug}-${lang}` });
  }
}
// Quatre à la fois, chacun avec son profil Chrome
const work = async (k) => {
  for (let j; (j = jobs.shift());) {
    const png = path.join(tmp, j.name + '.png');
    await run(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', `--user-data-dir=${path.join(tmp, 'p' + k)}`, '--window-size=1200,630', '--virtual-time-budget=3000', `--screenshot=${png}`, 'file://' + j.f], { timeout: 30000 });
    await sharp(png).png({ palette: true, quality: 90 }).toFile(path.join(out, j.name + '.png'));
    console.log(`public/og/${j.name}.png`);
  }
};
await Promise.all([0, 1, 2, 3].map(work));
fs.rmSync(tmp, { recursive: true, force: true });
