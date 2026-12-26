import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { loadValue, saveValue } from './lib/storage';
import { buildWorldIndex, type WorldEntry, type WorldIndex } from './lib/world';
import type { Character } from './lib/character/calc';
import { SAMPLE_WORLD } from './lib/sampleWorld';
import { SAMPLE_CHARACTER, SAMPLE_CHARACTER_ID } from './lib/sampleCharacter';
import { makeWriter, type Remote, type RemotePlayer, type Unlock } from './lib/remote';
import { newCampaign, type Campaign, type Player } from './lib/campaign';
import { planImport, type CampaignFile, type ImportMode, type ImportPlan } from './lib/campaignFile';
import { parseXp, type XpAward, type XpRecord } from './lib/character/xp';

export type StoreMode = 'local' | 'cloud';

interface Store {
  ready: boolean;
  /** local = data jen v tomto prohlížeči; cloud = přihlášený uživatel webové verze */
  mode: StoreMode;
  me: { uid: string; isOwner: boolean; email: string } | null;
  profile: { nick: string } | null;
  register: (nick: string) => void;
  signOut: () => void;
  /** chyba zápisu na server */
  writeError: string;
  world: WorldEntry[];
  worldIndex: WorldIndex;
  characters: Character[];
  saveEntry: (e: WorldEntry) => void;
  deleteEntry: (id: string) => void;
  loadSampleWorld: () => number;
  /** přidá ukázkovou postavu (pokud chybí) a vrátí její id */
  loadSampleCharacter: () => string;
  saveCharacter: (c: Character) => void;
  deleteCharacter: (id: string) => void;
  replaceAll: (world: WorldEntry[], characters: Character[]) => void;
  /* --- DM --- */
  players: Player[];
  refreshPlayers: () => void;
  setApproved: (uid: string, approved: boolean) => void;
  campaigns: Campaign[];
  /** hráč: názvy kampaní, ve kterých hraje */
  myCampaignNames: string[];
  campaign: Campaign | null;
  selectCampaign: (id: string) => void;
  saveCampaign: (k: Campaign) => void;
  deleteCampaign: (id: string) => void;
  /** DM: co by nahrání kampaně ze souboru zapsalo (načte, co už v kampani je) */
  planCampaignImport: (f: CampaignFile, mode: ImportMode) => Promise<ImportPlan>;
  /** DM: zapíše kampaň a pak její záznamy, nakonec ji vybere. Při chybě vyhodí výjimku, jde bezpečně zopakovat. */
  importCampaign: (plan: ImportPlan) => Promise<void>;
  unlocks: Unlock[];
  unlockCreatures: (list: Unlock[]) => void;
  relockCreature: (u: Unlock) => void;
  /* --- zkušenosti: přiděluje DM (v místní verzi kdokoli), hráč jen vidí --- */
  /** zkušenosti postavy; owner = vlastník (DM u postav hráčů), jinak přihlášený */
  xpOf: (c: Character, owner?: string) => number;
  xpLog: (c: Character, owner?: string) => XpAward[];
  /** smí tady někdo zkušenosti přidělovat (DM nebo místní verze) */
  canAwardXp: boolean;
  awardXp: (list: { owner: string; character: Character; amount: number; reason?: string }[]) => void;
  /* --- data z doby před přihlášením, uložená jen v prohlížeči --- */
  localData: { characters: Character[]; world: WorldEntry[] } | null;
  importLocal: () => void;
  dismissLocal: () => void;
}

const Ctx = createContext<Store | null>(null);

function readLs(key: string): string {
  try {
    return localStorage.getItem(key) ?? '';
  } catch {
    return '';
  }
}
function writeLs(key: string, v: string) {
  try {
    localStorage.setItem(key, v);
  } catch {
    /* jen pohodlí, bez úložiště se nic nestane */
  }
}

const upsert = <T extends { id: string }>(list: T[], x: T) => {
  const i = list.findIndex((y) => y.id === x.id);
  if (i < 0) return [...list, x];
  const next = [...list];
  next[i] = x;
  return next;
};

const errText = (e: unknown) => `Změnu se nepodařilo uložit na server (${e instanceof Error ? e.message : String(e)}). Zkontroluj připojení a zkus to znovu.`;

