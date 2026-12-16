import { describe, expect, it } from 'vitest';
import { buildDarkFigure } from '../src/lib/character/darkFigure';
import { SAMPLE_CHARACTER } from '../src/lib/sampleCharacter';
import type { Character } from '../src/lib/character/calc';

const base = SAMPLE_CHARACTER() as Character;

describe('temná malovaná postava', () => {
  it('řídí se deníkem: zbroj, štít, zbraň, vzhled', () => {
    const c: Character = { ...base, race: 'trpaslik-horsky', classId: 'bojovnik', armor: 'platova', shield: true, weapons: ['valecna-sekera'], appearance: 'Dlouhé černé vlasy a jizva přes tvář.' };
    const { svg, traits } = buildDarkFigure(c);
    expect(traits).toEqual(expect.arrayContaining(['Plátová zbroj', 'štít', 'Válečná sekera', 'černé vlasy', 'jizva', 'helmice']));
    expect(svg).toContain('dk-fig');
    const off = buildDarkFigure(c, { armorOn: false, shieldOn: false }).traits;
    expect(off).toContain('bez zbroje');
    expect(off).not.toContain('štít');
  });

  it('rasy a povolání mění vzhled a id lze předponovat', () => {
    const a = buildDarkFigure({ ...base, race: 'tiefling', classId: 'cernokneznik', armor: '', shield: false, weapons: [] });
    const b = buildDarkFigure({ ...base, race: 'elf', classId: 'kouzelnik', armor: '', shield: false, weapons: [] }, { id: 'x1' });
    expect(a.svg).not.toBe(b.svg);
    expect(a.traits).toEqual(expect.arrayContaining(['ocas a rohy', 'kápě']));
    expect(b.traits).toEqual(expect.arrayContaining(['špičaté uši', 'čarodějný klobouk']));
    expect(b.svg).not.toContain('dk-');
    expect(b.svg).toContain('url(#x1-fig)'.replace('url(#x1-fig)', 'x1-fig'));
  });
});
