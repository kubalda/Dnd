import { describe, expect, it } from 'vitest';
import { attackLine, creatureToMonster, CR_TABLE, newCreature } from '../src/lib/creature';
import { MONSTER_RULES } from '../src/lib/bestiary';

describe('vlastní bytost', () => {
  const goblin = {
    ...newCreature(),
    size: 1, kind: 'humanoid', tag: 'goblinoid', align: 'neutrálně zlé',
    ac: 15, acSrc: 'kožená zbroj, štít', hd: 2,
    vl: [8, 14, 10, 10, 8, 8], cr: '1/4', expert: ['nenapadnost'],
    darkvision: 12, languages: 'obecná řeč, goblinština',
  };

  it('dopočítá statblok goblina stejně jako bestiář', () => {
    const m = creatureToMonster(goblin);
    const ref = MONSTER_RULES.find((r) => r.id === 'bytost-goblin')!.mon!;
    expect(m.typ).toBe(ref.typ);
    expect(m.zv).toBe(ref.zv);
    expect(m.oc).toBe(ref.oc);
    expect(m.rych).toBe(ref.rych);
    expect(m.xp).toBe(ref.xp);
    expect(m.pb).toBe(ref.pb);
    expect(m.r).toEqual(ref.r);
  });

  it('útok má stejný tvar jako v bestiáři', () => {
    const line = attackLine(goblin, { name: 'Šavle', ranged: false, ability: 1, reach: 1, range: 0, longRange: 0, dice: 1, die: 6, dmg: 'sečné' });
    expect(line).toBe('**Šavle.** *Útok zbraní na blízko:* +4 k zásahu, dosah 1 sáh, jeden cíl. *Zásah:* sečné zranění 5 (1k6 + 2).');
    const bow = attackLine(goblin, { name: 'Krátký luk', ranged: true, ability: 1, reach: 1, range: 16, longRange: 64, dice: 1, die: 6, dmg: 'bodné' });
    expect(bow).toContain('dostřel 16/64 sáhů');
  });

  it('životy velkého draka a tabulka nebezpečnosti', () => {
    const m = creatureToMonster({ ...newCreature(), size: 4, kind: 'drak', hd: 19, vl: [27, 10, 25, 16, 13, 21], cr: '17' });
    expect(m.zv).toBe('256 (19k12 + 133)');
    expect(m.typ.startsWith('Obrovský drak')).toBe(true);
    expect(m.xp).toBe(18000);
    expect(m.pb).toBe(6);
    expect(CR_TABLE.find((c) => c.cr === '30')).toMatchObject({ xp: 155000, pb: 9 });
    expect(CR_TABLE.find((c) => c.cr === '25')).toMatchObject({ xp: 75000, pb: 8 });
  });
});
