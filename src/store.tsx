import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { loadValue, saveValue } from './lib/storage';
import { buildWorldIndex, type WorldEntry, type WorldIndex } from './lib/world';
import type { Character } from './lib/character/calc';
import { SAMPLE_WORLD } from './lib/sampleWorld';
import { SAMPLE_CHARACTER, SAMPLE_CHARACTER_ID } from './lib/sampleCharacter';
import { asRecord, connectCloud, makeWriter, plain, type Cloud, type Db, type UserApi } from './lib/cloud';
import { newCampaign, normalizeCampaign, type Campaign, type Player } from './lib/campaign';

export type StoreMode = 'connecting' | 'local' | 'cloud';

interface Store {
  ready: boolean;
  /** local = data jen v tomto prohlížeči; cloud = přihlášený uživatel v artefaktu */
  mode: StoreMode;
  me: { uid: string; isOwner: boolean } | null;
  userApi: UserApi | null;
  /** registrace hráče (null = zatím nezaregistrovaný) */
  profile: { nick: string; since: number } | null;
  register: (nick: string) => void;
  /** chyba zápisu do sdíleného úložiště (např. chybí oprávnění) */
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
  /* --- DM (vlastník artefaktu) --- */
  players: Player[];
  campaigns: Campaign[];
  campaign: Campaign | null;
  selectCampaign: (id: string) => void;
  saveCampaign: (k: Campaign) => void;
  deleteCampaign: (id: string) => void;
  /* --- data z doby před přihlášením, uložená jen v prohlížeči --- */
  localData: { characters: Character[]; world: WorldEntry[] } | null;
  importLocal: () => void;
  dismissLocal: () => void;
}

const Ctx = createContext<Store | null>(null);

type Writer = ReturnType<typeof makeWriter>;

/** Živý seznam dokumentů z kolekce se zápisem „hned na obrazovce, pak do úložiště“. */
function useCloudList<T extends { id: string }>(db: Db | null, path: string | null, writer: Writer | null, fix?: (x: T) => T) {
  const [items, setItems] = useState<T[]>([]);
  const [loaded, setLoaded] = useState(false);
  const fixRef = useRef(fix);
  fixRef.current = fix;
  useEffect(() => {
    setItems([]);
    setLoaded(false);
    if (!db || !path || !writer) {
      setLoaded(true);
      return;
    }
    const timer = setTimeout(() => setLoaded(true), 10000);
    const un = db.collection(path).onSnapshot(
      (qs) => {
        setItems((prev) => {
          const local = new Map(prev.map((x) => [x.id, x]));
          const seen = new Set<string>();
          const out: T[] = [];
          for (const d of qs.docs) {
            seen.add(d.id);
            if (writer.pending(`${path}/${d.id}`)) {
              const l = local.get(d.id);
              if (l) out.push(l);
              continue;
            }
            const r = asRecord<T>(d);
            if (r) out.push(fixRef.current ? fixRef.current(r) : r);
          }
          for (const x of prev) if (!seen.has(x.id) && writer.pending(`${path}/${x.id}`)) out.push(x);
          return out;
        });
        if (!qs.metadata.fromCache) {
          clearTimeout(timer);
          setLoaded(true);
        }
      },
      () => {
        clearTimeout(timer);
        setLoaded(true);
      },
    );
    return () => {
      clearTimeout(timer);
      un();
    };
  }, [db, path, writer]);
  const save = useCallback(
    (x: T) => {
      if (!path || !writer) return;
      setItems((prev) => {
        const i = prev.findIndex((y) => y.id === x.id);
        if (i < 0) return [...prev, x];
        const next = [...prev];
        next[i] = x;
        return next;
      });
      writer.write(`${path}/${x.id}`, plain(x));
    },
    [path, writer],
  );
  const remove = useCallback(
    (id: string) => {
      if (!path || !writer) return;
      setItems((prev) => prev.filter((y) => y.id !== id));
      writer.write(`${path}/${id}`, null);
    },
    [path, writer],
  );
  return { items, loaded, save, remove };
}

