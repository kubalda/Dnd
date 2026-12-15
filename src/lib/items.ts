import { RULES, RULE_BY_ID, type Rule } from './rules';
import { normalize } from './text';

/** Katalog předmětů z knih (jen s balíčkem rozšíření; v čisté SRD verzi je prázdný). */
export const ITEMS: Rule[] = RULES.filter((r) => r.c === 'Předměty');

/** Skupiny v rejstříku a vyhledávání, v tomto pořadí. */
export const ITEM_GROUPS = ['Zbraně', 'Zbroje a štíty', 'Výbava', 'Střelivo', 'Ohniska', 'Balíčky', 'Nářadí a pomůcky', 'Zvířata, postroje a lodě', 'Kouzelné předměty'] as const;

export function itemGroup(r: Rule): string {
  const d = r.druh ?? '';
  if (r.vz && d !== 'Lektvar') return 'Kouzelné předměty';
  if (/zbraň/i.test(d)) return 'Zbraně';
  if (/zbroj|štít/i.test(d)) return 'Zbroje a štíty';
  if (d === 'Střelivo') return 'Střelivo';
  if (d === 'Ohnisko') return 'Ohniska';
  if (d === 'Balíček') return 'Balíčky';
  if (/nářadí|pomůcka|nástroj|souprava/i.test(d)) return 'Nářadí a pomůcky';
  if (/zvíře|postroj|loď/i.test(d)) return 'Zvířata, postroje a lodě';
  return 'Výbava';
}

/** Předměty seskupené podle ITEM_GROUPS (prázdné skupiny vynechány). */
export function groupedItems(list: Rule[] = ITEMS): [string, Rule[]][] {
  const m = new Map<string, Rule[]>(ITEM_GROUPS.map((g) => [g, []]));
  for (const r of list) m.get(itemGroup(r))!.push(r);
  return [...m].filter(([, l]) => l.length);
}

/** Názvy ze SRD (startovní výbava, zázemí) → heslo katalogu. */
const ALIAS: Record<string, string> = {
  batoh: 'torna',
  'vacek na komponenty': 'brasnicka-na-suroviny',
  'zlodejske naradi': 'zlodejske-nacini',
  'krabicka na troud': 'kresadlo',
  'davka jidla': 'zasoby-1-den',
  zasoby: 'zasoby-1-den',
  'maskovaci sada': 'souprava-pro-prestrojovani',
  'bylinkarska sada': 'bylinkarska-souprava',
  'obycejne saty': 'obleceni-obycejne',
  'jemne saty': 'obleceni-zdobene',
  'cestovni saty': 'obleceni-cestovni',
  kostym: 'obleceni-kostym',
  'zelezny hrnec': 'kotlik-zelezny',
  'konopne lano': 'lano-konopne-10-sahu',
  lano: 'lano-konopne-10-sahu',
  'hedvabne lano': 'lano-hedvabne-10-sahu',
  'lektvar leceni': 'lecivy-lektvar',
  'vybava pruzkumnika': 'pruzkumny-balicek',
  'vybava do podzemi': 'jeskynarsky-balicek',
  'lupicova vybava': 'lupicsky-balicek',
  'vybava diplomata': 'diplomaticky-balicek',
  'vybava bavice': 'zabavni-balicek',
  'vybava kneze': 'knezsky-balicek',
  'ucencova vybava': 'badatelsky-balicek',
  mesec: 'brasnicka',
  lucerna: 'lucerna-s-okenicemi',
  'velky kyj': 'tezky-kyj',
  'prosivana zbroj': 'prosivana-zbroj',
  'kozesinova zbroj': 'kozesinova-zbroj',
  'krouzkova kosile': 'krouzkova-kosile',
  'polovicni platova zbroj': 'polovicni-platova-zbroj',
  'dlahova zbroj': 'dlahova-zbroj',
  sipy: 'sipy-20-ks',
  'sipky do kuse': 'sipky-do-kuse-20-ks',
  toulec: 'toulec',
};

const BY_NAME = (() => {
  const m = new Map<string, Rule>();
  for (const r of ITEMS) {
    for (const k of [r.t, r.en]) {
      const n = normalize(k);
      if (n && !m.has(n)) m.set(n, r);
    }
  }
  for (const [k, id] of Object.entries(ALIAS)) {
    const r = RULE_BY_ID.get('predmet-' + id);
    if (r && !m.has(normalize(k))) m.set(normalize(k), r);
  }
  return m;
})();

/** Předmět katalogu podle názvu (česky, anglicky nebo běžného SRD názvu); závorky a počty se ignorují. */
export function itemByName(name: string): Rule | undefined {
  const n = normalize(name);
  return BY_NAME.get(n) ?? BY_NAME.get(n.replace(/\(.*?\)/g, '').replace(/^\d+\s*(ks\s+)?/, '').trim());
}

/** Vyhledávání v katalogu: nejdřív shoda na začátku názvu, pak kdekoli v názvu či anglickém názvu. */
export function searchItems(q: string, limit = 8): Rule[] {
  const n = normalize(q.trim());
  if (n.length < 2) return [];
  const starts: Rule[] = [];
  const inside: Rule[] = [];
  for (const r of ITEMS) {
    const t = normalize(r.t);
    if (t.startsWith(n)) starts.push(r);
    else if (t.includes(n) || normalize(r.en).includes(n)) inside.push(r);
  }
  return [...starts, ...inside].slice(0, limit);
}

/** Krátký popis pro nabídku: cena · hmotnost · vzácnost. */
export function itemFacts(r: Rule): string {
  const kg = r.kg != null ? (r.kg ? `${r.kg.toLocaleString('cs', { maximumFractionDigits: 3 })} kg` : '— kg') : '';
  return [r.cena, kg, r.vz].filter(Boolean).join(' · ');
}

/** Text hesla bez úvodního řádku s druhem, cenou a hmotností. */
export function itemBody(r: Rule): string {
  return r.b.replace(/^\*[^\n]*\n\n/, '');
}
