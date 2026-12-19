import { describe, expect, it } from 'vitest';
import { campaignCharacters, newCampaign, newPlayers, normalizeCampaign, setMemberChars, toggleMember, type Player } from '../src/lib/campaign';
import { SAMPLE_CHARACTER } from '../src/lib/sampleCharacter';
import { makeWriter } from '../src/lib/remote';

const ch = (id: string) => ({ ...SAMPLE_CHARACTER(), id });
const players: Player[] = [
  { uid: 'u1', nick: 'Anna', since: 1, approved: true, characters: [ch('a1'), ch('a2')] },
  { uid: 'u2', nick: '', since: 2, approved: true, characters: [ch('b1')] },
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

  it('zapisovač posílá pro klíč jen jeden zápis najednou a nakonec ten poslední', async () => {
    const writes: number[] = [];
    let release: () => void = () => undefined;
    const job = (n: number) => () => { writes.push(n); return new Promise<void>((r) => { release = r; }); };
    const w = makeWriter(() => undefined);
    w.write('a/b', job(1));
    w.write('a/b', job(2));
    w.write('a/b', job(3));
    expect(writes).toEqual([1]);
    expect(w.pending('a/b')).toBe(true);
    release();
    await new Promise((r) => setTimeout(r, 0));
    expect(writes).toEqual([1, 3]);
    release();
    await new Promise((r) => setTimeout(r, 0));
    expect(w.pending('a/b')).toBe(false);
  });
});

describe('noví hráči', () => {
  it('hlásí hráče, kteří nejsou v žádné kampani (zablokované ne)', () => {
    const players = [
      { uid: 'a', approved: true }, { uid: 'b', approved: true }, { uid: 'c', approved: false },
    ];
    const camp = toggleMember(newCampaign('Kampaň'), 'a');
    expect(newPlayers(players, [camp]).map((p) => p.uid)).toEqual(['b']);
    expect(newPlayers(players, []).map((p) => p.uid)).toEqual(['a', 'b']);
  });
});

import { itemCard } from '../src/lib/character/itemCard';
describe('kartičky předmětů', () => {
  const c = SAMPLE_CHARACTER();
  it('šaty nejsou lektvar, léčivý lektvar léčí', () => {
    expect(itemCard(c, { id: 'a', name: 'obyčejné šaty', qty: 1 }).hex.label).not.toBe('léčí');
    expect(itemCard(c, { id: 'b', name: 'Léčivý lektvar', qty: 1 }).hex.value).toBe('2k4+2');
  });
  it('zbraň ukazuje útok, zbroj OČ', () => {
    expect(itemCard(c, { id: 'c', name: 'Dlouhý meč', qty: 1 }).hex.label).toBe('útok');
    expect(itemCard(c, { id: 'd', name: 'Kroužková zbroj', qty: 1 }).hex.label).toBe('OČ');
  });
});
