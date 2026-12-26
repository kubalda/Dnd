import type { Character } from './character/calc';

/** Kampaň DM: název a kdo v ní hraje (hráč a jeho vybrané postavy; prázdný seznam = všechny). */
export interface Campaign {
  id: string;
  name: string;
  members: { uid: string; charIds: string[] }[];
  /** odkaz na soukromého průvodce pro DM (jen https://claude.ai/…); hráči ho nevidí */
  guide?: string;
  createdAt: number;
  updatedAt: number;
}

/** Zaregistrovaný hráč, jak ho vidí DM. */
export interface Player {
  uid: string;
  /** přezdívka, kterou si hráč zadal sám (jméno z účtu se dohledává zvlášť) */
  nick: string;
  since: number;
  /** schválil ho DM (jinak nevidí obsah kodexu) */
  approved: boolean;
  characters: Character[];
}

export function newCampaign(name: string): Campaign {
  const now = Date.now();
  return { id: 'k' + now.toString(36) + Math.random().toString(36).slice(2, 6), name: name.trim() || 'Nová kampaň', members: [], createdAt: now, updatedAt: now };
}

export function normalizeCampaign(raw: Partial<Campaign> & { id: string }): Campaign {
  return {
    id: raw.id,
    name: typeof raw.name === 'string' ? raw.name : 'Kampaň',
    members: Array.isArray(raw.members)
      ? raw.members.filter((m) => m && typeof m.uid === 'string').map((m) => ({ uid: m.uid, charIds: Array.isArray(m.charIds) ? m.charIds.filter((x) => typeof x === 'string') : [] }))
      : [],
    ...(isGuideUrl(raw.guide) ? { guide: raw.guide } : {}),
    createdAt: Number(raw.createdAt) || 0,
    updatedAt: Number(raw.updatedAt) || 0,
  };
}

/** Odkaz na průvodce smí vést jen na claude.ai (soukromý artefakt DM). */
export function isGuideUrl(v: unknown): v is string {
  return typeof v === 'string' && v.length <= 300 && /^https:\/\/claude\.ai\/[A-Za-z0-9/_-]+$/.test(v);
}

/** Postavy, které v kampani hrají: u hráče buď vybrané, nebo všechny jeho. */
export function campaignCharacters(k: Campaign, players: Player[]): { player: Player; character: Character }[] {
  const out: { player: Player; character: Character }[] = [];
  for (const m of k.members) {
    const p = players.find((x) => x.uid === m.uid);
    if (!p) continue;
    for (const c of p.characters) if (!m.charIds.length || m.charIds.includes(c.id)) out.push({ player: p, character: c });
  }
  return out;
}

export function toggleMember(k: Campaign, uid: string): Campaign {
  const has = k.members.some((m) => m.uid === uid);
  return { ...k, members: has ? k.members.filter((m) => m.uid !== uid) : [...k.members, { uid, charIds: [] }], updatedAt: Date.now() };
}

export function setMemberChars(k: Campaign, uid: string, charIds: string[]): Campaign {
  return { ...k, members: k.members.map((m) => (m.uid === uid ? { ...m, charIds } : m)), updatedAt: Date.now() };
}

/** Hráči, kteří zatím nejsou v žádné kampani – DM je má přiřadit. */
export function newPlayers<P extends { uid: string; approved: boolean }>(players: P[], campaigns: { members: { uid: string }[] }[]): P[] {
  return players.filter((p) => p.approved && !campaigns.some((c) => c.members.some((m) => m.uid === p.uid)));
}
