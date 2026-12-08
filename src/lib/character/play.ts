import { BACKGROUND_BY_ID, CLASS_BY_ID } from './data';
import { derive, equipmentList, type Character } from './calc';

/** Mince v pořadí od nejmenší: měďák, stříbrňák, electrum, zlaťák, platiňák. */
export const COINS = ['md', 'st', 'el', 'zl', 'pl'] as const;
export type Coin = (typeof COINS)[number];
export const COIN_LABEL: Record<Coin, string> = { md: 'měďáky', st: 'stříbrňáky', el: 'elektrum', zl: 'zlaťáky', pl: 'platiňáky' };
/** hodnota v měďácích */
export const COIN_VALUE: Record<Coin, number> = { md: 1, st: 10, el: 50, zl: 100, pl: 1000 };

export interface InventoryItem {
  id: string;
  name: string;
  qty: number;
  note?: string;
  /** předmět ze světa (záznam typu „předmět“ vytvořený PJ) */
  worldId?: string;
}

/** Proměnlivý stav postavy během hry. */
export interface PlayState {
  /** aktuální životy; null = plné */
  hp: number | null;
  temp: number;
  hdUsed: number;
  deathOk: number;
  deathFail: number;
  inspiration: boolean;
  /** použité pozice kouzel podle stupně (index 0 = 1. stupeň) */
  slotsUsed: number[];
  coins: Record<Coin, number>;
  items: InventoryItem[];
}

export function newItemId(): string {
  return 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

/** Výchozí stav: plné životy a výbava z tvorby postavy rozepsaná do inventáře. */
export function initialPlay(c: Character): PlayState {
  const zl = Number(c.money || BACKGROUND_BY_ID[c.background].money) || 0;
  return {
    hp: null,
    temp: 0,
    hdUsed: 0,
    deathOk: 0,
    deathFail: 0,
    inspiration: false,
    slotsUsed: [],
    coins: { md: 0, st: 0, el: 0, zl, pl: 0 },
    items: equipmentList(c)
      .flatMap((s) => s.split(/,\s*/))
      .map((s) => s.trim())
      .filter(Boolean)
      .map((name) => ({ id: newItemId(), name, qty: 1 })),
  };
}

export function getPlay(c: Character): PlayState {
  return c.play ?? initialPlay(c);
}

export function currentHp(c: Character, p: PlayState): number {
  const max = derive(c).hp;
  return p.hp == null ? max : Math.max(0, Math.min(max, p.hp));
}

/** Zranění ubírá nejdřív dočasné životy. Na 0 životech se začíná házet proti smrti. */
export function applyDamage(c: Character, p: PlayState, amount: number): PlayState {
  const n = Math.max(0, Math.floor(amount));
  const fromTemp = Math.min(p.temp, n);
  const hp = Math.max(0, currentHp(c, p) - (n - fromTemp));
  return { ...p, temp: p.temp - fromTemp, hp };
}

/** Léčení nepřesáhne maximum; postava s 0 životy se probere a hody proti smrti se nulují. */
export function applyHealing(c: Character, p: PlayState, amount: number): PlayState {
  const max = derive(c).hp;
  const hp = Math.min(max, currentHp(c, p) + Math.max(0, Math.floor(amount)));
  return { ...p, hp: hp >= max ? null : hp, ...(hp > 0 ? { deathOk: 0, deathFail: 0 } : {}) };
}

/** Dočasné životy se nesčítají – ponechá se vyšší hodnota. */
export function setTemp(p: PlayState, amount: number): PlayState {
  return { ...p, temp: Math.max(0, Math.floor(amount)) };
}

/** Krátký odpočinek: černokněžník obnoví paktové pozice. Kostky životů se utrácejí zvlášť. */
export function shortRest(c: Character, p: PlayState): PlayState {
  return CLASS_BY_ID[c.classId].spellcasting?.type === 'pact' ? { ...p, slotsUsed: [] } : p;
}

/** Utracení jedné kostky životů při krátkém odpočinku: hod + oprava Odolnosti (min. 0). */
export function spendHitDie(c: Character, p: PlayState, roll: number): PlayState {
  if (p.hdUsed >= c.level) return p;
  const d = derive(c);
  const healed = applyHealing(c, p, Math.max(0, roll + d.mods.odl));
  return { ...healed, hdUsed: p.hdUsed + 1 };
}

/** Dlouhý odpočinek: plné životy, všechny pozice, vrácení poloviny kostek životů (alespoň 1). */
export function longRest(c: Character, p: PlayState): PlayState {
  const back = Math.max(1, Math.floor(c.level / 2));
  return { ...p, hp: null, temp: 0, slotsUsed: [], deathOk: 0, deathFail: 0, hdUsed: Math.max(0, p.hdUsed - back) };
}

export function totalCopper(coins: Record<Coin, number>): number {
  return COINS.reduce((s, k) => s + (coins[k] || 0) * COIN_VALUE[k], 0);
}

export function addItem(p: PlayState, name: string, qty = 1, extra: Partial<InventoryItem> = {}): PlayState {
  const n = name.trim();
  if (!n) return p;
  const same = p.items.find((i) => (extra.worldId ? i.worldId === extra.worldId : !i.worldId && i.name === n));
  if (same) return { ...p, items: p.items.map((i) => (i === same ? { ...i, qty: i.qty + qty } : i)) };
  return { ...p, items: [...p.items, { id: newItemId(), name: n, qty, ...extra }] };
}
