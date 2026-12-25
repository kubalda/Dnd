/**
 * Výpočty postavy – čisté funkce (testované v tests/character.test.ts).
 */
import {
  ABILITIES, ARMOR_BY_ID, BACKGROUND_BY_ID, CLASS_BY_ID, DRAGON_ANCESTRIES, RACE_BY_ID, SKILLS, WEAPON_BY_ID,
  type Abilities, type Ability, type ArmorType, type BackgroundId, type ClassDef, type ClassId, type FightingStyle, type RaceId, type SkillId, type Weapon,
} from './data';
import { fmtMod } from '../text';

/* ------------------------------------------------------------------ */
/* Model postavy                                                       */
/* ------------------------------------------------------------------ */

export type AbilityMethod = 'standard' | 'pointbuy' | 'roll';

export interface RolledSet {
  dice: number[]; // 4 kostky
  total: number; // součet tří nejvyšších
}

export interface Character {
  id: string;
  createdAt: number;
  updatedAt: number;
  name: string;
  player: string;
  alignment: string;
  level: number;
  xp: string;
  /** přidělené zkušenosti v místní verzi (na webu je drží server) */
  xpLog?: import('./xp').XpAward[];

  race: RaceId;
  halfElfAbilities: Ability[];
  halfElfSkills: SkillId[];
  dragonAncestry: string;

  background: BackgroundId;
  customBgSkills: SkillId[];

  classId: ClassId;
  classSkills: SkillId[];
  /** náhradní dovednosti za překryvy */
  extraSkills: SkillId[];
  expertise: (SkillId | 'naradi')[];
  fightingStyle: FightingStyle | '';
  /** id hesla podtřídy (jen se soukromým rozšířením) */
  subclass?: string;

  abilityMethod: AbilityMethod;
  /** standardní sada: vlastnost → index do [15,14,13,12,10,8] */
  stdAssign: Record<Ability, number>;
  /** nákup bodů: přímo hodnoty 8–15 */
  pointBuy: Abilities;
  rolls: RolledSet[];
  /** házení: vlastnost → index hodu */
  rollAssign: Record<Ability, number>;

  armor: string;
  shield: boolean;
  weapons: string[];
  gear: string;
  money: string;
  spells: { name: string; level: number }[];
  languages: string;
  /** vybrané jazyky navíc (počet určují rasa a zázemí) */
  langChoices?: string[];
  /** hozené kostky životů při postupu: úroveň → hodnota na kostce (jinak se bere průměr) */
  hpRolls?: Record<number, number>;
  /** body zvýšení vlastností (2 za každé zvýšení dle úrovně) */
  asi?: Partial<Abilities>;
  /** stav během hry (životy, pozice, inventář, mince) */
  play?: import('./play').PlayState;

  trait: string;
  ideal: string;
  bond: string;
  flaw: string;
  appearance: string;
  backstory: string;
  notes: string;
}

export const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8];
export const POINT_COST: Record<number, number> = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };
export const POINT_BUDGET = 27;

export function defaultAssign(order: Ability[] = ABILITIES): Record<Ability, number> {
  const out = {} as Record<Ability, number>;
  order.forEach((a, i) => (out[a] = i));
  return out;
}

/** Žádná hodnota zatím nepřiřazena (−1 u všech vlastností). */
export function emptyAssign(): Record<Ability, number> {
  return Object.fromEntries(ABILITIES.map((a) => [a, -1])) as Record<Ability, number>;
}

export function newCharacter(id: string): Character {
  const now = Date.now();
  const cls = CLASS_BY_ID.bojovnik;
  return {
    id, createdAt: now, updatedAt: now,
    name: '', player: '', alignment: 'neutrální', level: 1, xp: '',
    race: 'clovek', halfElfAbilities: [], halfElfSkills: [], dragonAncestry: 'cerveny',
    background: 'vojak', customBgSkills: [],
    classId: 'bojovnik', classSkills: [], extraSkills: [], expertise: [], fightingStyle: 'obrana',
    abilityMethod: 'standard', stdAssign: emptyAssign(),
    pointBuy: { sil: 8, obr: 8, odl: 8, int: 8, mdr: 8, cha: 8 }, rolls: [], rollAssign: defaultAssign(),
    armor: cls.defaults.armor, shield: cls.defaults.shield, weapons: [...cls.defaults.weapons], gear: cls.defaults.gear, money: '',
    spells: [], languages: '',
    trait: '', ideal: '', bond: '', flaw: '', appearance: '', backstory: '', notes: '',
  };
}

