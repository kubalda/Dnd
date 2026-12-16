import { describe, expect, it } from 'vitest';
import { buildPaintedFigure } from '../src/lib/character/paintedFigure';
import { SAMPLE_CHARACTER } from '../src/lib/sampleCharacter';
import type { Character } from '../src/lib/character/calc';

const base = SAMPLE_CHARACTER() as Character;
const knight: Character = { ...base, race: 'clovek', classId: 'paladin', armor: 'platova', shield: true, weapons: ['dlouhy-mec'] };

describe('skládací malovaná postava', () => {
  it('skládá vrstvy podle deníku', () => {
    const { layers, traits } = buildPaintedFigure(knight);
    const keys = layers.map((l) => l.key);
    expect(keys).toEqual(expect.arrayContaining(['telo:clovek', 'zbroj:platova', 'stit:erbovy', 'hlava:clovek']));
    expect(traits).toEqual(expect.arrayContaining(['Plátová zbroj', 'štít']));
  });

  it('sundaná zbroj a štít mizí z vrstev', () => {
    const keys = buildPaintedFigure(knight, { armorOn: false, shieldOn: false }).layers.map((l) => l.key);
    expect(keys).toContain('zbroj:bez');
    expect(keys.some((k) => k.startsWith('stit:'))).toBe(false);
  });

  it('vrstvu jde nahradit hotovým obrázkem', () => {
    const { svg } = buildPaintedFigure(knight, { images: { 'zbroj:platova': 'https://example.com/plat.png' } });
    expect(svg).toContain('href="https://example.com/plat.png"');
  });

  it('nepovolená adresa obrázku se nepoužije a id má předponu', () => {
    const { svg } = buildPaintedFigure(knight, { id: 'xy', images: { 'zbroj:platova': 'javascript:alert(1)' } });
    expect(svg).not.toContain('javascript:');
    expect(svg).toContain('id="xy-');
    expect(svg).not.toContain('id="pf-');
  });
});
