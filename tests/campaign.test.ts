import { describe, expect, it } from 'vitest';
import { campaignCharacters, newCampaign, normalizeCampaign, setMemberChars, toggleMember, type Player } from '../src/lib/campaign';
import { SAMPLE_CHARACTER } from '../src/lib/sampleCharacter';
import { makeWriter, type Db } from '../src/lib/cloud';

const ch = (id: string) => ({ ...SAMPLE_CHARACTER(), id });
const players: Player[] = [
  { uid: 'u1', nick: 'Anna', since: 1, characters: [ch('a1'), ch('a2')] },
  { uid: 'u2', nick: '', since: 2, characters: [ch('b1')] },
];

describe('kampaně', () => {
  it('přiřazení hráčů a výběr jejich postav', () => {
    let k = newCampaign('Prokletí');
    expect(campaignCharacters(k, players)).toEqual([]);
    k = toggleMember(k, 'u1');
    expect(campaignCharacters(k, players).map((x) => x.character.id)).toEqual(['a1', 'a2']);
    k = setMemberChars(k, 'u1', ['a2']);
    k = toggleMember(k, 'u2');
    expect(campaignCharacters(k, players).map((x) => x.character.id)).toEqual(['a2', 'b1']);
    k = toggleMember(k, 'u1');
    expect(campaignCharacters(k, players).map((x) => x.character.id)).toEqual(['b1']);
  });

  it('kampaň z úložiště se pročistí', () => {
    const k = normalizeCampaign({ id: 'x', name: 5 as unknown as string, members: [{ uid: 'u1', charIds: ['a', 3] }, { nic: 1 }] as never });
    expect(k).toMatchObject({ id: 'x', name: 'Kampaň', members: [{ uid: 'u1', charIds: ['a'] }] });
  });

  it('zapisovač posílá do dokumentu jen jeden zápis najednou a nakonec ten poslední', async () => {
    const writes: unknown[] = [];
    let release: () => void = () => undefined;
    const db = { doc: () => ({ set: (v: unknown) => { writes.push(v); return new Promise<void>((r) => { release = r; }); }, delete: async () => undefined }) } as unknown as Db;
    const w = makeWriter(db, () => undefined);
    w.write('a/b', { n: 1 });
    w.write('a/b', { n: 2 });
    w.write('a/b', { n: 3 });
    expect(writes).toEqual([{ n: 1 }]);
    expect(w.pending('a/b')).toBe(true);
    release();
    await new Promise((r) => setTimeout(r, 0));
    expect(writes).toEqual([{ n: 1 }, { n: 3 }]);
    release();
    await new Promise((r) => setTimeout(r, 0));
    expect(w.pending('a/b')).toBe(false);
  });
});