/* ------------------------------------------------------------------ */
/* Základní výpočty                                                    */
/* ------------------------------------------------------------------ */

/** Oprava vlastnosti = floor((hodnota − 10) / 2). */
export function abilityMod(score: number): number {
  return Math.floor((score - 10) / 2);
}

/** Zdatnostní bonus podle úrovně: 1–4 → +2, 5–8 → +3, 9–12 → +4, 13–16 → +5, 17–20 → +6. */
export function proficiencyBonus(level: number): number {
  const l = clampLevel(level);
  return 2 + Math.floor((l - 1) / 4);
}

export function clampLevel(level: number): number {
  return Math.min(20, Math.max(1, Math.round(level || 1)));
}

export function pointBuyCost(scores: Abilities): number {
  return ABILITIES.reduce((sum, a) => sum + (POINT_COST[scores[a]] ?? 99), 0);
}

/** Hod 4k6, nejnižší kostka se škrtá. */
export function roll4d6(rand: () => number = Math.random): RolledSet {
  const dice = Array.from({ length: 4 }, () => 1 + Math.floor(rand() * 6));
  const sorted = [...dice].sort((a, b) => a - b);
  return { dice, total: sorted[1] + sorted[2] + sorted[3] };
}

/** Základní hodnoty (před rasovými bonusy) podle zvolené metody. */
export function baseAbilities(c: Character): Abilities {
  const out = {} as Abilities;
  for (const a of ABILITIES) {
    if (c.abilityMethod === 'standard') out[a] = STANDARD_ARRAY[c.stdAssign[a]] ?? 10;
    else if (c.abilityMethod === 'pointbuy') out[a] = c.pointBuy[a];
    else out[a] = c.rolls[c.rollAssign[a]]?.total ?? 10;
  }
  return out;
}

export function racialBonuses(c: Pick<Character, 'race' | 'halfElfAbilities'>): Abilities {
  const race = RACE_BY_ID[c.race];
  const out = { sil: 0, obr: 0, odl: 0, int: 0, mdr: 0, cha: 0 } as Abilities;
  for (const a of ABILITIES) out[a] = race.bonuses[a] ?? 0;
  if (race.choice) for (const a of c.halfElfAbilities.slice(0, race.choice.abilities)) if (a !== 'cha') out[a] += 1;
  if (race.flexAsi) c.halfElfAbilities.slice(0, 2).forEach((a, i) => (out[a] += i === 0 ? 2 : 1));
  return out;
}

export function finalAbilities(c: Character): Abilities {
  const base = baseAbilities(c);
  const bon = racialBonuses(c);
  const out = {} as Abilities;
  const asi = c.asi ?? {};
  const cap = capstoneBonus(c);
  for (const a of ABILITIES) out[a] = base[a] + bon[a] + (asi[a] ?? 0) + (cap[a] ?? 0);
  return out;
}

/** Vrcholná schopnost barbara (20. úr., Prvotní šampion): SIL a ODL +4, maximum 24. */
export function capstoneBonus(c: Pick<Character, 'classId' | 'level'>): Partial<Abilities> {
  return c.classId === 'barbar' && c.level >= 20 ? { sil: 4, odl: 4 } : {};
}

/** Kostka úderu beze zbraně / mnišské zbraně podle úrovně mnicha (Bojová umění). */
export function martialArtsDie(level: number): string {
  return level >= 17 ? '1k10' : level >= 11 ? '1k8' : level >= 5 ? '1k6' : '1k4';
}

/** Zrychlení bez zbroje: mnich od 2. úr. (+3 m … +9 m), barbar od 5. úr. +3 m (ne v těžké zbroji). */
export function speedBonus(c: Pick<Character, 'classId' | 'level' | 'armor' | 'shield'>): number {
  const armor = c.armor ? ARMOR_BY_ID[c.armor] : undefined;
  if (c.classId === 'mnich' && !armor && !c.shield) {
    const L = c.level;
    return L >= 18 ? 9 : L >= 14 ? 7.5 : L >= 10 ? 6 : L >= 6 ? 4.5 : L >= 2 ? 3 : 0;
  }
  if (c.classId === 'barbar' && c.level >= 5 && armor?.type !== 'heavy') return 3;
  return 0;
}

/* ------------------------------------------------------------------ */
/* Schopnosti závislé na úrovni                                        */
/* ------------------------------------------------------------------ */

/** Úrovně se zvýšením vlastností (bojovník má navíc 6. a 14., tulák 10.). */
export function asiLevels(classId: ClassId): number[] {
  const base = [4, 8, 12, 16, 19];
  if (classId === 'bojovnik') return [4, 6, 8, 12, 14, 16, 19];
  if (classId === 'tulak') return [4, 8, 10, 12, 16, 19];
  return base;
}

