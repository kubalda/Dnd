import { describe, expect, it } from 'vitest';
import { normalize, stem, wordMatchesQuery, queryStems, nameWordMatch } from '../src/lib/text';
import { ruleDocs, search, worldDocs } from '../src/lib/search';
import { autolink, buildMatchers, buildWorldIndex, type WorldEntry } from '../src/lib/world';
import { SAMPLE_WORLD } from '../src/lib/sampleWorld';

const matches = (token: string, query: string) => wordMatchesQuery(normalize(token), queryStems(query)[0]);

describe('normalizace a stemming', () => {
  it('ignoruje diakritiku a velikost písmen', () => {
    expect(normalize('Ohnivá KOULE')).toBe('ohniva koule');
  });
  it('lucerna / lucerny / lucerně mají stejný kmen', () => {
    expect(stem('lucerna')).toBe('lucern');
    expect(stem('lucerny')).toBe('lucern');
    expect(stem('lucerně')).toBe('lucern');
    expect(stem('lucernou')).toBe('lucern');
  });
  it('„lucerna“ najde „lucerny“, „lucerně“, „lucernou“', () => {
    for (const t of ['lucerny', 'lucerně', 'lucernou', 'Lucerna', 'lucernami']) expect(matches(t, 'lucerna')).toBe(true);
    expect(matches('lucerna', 'lucerně')).toBe(true);
    expect(matches('lampa', 'lucerna')).toBe(false);
  });
  it('Vranov ve všech pádech', () => {
    for (const t of ['Vranov', 'Vranova', 'Vranově', 'Vranovem', 'Vranovu']) {
      expect(matches(t, 'Vranov')).toBe(true);
      expect(nameWordMatch(normalize(t), 'Vranov')).toBeGreaterThanOrEqual(0);
    }
  });
  it('pohyblivé e (Kamenec → Kamence)', () => {
    expect(nameWordMatch('kamence', 'Kamenec')).toBeGreaterThanOrEqual(0);
    expect(matches('Kamencem', 'Kamenec')).toBe(true);
  });
});

describe('vyhledávání v pravidlech', () => {
  const docs = ruleDocs();
  it('najde anglický název (Fireball)', () => {
    const r = search('Fireball', docs);
    expect(r.direct[0].doc.id).toBe('kouzlo-ohniva-koule');
  });
  it('najde český název bez diakritiky a v jiném pádě', () => {
    expect(search('ohniva koule', docs).direct[0].doc.id).toBe('kouzlo-ohniva-koule');
    expect(search('ohnivou kouli', docs).direct[0].doc.id).toBe('kouzlo-ohniva-koule');
  });
  it('úryvky obsahují zvýraznění', () => {
    const r = search('soustředění', docs);
    const hit = [...r.direct, ...r.rules].find((h) => h.snippets.length && h.snippets[0].some((p) => p.hit));
    expect(hit).toBeDefined();
  });
});

describe('svět: automatické prolinkování a hledání', () => {
  const entries: WorldEntry[] = SAMPLE_WORLD();
  it('prolinkuje Vranov ve všech pádech', () => {
    const m = buildMatchers(entries);
    const pieces = autolink('Ve Vranově je klid. Za Vranovem teče řeka, kolem Vranova les.', m);
    const links = pieces.filter((p) => typeof p !== 'string') as { entryId: string; text: string }[];
    expect(links.map((l) => l.text)).toEqual(['Vranově', 'Vranovem', 'Vranova']);
  });
  it('najde lucernu v pádech ve světě', () => {
    const idx = buildWorldIndex(entries);
    const r = search('lucerna', worldDocs(entries, idx));
    expect(r.counts.world).toBeGreaterThan(1);
    const texts = [...r.direct, ...r.world].flatMap((h) => h.snippets.flat().filter((p) => p.hit).map((p) => normalize(p.t)));
    expect(texts.some((t) => t.startsWith('lucern') && t !== 'lucerna')).toBe(true);
  });
  it('zmínky (Zmíněno v)', () => {
    const idx = buildWorldIndex(entries);
    const vranov = entries.find((e) => e.name === 'Vranov')!;
    expect((idx.worldMentions.get(vranov.id) ?? []).length).toBeGreaterThanOrEqual(2);
  });
});