/** DM: zaregistrovaní hráči a jejich postavy (jen ke čtení). */
function usePlayers(db: Db | null, enabled: boolean, ownerUid: string): Player[] {
  const [docs, setDocs] = useState<{ uid: string; nick: string; since: number }[]>([]);
  const [chars, setChars] = useState<Record<string, Character[]>>({});
  useEffect(() => {
    setDocs([]);
    if (!db || !enabled) return;
    return db.collection('hraci').onSnapshot(
      (qs) =>
        setDocs(
          qs.docs
            .filter((d) => d.id !== ownerUid)
            .map((d) => {
              const v = d.data() ?? {};
              return { uid: d.id, nick: typeof v.nick === 'string' ? v.nick.slice(0, 60) : '', since: Number(v.since) || 0 };
            }),
        ),
      () => undefined,
    );
  }, [db, enabled, ownerUid]);
  const uids = docs.map((d) => d.uid).sort().join(' ');
  useEffect(() => {
    if (!db || !enabled || !uids) return;
    const uns = uids.split(' ').slice(0, 50).map((uid) =>
      db.collection(`hraci/${uid}/postavy`).onSnapshot(
        (qs) => setChars((prev) => ({ ...prev, [uid]: qs.docs.map((d) => asRecord<Character>(d)).filter((x): x is Character => !!x) })),
        () => undefined,
      ),
    );
    return () => uns.forEach((u) => u());
  }, [db, enabled, uids]);
  return useMemo(() => docs.map((d) => ({ ...d, characters: chars[d.uid] ?? [] })).sort((a, b) => a.since - b.since), [docs, chars]);
}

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

const ERR_TEXT = 'Změnu se nepodařilo uložit. Nejspíš nemáš u artefaktu oprávnění k úpravám – požádej DM, ať ti ho nasdílí s možností upravovat.';