/** Počet bodů zvýšení vlastností (2 za každé zvýšení) na dané úrovni. */
export function asiPoints(c: Pick<Character, 'classId' | 'level'>): number {
  return asiLevels(c.classId).filter((l) => l <= c.level).length * 2;
}

export function asiSpent(c: Character): number {
  return ABILITIES.reduce((n, a) => n + (c.asi?.[a] ?? 0), 0);
}

/** Bojové styly, ze kterých povolání na dané úrovni vybírá (prázdné = žádný styl). */
export function fightingStyleOptions(c: Pick<Character, 'classId' | 'level'>): FightingStyle[] {
  if (c.classId === 'bojovnik') return ['lukostrelba', 'obrana', 'souboj', 'obourucni', 'ochrana', 'dve-zbrane'];
  if (c.classId === 'paladin' && c.level >= 2) return ['obrana', 'souboj', 'obourucni', 'ochrana'];
  if (c.classId === 'hranicar' && c.level >= 2) return ['lukostrelba', 'obrana', 'souboj', 'dve-zbrane'];
  return [];
}

export function activeFightingStyle(c: Character): FightingStyle | '' {
  return c.fightingStyle && fightingStyleOptions(c).includes(c.fightingStyle) ? c.fightingStyle : '';
}

/** Počet odborností: tulák 2 (od 6. úrovně 4), bard od 3. úrovně 2 (od 10. úrovně 4). */
export function expertiseCount(c: Pick<Character, 'classId' | 'level'>): number {
  if (c.classId === 'tulak') return c.level >= 6 ? 4 : 2;
  if (c.classId === 'bard') return c.level >= 10 ? 4 : c.level >= 3 ? 2 : 0;
  return 0;
}

/** Počet volitelných jazyků z rasy a zázemí. */
export function languageChoiceCount(c: Pick<Character, 'race' | 'background'>): number {
  const race = RACE_BY_ID[c.race].languages.filter((l) => l.includes('další jazyk')).length;
  return race + BACKGROUND_BY_ID[c.background].langs;
}

/** Pevné jazyky z rasy. */
export function fixedLanguages(c: Pick<Character, 'race'>): string[] {
  return RACE_BY_ID[c.race].languages.filter((l) => !l.includes('další jazyk'));
}

export function mods(ab: Abilities): Abilities {
  const out = {} as Abilities;
  for (const a of ABILITIES) out[a] = abilityMod(ab[a]);
  return out;
}

/* ------------------------------------------------------------------ */
/* Životy                                                              */
/* ------------------------------------------------------------------ */

export interface HpInput {
  hitDie: number;
  level: number;
  conMod: number;
  /** extra životy za úroveň (trpaslík, dračí čaroděj) */
  perLevelBonus?: number;
  /** hozené hodnoty na kostce pro úrovně 2+ (úroveň → hodnota) */
  rolls?: Record<number, number>;
}

/** 1. úroveň: maximum kostky + ODL; každá další: průměr (zaokr. nahoru) + ODL; minimálně 1 za úroveň. */
export function maxHitPoints({ hitDie, level, conMod, perLevelBonus = 0, rolls }: HpInput): number {
  const l = clampLevel(level);
  const avg = hitDie / 2 + 1;
  let hp = Math.max(1, hitDie + conMod);
  for (let i = 2; i <= l; i++) hp += Math.max(1, (rolls?.[i] ?? avg) + conMod);
  return hp + perLevelBonus * l;
}

export function hpPerLevelBonus(race: RaceId, classId: ClassId, subclass?: string): number {
  return (RACE_BY_ID[race].hpPerLevel ?? 0) + (isDraconic({ classId, subclass }) ? 1 : 0);
}

/**
 * Má postava danou podtřídu? Bez zvolené podtřídy (veřejná verze jen se SRD)
 * platí výchozí podtřída ze SRD (dračí pokrevní linie, doména života, …).
 */
export function hasSubclass(c: { subclass?: string }, id: string): boolean {
  return !c.subclass || c.subclass === id;
}

/** Dračí pokrevní linie čaroděje: +1 život za úroveň, bez zbroje OČ 13 + OBR. */
export function isDraconic(c: { classId: ClassId; subclass?: string }): boolean {
  return c.classId === 'carodej' && hasSubclass(c, 'carodej-draci');
}

