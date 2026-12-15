import { describe, expect, it } from 'vitest';
import { ITEMS, groupedItems, itemByName, itemGroup, searchItems } from '../src/lib/items';
import { findRule } from '../src/lib/rules';
import { addItem, itemWeight, type PlayState } from '../src/lib/character/play';
import { guessWeight } from '../src/lib/character/weights';

const has = ITEMS.length > 0;

describe('katalog předmětů', () => {
  it.skipIf(!has)('obsahuje výbavu, zbraně i kouzelné předměty z knih', () => {
    expect(ITEMS.length).toBeGreaterThan(250);
    const groups = groupedItems().map(([g]) => g);
    expect(groups).toContain('Zbraně');
    expect(groups).toContain('Kouzelné předměty');
    for (const r of ITEMS) {
      expect(r.z).toBeTruthy();
      expect(r.b.length).toBeGreaterThan(10);
    }
  });

  it.skipIf(!has)('najde předmět podle českého, anglického i SRD názvu', () => {
    expect(itemByName('Torna')?.id).toBe('predmet-torna');
    expect(itemByName('batoh')?.id).toBe('predmet-torna');
    expect(itemByName('Bag of Holding')).toBeUndefined();
    expect(itemByName('Hat of Wizardry')?.t).toBe('Kouzelnický klobouk');
    expect(itemByName('vacek na komponenty')?.kg).toBe(1);
    expect(itemGroup(itemByName('Dlouhý meč')!)).toBe('Zbraně');
    expect(searchItems('lucer').map((r) => r.t)).toContain('Lucerna, směrová');
  });

  it.skipIf(!has)('kouzlo Štít má v odkazech přednost před předmětem', () => {
    expect(findRule('Štít')?.c).toBe('Kouzla');
  });

  it.skipIf(!has)('hmotnost se bere z katalogu', () => {
    expect(guessWeight('Truhla')).toBe(12.5);
    let p: PlayState = { hp: null, temp: 0, hdUsed: 0, deathOk: 0, deathFail: 0, inspiration: false, slotsUsed: [], coins: { md: 0, st: 0, el: 0, zl: 0, pl: 0 }, items: [] };
    p = addItem(p, 'Kladivo, perlík', 1, { ruleId: 'predmet-kladivo-perlik' });
    p = addItem(p, 'Kladivo, perlík', 2, { ruleId: 'predmet-kladivo-perlik' });
    expect(p.items).toHaveLength(1);
    expect(p.items[0].qty).toBe(3);
    expect(itemWeight(p.items[0])).toBe(5);
  });

  it('bez balíčku je katalog prázdný a nic nespadne', () => {
    expect(Array.isArray(ITEMS)).toBe(true);
    expect(searchItems('x')).toEqual([]);
  });
});
