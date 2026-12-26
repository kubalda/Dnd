import { findRule, type Rule } from './rules';
import type { CreatureDraft } from './creature';
import { nameWordMatch, normalize, tokenize } from './text';

/** vlastní bytost, která patří do Bestiáře (ne ty, co přišly jen se souborem kampaně) */
export const inBestiary = (e: WorldEntry) => e.type === 'bytost' && !!e.bytost && !e.jenKampan;

export type WorldType = 'misto' | 'postava' | 'frakce' | 'predmet' | 'udalost' | 'pribeh' | 'bytost' | 'jine';

export const WORLD_TYPES: { id: WorldType; label: string; plural: string; icon: string }[] = [
  { id: 'misto', label: 'Místo', plural: 'Místa', icon: '⛰' },
  { id: 'postava', label: 'Postava', plural: 'Postavy', icon: '☺' },
  { id: 'frakce', label: 'Frakce', plural: 'Frakce', icon: '⚑' },
  { id: 'predmet', label: 'Předmět', plural: 'Předměty', icon: '⚱' },
  { id: 'udalost', label: 'Událost', plural: 'Události', icon: '✦' },
  { id: 'pribeh', label: 'Příběh / zápis ze sezení', plural: 'Příběhy a zápisy', icon: '✎' },
  { id: 'bytost', label: 'Bytost', plural: 'Bytosti', icon: '☠' },
  { id: 'jine', label: 'Jiné', plural: 'Jiné', icon: '◇' },
];
export const WORLD_TYPE_LABEL = Object.fromEntries(WORLD_TYPES.map((t) => [t.id, t.label])) as Record<WorldType, string>;

export interface WorldEntry {
  id: string;
  name: string;
  type: WorldType;
  /** další jména / přezdívky */
  aliases: string[];
  text: string;
  /** statistiky vlastní bytosti (jen u typu „bytost“) */
  bytost?: CreatureDraft;
  /** kapitola nebo část kampaně, podle které se přehledy seskupují */
  kapitola?: string;
  /** koho tu postavy můžou potkat; bytost = id z bestiáře („bytost-…“) nebo id záznamu světa */
  setkani?: Encounter[];
  /** mapa: SVG a klikací body, x a y v procentech šířky a výšky */
  mapa?: WorldMap;
  /** bytost nahraná se souborem kampaně: patří jen do kampaně, v Bestiáři se neukazuje */
  jenKampan?: boolean;
  /** dlouhé vyprávění o kampani, ukáže se DM v rozklikávacím panelu nad mapami */
  vypraveni?: boolean;
  /** název rozklikávacího panelu pro DM nad mapami (např. „Život ve městě“); „2. Úkoly“ řadí podle čísla */
  panel?: string;
  createdAt: number;
  updatedAt: number;
}

export interface Encounter {
  bytost: string;
  pocet: string;
  pozn?: string;
}

export interface MapPoint {
  x: number;
  y: number;
  n: string;
  nazev: string;
  cil?: string;
}

export interface WorldMap {
  svg: string;
  popis?: string;
  body: MapPoint[];
}

/**
 * Záznam po úpravě ve formuláři: pole, která formulář neupravuje (kapitola,
 * setkání, mapa…), zůstanou zachovaná. Statistiky bytosti platí jen u typu „bytost“.
 */