/** Domény, které klerikovi dávají zdatnost v těžké zbroji. */
const HEAVY_DOMAINS = ['klerik-zivot', 'klerik-boure', 'klerik-valka', 'klerik-priroda', 'klerik-kovarna', 'klerik-rad', 'klerik-soumrak'];

/** Druhy zbroje, ve kterých je postava zdatná díky povolání (u klerika podle domény). */
export function classArmor(c: { classId: ClassId; subclass?: string }): ArmorType[] {
  const cls = CLASS_BY_ID[c.classId];
  if (c.classId === 'klerik' && c.subclass && !HEAVY_DOMAINS.includes(c.subclass)) return cls.armor.filter((t) => t !== 'heavy');
  return cls.armor;
}

/* ------------------------------------------------------------------ */
/* Obranné číslo                                                       */
/* ------------------------------------------------------------------ */

export interface AcInput {
  armorId: string;
  shield: boolean;
  classId: ClassId;
  dexMod: number;
  conMod: number;
  wisMod: number;
  fightingStyle?: FightingStyle | '';
  /** dračí odolnost čaroděje (13 + OBR) */
  draconic?: boolean;
}

export function armorClass(i: AcInput): { ac: number; formula: string } {
  const shield = i.shield ? 2 : 0;
  const armor = i.armorId ? ARMOR_BY_ID[i.armorId] : undefined;
  if (armor) {
    const dex = armor.type === 'light' ? i.dexMod : armor.type === 'medium' ? Math.min(2, i.dexMod) : 0;
    const style = i.fightingStyle === 'obrana' ? 1 : 0;
    const parts = [`${armor.name} ${armor.base}`];
    if (armor.type !== 'heavy') parts.push(`OBR ${fmtMod(dex)}${armor.type === 'medium' ? ' (max 2)' : ''}`);
    if (shield) parts.push('štít +2');
    if (style) parts.push('Obrana +1');
    return { ac: armor.base + dex + shield + style, formula: parts.join(', ') };
  }
  // bez zbroje
  const options: { ac: number; formula: string }[] = [{ ac: 10 + i.dexMod + shield, formula: `10 + OBR${shield ? ' + štít' : ''}` }];
  if (i.classId === 'barbar') options.push({ ac: 10 + i.dexMod + i.conMod + shield, formula: `10 + OBR + ODL${shield ? ' + štít' : ''} (obrana bez zbroje)` });
  if (i.classId === 'mnich' && !i.shield) options.push({ ac: 10 + i.dexMod + i.wisMod, formula: '10 + OBR + MDR (obrana bez zbroje)' });
  if (i.draconic ?? i.classId === 'carodej') options.push({ ac: 13 + i.dexMod + shield, formula: `13 + OBR${shield ? ' + štít' : ''} (dračí odolnost)` });
  return options.reduce((best, o) => (o.ac > best.ac ? o : best));
}

/* ------------------------------------------------------------------ */
/* Útoky                                                               */
/* ------------------------------------------------------------------ */

export function isWeaponProficient(cls: ClassDef, race: RaceId, w: Weapon): boolean {
  return cls.weapons.includes(w.cat) || cls.weapons.includes(w.id) || RACE_BY_ID[race].weapons.includes(w.id);
}

/** Mnišská zbraň: krátký meč nebo jednoduchá zbraň na blízko bez vlastnosti těžká/obouruční. */
export function isMonkWeapon(w: Weapon): boolean {
  return w.id === 'kratky-mec' || (w.cat === 'simple' && !w.ranged && !w.heavy && !w.twoHanded);
}

export interface AttackInput {
  weapon: Weapon;
  strMod: number;
  dexMod: number;
  prof: number;
  proficient: boolean;
  classId?: ClassId;
  fightingStyle?: FightingStyle | '';
  /** úroveň (kostka Bojových umění mnicha) */
  level?: number;
}

export interface Attack {
  name: string;
  toHit: number;
  damage: string;
  ability: Ability;
  note?: string;
}

export function weaponAttack(i: AttackInput): Attack {
  const w = i.weapon;
  let ability: Ability = 'sil';
  if (w.ranged) ability = 'obr';
  else if (w.finesse || (i.classId === 'mnich' && isMonkWeapon(w))) ability = i.dexMod > i.strMod ? 'obr' : 'sil';
  const mod = ability === 'obr' ? i.dexMod : i.strMod;
  let toHit = mod + (i.proficient ? i.prof : 0);
  if (i.fightingStyle === 'lukostrelba' && w.ranged) toHit += 2;
  let dmgBonus = mod;
  if (i.fightingStyle === 'souboj' && !w.ranged && !w.twoHanded) dmgBonus += 2;
  let die = w.damage;
  if (i.classId === 'mnich' && isMonkWeapon(w) && dieAvg(die) < dieAvg(martialArtsDie(i.level ?? 1))) die = martialArtsDie(i.level ?? 1);
  const notes: string[] = [];
  if (w.versatile) notes.push(`obouručně ${w.versatile}`);
  if (!i.proficient) notes.push('bez zdatnosti');
  return { name: w.name, toHit, damage: `${die}${dmgBonus ? fmtMod(dmgBonus) : ''} ${w.type}`, ability, note: notes.join(', ') || undefined };
}

