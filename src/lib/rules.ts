import raw from '../../pravidla-cz.json';
import ext from 'virtual:kodex-rozsireni';
import { extractLinks, toPlainText } from './markdown';
import { normalize } from './text';
import { englishClassRule } from './classNames';
import { SPELL_RULES } from './spellRules';
import { MONSTER_RULES, type MonsterInfo } from './bestiary';

export interface Rule {
  id: string;
  /** název */
  t: string;
  /** kategorie */
  c: string;
  /** anglický název */
  en: string;
  /** klíčová slova (čárkami oddělená) */
  k: string;
  /** text (markdown) */
  b: string;
  /** zdroj mimo SRD (zkratka knihy), u hesel z rozšíření */
  z?: string;
  /** předměty z balíčku: druh, cena, hmotnost 1 ks v kg, vzácnost, sladění */
  druh?: string;
  cena?: string;
  kg?: number;
  vz?: string;
  sl?: string;
  /** bytost z bestiáře: statblok */
  mon?: MonsterInfo;
}

/** Heslo z balíčku rozšíření: stejné id nahradí heslo SRD, nové se zařadí za `po`. */
export interface RuleExt extends Rule {
  po?: string | null;
}

/** Zkratky knih v rozšíření. */
export const SOURCES: Record<string, string> = {
  PH: 'Příručka hráče',
  XG: 'Xanatharův průvodce vším',
  TC: 'Tashin kotel na všechno',
  MP: 'Dobrodruhův průvodce Mečovým pobřežím',
  DT: 'Divutepec',
  MM: 'Bestiář (Monster Manual)',
  MV: 'Mordenkainenovy příšery multivesmíru',
  FD: 'Fizbanova pokladnice draků',
  GG: 'Sláva obrů',
  DG: 'Průvodce Pána jeskyně',
  DB: 'Dobrodružství',
};

/** Hesla SRD z pravidla-cz.json, bez rozšíření. */
export const BASE_RULES: Rule[] = (() => {
  const base = raw as Rule[];
  const have = new Set(base.map((r) => r.id));
  return [...base, ...SPELL_RULES.filter((r) => !have.has(r.id)), ...MONSTER_RULES];
})();

export function mergeRules(base: Rule[], extra: RuleExt[]): Rule[] {
  const out = [...base];
  const strip = ({ po: _po, ...r }: RuleExt): Rule => r;
  for (const e of extra) {
    const i = out.findIndex((r) => r.id === e.id);
    if (i >= 0) {
      out[i] = strip(e);
      continue;
    }
    const at = e.po ? out.findIndex((r) => r.id === e.po) : -1;
    if (at >= 0) out.splice(at + 1, 0, strip(e));
    else out.push(strip(e));
  }
  return out;
}

export const EXTENDED = ext.length > 0;
export const RULES: Rule[] = mergeRules(BASE_RULES, ext).map(englishClassRule);
export const RULE_BY_ID = new Map(RULES.map((r) => [r.id, r]));

/** Kategorie v pořadí prvního výskytu. */
export const CATEGORIES: string[] = Array.from(new Set(RULES.map((r) => r.c)));

export const RULES_BY_CATEGORY: Record<string, Rule[]> = Object.fromEntries(
  CATEGORIES.map((c) => [c, RULES.filter((r) => r.c === c)]),
);

export function getRule(id: string): Rule | undefined {
  return RULE_BY_ID.get(id);
}

/** Zpětné odkazy: id → hesla, která na něj odkazují. */
export const BACKLINKS: Map<string, Rule[]> = (() => {
  const m = new Map<string, Rule[]>();
  for (const r of RULES) {
    const seen = new Set<string>();
    for (const l of extractLinks(r.b)) {
      if (seen.has(l.target) || l.target === r.id) continue;
      seen.add(l.target);
      if (!m.has(l.target)) m.set(l.target, []);
      m.get(l.target)!.push(r);
    }
  }
  return m;
})();

/** Neplatné odkazy v pravidlech (pro kontrolu kvality – má být prázdné). */
export function brokenRuleLinks(): { from: string; target: string }[] {
  const out: { from: string; target: string }[] = [];
  for (const r of RULES) for (const l of extractLinks(r.b)) if (!RULE_BY_ID.has(l.target)) out.push({ from: r.id, target: l.target });
  return out;
}

export function rulePlainText(r: Rule): string {
  return toPlainText(r.b, (id) => RULE_BY_ID.get(id)?.t ?? id);
}

/** Prvních pár řádků hesla pro náhled. */
export function rulePreview(r: Rule, maxChars = 240): string {
  // náhled bez tabulek (pokud zbude rozumné množství textu)
  const noTables = { ...r, b: r.b.split('\n').filter((l) => !l.trim().startsWith('|')).join('\n') };
  const src = rulePlainText(noTables).replace(/\s+/g, ' ').trim().length > 60 ? noTables : r;
  const text = rulePlainText(src)
    .split('\n')
    .filter((l) => l.trim())
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length <= maxChars) return text;
  const cut = text.slice(0, maxChars);
  return cut.slice(0, cut.lastIndexOf(' ')) + '…';
}

export function neighbours(id: string): { prev?: Rule; next?: Rule } {
  const i = RULES.findIndex((r) => r.id === id);
  if (i < 0) return {};
  return { prev: RULES[i - 1], next: RULES[i + 1] };
}

const BY_NAME = (() => {
  const m = new Map<string, Rule>();
  for (const r of RULES) {
    // první výskyt vyhrává (např. kouzlo Štít před předmětem Štít)
    const add = (k: string) => { if (k && !m.has(k)) m.set(k, r); };
    add(normalize(r.t));
    for (const en of r.en.split(',')) add(normalize(en.trim()));
  }
  return m;
})();

/**
 * Najde heslo podle id, českého nebo anglického názvu (bez diakritiky).
 * Používá se pro odkazy [[Ohnivá koule]] v textech světa.
 */
export function findRule(target: string): Rule | undefined {
  return RULE_BY_ID.get(target) ?? BY_NAME.get(normalize(target.trim()));
}

export function keywordsOf(r: Rule): string[] {
  return r.k
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}
