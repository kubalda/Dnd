/**
 * Sdílené úložiště v artefaktu (schopnosti `db` a `user`).
 *
 * Rozložení dat:
 *   hraci/<uid>                      registrace hráče (přezdívka, kdy se přihlásil)
 *   hraci/<uid>/postavy/<id>         postavy hráče – vidí je jen on a DM (vlastník artefaktu)
 *   data/users/<uid>/<id>            soukromé poznámky hráče – nevidí je nikdo jiný, ani DM
 *   kampane/<id>                     kampaň DM (název, přiřazení hráči a postavy)
 *   kampane/<id>/svet/<id>           záznamy světa kampaně – jen DM
 *
 * Pravidla přístupu se deklarují při zveřejnění artefaktu (viz CLOUD_RULES).
 */

export const CLOUD_RULES = [
  { path: 'hraci', read: 'owner', write: 'owner' },
  { path: 'hraci/{self}', read: 'interact', write: 'interact' },
  { path: 'kampane', read: 'owner', write: 'owner' },
];

export interface Snap {
  id: string;
  exists: boolean;
  data(): Record<string, unknown> | undefined;
  metadata: { fromCache: boolean; hasPendingWrites: boolean };
}
export interface QuerySnap {
  docs: Snap[];
  metadata: { fromCache: boolean; hasPendingWrites: boolean };
}
export interface DocRef {
  id: string;
  path: string;
  get(): Promise<Snap>;
  set(data: Record<string, unknown>): Promise<void>;
  delete(): Promise<void>;
  onSnapshot(next: (s: Snap) => void, error?: (e: { code: string }) => void): () => void;
}
export interface ColRef {
  doc(id?: string): DocRef;
  onSnapshot(next: (s: QuerySnap) => void, error?: (e: { code: string }) => void): () => void;
}
export interface Db {
  doc(path: string): DocRef;
  collection(path: string): ColRef;
}
export interface UserApi {
  id(): Promise<string | null>;
  isOwner(): Promise<boolean>;
  can(name: string): Promise<boolean | null>;
  profiles(ids: readonly string[]): Promise<Record<string, { id: string; name: string; avatarUrl: string; color: string; guest: boolean }>>;
}

declare global {
  interface Window {
    claude?: { use(name: string): Promise<unknown> };
  }
}

export interface Cloud {
  db: Db;
  user: UserApi;
  uid: string;
  isOwner: boolean;
}

/** Zjistí, jestli kodex běží v artefaktu s přihlášeným uživatelem. Jinak vrátí null (místní režim). */
export async function connectCloud(timeoutMs = 12000): Promise<Cloud | null> {
  const c = typeof window !== 'undefined' ? window.claude : undefined;
  if (!c || typeof c.use !== 'function') return null;
  const timeout = new Promise<null>((r) => setTimeout(() => r(null), timeoutMs));
  try {
    const [db, user] = (await Promise.race([Promise.all([c.use('db'), c.use('user')]), timeout.then(() => [null, null])])) as [Db | null, UserApi | null];
    if (!db || !user) return null;
    const uid = await user.id();
    if (!uid) return null;
    return { db, user, uid, isOwner: await user.isOwner() };
  } catch {
    return null;
  }
}

/** Data z úložiště jsou vstup jiných lidí: postavu i záznam bereme jen jako objekt se správným id. */
export function asRecord<T extends { id: string }>(s: Snap): T | null {
  const d = s.data();
  if (!d || typeof d !== 'object') return null;
  return { ...(d as object), id: s.id } as T;
}

/**
 * Zapisovač: pro každý dokument nejvýš jeden zápis najednou, mezitím se
 * schová jen poslední hodnota (rychlé klikání na životy = jeden zápis po druhém).
 */
export function makeWriter(db: Db, onError: (e: unknown) => void) {
  const busy = new Set<string>();
  const latest = new Map<string, Record<string, unknown> | null>();
  const run = async (path: string) => {
    busy.add(path);
    try {
      while (latest.has(path)) {
        const v = latest.get(path)!;
        latest.delete(path);
        try {
          if (v === null) await db.doc(path).delete();
          else await db.doc(path).set(v);
        } catch (e) {
          onError(e);
        }
      }
    } finally {
      busy.delete(path);
    }
  };
  return {
    write(path: string, v: Record<string, unknown> | null) {
      latest.set(path, v);
      if (!busy.has(path)) void run(path);
    },
    pending(path: string) {
      return busy.has(path) || latest.has(path);
    },
  };
}

/** Odstraní z objektu hodnoty undefined (úložiště bere jen čistý JSON). */
export function plain<T>(v: T): Record<string, unknown> {
  return JSON.parse(JSON.stringify(v)) as Record<string, unknown>;
}
