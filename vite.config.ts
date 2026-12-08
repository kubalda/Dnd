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
function kodexRozsireni(): Plugin {
  const id = 'virtual:kodex-rozsireni';
  const dir = process.env.KODEX_ROZSIRENI ?? resolve(process.cwd(), '../dnd-zdroje/rozsireni');
  return {
    name: 'kodex-rozsireni',
    resolveId: (s) => (s === id ? '\0' + id : undefined),
    load(s) {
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
export default defineConfig({
  base: './',
  plugins: [react(), kodexRozsireni()],
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
