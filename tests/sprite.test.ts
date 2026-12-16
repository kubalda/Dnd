import { describe, expect, it } from 'vitest';
import { buildSprite, OUTLINE, SPRITE_H, SPRITE_W } from '../src/lib/character/sprite';
import { SAMPLE_CHARACTER } from '../src/lib/sampleCharacter';
import type { Character } from '../src/lib/character/calc';

const base = SAMPLE_CHARACTER() as Character;
const colors = (g: (string | null)[][]) => new Set(g.flat().filter(Boolean));

describe('pixelová postavička', () => {
  it('má pevný rozměr a obrys', () => {
    const { grid } = buildSprite(base);
    expect(grid.length).toBe(SPRITE_H);
    expect(grid[0].length).toBe(SPRITE_W);
    expect(colors(grid).has(OUTLINE)).toBe(true);
  });

  it('řídí se deníkem: rasa, zbroj, štít, zbraň a vzhled', () => {
    const c: Character = { ...base, race: 'trpaslik-horsky', classId: 'bojovnik', armor: 'platova', shield: true, weapons: ['valecna-sekera'], appearance: 'Dlouhé černé vlasy, zelené oči a jizva přes tvář.' };
    const { traits } = buildSprite(c);
    expect(traits).toEqual(expect.arrayContaining(['Plátová zbroj', 'štít', 'Válečná sekera', 'černé vlasy', 'jizva', 'helmice']));
    const off = buildSprite(c, { armorOn: false, shieldOn: false }).traits;
    expect(off).toContain('bez zbroje');
    expect(off).not.toContain('štít');
  });

  it('různé rasy a povolání dávají různé postavičky', () => {
    const a = JSON.stringify(buildSprite({ ...base, race: 'tiefling', classId: 'cernokneznik', armor: '', shield: false, weapons: [] }).grid);
    const b = JSON.stringify(buildSprite({ ...base, race: 'elf', classId: 'kouzelnik', armor: '', shield: false, weapons: [] }).grid);
    expect(a).not.toBe(b);
    expect(buildSprite({ ...base, race: 'tiefling' }).traits).toContain('ocas a rohy');
    expect(buildSprite({ ...base, race: 'elf', classId: 'kouzelnik', armor: '' }).traits).toEqual(expect.arrayContaining(['špičaté uši', 'čarodějný klobouk']));
  });
});
