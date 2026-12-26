import type { Remote, Unlock } from '../../src/lib/remote';
import type { Character } from '../../src/lib/character/calc';
import type { WorldEntry } from '../../src/lib/world';
import type { Campaign } from '../../src/lib/campaign';
import type { XpRecord } from '../../src/lib/character/xp';

/**
 * Náhradní server pro zkoušky v prohlížeči: všechno drží v localStorage tohoto
 * prohlížeče, nic neposílá ven. Role se volí v adrese (?role=dm nebo ?role=hrac).
 */
interface Db {
  characters: Record<string, Character[]>;
  notes: Record<string, WorldEntry[]>;
  campaigns: Campaign[];
  world: Record<string, WorldEntry[]>;
  unlocks: Unlock[];
  xp: XpRecord[];
  writes: number;
}
const KEY = 'kodex-zkouska-server';
const load = (): Db => {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) ?? '');
    if (d && typeof d === 'object') return d as Db;
  } catch {
    /* prázdný server */
  }
  return { characters: {}, notes: {}, campaigns: [], world: {}, unlocks: [], xp: [], writes: 0 };
};
const save = (d: Db) => localStorage.setItem(KEY, JSON.stringify(d));
const tick = () => new Promise((r) => setTimeout(r, 20));
const up = <T extends { id: string }>(list: T[], x: T) => [...list.filter((y) => y.id !== x.id), x];

export function makeFakeRemote(role: 'dm' | 'hrac'): Remote {
  const uid = role === 'dm' ? 'u-dm' : 'u-hrac';
  const dm = role === 'dm';
  const tx = async <T>(f: (d: Db) => T): Promise<T> => {
    await tick();
    const d = load();
    const r = f(d);
    d.writes++;
    save(d);
    return JSON.parse(JSON.stringify(r ?? null));
  };
  const needDm = () => {
    if (!dm) throw new Error('permission denied');
  };
  return {
    uid,
    isDm: dm,
    nick: dm ? 'DM' : 'Zkušební hráč',
    email: `${uid}@zkouska.invalid`,
    async saveNick() {},
    async signOut() {},
    listCharacters: () => tx((d) => d.characters[uid] ?? []),
    putCharacter: (c) => tx((d) => void (d.characters[uid] = up(d.characters[uid] ?? [], c))),
    deleteCharacter: (id) => tx((d) => void (d.characters[uid] = (d.characters[uid] ?? []).filter((c) => c.id !== id))),
    listNotes: () => tx((d) => d.notes[uid] ?? []),
    putNote: (e) => tx((d) => void (d.notes[uid] = up(d.notes[uid] ?? [], e))),
    deleteNote: (id) => tx((d) => void (d.notes[uid] = (d.notes[uid] ?? []).filter((e) => e.id !== id))),
    listWorld: (cid) => tx((d) => (needDm(), d.world[cid] ?? [])),
    putWorld: (cid, e) =>
      tx((d) => {
        needDm();
        if (!d.campaigns.some((k) => k.id === cid)) throw new Error('foreign key: kampaň neexistuje');
        d.world[cid] = up(d.world[cid] ?? [], e);
      }),
    putWorldMany: (cid, list) =>
      tx((d) => {
        needDm();
        if (!d.campaigns.some((k) => k.id === cid)) throw new Error('foreign key: kampaň neexistuje');
        for (const e of list) d.world[cid] = up(d.world[cid] ?? [], e);
      }),
    deleteWorld: (cid, id) => tx((d) => (needDm(), void (d.world[cid] = (d.world[cid] ?? []).filter((e) => e.id !== id)))),
    myCampaignNames: () => tx((d) => d.campaigns.filter((k) => k.members.some((m) => m.uid === uid)).map((k) => k.name)),
    listCampaigns: () => tx((d) => (needDm(), d.campaigns)),
    putCampaign: (k) => tx((d) => (needDm(), void (d.campaigns = up(d.campaigns, k)))),
    deleteCampaign: (id) => tx((d) => (needDm(), void (d.campaigns = d.campaigns.filter((k) => k.id !== id)))),
    listPlayers: async () => (dm ? [{ uid: 'u-hrac', nick: 'Zkušební hráč', approved: true, since: 1 }] : []),
    listAllCharacters: () => tx((d) => (dm ? Object.entries(d.characters).flatMap(([owner, cs]) => cs.map((character) => ({ owner, character }))) : [])),
    async setApproved() {},
    listUnlocks: () => tx((d) => d.unlocks),
    unlock: (list) => tx((d) => void (d.unlocks = [...d.unlocks, ...list])),
    relock: (u) => tx((d) => void (d.unlocks = d.unlocks.filter((x) => !(x.owner === u.owner && x.characterId === u.characterId && x.creatureId === u.creatureId)))),
    listXp: () => tx((d) => d.xp),
    putXp: (r) => tx((d) => void (d.xp = [...d.xp.filter((x) => !(x.owner === r.owner && x.characterId === r.characterId)), r])),
  };
}
