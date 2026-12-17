/// <reference types="vitest" />
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Volitelný balíček rozšíření pravidel (hesla z knih mimo SRD).
 * Leží mimo tento veřejný repozitář – výchozí cesta je ../dnd-zdroje/rozsireni,
 * jinou určí proměnná KODEX_ROZSIRENI. Bez balíčku se aplikace sestaví jen se SRD.
 */
function kodexRozsireni(web: boolean): Plugin {
  const id = 'virtual:kodex-rozsireni';
  const bestiar = 'virtual:kodex-bestiar';
  const dir = process.env.KODEX_ROZSIRENI ?? resolve(process.cwd(), '../dnd-zdroje/rozsireni');
  return {
    name: 'kodex-rozsireni',
    resolveId: (s) => (s === id || s === bestiar ? '\0' + s : undefined),
    load(s) {
      // webová verze: obsah z knih i bestiář přijdou až po přihlášení ze serveru
      if (web && s === '\0' + id) return 'export default globalThis.__KODEX_EXT ?? [];';
      if (web && s === '\0' + bestiar) return 'export default globalThis.__KODEX_BESTIAR ?? [];';
      if (s === '\0' + bestiar) return `export default ${readFileSync(resolve(process.cwd(), 'src/data/bestiar.json'), 'utf8')};`;
      if (s !== '\0' + id) return;
      const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')).sort() : [];
      const entries = files.flatMap((f) => {
        this.addWatchFile(join(dir, f));
        return JSON.parse(readFileSync(join(dir, f), 'utf8'));
      });
      return `export default ${JSON.stringify(entries)};`;
    },
  };
}

// base: './' – sestavená aplikace funguje i z podadresáře (GitHub Pages apod.),
// protože používá hash routing.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), kodexRozsireni(mode === 'web')],
  build: mode === 'web' ? { outDir: 'dist-web', rollupOptions: { input: resolve(process.cwd(), 'web.html') } } : undefined,
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
}));