export function StoreProvider({ children, remote }: { children: ReactNode; remote?: Remote }) {
  const mode: StoreMode = remote ? 'cloud' : 'local';
  const cloud = !!remote;
  const isDm = !!remote?.isDm;
  const [writeError, setWriteError] = useState('');
  const writer = useMemo(() => makeWriter((e) => setWriteError(errText(e))), []);

  const [ready, setReady] = useState(false);
  const [world, setWorld] = useState<WorldEntry[]>([]);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [campaignId, setCampaignId] = useState(() => readLs('kodex:kampan'));
  const [rawPlayers, setRawPlayers] = useState<RemotePlayer[]>([]);
  const [allChars, setAllChars] = useState<{ owner: string; character: Character }[]>([]);
  const [unlocks, setUnlocks] = useState<Unlock[]>([]);
  const [xp, setXp] = useState<XpRecord[]>([]);
  const [myCampaignNames, setMyCampaignNames] = useState<string[]>([]);
  const [profile, setProfile] = useState<{ nick: string } | null>(remote ? { nick: remote.nick } : null);
  const loaded = useRef(false);

  const sortedCampaigns = useMemo(() => [...campaigns].sort((a, b) => a.createdAt - b.createdAt), [campaigns]);
  const campaign = sortedCampaigns.find((k) => k.id === campaignId) ?? sortedCampaigns[0] ?? null;

  /* ---------------- načtení ---------------- */
  useEffect(() => {
    if (remote) return;
    Promise.all([loadValue<WorldEntry[]>('world', []), loadValue<Character[]>('characters', []), loadValue<boolean>('ukazka-postava', false)]).then(([w, c, seeded]) => {
      setWorld(Array.isArray(w) ? w : []);
      const chars = Array.isArray(c) ? c : [];
      // při prvním spuštění bez postav přidáme jednu ukázkovou, ať je co zkoušet
      if (!seeded && !chars.length) chars.push(SAMPLE_CHARACTER());
      if (!seeded) void saveValue('ukazka-postava', true);
      setCharacters(chars);
      loaded.current = true;
      setReady(true);
    });
  }, [remote]);
  useEffect(() => {
    if (!remote) return;
    let live = true;
    const jobs: Promise<unknown>[] = [remote.listCharacters().then((c) => live && setCharacters(c)), remote.listXp().then((x) => live && setXp(x)).catch(() => undefined)];
    if (isDm) {
      jobs.push(remote.listCampaigns().then((k) => live && setCampaigns(k)));
      jobs.push(remote.listUnlocks().then((u) => live && setUnlocks(u)));
    } else {
      jobs.push(remote.listNotes().then((n) => live && setWorld(n)));
      if (remote.myCampaignNames) jobs.push(remote.myCampaignNames().then((k) => live && setMyCampaignNames(k)).catch(() => undefined));
    }
    Promise.all(jobs)
      .catch((e) => setWriteError(`Data se nepodařilo načíst: ${e instanceof Error ? e.message : String(e)}`))
      .finally(() => live && setReady(true));
    return () => {
      live = false;
    };
  }, [remote, isDm]);
  // DM: svět vybrané kampaně
  const worldCid = isDm ? campaign?.id ?? '' : '';
  useEffect(() => {
    if (!remote || !isDm) return;
    setWorld([]);
    if (!worldCid) return;
    let live = true;
    remote.listWorld(worldCid).then((w) => live && setWorld(w)).catch((e) => setWriteError(errText(e)));
    return () => {
      live = false;
    };
  }, [remote, isDm, worldCid]);
  // DM: hráči a jejich postavy (obnovuje se každou půlminutu)
  const refreshPlayers = useCallback(() => {
    if (!remote || !isDm) return;
    void Promise.all([remote.listPlayers(), remote.listAllCharacters(), remote.listUnlocks(), remote.listXp()])
      .then(([p, c, u, x]) => {
        setRawPlayers(p);
        setAllChars(c);
        setUnlocks(u);
        setXp((prev) => mergeXp(prev, x));
      })
      .catch(() => undefined);
  }, [remote, isDm]);
  // hráč: zkušenosti od DM se načítají znovu každou půlminutu
  useEffect(() => {
    if (!remote || isDm) return;
    const t = setInterval(() => void remote.listXp().then(setXp).catch(() => undefined), 30000);
    return () => clearInterval(t);
  }, [remote, isDm]);
  useEffect(() => {
    if (!isDm) return;
    refreshPlayers();
    const t = setInterval(refreshPlayers, 30000);
    return () => clearInterval(t);
  }, [isDm, refreshPlayers]);

  useEffect(() => {
    if (loaded.current && !remote) void saveValue('world', world);
  }, [world, remote]);
  useEffect(() => {
    if (loaded.current && !remote) void saveValue('characters', characters);
  }, [characters, remote]);

  const players = useMemo<Player[]>(
    () =>
      rawPlayers
        .map((p) => ({ ...p, characters: allChars.filter((x) => x.owner === p.uid).map((x) => x.character) }))
        .sort((a, b) => a.since - b.since),
    [rawPlayers, allChars],
  );

  /* ---------------- zápisy ---------------- */
  const worldIndex = useMemo(() => buildWorldIndex(world), [world]);

  const selectCampaign = useCallback((id: string) => {
    setCampaignId(id);
    writeLs('kodex:kampan', id);
  }, []);
  const saveCampaign = useCallback(
    (k: Campaign) => {
      const upd = { ...k, updatedAt: Date.now() };
      setCampaigns((prev) => upsert(prev, upd));
      if (remote) writer.write(`k/${k.id}`, () => remote.putCampaign(upd));
    },
    [remote, writer],
  );
  const deleteCampaign = useCallback(
    (id: string) => {
      setCampaigns((prev) => prev.filter((k) => k.id !== id));
      if (remote) writer.write(`k/${id}`, () => remote.deleteCampaign(id));
    },
    [remote, writer],
  );

  const planCampaignImport = useCallback(
    async (f: CampaignFile, mode: ImportMode) => {
      if (!remote || !isDm) throw new Error('Kampaň ze souboru může nahrát jen přihlášený DM.');
      const existing = campaigns.find((k) => k.id === f.kampan.id);
      const current = existing ? await remote.listWorld(existing.id) : [];
      return planImport(f, existing, current, mode);
    },
    [remote, isDm, campaigns],
  );
  const importCampaign = useCallback(
    async (plan: ImportPlan) => {
      if (!remote || !isDm) throw new Error('Kampaň ze souboru může nahrát jen přihlášený DM.');
      const cid = plan.campaign.id;
      // 1) kampaň (záznamy na ni mají cizí klíč); existující se nepřepisuje, hráči zůstanou
      if (plan.isNew || plan.campaignChanged) {
        await remote.putCampaign(plan.campaign);
        setCampaigns((prev) => upsert(prev, plan.campaign));
      }
      // 2) záznamy po dávkách
      if (plan.write.length) await remote.putWorldMany(cid, plan.write);
      // 3) teprve teď vybrat (výběr načte svět kampaně); když už vybraná je, načíst svět znovu
      if (worldCid === cid) setWorld(await remote.listWorld(cid));
      else selectCampaign(cid);
    },
    [remote, isDm, worldCid, selectCampaign],
  );

  const saveEntry = useCallback(
    (e: WorldEntry) => {
      setWorld((prev) => upsert(prev, e));
      if (!remote) return;
      if (!isDm) return writer.write(`n/${e.id}`, () => remote.putNote(e));
      let cid = campaign?.id;
      if (!cid) {
        // DM bez kampaně: první záznam založí kampaň
        const k = newCampaign('Moje kampaň');
        saveCampaign(k);
        selectCampaign(k.id);
        cid = k.id;
        const id = cid;
        return writer.write(`w/${id}/${e.id}`, async () => {
          await remote.putCampaign(k);
          await remote.putWorld(id, e);
        });
      }
      const id = cid;
      writer.write(`w/${id}/${e.id}`, () => remote.putWorld(id, e));
    },
    [remote, isDm, writer, campaign, saveCampaign, selectCampaign],
  );
  const deleteEntry = useCallback(
    (id: string) => {
      setWorld((prev) => prev.filter((x) => x.id !== id));
      if (!remote) return;
      if (!isDm) return writer.write(`n/${id}`, () => remote.deleteNote(id));
      const cid = campaign?.id;
      if (cid) writer.write(`w/${cid}/${id}`, () => remote.deleteWorld(cid, id));
    },
    [remote, isDm, writer, campaign],
  );
  const loadSampleWorld = useCallback(() => {
    const sample = SAMPLE_WORLD();
    const ids = new Set(world.map((e) => e.id));
    const fresh = sample.filter((e) => !ids.has(e.id));
    fresh.forEach((e) => saveEntry(e));
    return fresh.length || sample.length;
  }, [world, saveEntry]);

  const saveCharacter = useCallback(
    (c: Character) => {
      const upd = { ...c, updatedAt: Date.now() };
      setCharacters((prev) => upsert(prev, upd));
      if (remote) writer.write(`c/${c.id}`, () => remote.putCharacter(upd));
    },
    [remote, writer],
  );
  const loadSampleCharacter = useCallback(() => {
    if (!characters.some((x) => x.id === SAMPLE_CHARACTER_ID)) saveCharacter(SAMPLE_CHARACTER());
    return SAMPLE_CHARACTER_ID;
  }, [characters, saveCharacter]);
  const deleteCharacter = useCallback(
    (id: string) => {
      setCharacters((prev) => prev.filter((x) => x.id !== id));
      if (remote) writer.write(`c/${id}`, () => remote.deleteCharacter(id));
    },
    [remote, writer],
  );
  const replaceAll = useCallback(
    (w: WorldEntry[], c: Character[]) => {
      if (!remote) {
        setWorld(w);
        setCharacters(c);
        return;
      }
      const keepC = new Set(c.map((x) => x.id));
      characters.filter((x) => !keepC.has(x.id)).forEach((x) => deleteCharacter(x.id));
      c.forEach((x) => saveCharacter(x));
      const keepW = new Set(w.map((x) => x.id));
      world.filter((x) => !keepW.has(x.id)).forEach((x) => deleteEntry(x.id));
      w.forEach((x) => saveEntry(x));
    },
    [remote, characters, world, deleteCharacter, saveCharacter, deleteEntry, saveEntry],
  );

  const register = useCallback(
    (nick: string) => {
      const n = nick.trim().slice(0, 60);
      setProfile({ nick: n });
      if (remote) writer.write('profil', () => remote.saveNick(n));
    },
    [remote, writer],
  );
  const signOut = useCallback(() => void remote?.signOut(), [remote]);
  const setApproved = useCallback(
    (uid: string, approved: boolean) => {
      setRawPlayers((prev) => prev.map((p) => (p.uid === uid ? { ...p, approved } : p)));
      if (remote) writer.write(`a/${uid}`, () => remote.setApproved(uid, approved));
    },
    [remote, writer],
  );
  const unlockCreatures = useCallback(
    (list: Unlock[]) => {
      const key = (u: Unlock) => `${u.owner}|${u.characterId}|${u.creatureId}`;
      setUnlocks((prev) => {
        const have = new Set(prev.map(key));
        return [...prev, ...list.filter((u) => !have.has(key(u)))];
      });
      if (remote) writer.write(`u/${list.map(key).join(',')}`, () => remote.unlock(list));
    },
    [remote, writer],
  );
  const relockCreature = useCallback(
    (u: Unlock) => {
      setUnlocks((prev) => prev.filter((x) => !(x.owner === u.owner && x.characterId === u.characterId && x.creatureId === u.creatureId)));
      if (remote) writer.write(`u/${u.owner}|${u.characterId}|${u.creatureId}`, () => remote.relock(u));
    },
    [remote, writer],
  );

  const myUid = remote?.uid ?? '';
  const xpRec = useCallback((c: Character, owner?: string) => xp.find((r) => r.characterId === c.id && r.owner === (owner ?? myUid)), [xp, myUid]);
  const xpOf = useCallback((c: Character, owner?: string) => (cloud ? xpRec(c, owner)?.total ?? 0 : parseXp(c.xp)), [cloud, xpRec]);
  const xpLog = useCallback((c: Character, owner?: string) => (cloud ? xpRec(c, owner)?.log ?? [] : c.xpLog ?? []), [cloud, xpRec]);
  const canAwardXp = !cloud || isDm;
  const awardXp = useCallback(
    (list: { owner: string; character: Character; amount: number; reason?: string }[]) => {
      const at = Date.now();
      for (const { owner, character: c, amount, reason } of list) {
        if (!amount) continue;
        const award: XpAward = { at, amount, ...(reason?.trim() ? { reason: reason.trim().slice(0, 120) } : {}) };
        if (!remote) {
          const total = Math.max(0, parseXp(c.xp) + amount);
          saveCharacter({ ...c, xp: String(total), xpLog: [award, ...(c.xpLog ?? [])].slice(0, 50) });
          continue;
        }
        if (!isDm) continue;
        const prev = xp.find((r) => r.owner === owner && r.characterId === c.id);
        const rec: XpRecord = { owner, characterId: c.id, total: Math.max(0, (prev?.total ?? 0) + amount), log: [award, ...(prev?.log ?? [])].slice(0, 50) };
        setXp((all) => [...all.filter((r) => !(r.owner === owner && r.characterId === c.id)), rec]);
        writer.write(`x/${owner}|${c.id}`, () => remote.putXp(rec));
      }
    },
    [remote, isDm, xp, writer, saveCharacter],
  );

  /* data z prohlížeče z doby před přihlášením (stejné zařízení) */
  const [localData, setLocalData] = useState<Store['localData']>(null);
  const uid = remote?.uid ?? '';
  useEffect(() => {
    if (!uid) return;
    Promise.all([loadValue<WorldEntry[]>('world', []), loadValue<Character[]>('characters', []), loadValue<boolean>(`prevedeno-${uid}`, false)]).then(([w, c, done]) => {
      const chars = (Array.isArray(c) ? c : []).filter((x) => x && x.id !== SAMPLE_CHARACTER_ID);
      const wl = Array.isArray(w) ? w : [];
      setLocalData(!done && (chars.length || wl.length) ? { characters: chars, world: wl } : null);
    });
  }, [uid]);
  const importLocal = useCallback(() => {
    if (!localData) return;
    localData.characters.forEach((c) => saveCharacter(c));
    localData.world.forEach((e) => saveEntry(e));
    void saveValue(`prevedeno-${uid}`, true);
    setLocalData(null);
  }, [localData, saveCharacter, saveEntry, uid]);
  const dismissLocal = useCallback(() => {
    void saveValue(`prevedeno-${uid}`, true);
    setLocalData(null);
  }, [uid]);

  const value = useMemo<Store>(
    () => ({
      ready, mode, me: remote ? { uid: remote.uid, isOwner: remote.isDm, email: remote.email } : null, profile: cloud ? profile : null, register, signOut, writeError,
      world, worldIndex, characters, saveEntry, deleteEntry, loadSampleWorld, loadSampleCharacter, saveCharacter, deleteCharacter, replaceAll,
      players, refreshPlayers, setApproved, campaigns: sortedCampaigns, myCampaignNames, campaign, selectCampaign, saveCampaign, deleteCampaign, planCampaignImport, importCampaign, unlocks, unlockCreatures, relockCreature,
      xpOf, xpLog, canAwardXp, awardXp,
      localData, importLocal, dismissLocal,
    }),
    [ready, mode, remote, cloud, profile, register, signOut, writeError, world, worldIndex, characters, saveEntry, deleteEntry, loadSampleWorld, loadSampleCharacter, saveCharacter, deleteCharacter, replaceAll,
      players, refreshPlayers, setApproved, sortedCampaigns, campaign, selectCampaign, saveCampaign, deleteCampaign, planCampaignImport, importCampaign, unlocks, unlockCreatures, relockCreature, xpOf, xpLog, canAwardXp, awardXp, localData, importLocal, dismissLocal],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Spojí zkušenosti ze serveru s místními: dokud se zápis neuloží, nechá vyšší (novější) součet. */
function mergeXp(local: XpRecord[], server: XpRecord[]): XpRecord[] {
  const out = new Map(server.map((r) => [`${r.owner}|${r.characterId}`, r]));
  for (const r of local) {
    const k = `${r.owner}|${r.characterId}`;
    const s = out.get(k);
    if (!s || (r.log[0]?.at ?? 0) > (s.log[0]?.at ?? 0)) out.set(k, r);
  }
  return [...out.values()];
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore mimo StoreProvider');
  return s;
}