function dieAvg(d: string): number {
  const m = /^(\d+)k(\d+)$/.exec(d);
  return m ? (+m[1] * (+m[2] + 1)) / 2 : 0;
}

/* ------------------------------------------------------------------ */
/* Kouzla                                                              */
/* ------------------------------------------------------------------ */

export const FULL_CASTER_SLOTS: number[][] = [
  [2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2],
  [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1, 1], [4, 3, 3, 3, 3, 1, 1, 1, 1], [4, 3, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 2, 1, 1],
];

/** Paktová magie: [počet pozic, stupeň]. */
export function pactSlots(level: number): { count: number; slotLevel: number } {
  const l = clampLevel(level);
  const count = l === 1 ? 1 : l <= 10 ? 2 : l <= 16 ? 3 : 4;
  const slotLevel = Math.min(5, Math.ceil(l / 2));
  return { count, slotLevel };
}

/**
 * Kouzelné pozice jako pole [1. stupeň, 2. stupeň, …].
 * Plní sesilatelé dle tabulky, poloviční od 2. úrovně jako plní s poloviční úrovní (zaokr. nahoru),
 * černokněžník: všechny pozice nejvyššího dostupného stupně.
 */
export function spellSlots(type: 'full' | 'half' | 'pact' | 'artificer' | undefined, level: number): number[] {
  const l = clampLevel(level);
  if (type === 'full') return [...FULL_CASTER_SLOTS[l - 1]];
  if (type === 'artificer') return [...FULL_CASTER_SLOTS[Math.ceil(l / 2) - 1]];
  if (type === 'half') {
    if (l < 2) return [];
    return [...FULL_CASTER_SLOTS[Math.ceil(l / 2) - 1]];
  }
  if (type === 'pact') {
    const { count, slotLevel } = pactSlots(l);
    const out = Array(slotLevel).fill(0);
    out[slotLevel - 1] = count;
    return out;
  }
  return [];
}

export function spellSaveDC(prof: number, mod: number): number {
  return 8 + prof + mod;
}
export function spellAttackBonus(prof: number, mod: number): number {
  return prof + mod;
}

/* ------------------------------------------------------------------ */
/* Dovednosti                                                          */
/* ------------------------------------------------------------------ */

export type SkillSource = 'rasa' | 'zazemi' | 'povolani' | 'volba';

/** Dovednosti z rasy a zázemí (bez povolání). */
export function fixedSkills(c: Character): Map<SkillId, SkillSource> {
  const m = new Map<SkillId, SkillSource>();
  const race = RACE_BY_ID[c.race];
  for (const s of race.skills) m.set(s, 'rasa');
  if (race.choice) for (const s of c.halfElfSkills.slice(0, race.choice.skills)) if (!m.has(s)) m.set(s, 'rasa');
  const bg = c.background === 'vlastni' ? c.customBgSkills.slice(0, 2) : BACKGROUND_BY_ID[c.background].skills;
  for (const s of bg) if (!m.has(s)) m.set(s, 'zazemi');
  return m;
}

/** Počet dovedností z rasy+zázemí, které se navzájem kryjí → náhradní volby. */
export function overlapCount(c: Character): number {
  const race = RACE_BY_ID[c.race];
  const raceSet = new Set<SkillId>([...race.skills, ...(race.choice ? c.halfElfSkills.slice(0, race.choice.skills) : [])]);
  const bg = c.background === 'vlastni' ? c.customBgSkills.slice(0, 2) : BACKGROUND_BY_ID[c.background].skills;
  return bg.filter((s) => raceSet.has(s)).length;
}

/**
 * Kolik náhradních dovedností (z libovolného seznamu) smí postava vybrat:
 * za každou překrývající se dovednost jednu, plus pokud v seznamu povolání
 * nezbývá dost volných dovedností.
 */
export function extraSkillCount(c: Character): number {
  const cls = CLASS_BY_ID[c.classId];
  const fixed = fixedSkills(c);
  const list = cls.skillList ?? SKILLS.map((s) => s.id);
  const available = list.filter((s) => !fixed.has(s)).length;
  return overlapCount(c) + Math.max(0, cls.skillCount - available);
}

