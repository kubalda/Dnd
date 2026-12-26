import type { Character } from './character/calc';
import type { WorldEntry } from './world';
import type { Campaign } from './campaign';
import type { XpRecord } from './character/xp';

/** Hráč, jak ho vidí DM. */
export interface RemotePlayer {
  uid: string;
  nick: string;
  approved: boolean;
  since: number;
}

/** Odemčená bytost: postava ji potkala a porazila. */
export interface Unlock {
  owner: string;
  characterId: string;
  creatureId: string;
  campaignId?: string;
}

/**
 * Úložiště na serveru (webová verze s přihlášením). Každá metoda může selhat –
 * chyby hlásí volající. Přístup hlídá server: hráč dostane jen svoje data.
 */
export interface Remote {
  uid: string;
  isDm: boolean;
  nick: string;
  email: string;
  saveNick(nick: string): Promise<void>;
  signOut(): Promise<void>;

  listCharacters(): Promise<Character[]>;
  putCharacter(c: Character): Promise<void>;
  deleteCharacter(id: string): Promise<void>;

  /** hráč: soukromé poznámky; DM: svět kampaně */
  listNotes(): Promise<WorldEntry[]>;
  putNote(e: WorldEntry): Promise<void>;
  deleteNote(id: string): Promise<void>;
  listWorld(campaignId: string): Promise<WorldEntry[]>;
  putWorld(campaignId: string, e: WorldEntry): Promise<void>;
  deleteWorld(campaignId: string, id: string): Promise<void>;
  /** DM: zapíše víc záznamů světa najednou (po dávkách) do dané kampaně */
  putWorldMany(campaignId: string, entries: WorldEntry[]): Promise<void>;

  /* jen DM */
  listCampaigns(): Promise<Campaign[]>;
  putCampaign(k: Campaign): Promise<void>;
  deleteCampaign(id: string): Promise<void>;
  listPlayers(): Promise<RemotePlayer[]>;
  /** postavy všech hráčů (DM) */
  listAllCharacters(): Promise<{ owner: string; character: Character }[]>;
  setApproved(uid: string, approved: boolean): Promise<void>;
  listUnlocks(): Promise<Unlock[]>;
  unlock(u: Unlock[]): Promise<void>;
  relock(u: Unlock): Promise<void>;
  /** zkušenosti: hráč dostane svoje, DM všechny */
  listXp(): Promise<XpRecord[]>;
  /** hráč: jen názvy kampaní, ve kterých hraje některá jeho postava (nic dalšího z kampaně) */
  myCampaignNames?(): Promise<string[]>;
  /** DM: zapíše nový součet a záznam přidělení */
  putXp(r: XpRecord): Promise<void>;
}

/**
 * Zapisovač: pro každý klíč nejvýš jeden zápis najednou, mezitím se schová
 * jen poslední hodnota (rychlé klikání na životy = jeden zápis po druhém).
 */
export function makeWriter(onError: (e: unknown) => void) {
  const busy = new Set<string>();
  const latest = new Map<string, () => Promise<void>>();
  const run = async (key: string) => {
    busy.add(key);
    try {
      while (latest.has(key)) {
        const job = latest.get(key)!;
        latest.delete(key);
        try {
          await job();
        } catch (e) {
          onError(e);
        }
      }
    } finally {
      busy.delete(key);
    }
  };
  return {
    write(key: string, job: () => Promise<void>) {
      latest.set(key, job);
      if (!busy.has(key)) void run(key);
    },
    pending(key: string) {
      return busy.has(key) || latest.has(key);
    },
  };
}

/** Rozdělí seznam na dávky pro hromadný zápis. */
export function batches<T>(list: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

/** Odstraní z objektu hodnoty undefined (server bere jen čistý JSON). */
export function plain<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}
