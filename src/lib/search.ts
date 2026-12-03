import { keywordsOf, rulePlainText, RULES } from './rules';
import { normalize, queryStems, tokenize, wordMatchesQuery } from './text';
import { allNames, WORLD_TYPE_LABEL, type WorldEntry, type WorldIndex } from './world';

export interface SearchDoc {
  kind: 'rule' | 'world';
  id: string;
  title: string;
  /** kategorie nebo typ záznamu */
  subtitle: string;
  /** název, anglický název, přezdívky */
  names: string[];
  keywords: string[];
  plain: string;
  /** typ záznamu světa / kategorie pravidla – pro pozadí apod. */
  group: string;
}

export interface SnippetPart {
  t: string;
  hit: boolean;
}
export type HSnippet = SnippetPart[];

export interface SearchHit {
  doc: SearchDoc;
  score: number;
  /** v čem byla přímá shoda (název, přezdívka, klíčové slovo…) */
  matchedOn?: string;
  snippets: HSnippet[];
  /** počet výskytů v textu */
  count: number;
}

export interface SearchResult {
  query: string;
  direct: SearchHit[];
  world: SearchHit[];
  rules: SearchHit[];
  counts: { all: number; world: number; rules: number };
}

export function ruleDocs(): SearchDoc[] {
  return RULES.map((r) => ({
    kind: 'rule',
    id: r.id,
    title: r.t,
    subtitle: r.c,
    names: [r.t, ...r.en.split(',').map((s) => s.trim())].filter(Boolean),
    keywords: keywordsOf(r),
    plain: rulePlainText(r),
    group: r.c,
  }));
}

export function worldDocs(entries: WorldEntry[], index?: WorldIndex): SearchDoc[] {
  return entries.map((e) => ({
    kind: 'world',
    id: e.id,
    title: e.name,
    subtitle: WORLD_TYPE_LABEL[e.type] ?? 'Jiné',
    names: allNames(e),
    keywords: [],
    plain: index?.analyzed.get(e.id)?.plain ?? e.text.replace(/\[\[([^\]|]+\|)?([^\]]+)\]\]/g, '$2').replace(/\*+/g, ''),
    group: e.type,
  }));
}

/** Pokryje text všechna hledaná slova? */
function fieldMatches(text: string, qs: string[][]): boolean {
  const toks = tokenize(text).map((t) => t.norm);
  return qs.every((q) => toks.some((t) => wordMatchesQuery(t, q)));
}

/** Úryvky (max. `max`) kolem výskytů hledaných slov, se zvýrazněním. */
export function highlightSnippets(plain: string, qs: string[][], max = 3, radius = 60): { snippets: HSnippet[]; count: number } {
  const toks = tokenize(plain);
  const flat = qs.flat();
  const hits = toks.filter((t) => wordMatchesQuery(t.norm, flat));
  if (hits.length === 0) return { snippets: [], count: 0 };
  const windows: [number, number][] = [];
  for (const h of hits) {
    if (windows.length >= max) break;
    let a = Math.max(0, h.start - radius);
    let b = Math.min(plain.length, h.end + radius);
    const prev = windows[windows.length - 1];
    if (prev && a <= prev[1]) continue; // tento výskyt je už v minulém úryvku
    if (a > 0) {
      const sp = plain.indexOf(' ', a);
      if (sp >= 0 && sp < h.start) a = sp + 1;
    }
    if (b < plain.length) {
      const sp = plain.lastIndexOf(' ', b);
      if (sp > h.end) b = sp;
    }
    windows.push([a, b]);
  }
  const snippets = windows.map(([a, b]) => {
    const parts: SnippetPart[] = [];
    if (a > 0) parts.push({ t: '…', hit: false });
    let pos = a;
    for (const h of hits) {
      if (h.start < a || h.end > b) continue;
      if (h.start > pos) parts.push({ t: plain.slice(pos, h.start), hit: false });
      parts.push({ t: plain.slice(h.start, h.end), hit: true });
      pos = h.end;
    }
    if (pos < b) parts.push({ t: plain.slice(pos, b), hit: false });
    if (b < plain.length) parts.push({ t: '…', hit: false });
    return parts.map((p) => ({ ...p, t: p.t.replace(/\s+/g, ' ') }));
  });
  return { snippets, count: hits.length };
}

export function search(query: string, docs: SearchDoc[]): SearchResult {
  const q = query.trim();
  const empty: SearchResult = { query: q, direct: [], world: [], rules: [], counts: { all: 0, world: 0, rules: 0 } };
  if (!q) return empty;
  const qs = queryStems(q);
  if (qs.length === 0) return empty;
  const nq = normalize(q);

  const direct: SearchHit[] = [];
  const world: SearchHit[] = [];
  const rules: SearchHit[] = [];

  for (const doc of docs) {
    let score = 0;
    let matchedOn: string | undefined;
    const nt = normalize(doc.title);
    if (nt === nq) {
      score = 100;
      matchedOn = 'název';
    } else if (doc.names.some((n) => normalize(n) === nq)) {
      score = 90;
      matchedOn = doc.kind === 'world' ? 'přezdívka' : 'anglický název';
    } else if (fieldMatches(doc.title, qs)) {
      score = 80;
      matchedOn = 'název';
    } else {
      const n = doc.names.slice(1).find((name) => fieldMatches(name, qs));
      if (n) {
        score = 70;
        matchedOn = doc.kind === 'world' ? `přezdívka „${n}“` : `„${n}“`;
      } else {
        const k = doc.keywords.find((kw) => fieldMatches(kw, qs));
        if (k) {
          score = 50;
          matchedOn = `klíčové slovo „${k}“`;
        }
      }
    }
    const textMatch = fieldMatches(doc.plain, qs);
    const { snippets, count } = textMatch ? highlightSnippets(doc.plain, qs) : { snippets: [], count: 0 };
    if (score > 0) {
      direct.push({
        doc,
        score: score + (doc.kind === 'world' ? 5 : 0) + Math.min(count, 10),
        matchedOn,
        snippets: snippets.length ? snippets.slice(0, 2) : [[{ t: firstLine(doc.plain), hit: false }]],
        count,
      });
    } else if (textMatch) {
      const hit: SearchHit = { doc, score: count, snippets, count };
      (doc.kind === 'world' ? world : rules).push(hit);
    }
  }
  const byScore = (a: SearchHit, b: SearchHit) => b.score - a.score || a.doc.title.localeCompare(b.doc.title, 'cs');
  direct.sort(byScore);
  world.sort(byScore);
  rules.sort(byScore);
  const wCount = world.length + direct.filter((h) => h.doc.kind === 'world').length;
  const rCount = rules.length + direct.filter((h) => h.doc.kind === 'rule').length;
  return { query: q, direct, world, rules, counts: { all: wCount + rCount, world: wCount, rules: rCount } };
}

function firstLine(plain: string): string {
  const l = plain.split('\n').find((x) => x.trim()) ?? '';
  return l.length > 160 ? l.slice(0, l.lastIndexOf(' ', 160)) + '…' : l;
}
