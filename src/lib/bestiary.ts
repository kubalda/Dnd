import data from 'virtual:kodex-bestiar';
import type { Rule } from './rules';

/** Statblok bytosti (hodnoty už česky, vzdálenosti v sázích). */
export interface MonsterInfo {
  /** velikost, typ, přesvědčení */
  typ: string;
  /** skupina v rejstříku (typ bytosti v množném čísle) */
  sk: string;
  /** obranné číslo */
  oc: string;
  /** životy (kostky) */
  zv: string;
  rych: string;
  /** SIL OBR ODL INT MDR CHA */
  vl: number[];
  /** další řádky: záchrany, dovednosti, odolnosti, smysly, jazyky… */
  r: [string, string][];
  /** nebezpečnost jako text (1/4) a číslo */
  cr: string;
  crn: number;
  xp: number;
  /** zdatnostní bonus; 0 = vyvolaný tvor, platí bonus vyvolávajícího */
  pb: number;
  /** identifikátor stránky na aidedd.org */
  vo?: string;
  /** název ilustrace na aidedd.org (null = žádná, zobrazí se znak typu) */
  obr?: string | null;
}

/** Bytosti ze SRD 5.1 (CC-BY-4.0), sestavené skriptem scripts/bestiar/build.py. */
export const MONSTER_RULES = data as unknown as Rule[];

export const ABILITY_SHORT = ['SIL', 'OBR', 'ODL', 'INT', 'MDR', 'CHA'];

export function abilityMod(score: number): string {
  const m = Math.floor((score - 10) / 2);
  return m >= 0 ? `+${m}` : `−${-m}`;
}

/** Soukromá sestavení mohou přibalit vlastní kopie ilustrací (mapa název → adresa v globální proměnné). */
const LOCAL_IMAGES: Record<string, string> =
  (globalThis as { __KODEX_OBRAZKY?: Record<string, string> }).__KODEX_OBRAZKY ?? {};

export function aideddImage(vo: string): string {
  if (LOCAL_IMAGES[vo]) return LOCAL_IMAGES[vo];
  return `https://www.aidedd.org/dnd/images/${encodeURIComponent(vo)}.jpg`;
}

export function aideddUrl(vo: string): string {
  return `https://www.aidedd.org/dnd/monstres.php?vo=${encodeURIComponent(vo)}`;
}

/** Pořadí skupin v rejstříku. */
const GROUP_ORDER = ['Aberace', 'Běsi', 'Draci', 'Elementálové', 'Humanoidi', 'Nebešťané', 'Nemrtví', 'Obři', 'Rostliny', 'Slizy', 'Víly', 'Výtvory', 'Zrůdy', 'Zvířata'];

export function groupedMonsters(list: Rule[]): [string, Rule[]][] {
  const m = new Map<string, Rule[]>();
  for (const r of list) {
    const g = r.mon?.sk ?? 'Ostatní';
    if (!m.has(g)) m.set(g, []);
    m.get(g)!.push(r);
  }
  const rank = (g: string) => { const i = GROUP_ORDER.indexOf(g); return i < 0 ? 99 : i; };
  return [...m.entries()]
    .sort((a, b) => rank(a[0]) - rank(b[0]) || a[0].localeCompare(b[0], 'cs'))
    .map(([g, rs]) => [g, [...rs].sort((a, b) => a.t.localeCompare(b.t, 'cs'))]);
}
