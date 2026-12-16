import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Typographie française : espace fine insécable avant ? ! : ; » et après «,
// pour qu'aucun signe ne parte seul à la ligne. Texte visible uniquement
// (jamais dans <script>, <style> ni dans les attributs).
const frenchSpacing = {
  name: 'french-spacing',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      const root = fileURLToPath(dir);
      const files = [];
      const visit = async (d) => {
        for (const e of await readdir(d, { withFileTypes: true })) {
          const p = join(d, e.name);
          if (e.isDirectory()) await visit(p); else if (p.endsWith('.html')) files.push(p);
        }
      };
      await visit(root);
      for (const f of files) {
        const html = await readFile(f, 'utf8');
        const out = html.split(/(<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>)/i).map((part, i) =>
          i % 2 ? part : part.replace(/>([^<]+)</g, (m, t) => '>' + t.replace(/ ([?!:;»])/g, ' $1').replace(/« /g, '« ') + '<'),
        ).join('');
        if (out !== html) await writeFile(f, out);
      }
    },
  },
};

export default defineConfig({
  site: 'https://www.aigo-piscines.fr',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'auto' },
  integrations: [sitemap({ filter: (p) => !p.includes('/404') }), frenchSpacing],
  image: { responsiveStyles: false },
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
});