export function allSkillProficiencies(c: Character): Map<SkillId, SkillSource> {
  const m = fixedSkills(c);
  const cls = CLASS_BY_ID[c.classId];
  const list = cls.skillList ?? SKILLS.map((s) => s.id);
  for (const s of c.classSkills.filter((x) => list.includes(x) && !m.has(x)).slice(0, cls.skillCount)) m.set(s, 'povolani');
  for (const s of c.extraSkills.filter((x) => !m.has(x)).slice(0, extraSkillCount(c))) m.set(s, 'volba');
  return m;
}

/* ------------------------------------------------------------------ */
/* Souhrn                                                              */
/* ------------------------------------------------------------------ */

export interface Derived {
  level: number;
  abilities: Abilities;
  mods: Abilities;
  prof: number;
  hp: number;
  hitDice: string;
  ac: number;
  acFormula: string;
  initiative: number;
  speed: number;
  speedNote?: string;
  saves: Record<Ability, { proficient: boolean; total: number }>;
  skills: { id: SkillId; name: string; ability: Ability; proficient: boolean; expertise: boolean; source?: SkillSource; total: number }[];
  passivePerception: number;
  attacks: Attack[];
  mainAttack?: Attack;
  spell?: {
    ability: Ability;
    dc: number;
    attack: number;
    slots: number[];
    note?: string;
  };
  breath?: { damage: string; dc: number; save: Ability; area: string; dice: string };
}

export function derive(c: Character): Derived {
  const level = clampLevel(c.level);
  const cls = CLASS_BY_ID[c.classId];
  const race = RACE_BY_ID[c.race];
  const abilities = finalAbilities(c);
  const m = mods(abilities);
  const prof = proficiencyBonus(level);

  const hp = maxHitPoints({ hitDie: cls.hitDie, level, conMod: m.odl, perLevelBonus: hpPerLevelBonus(c.race, c.classId, c.subclass), rolls: c.hpRolls });
  const { ac, formula } = armorClass({
    armorId: c.armor, shield: c.shield, classId: c.classId, dexMod: m.obr, conMod: m.odl, wisMod: m.mdr,
    fightingStyle: activeFightingStyle(c), draconic: isDraconic(c),
  });

  let speed = race.speed;
  let speedNote: string | undefined;
  const armor = c.armor ? ARMOR_BY_ID[c.armor] : undefined;
  const fast = speedBonus(c);
  if (fast) {
    speed += fast;
    speedNote = c.classId === 'mnich' ? `+${String(fast).replace('.', ',')} m pohyb bez zbroje` : '+3 m rychlý pohyb';
  }
  if (armor?.strReq && abilities.sil < armor.strReq && !race.ignoresHeavyArmorSpeed) {
    speed -= 3;
    speedNote = `−3 m (${armor.name} vyžaduje SIL ${armor.strReq})`;
  }

  const saves = {} as Derived['saves'];
  for (const a of ABILITIES) {
    const p = cls.saves.includes(a);
    saves[a] = { proficient: p, total: m[a] + (p ? prof : 0) };
  }

  const profs = allSkillProficiencies(c);
  const exp = new Set(c.expertise.slice(0, expertiseCount(c)));
  const skills = SKILLS.map((s) => {
    const p = profs.has(s.id);
    const e = p && exp.has(s.id);
    return { id: s.id, name: s.name, ability: s.ability, proficient: p, expertise: e, source: profs.get(s.id), total: m[s.ability] + (p ? prof : 0) + (e ? prof : 0) };
  });
  const perception = skills.find((s) => s.id === 'vnimani')!;

  const attacks = c.weapons
    .map((id) => WEAPON_BY_ID[id])
    .filter(Boolean)
    .map((w) =>
      weaponAttack({
        weapon: w, strMod: m.sil, dexMod: m.obr, prof, proficient: isWeaponProficient(cls, c.race, w),
        classId: c.classId, fightingStyle: activeFightingStyle(c), level,
      }),
    );
  if (c.classId === 'mnich') {
    const ab: Ability = m.obr > m.sil ? 'obr' : 'sil';
    const mod = m[ab];
    attacks.push({ name: 'Úder beze zbraně', toHit: mod + prof, damage: `${martialArtsDie(level)}${mod ? fmtMod(mod) : ''} drtivé`, ability: ab });
  }
  // útočné triky, pokud je postava zná
  const knows = (n: string) => c.spells.some((s) => s.name.trim().toLowerCase() === n.toLowerCase());
  const castAb = cls.spellcasting?.ability ?? race.castAbility ?? 'cha';
  const cantripDice = level >= 17 ? 4 : level >= 11 ? 3 : level >= 5 ? 2 : 1;
  if (knows('Tajemný výboj')) {
    attacks.push({ name: 'Tajemný výboj', toHit: m[castAb] + prof, damage: `${cantripDice}× 1k10 silové`, ability: castAb, note: 'trik, 36 m' });
  }
  if (knows('Ohnivý šíp')) {
    attacks.push({ name: 'Ohnivý šíp', toHit: m[castAb] + prof, damage: `${cantripDice}k10 ohnivé`, ability: castAb, note: 'trik, 36 m' });
  }
  const mainAttack = attacks.length ? attacks.reduce((best, a) => (a.toHit > best.toHit ? a : best), attacks[0]) : undefined;

  let spell: Derived['spell'];
  if (cls.spellcasting) {
    const sc = cls.spellcasting;
    const slots = spellSlots(sc.type, level);
    if (sc.type !== 'half' || level >= 2) {
      const mod = m[sc.ability];
      spell = { ability: sc.ability, dc: spellSaveDC(prof, mod), attack: spellAttackBonus(prof, mod), slots, note: sc.type === 'pact' ? 'paktová magie – obnova po krátkém odpočinku' : undefined };
    }
  }

  let breath: Derived['breath'];
  if (c.race === 'drakorozeny') {
    const anc = DRAGON_ANCESTRIES.find((d) => d.id === c.dragonAncestry) ?? DRAGON_ANCESTRIES[0];
    const dice = level >= 16 ? '5k6' : level >= 11 ? '4k6' : level >= 6 ? '3k6' : '2k6';
    breath = { damage: anc.damage, dc: 8 + m.odl + prof, save: anc.save, area: anc.area, dice };
  }

  return {
    level, abilities, mods: m, prof, hp, hitDice: `${level}k${cls.hitDie}`, ac, acFormula: formula, initiative: m.obr,
    speed, speedNote, saves, skills,
    passivePerception: 10 + perception.total,
    attacks, mainAttack, spell, breath,
  };
}

