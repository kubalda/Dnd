import { ARMOR_BY_ID, ARMORS, BACKGROUND_BY_ID, CLASS_BY_ID, WEAPON_BY_ID } from './data';
import { normalize } from '../text';
import { derive, equipmentList, finalAbilities, type Character } from './calc';
import { COIN_KG, guessWeight } from './weights';
import { RULE_BY_ID } from '../rules';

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
  /** popisek (vlastní poznámka k věci) */
  note?: string;
  /** hmotnost 1 kusu v kg; když chybí, odhadne se podle názvu */
  weight?: number;
  /** předmět ze světa (záznam typu „předmět“ vytvořený PJ) */
  worldId?: string;
  /** předmět z katalogu kodexu (id hesla) */
  ruleId?: string;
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
  /** zbroj je sundaná (OČ se počítá bez ní) */
  armorOff?: boolean;
  /** štít je odložený */
  shieldOff?: boolean;
  /** zbroj z inventáře, kterou má postava oblečenou (jinak zbroj z deníku) */
  armorId?: string;
  /** skrytá ukázka postavičky v herním deníku */
  hideFigure?: boolean;
  /** z čeho se postavička naposledy vygenerovala (mění se jen tlačítkem Dogenerovat) */
  figure?: FigureSnap;
}

/** Údaje, ze kterých se kreslí postavička. */
export interface FigureSnap {
  race: string;
  classId: string;
  armor: string;
  shield: boolean;
  weapons: string[];
  appearance: string;
  dragonAncestry: string;
}

/** Aktuální podoba postavy podle deníku a nošené výbavy. */
export function figureSnap(c: Character, p: PlayState): FigureSnap {
  const w = wornCharacter(c, p);
  return { race: String(w.race), classId: String(w.classId), armor: w.armor, shield: w.shield, weapons: [...w.weapons], appearance: w.appearance ?? '', dragonAncestry: w.dragonAncestry };
}

export const sameFigure = (a: FigureSnap, b: FigureSnap) => JSON.stringify(a) === JSON.stringify(b);

/** Postava pro kreslení: uložená podoba, nebo aktuální, když ještě žádná není. */
export function figureCharacter(c: Character, p: PlayState): Character {
  const f = p.figure ?? figureSnap(c, p);
  return { ...c, ...f } as Character;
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
  const same = p.items.find((i) =>
    extra.worldId ? i.worldId === extra.worldId : extra.ruleId ? i.ruleId === extra.ruleId && !i.note : !i.worldId && !i.ruleId && i.name === n,
  );
  if (same) return { ...p, items: p.items.map((i) => (i === same ? { ...i, qty: i.qty + qty } : i)) };
  return { ...p, items: [...p.items, { id: newItemId(), name: n, qty, ...extra }] };
}

const nm = (s: string) => normalize(s).trim();
const owned = (p: PlayState) => p.items.filter((it) => it.qty > 0).flatMap((it) => {
  const r = it.ruleId ? RULE_BY_ID.get(it.ruleId)?.t : undefined;
  return r ? [nm(it.name), nm(r)] : [nm(it.name)];
});
export const isArmorName = (name: string, armorName: string) => {
  const a = nm(armorName);
  return name === a || name === `${a} zbroj` || name.startsWith(`${a} zbroj `) || name.startsWith(`${a} zbroj(`);
};

/** Zbroje, které postava má v inventáři – jen ty si může obléct. */
export function ownedArmors(p: PlayState): string[] {
  const names = owned(p);
  return ARMORS.filter((a) => names.some((n) => isArmorName(n, a.name))).map((a) => a.id);
}

/** Má postava v inventáři štít? */
export function ownsShield(p: PlayState): boolean {
  return owned(p).some((n) => n === 'stit' || n.startsWith('stit '));
}

/** Zbroj, kterou má postava právě na sobě: jen z inventáře; bez ní nic. */
export function wornArmorId(c: Character, p: PlayState): string {
  if (p.armorOff) return '';
  const own = ownedArmors(p);
  if (p.armorId && own.includes(p.armorId)) return p.armorId;
  return c.armor && own.includes(c.armor) ? c.armor : '';
}

/** Štít v ruce: postava ho musí mít v inventáři a nesmí být odložený. */
export function wornShield(c: Character, p: PlayState): boolean {
  return !p.shieldOff && ownsShield(p) && (c.shield || p.shieldOff === false);
}

/** Postava tak, jak je právě oblečená (jen věci z inventáře, sundaná zbroj / odložený štít). */
export function wornCharacter(c: Character, p: PlayState): Character {
  return { ...c, armor: wornArmorId(c, p), shield: wornShield(c, p) };
}

/** Názvy výbavy, kterou postava právě nese a ukazuje i postavička (nošená zbroj, štít, zbraně). */
function gearNames(c: Character, p: PlayState): Set<string> {
  const out = new Set<string>();
  const id = wornArmorId(c, p);
  const armor = id ? ARMOR_BY_ID[id] : undefined;
  if (armor) for (const n of owned(p)) if (isArmorName(n, armor.name)) out.add(n);
  if (wornShield(c, p)) out.add('stit');
  for (const w of c.weapons) if (WEAPON_BY_ID[w]) out.add(nm(WEAPON_BY_ID[w].name));
  return out;
}

/** Rozdělí inventář: nahoře výbava na postavě, pod tím ostatní věci (pořadí ve skupinách zůstává). */
export function splitInventory(c: Character, p: PlayState): { gear: InventoryItem[]; rest: InventoryItem[] } {
  const names = gearNames(c, p);
  const gear: InventoryItem[] = [];
  const rest: InventoryItem[] = [];
  for (const it of p.items) (names.has(nm(it.name)) ? gear : rest).push(it);
  return { gear, rest };
}

export function itemWeight(it: InventoryItem): number {
  return it.weight ?? (it.ruleId ? RULE_BY_ID.get(it.ruleId)?.kg : undefined) ?? guessWeight(it.name) ?? 0;
}

export interface Load {
  /** nesená hmotnost v kg (věci + mince) */
  carried: number;
  /** nosnost: Síla × 7,5 kg */
  capacity: number;
  /** volitelné pravidlo zatížení: hranice v kg */
  encumbered: number;
  heavy: number;
  coins: number;
}

/** Nosnost podle pravidel: Síla × 7,5 kg; zatížení (volitelné) nad Síla × 2,5 kg a × 5 kg. */
export function load(c: Character, p: PlayState): Load {
  const str = finalAbilities(c).sil;
  const coins = COINS.reduce((s, k) => s + (p.coins[k] || 0), 0) * COIN_KG;
  const items = p.items.reduce((s, it) => s + itemWeight(it) * it.qty, 0);
  return { carried: Math.round((items + coins) * 100) / 100, capacity: str * 7.5, encumbered: str * 2.5, heavy: str * 5, coins };
}
