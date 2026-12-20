/** Zkušenosti podle Příručky hráče: kolik ZK je potřeba na danou úroveň (index = úroveň − 1). */
export const XP_TABLE = [0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000, 85000, 100000, 120000, 140000, 165000, 195000, 225000, 265000, 305000, 355000];

/** Jedno přidělení zkušeností od DM. */
export interface XpAward {
  at: number;
  amount: number;
  reason?: string;
}

/** Zkušenosti postavy uložené na serveru (zapisuje jen DM). */
export interface XpRecord {
  owner: string;
  characterId: string;
  total: number;
  log: XpAward[];
}

/** Úroveň, na kterou zkušenosti stačí. */
export function levelForXp(xp: number): number {
  let l = 1;
  while (l < 20 && xp >= XP_TABLE[l]) l++;
  return l;
}

/** Kolik ZK je potřeba na další úroveň (undefined na 20. úrovni). */
export function nextLevelXp(level: number): number | undefined {
  return level >= 20 ? undefined : XP_TABLE[level];
}

/** Smí postava postoupit o úroveň? */
export function canLevelUp(level: number, xp: number): boolean {
  return level < 20 && xp >= XP_TABLE[level];
}

/** Číslo ze starého textového pole „Zkušenosti“ (např. „1 200“). */
export function parseXp(s: string | undefined): number {
  const n = Number(String(s ?? '').replace(/[^\d]/g, ''));
  return Number.isFinite(n) ? n : 0;
}

/** Postup k další úrovni: 0–1 v rámci aktuální úrovně. */
export function xpProgress(level: number, xp: number): number {
  const next = nextLevelXp(level);
  if (next === undefined) return 1;
  const from = XP_TABLE[level - 1];
  return Math.max(0, Math.min(1, (xp - from) / (next - from)));
}

/** Rozdělí odměnu rovným dílem (pravidla: ZK za střetnutí se dělí mezi účastníky), zbytek zahodí. */
export function splitXp(total: number, n: number): number {
  return n > 0 ? Math.floor(total / n) : 0;
}

export const fmtXp = (n: number) => n.toLocaleString('cs-CZ');
