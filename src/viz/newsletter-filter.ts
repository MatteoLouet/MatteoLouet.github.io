/**
 * Testeur des filtres de Newsletter, exécuté dans le navigateur.
 * src/viz/newsletter/sources.js et sentiment.js sont copiés sans modification du dépôt
 * MatteoLouet/Newsletter (lib/). La règle de pertinence d'un mot-clé reprend matchersFor (server.js).
 * Ordre des contrôles, comme dans collectNews : pertinence, type de contenu, chemin, source.
 */
// @ts-ignore — modules JavaScript du dépôt, copiés tels quels
import { hostOf, trustedName, blockedPath, isNotNews } from './newsletter/sources.js';
// @ts-ignore
import { sentiment } from './newsletter/sentiment.js';

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const wordRe = (w: string) => new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRe(w)}($|[^\\p{L}\\p{N}])`, 'iu');
/** server.js · matchersFor, cas « mot-clé » : tous les mots significatifs doivent figurer dans l'article. */
function motsCles(query: string): string[] {
  return query.replace(/["']/g, ' ').split(/\s+/).filter((w) => w.length >= 2 && !/^(de|du|la|le|les|des|et|en|the|of|and|or)$/i.test(w));
}

export interface Verdict { k: string; ok: boolean | null; detail: string }

export function verifier(url: string, titre: string, motCle: string, lang: 'fr' | 'en') {
  const T = (fr: string, en: string) => (lang === 'fr' ? fr : en);
  const out: Verdict[] = [];
  const manquants = motsCles(motCle).filter((w) => !wordRe(w).test(titre));
  out.push(!motCle.trim()
    ? { k: T('Pertinence', 'Relevance'), ok: null, detail: T('aucun mot-clé suivi : contrôle ignoré', 'no keyword followed: check skipped') }
    : { k: T('Pertinence', 'Relevance'), ok: manquants.length === 0, detail: manquants.length ? T(`absent du titre : ${manquants.join(', ')}`, `missing from the headline: ${manquants.join(', ')}`) : T('tous les mots du mot-clé sont cités', 'every word of the keyword is present') });
  const nn = isNotNews(titre);
  out.push({ k: T('Type de contenu', 'Content type'), ok: !nn, detail: nn ? T('ressemble à une liste, une promo, un replay ou une page de cotation', 'looks like a listicle, a promotion, a replay or a quote page') : T('titre d’article d’actualité', 'reads as a news headline') });
  const bp = blockedPath(url);
  out.push({ k: T('Adresse', 'Address'), ok: !bp, detail: bp ? T('chemin de vidéo, replay, podcast, direct ou contenu sponsorisé', 'video, replay, podcast, live or sponsored path') : T('page d’article', 'article page') });
  const host = hostOf(url);
  const nom = trustedName(host);
  out.push({ k: T('Source', 'Source'), ok: !!nom, detail: nom ? T(`${nom}, sur la liste blanche`, `${nom}, on the whitelist`) : host ? T(`${host} n’est pas sur la liste blanche`, `${host} is not on the whitelist`) : T('adresse invalide', 'invalid address') });
  const garde = out.every((v) => v.ok !== false);
  return { etapes: out, garde, tonalite: sentiment(titre) as 'pos' | 'neg' | 'neutral' };
}

export function mountNewsletterFilter(root: HTMLElement) {
  const lang = root.dataset.lang === 'en' ? 'en' : 'fr';
  const T = (fr: string, en: string) => (lang === 'fr' ? fr : en);
  const url = root.querySelector<HTMLInputElement>('[data-url]')!;
  const titre = root.querySelector<HTMLInputElement>('[data-titre]')!;
  const mot = root.querySelector<HTMLInputElement>('[data-mot]')!;
  const out = root.querySelector<HTMLElement>('[data-out]')!;
  const TON: Record<string, string> = { pos: T('positive', 'positive'), neg: T('négative', 'negative'), neutral: T('neutre', 'neutral') };
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

  const run = () => {
    const r = verifier(url.value.trim(), titre.value.trim(), mot.value, lang);
    out.innerHTML = `
      <ol class="nf__steps">${r.etapes.map((e) => `<li class="nf__s nf__s--${e.ok === null ? 'skip' : e.ok ? 'ok' : 'ko'}">
        <span class="nf__mark" aria-hidden="true">${e.ok === null ? '–' : e.ok ? '✓' : '✕'}</span>
        <span class="nf__k">${e.k}</span><span class="nf__d">${esc(e.detail)}</span></li>`).join('')}</ol>
      <p class="nf__verdict nf__verdict--${r.garde ? 'ok' : 'ko'}">${r.garde ? T('Article gardé dans le fil', 'Article kept in the feed') : T('Article écarté', 'Article rejected')}
        <span>${T('Tonalité estimée\u00a0:', 'Estimated tone:')} ${TON[r.tonalite]}</span></p>`;
  };
  [url, titre, mot].forEach((el) => el.addEventListener('input', run));
  root.querySelectorAll<HTMLButtonElement>('[data-ex]').forEach((b) => b.addEventListener('click', () => {
    const ex = JSON.parse(b.dataset.ex!);
    url.value = ex.url; titre.value = ex.titre; mot.value = ex.mot ?? '';
    root.querySelectorAll('[data-ex]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    run();
  }));
  run();
}