export function fmtSpeed(m: number): string {
  return `${String(m).replace('.', ',')} m`;
}

/* ------------------------------------------------------------------ */
/* Počty triků a kouzel podle povolání a úrovně                        */
/* ------------------------------------------------------------------ */

const CANTRIPS_BY_TIER: Partial<Record<ClassId, [number, number, number]>> = {
  // úrovně 1–3, 4–9, 10+
  bard: [2, 3, 4], klerik: [3, 4, 5], druid: [2, 3, 4], carodej: [4, 5, 6], cernokneznik: [2, 3, 4], kouzelnik: [3, 4, 5],
};
const KNOWN_SPELLS: Partial<Record<ClassId, number[]>> = {
  bard: [4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 15, 16, 18, 19, 19, 20, 22, 22, 22],
  carodej: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 12, 13, 13, 14, 14, 15, 15, 15, 15],
  cernokneznik: [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15],
  hranicar: [0, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11],
};

export interface SpellLimits {
  cantrips: number;
  spells: number;
  /** nejvyšší stupeň kouzla, na který má postava pozice */
  maxLevel: number;
  /** true = připravená kouzla (počet závisí na vlastnosti), false = známá kouzla */
  prepared: boolean;
}

export function spellLimits(c: Character): SpellLimits | undefined {
  const cls = CLASS_BY_ID[c.classId];
  const sc = cls.spellcasting;
  if (!sc) return undefined;
  const level = clampLevel(c.level);
  const mod = mods(finalAbilities(c))[sc.ability];
  const tier = level >= 10 ? 2 : level >= 4 ? 1 : 0;
  let cantrips = CANTRIPS_BY_TIER[c.classId]?.[tier] ?? 0;
  if (c.classId === 'divutepec') cantrips = level >= 14 ? 4 : level >= 10 ? 3 : 2;
  const slots = spellSlots(sc.type, level);
  const maxLevel = slots.reduce((m, n, i) => (n > 0 ? i + 1 : m), 0);
  const known = KNOWN_SPELLS[c.classId];
  let spells: number;
  if (known) spells = known[level - 1];
  else if (sc.type === 'half' || sc.type === 'artificer') spells = maxLevel ? Math.max(1, mod + Math.floor(level / 2)) : 0;
  else spells = Math.max(1, mod + level);
  return { cantrips, spells, maxLevel, prepared: !known };
}