export function StoreProvider({ children }: { children: ReactNode }) {
  const [cloud, setCloud] = useState<Cloud | null | undefined>(undefined);
  const [writeError, setWriteError] = useState('');
  useEffect(() => {
    void connectCloud().then(setCloud);
  }, []);
  const mode: StoreMode = cloud === undefined ? 'connecting' : cloud ? 'cloud' : 'local';
  const db = cloud?.db ?? null;
  const uid = cloud?.uid ?? '';
  const isOwner = !!cloud?.isOwner;
  const writer = useMemo(() => (db ? makeWriter(db, () => setWriteError(ERR_TEXT)) : null), [db]);

  /* ---------------- místní režim ---------------- */
  const [localReady, setLocalReady] = useState(false);
  const [lWorld, setLWorld] = useState<WorldEntry[]>([]);
  const [lChars, setLChars] = useState<Character[]>([]);
  const loaded = useRef(false);
  useEffect(() => {
    if (mode !== 'local') return;
    Promise.all([loadValue<WorldEntry[]>('world', []), loadValue<Character[]>('characters', []), loadValue<boolean>('ukazka-postava', false)]).then(([w, c, seeded]) => {
      setLWorld(Array.isArray(w) ? w : []);
      const chars = Array.isArray(c) ? c : [];
      // při prvním spuštění bez postav přidáme jednu ukázkovou, ať je co zkoušet
      if (!seeded && !chars.length) chars.push(SAMPLE_CHARACTER());
      if (!seeded) void saveValue('ukazka-postava', true);
      setLChars(chars);
      loaded.current = true;
      setLocalReady(true);
    });
  }, [mode]);
  useEffect(() => {
    if (loaded.current) void saveValue('world', lWorld);
  }, [lWorld]);
  useEffect(() => {
    if (loaded.current) void saveValue('characters', lChars);
  }, [lChars]);

  /* ---------------- sdílený režim ---------------- */
  const [campaignId, setCampaignId] = useState(() => readLs('kodex:kampan'));
  const cChars = useCloudList<Character>(db, uid ? `hraci/${uid}/postavy` : null, writer);
  const cCampaigns = useCloudList<Campaign>(db, isOwner ? 'kampane' : null, writer, (k) => normalizeCampaign(k));
  const campaigns = useMemo(() => [...cCampaigns.items].sort((a, b) => a.createdAt - b.createdAt), [cCampaigns.items]);
  const campaign = campaigns.find((k) => k.id === campaignId) ?? campaigns[0] ?? null;
  const worldPath = !uid ? null : isOwner ? (campaign ? `kampane/${campaign.id}/svet` : null) : `data/users/${uid}`;
  const cWorld = useCloudList<WorldEntry>(db, worldPath, writer);
  const players = usePlayers(db, isOwner, uid);

  const [profile, setProfile] = useState<{ nick: string; since: number } | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  useEffect(() => {
    if (!db || !uid) return;
    return db.doc(`hraci/${uid}`).onSnapshot(
      (s) => {
        const v = s.exists ? s.data() : undefined;
        if (!writer?.pending(`hraci/${uid}`)) setProfile(v ? { nick: typeof v.nick === 'string' ? v.nick : '', since: Number(v.since) || Date.now() } : null);
        if (!s.metadata.fromCache) setProfileLoaded(true);
      },
      () => setProfileLoaded(true),
    );
  }, [db, uid, writer]);
  const register = useCallback(
    (nick: string) => {
      if (!writer || !uid) return;
      const p = { nick: nick.trim().slice(0, 60), since: profile?.since ?? Date.now() };
      setProfile(p);
      writer.write(`hraci/${uid}`, p);
    },
    [writer, uid, profile],
  );

  /* data z prohlížeče z doby před přihlášením */
  const [localData, setLocalData] = useState<Store['localData']>(null);
  useEffect(() => {
    if (mode !== 'cloud' || !uid) return;
    Promise.all([loadValue<WorldEntry[]>('world', []), loadValue<Character[]>('characters', []), loadValue<boolean>(`prevedeno-${uid}`, false)]).then(([w, c, done]) => {
      const chars = (Array.isArray(c) ? c : []).filter((x) => x && x.id !== SAMPLE_CHARACTER_ID);
      const world = Array.isArray(w) ? w : [];
      setLocalData(!done && (chars.length || world.length) ? { characters: chars, world } : null);
    });
  }, [mode, uid]);

  /* ---------------- společné rozhraní ---------------- */
  const cloudMode = mode === 'cloud';
  const world = cloudMode ? cWorld.items : lWorld;
  const characters = cloudMode ? cChars.items : lChars;
  const ready = mode === 'local' ? localReady : cloudMode ? cChars.loaded && cWorld.loaded && (!isOwner || cCampaigns.loaded) : false;
  const worldIndex = useMemo(() => buildWorldIndex(world), [world]);

  const ensureRegistered = useCallback(() => {
    if (cloudMode && !isOwner && profileLoaded && !profile) register('');
  }, [cloudMode, isOwner, profileLoaded, profile, register]);

  const saveEntry = useCallback(
    (e: WorldEntry) => {
      if (cloudMode) {
        if (isOwner && !campaign) {
          // DM bez kampaně: první záznam založí kampaň
          const k = newCampaign('Moje kampaň');
          cCampaigns.save(k);
          setCampaignId(k.id);
          writeLs('kodex:kampan', k.id);
          writer?.write(`kampane/${k.id}/svet/${e.id}`, plain(e));
          return;
        }
        return cWorld.save(e);
      }
      setLWorld((prev) => {
        const i = prev.findIndex((x) => x.id === e.id);
        if (i < 0) return [...prev, e];
        const next = [...prev];
        next[i] = e;
        return next;
      });
    },
    [cloudMode, cWorld.save, isOwner, campaign, cCampaigns.save, writer],
  );
  const deleteEntry = useCallback((id: string) => (cloudMode ? cWorld.remove(id) : setLWorld((prev) => prev.filter((x) => x.id !== id))), [cloudMode, cWorld.remove]);
  const loadSampleWorld = useCallback(() => {
    const sample = SAMPLE_WORLD();
    if (cloudMode) {
      const ids = new Set(cWorld.items.map((e) => e.id));
      const fresh = sample.filter((e) => !ids.has(e.id));
      fresh.forEach((e) => cWorld.save(e));
      return fresh.length || sample.length;
    }
    let added = 0;
    setLWorld((prev) => {
      const ids = new Set(prev.map((e) => e.id));
      const fresh = sample.filter((e) => !ids.has(e.id));
      added = fresh.length;
      return [...prev, ...fresh];
    });
    return added || sample.length;
  }, [cloudMode, cWorld.items, cWorld.save]);
  const saveCharacter = useCallback(
    (c: Character) => {
      const upd = { ...c, updatedAt: Date.now() };
      if (cloudMode) {
        ensureRegistered();
        return cChars.save(upd);
      }
      setLChars((prev) => {
        const i = prev.findIndex((x) => x.id === c.id);
        if (i < 0) return [...prev, upd];
        const next = [...prev];
        next[i] = upd;
        return next;
      });
    },
    [cloudMode, cChars.save, ensureRegistered],
  );
  const loadSampleCharacter = useCallback(() => {
    if (cloudMode) {
      if (!cChars.items.some((x) => x.id === SAMPLE_CHARACTER_ID)) saveCharacter(SAMPLE_CHARACTER());
    } else setLChars((prev) => (prev.some((x) => x.id === SAMPLE_CHARACTER_ID) ? prev : [...prev, SAMPLE_CHARACTER()]));
    return SAMPLE_CHARACTER_ID;
  }, [cloudMode, cChars.items, saveCharacter]);
  const deleteCharacter = useCallback((id: string) => (cloudMode ? cChars.remove(id) : setLChars((prev) => prev.filter((x) => x.id !== id))), [cloudMode, cChars.remove]);
  const replaceAll = useCallback(
    (w: WorldEntry[], c: Character[]) => {
      if (!cloudMode) {
        setLWorld(w);
        setLChars(c);
        return;
      }
      const keepC = new Set(c.map((x) => x.id));
      cChars.items.filter((x) => !keepC.has(x.id)).forEach((x) => cChars.remove(x.id));
      c.forEach((x) => cChars.save(x));
      if (worldPath) {
        const keepW = new Set(w.map((x) => x.id));
        cWorld.items.filter((x) => !keepW.has(x.id)).forEach((x) => cWorld.remove(x.id));
        w.forEach((x) => cWorld.save(x));
      }
    },
    [cloudMode, cChars, cWorld, worldPath],
  );

  const selectCampaign = useCallback((id: string) => {
    setCampaignId(id);
    writeLs('kodex:kampan', id);
  }, []);
  const saveCampaign = useCallback((k: Campaign) => cCampaigns.save({ ...k, updatedAt: Date.now() }), [cCampaigns.save]);
  const deleteCampaign = useCallback(
    (id: string) => {
      // záznamy světa smazané kampaně uklidíme taky (jen když je právě otevřená, jinak je nemáme načtené)
      if (campaign?.id === id) cWorld.items.forEach((e) => cWorld.remove(e.id));
      cCampaigns.remove(id);
    },
    [cCampaigns.remove, campaign, cWorld],
  );

  const importLocal = useCallback(() => {
    if (!localData) return;
    localData.characters.forEach((c) => saveCharacter(c));
    if (localData.world.length) {
      if (isOwner) {
        // svět z prohlížeče se přenese do nové kampaně
        const k = newCampaign('Moje kampaň');
        cCampaigns.save(k);
        localData.world.forEach((e) => writer?.write(`kampane/${k.id}/svet/${e.id}`, plain(e)));
        selectCampaign(k.id);
      } else localData.world.forEach((e) => cWorld.save(e));
    }
    void saveValue(`prevedeno-${uid}`, true);
    setLocalData(null);
  }, [localData, saveCharacter, isOwner, cCampaigns.save, writer, selectCampaign, cWorld.save, uid]);
  const dismissLocal = useCallback(() => {
    void saveValue(`prevedeno-${uid}`, true);
    setLocalData(null);
  }, [uid]);

  const value = useMemo<Store>(
    () => ({
      ready, mode, me: cloud ? { uid: cloud.uid, isOwner: cloud.isOwner } : null, userApi: cloud?.user ?? null, profile, register, writeError,
      world, worldIndex, characters, saveEntry, deleteEntry, loadSampleWorld, loadSampleCharacter, saveCharacter, deleteCharacter, replaceAll,
      players, campaigns, campaign, selectCampaign, saveCampaign, deleteCampaign, localData, importLocal, dismissLocal,
    }),
    [ready, mode, cloud, profile, register, writeError, world, worldIndex, characters, saveEntry, deleteEntry, loadSampleWorld, loadSampleCharacter, saveCharacter, deleteCharacter, replaceAll,
      players, campaigns, campaign, selectCampaign, saveCampaign, deleteCampaign, localData, importLocal, dismissLocal],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore mimo StoreProvider');
  return s;
}
