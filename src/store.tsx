import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { loadValue, saveValue } from './lib/storage';
import { buildWorldIndex, type WorldEntry, type WorldIndex } from './lib/world';
import type { Character } from './lib/character/calc';
import { SAMPLE_WORLD } from './lib/sampleWorld';
import { SAMPLE_CHARACTER, SAMPLE_CHARACTER_ID } from './lib/sampleCharacter';

interface Store {
  ready: boolean;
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
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [world, setWorld] = useState<WorldEntry[]>([]);
  const [characters, setCharacters] = useState<Character[]>([]);
  const loaded = useRef(false);

  useEffect(() => {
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
  }, []);

  useEffect(() => {
    if (loaded.current) void saveValue('world', world);
  }, [world]);
  useEffect(() => {
    if (loaded.current) void saveValue('characters', characters);
  }, [characters]);

  const worldIndex = useMemo(() => buildWorldIndex(world), [world]);

  const saveEntry = useCallback((e: WorldEntry) => {
    setWorld((prev) => {
      const i = prev.findIndex((x) => x.id === e.id);
      if (i < 0) return [...prev, e];
      const next = [...prev];
      next[i] = e;
      return next;
    });
  }, []);
  const deleteEntry = useCallback((id: string) => setWorld((prev) => prev.filter((x) => x.id !== id)), []);
  const loadSampleWorld = useCallback(() => {
    const sample = SAMPLE_WORLD();
    let added = 0;
    setWorld((prev) => {
      const ids = new Set(prev.map((e) => e.id));
      const fresh = sample.filter((e) => !ids.has(e.id));
      added = fresh.length;
      return [...prev, ...fresh];
    });
    return added || sample.length;
  }, []);
  const loadSampleCharacter = useCallback(() => {
    setCharacters((prev) => (prev.some((x) => x.id === SAMPLE_CHARACTER_ID) ? prev : [...prev, SAMPLE_CHARACTER()]));
    return SAMPLE_CHARACTER_ID;
  }, []);
  const saveCharacter = useCallback((c: Character) => {
    setCharacters((prev) => {
      const i = prev.findIndex((x) => x.id === c.id);
      const upd = { ...c, updatedAt: Date.now() };
      if (i < 0) return [...prev, upd];
      const next = [...prev];
      next[i] = upd;
      return next;
    });
  }, []);
  const deleteCharacter = useCallback((id: string) => setCharacters((prev) => prev.filter((x) => x.id !== id)), []);
  const replaceAll = useCallback((w: WorldEntry[], c: Character[]) => {
    setWorld(w);
    setCharacters(c);
  }, []);

  const value = useMemo(
    () => ({ ready, world, worldIndex, characters, saveEntry, deleteEntry, loadSampleWorld, loadSampleCharacter, saveCharacter, deleteCharacter, replaceAll }),
    [ready, world, worldIndex, characters, saveEntry, deleteEntry, loadSampleWorld, loadSampleCharacter, saveCharacter, deleteCharacter, replaceAll],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore mimo StoreProvider');
  return s;
}
