import { useEffect, useState } from 'react';

/** Jednoduchý hash router: #/cesta/k/strance?param=hodnota */
export interface Route {
  path: string[];
  query: URLSearchParams;
  raw: string;
}

export function parseHash(hash: string): Route {
  const h = hash.replace(/^#/, '');
  const [p, q = ''] = h.split('?');
  const path = p
    .split('/')
    .filter(Boolean)
    .map((s) => {
      try {
        return decodeURIComponent(s);
      } catch {
        return s;
      }
    });
  return { path, query: new URLSearchParams(q), raw: h };
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseHash(window.location.hash));
  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}

export function navigate(to: string) {
  window.location.hash = to.startsWith('#') ? to : '#' + to;
}

export const href = {
  home: () => '#/',
  rules: () => '#/pravidla',
  rule: (id: string) => (id.startsWith('bytost-') ? `#/bestiar/${encodeURIComponent(id)}` : `#/pravidla/${encodeURIComponent(id)}`),
  bestiary: () => '#/bestiar',
  world: (type?: string) => (type ? `#/svet?typ=${type}` : '#/svet'),
  entry: (id: string) => `#/svet/${encodeURIComponent(id)}`,
  editEntry: (id: string) => `#/svet/${encodeURIComponent(id)}/upravit`,
  newEntry: (name?: string, type?: string) => {
    const q = [name ? `nazev=${encodeURIComponent(name)}` : '', type ? `typ=${type}` : ''].filter(Boolean).join('&');
    return q ? `#/svet/novy?${q}` : '#/svet/novy';
  },
  newCreature: () => '#/svet/novy?typ=bytost',
  search: (q: string, f?: string) => `#/hledat?q=${encodeURIComponent(q)}${f && f !== 'vse' ? `&f=${f}` : ''}`,
  characters: () => '#/postavy',
  newCharacter: () => '#/postavy/nova',
  editCharacter: (id: string, step?: number) => `#/postavy/${encodeURIComponent(id)}/upravit${step ? `?krok=${step}` : ''}`,
  levelUp: (id: string) => `#/postavy/${encodeURIComponent(id)}/uroven`,
  play: (id: string) => `#/postavy/${encodeURIComponent(id)}/hra`,
  sheet: (id: string) => `#/postavy/${encodeURIComponent(id)}/denik`,
  backup: () => '#/zaloha',
};