export function editedEntry(
  existing: WorldEntry | undefined,
  fields: Pick<WorldEntry, 'id' | 'name' | 'type' | 'aliases' | 'text'> & { bytost?: CreatureDraft },
  now: number,
): WorldEntry {
  const { bytost: _old, ...keep } = existing ?? ({} as Partial<WorldEntry>);
  const { bytost, ...rest } = fields;
  return {
    ...keep,
    ...rest,
    ...(fields.type === 'bytost' && bytost ? { bytost } : {}),
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
}

export function allNames(e: WorldEntry): string[] {
  return [e.name, ...e.aliases].map((s) => s.trim()).filter(Boolean);
}

/* ------------------------------------------------------------------ */
/* Řešení odkazů [[…]]                                                 */
/* ------------------------------------------------------------------ */

export type LinkTarget =
  | { kind: 'world'; entry: WorldEntry }
  | { kind: 'rule'; rule: Rule }
  | { kind: 'missing'; name: string };

export function findWorldEntry(target: string, entries: WorldEntry[]): WorldEntry | undefined {
  const n = normalize(target.trim());
  return (
    entries.find((e) => e.id === target) ??
    entries.find((e) => normalize(e.name) === n) ??
    entries.find((e) => e.aliases.some((a) => normalize(a) === n))
  );
}

export function resolveLink(target: string, entries: WorldEntry[]): LinkTarget {
  const w = findWorldEntry(target, entries);
  if (w) return { kind: 'world', entry: w };
  const r = findRule(target);
  if (r) return { kind: 'rule', rule: r };
  return { kind: 'missing', name: target.trim() };
}

/* ------------------------------------------------------------------ */
/* Automatické prolinkování jmen (i v jiných pádech)                   */
/* ------------------------------------------------------------------ */

interface NameMatcher {
  entryId: string;
  words: string[];
  /** jméno začíná velkým písmenem → v textu musí také */
  capital: boolean;
}

export function buildMatchers(entries: WorldEntry[]): NameMatcher[] {
  const out: NameMatcher[] = [];
  for (const e of entries) {
    for (const name of allNames(e)) {
      const ws = tokenize(name).map((t) => t.raw);
      if (ws.length === 0) continue;
      // jednoslovná jména kratší než 3 znaky by dělala šum
      if (ws.length === 1 && normalize(ws[0]).length < 3) continue;
      out.push({ entryId: e.id, words: ws, capital: /^\p{Lu}/u.test(ws[0]) });
    }
  }
  return out.sort((a, b) => b.words.length - a.words.length);
}

export type TextPiece = string | { entryId: string; text: string };

/**
 * Rozdělí prostý text na kusy; výskyty jmen záznamů nahradí odkazem.
 * `selfId` – vlastní záznam se neprolinkovává.
 */
export function autolink(text: string, matchers: NameMatcher[], selfId?: string): TextPiece[] {
  const toks = tokenize(text);
  const out: TextPiece[] = [];
  let last = 0;
  let i = 0;
  while (i < toks.length) {
    let best: { m: NameMatcher; score: number } | null = null;
    for (const m of matchers) {
      if (m.entryId === selfId) continue;
      const n = m.words.length;
      if (best && n < best.m.words.length) break; // seřazeno sestupně – kratší už nevyhrají
      if (i + n > toks.length) continue;
      if (m.capital && !/^\p{Lu}/u.test(toks[i].raw)) continue;
      let score = 0;
      let ok = true;
      for (let k = 0; k < n; k++) {
        if (k > 0) {
          const gap = text.slice(toks[i + k - 1].end, toks[i + k].start);
          if (!/^[\s -]+$/.test(gap)) {
            ok = false;
            break;
          }
        }
        const s = nameWordMatch(toks[i + k].norm, m.words[k]);
        if (s < 0) {
          ok = false;
          break;
        }
        score += s;
      }
      if (ok && (!best || score < best.score)) best = { m, score };
    }
    if (best) {
      const n = best.m.words.length;
      const start = toks[i].start;
      const end = toks[i + n - 1].end;
      if (start > last) out.push(text.slice(last, start));
      out.push({ entryId: best.m.entryId, text: text.slice(start, end) });
      last = end;
      i += n;
    } else i++;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/* ------------------------------------------------------------------ */
/* Zmínky                                                              */
/* ------------------------------------------------------------------ */

export interface Ref {
  kind: 'world' | 'rule';
  id: string;
  /** pozice v prostém textu zdrojového záznamu */
  start: number;
  end: number;
  explicit: boolean;
}

export interface AnalyzedText {
  plain: string;
  refs: Ref[];
}

/** Převede text záznamu na prostý text a najde v něm všechny odkazy a zmínky. */
export function analyzeEntry(e: WorldEntry, entries: WorldEntry[], matchers: NameMatcher[]): AnalyzedText {
  let plain = '';
  const refs: Ref[] = [];
  const re = /\[\[([^\]]+?)\]\]/g;
  let pos = 0;
  const pushPlain = (chunk: string) => {
    const cleaned = chunk
      .replace(/\*\*/g, '')
      .replace(/\*([^*\n]+)\*/g, '$1')
      .replace(/^#{1,3}\s+/gm, '')
      .replace(/^\s*[-*]\s+/gm, '• ');
    for (const p of autolink(cleaned, matchers, e.id)) {
      if (typeof p === 'string') plain += p;
      else {
        refs.push({ kind: 'world', id: p.entryId, start: plain.length, end: plain.length + p.text.length, explicit: false });
        plain += p.text;
      }
    }
  };
  for (const m of e.text.matchAll(re)) {
    pushPlain(e.text.slice(pos, m.index));
    const inner = m[1];
    const bar = inner.indexOf('|');
    const target = (bar >= 0 ? inner.slice(0, bar) : inner).trim();
    const label = (bar >= 0 ? inner.slice(bar + 1).trim() : '') || target;
    const res = resolveLink(target, entries);
    const start = plain.length;
    plain += label;
    if (res.kind === 'world' && res.entry.id !== e.id) refs.push({ kind: 'world', id: res.entry.id, start, end: plain.length, explicit: true });
    if (res.kind === 'rule') refs.push({ kind: 'rule', id: res.rule.id, start, end: plain.length, explicit: true });
    pos = (m.index ?? 0) + m[0].length;
  }
  pushPlain(e.text.slice(pos));
  return { plain, refs };
}

export interface Snippet {
  before: string;
  hit: string;
  after: string;
}

export function makeSnippet(plain: string, start: number, end: number, radius = 70): Snippet {
  let a = Math.max(0, start - radius);
  let b = Math.min(plain.length, end + radius);
  if (a > 0) {
    const sp = plain.indexOf(' ', a);
    if (sp >= 0 && sp < start) a = sp + 1;
  }
  if (b < plain.length) {
    const sp = plain.lastIndexOf(' ', b);
    if (sp > end) b = sp;
  }
  const clean = (s: string) => s.replace(/\s+/g, ' ');
  return {
    before: (a > 0 ? '…' : '') + clean(plain.slice(a, start)),
    hit: plain.slice(start, end),
    after: clean(plain.slice(end, b)) + (b < plain.length ? '…' : ''),
  };
}

export interface Mention {
  from: WorldEntry;
  snippets: Snippet[];
}

export interface WorldIndex {
  matchers: NameMatcher[];
  analyzed: Map<string, AnalyzedText>;
  /** id záznamu světa → zmínky v jiných záznamech */
  worldMentions: Map<string, Mention[]>;
  /** id hesla pravidel → zmínky v záznamech světa */
  ruleMentions: Map<string, Mention[]>;
}

export function buildWorldIndex(entries: WorldEntry[]): WorldIndex {
  const matchers = buildMatchers(entries);
  const analyzed = new Map<string, AnalyzedText>();
  const worldMentions = new Map<string, Mention[]>();
  const ruleMentions = new Map<string, Mention[]>();
  for (const e of entries) {
    const a = analyzeEntry(e, entries, matchers);
    analyzed.set(e.id, a);
    const grouped = new Map<string, Ref[]>();
    for (const r of a.refs) {
      const key = r.kind + ':' + r.id;
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key)!.push(r);
    }
    for (const [key, refs] of grouped) {
      const target = key.startsWith('world:') ? worldMentions : ruleMentions;
      const id = key.slice(key.indexOf(':') + 1);
      if (!target.has(id)) target.set(id, []);
      target.get(id)!.push({ from: e, snippets: refs.slice(0, 3).map((r) => makeSnippet(a.plain, r.start, r.end)) });
    }
  }
  return { matchers, analyzed, worldMentions, ruleMentions };
}

export function newEntryId(name: string, existing: WorldEntry[]): string {
  const base =
    normalize(name)
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'zaznam';
  let id = base;
  let n = 2;
  while (existing.some((e) => e.id === id)) id = `${base}-${n++}`;
  return id;
}