/** Výbava postavy podle pravidel: zbroj, štít, zbraně, balíček povolání (ne při hodu na zlaťáky) a výbava zázemí. */
export function equipmentList(c: Character): string[] {
  const cls = CLASS_BY_ID[c.classId];
  const armor = c.armor ? ARMOR_BY_ID[c.armor] : undefined;
  return [
    armor ? `${armor.name.toLowerCase()} zbroj` : '',
    c.shield ? 'štít' : '',
    ...c.weapons.map((w) => WEAPON_BY_ID[w]?.name.toLowerCase() ?? ''),
    c.money ? '' : cls.pack,
    BACKGROUND_BY_ID[c.background].equipment,
  ].filter(Boolean);
}

/* ------------------------------------------------------------------ */
/* Texty schopností 1. úrovně přepočtené na aktuální úroveň            */
/* ------------------------------------------------------------------ */

/** Schopnosti výchozí podtřídy ze SRD, které se nezobrazí, když má postava jinou podtřídu. */
const SRD_SUBCLASS_FEATURES: { prefix: string; id: string }[] = [
  { prefix: 'Dračí pokrevní linie', id: 'carodej-draci' },
  { prefix: 'Mimosvětský patron', id: 'cernokneznik-bes' },
  { prefix: 'Božská doména', id: 'klerik-zivot' },
];

export function srdSubclassFeatureHidden(c: Pick<Character, 'subclass'>, name: string): boolean {
  const f = SRD_SUBCLASS_FEATURES.find((x) => name.startsWith(x.prefix));
  return !!f && !hasSubclass(c, f.id);
}

export function scaledFeatureText(c: Character, name: string, text: string): string {
  const L = clampLevel(c.level);
  const m = mods(finalAbilities(c));
  const cls = CLASS_BY_ID[c.classId];
  if (name === 'Zuřivost') {
    const uses = L >= 20 ? 'neomezeně' : `${L >= 17 ? 6 : L >= 12 ? 5 : L >= 6 ? 4 : L >= 3 ? 3 : 2}× za dlouhý odpočinek`;
    const dmg = L >= 16 ? 4 : L >= 9 ? 3 : 2;
    return `${uses}, bonusová akce: výhoda na SIL, +${dmg} ke zranění na blízko, odolnost vůči sečnému, bodnému a drtivému.`;
  }
  if (name === 'Sesílání kouzel' || name === 'Paktová magie') {
    const lim = spellLimits(c);
    const sc = cls.spellcasting;
    if (!lim || !sc) return text;
    const ab = ABILITY_INFO_SHORT[sc.ability];
    const parts = [lim.cantrips ? `${lim.cantrips} triky` : '', `${lim.spells} ${lim.prepared ? 'připravených' : 'známých'} kouzel`, lim.maxLevel ? `nejvýš ${lim.maxLevel}. stupně` : 'zatím bez pozic'].filter(Boolean);
    if (c.classId === 'kouzelnik') parts.push('kniha kouzel');
    if (name === 'Paktová magie') parts.push('pozice se obnoví po krátkém odpočinku');
    return `${parts.join(', ')} (${ab}).`;
  }
  if (name === 'Bardská inspirace') {
    const die = L >= 15 ? 'k12' : L >= 10 ? 'k10' : L >= 5 ? 'k8' : 'k6';
    return `Bonusovou akcí dáš spojenci ${die} k jednomu hodu. Použití = oprava CHA (${Math.max(1, m.cha)}×) za ${L >= 5 ? 'krátký nebo dlouhý' : 'dlouhý'} odpočinek.`;
  }
  if (name === 'Bojová umění') return `S mnišskými zbraněmi OBR místo SIL, beze zbraně ${martialArtsDie(L).replace('1', '')}, bonusový úder beze zbraně.`;
  if (name === 'Zákeřný útok') return text.replace('X', String(Math.ceil(L / 2)));
  if (name === 'Vkládání rukou') return `Zásoba léčení ${5 * L} životů (5 × úroveň).`;
  if (name === 'Druhý dech') return `Bonusová akce, 1× za krátký odpočinek: obnovíš si 1k10 + ${L} životů.`;
  if (name === 'Božský smysl') return `Akcí vycítíš do 18 m nebeské bytosti, ďábly a nemrtvé (${1 + Math.max(0, m.cha)}× za dlouhý odpočinek).`;
  return text;
}

const ABILITY_INFO_SHORT: Record<Ability, string> = { sil: 'SIL', obr: 'OBR', odl: 'ODL', int: 'INT', mdr: 'MDR', cha: 'CHA' };
