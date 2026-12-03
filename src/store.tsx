import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { loadValue, saveValue } from './lib/storage';
import { buildWorldIndex, type WorldEntry, type WorldIndex } from './lib/world';
import type { Character } from './lib/character/calc';
import { SAMPLE_WORLD } from './lib/sampleWorld';

interface Store {
  ready: boolean;
  world: WorldEntry[];
  worldIndex: WorldIndex;
  characters: Character[];
  saveEntry: (e: WorldEntry) => void;
  deleteEntry: (id: string) => void;
  loadSampleWorld: () => number;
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
    Promise.all([loadValue<WorldEntry[]>('world', []), loadValue<Character[]>('characters', [])]).then(([w, c]) => {
      setWorld(Array.isArray(w) ? w : []);
      setCharacters(Array.isArray(c) ? c : []);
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
    () => ({ ready, world, worldIndex, characters, saveEntry, deleteEntry, loadSampleWorld, saveCharacter, deleteCharacter, replaceAll }),
    [ready, world, worldIndex, characters, saveEntry, deleteEntry, loadSampleWorld, saveCharacter, deleteCharacter, replaceAll],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore mimo StoreProvider');
  return s;
}
