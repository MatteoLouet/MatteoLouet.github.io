import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';
import { readdir, readFile, writeFile } from 'node:fs/promises';

// Écrit dans l'accueil l'adresse du code de la scène 3D, pour qu'il soit téléchargé dès l'ouverture (voir Base.astro)
const prechargeScene = {
  name: 'precharge-scene',
  hooks: {
    'astro:build:done': async ({ dir, logger }) => {
      const scene = (await readdir(new URL('_astro/', dir))).filter((f) => /^(bureau|preload-helper)\.[\w-]+\.js$/.test(f)).map((f) => `/_astro/${f}`);
      if (!scene.some((f) => f.includes('bureau'))) logger.warn('code de la scène 3D introuvable : pas de préchargement');
      for (const page of ['index.html', 'en/index.html']) {
        const url = new URL(page, dir);
        await writeFile(url, (await readFile(url, 'utf8')).replace('%SCENE%', scene.join(' ')));
      }
    },
  },
};

// Adresse publique : GitHub Pages, dépôt MatteoLouet.github.io (voir .github/workflows/deploy.yml)
export default defineConfig({
  site: 'https://matteolouet.github.io',
  trailingSlash: 'ignore',
  devToolbar: { enabled: false },
  integrations: [react(), prechargeScene],
  vite: {
    // Tailwind ne sert qu'au site C-MAPSS embarqué (src/fd001), voir src/fd001/fd001.css
    plugins: [tailwindcss()],
    // Pré-compile ces dépendances au démarrage du serveur de dev : sans cela, la première visite
    // d'une page qui les importe déclenche une ré-optimisation (« Outdated Optimize Dep ») et casse l'hydratation.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'react/jsx-runtime', 'react/jsx-dev-runtime', 'recharts', 'motion/react', 'd3-array', 'd3-scale', 'd3-shape', 'clsx', 'tailwind-merge'],
    },
    resolve: { alias: { '@': fileURLToPath(new URL('./src/fd001', import.meta.url)) } },
  },
});
