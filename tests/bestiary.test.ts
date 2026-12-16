import { describe, expect, it } from 'vitest';
import { MONSTER_RULES, abilityMod, groupedMonsters } from '../src/lib/bestiary';
import { getRule } from '../src/lib/rules';

describe('bestiář', () => {
  it('obsahuje 322 bytostí SRD se statblokem a odkazem na aidedd', () => {
    expect(MONSTER_RULES.length).toBe(322);
    expect(MONSTER_RULES.every((r) => r.c === 'Bestiář' && r.mon && r.mon.vl.length === 6 && r.mon.vo)).toBe(true);
  });
  it('texty jsou česky, bez anglických zbytků a nevyplněných šablon', () => {
    for (const r of MONSTER_RULES) {
      expect(r.b, r.id).not.toMatch(/\{[^}]*\}|\bfeet\b|\bft\.|\bDC\b|\*Hit:\*/);
    }
  });
  it('aboleth: přepočty v sázích a vypočtené dovednosti', () => {
    const a = getRule('bytost-aboleth')!;
    expect(a.mon!.rych).toBe('2 sáhy, plavání 8 sáhů');
    expect(a.mon!.r.find(([k]) => k === 'Dovednosti')![1]).toBe('Historie +12, Vnímání +10');
    expect(a.b).toContain('dosah 2 sáhy, jeden cíl. *Zásah:* drtivé zranění 12 (2k6 + 5)');
  });
  it('skupiny podle typu a modifikátory', () => {
    const g = groupedMonsters(MONSTER_RULES);
    expect(g.map(([n]) => n)).toContain('Draci');
    expect(g.reduce((s, [, l]) => s + l.length, 0)).toBe(322);
    expect(abilityMod(9)).toBe('−1');
    expect(abilityMod(21)).toBe('+5');
  });
});
