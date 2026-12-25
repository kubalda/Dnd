import { describe, expect, it } from 'vitest';
import { newCharacter, racialBonuses } from '../src/lib/character/calc';
import { RACE_BY_ID } from '../src/lib/character/data';

describe('Aasimar (SRD 5.2)', () => {
  it('je jen v rozšíření Hanke B/S a má odolnosti a vidění ve tmě', () => {
    const r = RACE_BY_ID.aasimar;
    expect(r.extra).toBe('hanke');
    expect(r.darkvision).toBe(true);
    expect(r.traits.join(' ')).toMatch(/nekrotickému a zářivému/);
  });
  it('dává +2 k první a +1 k druhé zvolené vlastnosti', () => {
    const c = { ...newCharacter('t'), race: 'aasimar' as const, halfElfAbilities: ['cha', 'odl'] as ('cha' | 'odl')[] };
    const b = racialBonuses(c);
    expect(b.cha).toBe(2);
    expect(b.odl).toBe(1);
    expect(b.sil).toBe(0);
  });
});
