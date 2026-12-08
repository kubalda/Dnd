import { describe, expect, it } from 'vitest';
import { EXTENDED } from '../src/lib/rules';
import { CLASSES } from '../src/lib/character/data';
import { levelFeatures, subclassOptions } from '../src/lib/character/progression';

describe.runIf(EXTENDED)('postup povolání z rozšíření', () => {
  it('každé povolání má podtřídy a schopnosti do 20. úrovně', () => {
    for (const c of CLASSES) {
      expect(subclassOptions(c.id).length, c.id).toBeGreaterThanOrEqual(3);
      const f = levelFeatures(c.id, 20);
      expect(f.length, c.id).toBeGreaterThan(5);
      expect(f.every((x) => x.level >= 2 && x.level <= 20)).toBe(true);
    }
  });
  it('úroveň omezuje výpis', () => {
    expect(levelFeatures('bojovnik', 1)).toEqual([]);
    expect(levelFeatures('bojovnik', 5).map((x) => x.level)).toContain(5);
    expect(levelFeatures('bojovnik', 4).some((x) => x.level > 4)).toBe(false);
  });
});

describe('bez rozšíření', () => {
  it('funkce nepadají', () => {
    expect(Array.isArray(subclassOptions('barbar'))).toBe(true);
  });
});
