// Images d'aperçu (Open Graph, 1200 × 630) en FR et EN : node scripts/og/build.mjs
// Même composition que la bannière LinkedIn : courbes RTE des 7 journées types, adresse du site.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { execFileSync } from 'node:child_process';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const e = JSON.parse(fs.readFileSync(path.join(root, 'src/data/elec.json'), 'utf8'));
const W = 1200, H = 630;
let lo = 1e9, hi = 0; e.days.forEach((d) => d.national.forEach((v) => { lo = Math.min(lo, v); hi = Math.max(hi, v); }));
const x0 = -10, x1 = W + 10, y0 = 330, y1 = H - 40;
const paths = e.days.map((d) => { const n = d.national.length; return { peak: d.key === 'peak', d: d.national.map((v, i) => (i ? 'L' : 'M') + (x0 + (x1 - x0) * i / (n - 1)).toFixed(1) + ',' + (y1 - (v - lo) / (hi - lo) * (y1 - y0)).toFixed(1)).join('') }; });
const font = (p) => '"' + encodeURI('file://' + path.join(root, p)) + '"';
const T = {
  fr: { k: 'Étudiant ingénieur Big Data &amp; ML · Data Analyst en alternance', s: 'Projets, études de cas et CV' },
  en: { k: 'Big Data &amp; ML engineering student · Apprentice Data Analyst', s: 'Projects, case studies and CV' },
};
for (const lang of ['fr', 'en']) {
  const html = `<!doctype html><meta charset=utf-8><style>
@font-face{font-family:IT;src:url(${font('node_modules/@fontsource-variable/inter-tight/files/inter-tight-latin-wght-normal.woff2')}) format("woff2");font-weight:100 900}
@font-face{font-family:IT;src:url(${font('node_modules/@fontsource-variable/inter-tight/files/inter-tight-latin-ext-wght-normal.woff2')}) format("woff2");font-weight:100 900;unicode-range:U+0100-024F}
@font-face{font-family:PM;src:url(${font('node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2')}) format("woff2")}
*{margin:0;box-sizing:border-box}html,body{width:${W}px;height:${H}px;overflow:hidden;background:#f5f3ee;color:#181818}
svg{position:absolute;inset:0}.rule{position:absolute;left:0;right:0;top:0;height:8px;background:#cc1505}
.t{position:absolute;left:72px;top:84px;right:72px}
.k{font-family:PM;font-size:20px;letter-spacing:.06em;text-transform:uppercase;color:#66645f}
.n{font-family:IT;font-weight:650;font-size:92px;letter-spacing:-.035em;line-height:1;margin:22px 0 14px}
.u{font-family:IT;font-weight:500;font-size:38px;letter-spacing:-.02em}.u span{color:#cc1505}
.s{font-family:IT;font-size:24px;color:#66645f;margin-top:10px}
</style><div class=rule></div>
<svg width=${W} height=${H}>${paths.map((p) => `<path d="${p.d}" fill=none stroke="${p.peak ? '#cc1505' : '#d3cfc6'}" stroke-width="${p.peak ? 2.6 : 1.6}" stroke-linejoin=round />`).join('')}</svg>
<div class=t><p class=k>${T[lang].k}</p><p class=n>Mattéo Louet</p><p class=u>matteolouet<span>.</span>github<span>.</span>io</p><p class=s>${T[lang].s}</p></div>`;
  const tmp = path.join(root, `scripts/og/og-${lang}.html`);
  fs.writeFileSync(tmp, html);
  execFileSync('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', `--window-size=${W},${H}`, '--virtual-time-budget=3000', `--screenshot=${path.join(root, `public/og-${lang}.png`)}`, 'file://' + tmp], { stdio: 'ignore' });
  fs.unlinkSync(tmp);
  console.log(`public/og-${lang}.png`);
}
