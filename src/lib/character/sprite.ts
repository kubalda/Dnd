import { normalize } from '../text';
import { ARMOR_BY_ID, CLASS_BY_ID, RACE_BY_ID, WEAPON_BY_ID } from './data';
import type { Character } from './calc';

/**
 * Pixelová postavička podle deníku: rasa (kůže, výška, uši, rohy…), povolání
 * (pokrývka hlavy, oděv, plášť), nošená zbroj a štít, první zbraň a popis vzhledu
 * (vlasy, oči, vousy, pleš, jizva). Kreslí se po částech (hlava, trup, paže…);
 * každá část dostane stínování ze tří odstínů se světlem zleva shora, pak černý
 * obrys a bílý okraj samolepky.
 */
export const SPRITE_W = 40;
export const SPRITE_H = 50;
const FOOT = 47;
const CX = 20;

export const OUTLINE = '#0f0a09';
export const STICKER = '#ffffff';

type Px = string | null;

export interface SpriteResult {
  grid: Px[][];
  /** co z deníku se na postavičce projevilo */
  traits: string[];
}

/* --------------------------------------------------------------- */
/* Barvy                                                            */
/* --------------------------------------------------------------- */

export function shade(hex: string, f: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f)));
  const r = ch((n >> 16) & 255), g = ch((n >> 8) & 255), b = ch(n & 255);
  return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
}

const HAIR: [RegExp, string, string][] = [
  [/^(cern|havran|uhlov)/, '#241d22', 'černé'],
  [/^(hned|kastan|tmavohned|orisk)/, '#5b3a22', 'hnědé'],
  [/^(blond|svetl|zlat|plav|slamov|pisk)/, '#d8b45c', 'světlé'],
  [/^(zrz|rysav|rud|cerven|meden|ohniv)/, '#b4512b', 'zrzavé'],
  [/^(stribr)/, '#dfe3ea', 'stříbrné'],
  [/^(bil)/, '#eeeef2', 'bílé'],
  [/^(sediv|sed|popelav)/, '#b9b9c0', 'šedivé'],
  [/^(modr)/, '#3c5cb8', 'modré'],
  [/^(zelen)/, '#3f8a3a', 'zelené'],
  [/^(fial|purpur)/, '#6c3b9c', 'fialové'],
  [/^(ruzov)/, '#d4709a', 'růžové'],
];
const EYES: [RegExp, string][] = [
  [/^(modr|blankyt)/, '#3b78d8'],
  [/^(zelen|smaragd)/, '#3d9a4a'],
  [/^(hned|oriskov|kastan)/, '#6b3f1f'],
  [/^(sed|stribr|bil)/, '#9aa4b0'],
  [/^(zlat|jantar|zlut)/, '#e0b030'],
  [/^(cerven|rud|krvav)/, '#d03030'],
  [/^(fial)/, '#8a4ad0'],
  [/^(cern)/, '#151010'],
];

const DRAGON: Record<string, string> = {
  cerny: '#3b3a44', modry: '#3d6ec2', mosazny: '#c99a46', bronzovy: '#9a6a32', medeny: '#b8683e',
  zlaty: '#d9a93a', zeleny: '#4f8f45', cerveny: '#b63a32', stribrny: '#b8c0cc', bily: '#e2e6ea',
};

const RACE_SKIN: Record<string, string> = {
  clovek: '#e0ac7e', elf: '#f1cba2', 'elf-lesni': '#c98f5f', 'elf-drow': '#5a5068', trpaslik: '#dba27c',
  'trpaslik-horsky': '#d69a72', 'trpaslik-duergar': '#8a8b90', pulcik: '#e8b48a', 'pulcik-statny': '#e2aa80',
  'pulcik-duchomudr': '#ecbd96', gnom: '#efc29c', 'gnom-lesni': '#d9a678', 'gnom-svirfneblin': '#8e8b87',
  pulelf: '#e6b48c', pulork: '#8fa36b', tiefling: '#b5463f', aasimar: '#ecc8a4',
};

interface Look {
  skin: string;
  hair: string | null;
  eyes: string;
  beard: boolean;
  bald: boolean;
  longHair: boolean;
  scar: boolean;
}

function wordAfterBefore(t: string, stem: string): string[] {
  const out: string[] = [];
  const before = new RegExp(`(\\p{L}+)\\s+(?:(\\p{L}+)\\s+)?${stem}`, 'gu');
  const after = new RegExp(`${stem}\\s+(\\p{L}+)`, 'gu');
  for (const m of t.matchAll(before)) out.push(...[m[2], m[1]].filter(Boolean));
  for (const m of t.matchAll(after)) out.push(m[1]);
  return out;
}

function pick<T>(words: string[], table: [RegExp, T, ...unknown[]][]): [RegExp, T, ...unknown[]] | undefined {
  for (const w of words) for (const row of table) if (row[0].test(w)) return row;
  return undefined;
}

/* --------------------------------------------------------------- */
/* Plátno po částech                                                */
/* --------------------------------------------------------------- */

interface Cell { c: string; part: string; flat: boolean }

class Canvas {
  g: (Cell | null)[][] = Array.from({ length: SPRITE_H }, () => Array<Cell | null>(SPRITE_W).fill(null));
  /** aktuální část; stínování se počítá na hranách mezi částmi */
  part = 'x';
  set(x: number, y: number, c: string, flat = false) {
    x = Math.round(x); y = Math.round(y);
    if (x >= 0 && y >= 0 && x < SPRITE_W && y < SPRITE_H) this.g[y][x] = { c, part: this.part, flat };
  }
  /** detail bez vlastního stínování (oči, nýty, vzor) – přebírá část pod sebou */
  dot(x: number, y: number, c: string) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= SPRITE_W || y >= SPRITE_H) return;
    const under = this.g[y][x];
    this.g[y][x] = { c, part: under?.part ?? this.part, flat: true };
  }
  rect(x: number, y: number, w: number, h: number, c: string) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c);
  }
  dots(x: number, y: number, w: number, h: number, c: string) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.dot(x + i, y + j, c);
  }
  has(x: number, y: number) {
    return !!this.g[y]?.[x];
  }
  clear(x: number, y: number) {
    if (this.g[y]?.[x] !== undefined) this.g[y][x] = null;
  }
}

/* --------------------------------------------------------------- */
/* Povolání a zbraně                                                */
/* --------------------------------------------------------------- */

export type WeaponKind = 'sword' | 'shortsword' | 'greatsword' | 'rapier' | 'axe' | 'greataxe' | 'hammer' | 'mace' | 'club' | 'staff' | 'spear' | 'bow' | 'longbow' | 'crossbow' | 'dagger' | 'sickle' | 'sling' | 'orb' | 'tome' | 'lute' | 'none';

const WEAPON_KIND: Record<string, WeaponKind> = {
  dyka: 'dagger', hul: 'staff', kopi: 'spear', kyj: 'club', 'lehke-kladivo': 'hammer', ostep: 'spear',
  palcat: 'mace', 'rucni-sekera': 'axe', srp: 'sickle', 'kratky-luk': 'bow', 'lehka-kuse': 'crossbow',
  prak: 'sling', sipka: 'dagger', 'dlouhy-mec': 'sword', 'kratky-mec': 'shortsword', 'obourucni-mec': 'greatsword',
  'obourucni-sekera': 'greataxe', rapir: 'rapier', savle: 'sword', 'valecna-sekera': 'axe',
  'valecne-kladivo': 'hammer', 'dlouhy-luk': 'longbow', 'rucni-kuse': 'crossbow',
};

export interface ClassStyle {
  cloth: string;
  accent: string;
  trim: string;
  robe?: boolean;
  cloak?: string;
  head?: 'wizard' | 'hood' | 'bard' | 'leaves' | 'band' | 'goggles' | 'none';
  mask?: boolean;
  fallback: WeaponKind;
  paint?: boolean;
}

const CLASS_STYLE: Record<string, ClassStyle> = {
  barbar: { cloth: '#7a5236', accent: '#a03a2a', trim: '#c9a046', head: 'none', fallback: 'greataxe', paint: true },
  bard: { cloth: '#a2304c', accent: '#e0b040', trim: '#f1e2b0', head: 'bard', fallback: 'lute', cloak: '#5b2a6b' },
  bojovnik: { cloth: '#7a2e2e', accent: '#c9a046', trim: '#d9c08a', head: 'none', fallback: 'sword' },
  carodej: { cloth: '#8e1f3b', accent: '#f0a030', trim: '#f4cf6a', robe: true, head: 'none', fallback: 'orb' },
  cernokneznik: { cloth: '#3d2a5c', accent: '#9a5ae0', trim: '#c9a0f0', robe: true, head: 'hood', cloak: '#2a1d40', fallback: 'tome' },
  druid: { cloth: '#3f6b35', accent: '#8bbf4a', trim: '#c9a46a', robe: true, head: 'leaves', fallback: 'staff' },
  hranicar: { cloth: '#4d5b2e', accent: '#8a6a3a', trim: '#b8a070', head: 'hood', cloak: '#3e5a2c', fallback: 'longbow' },
  klerik: { cloth: '#dcd4c0', accent: '#d9a93a', trim: '#d9a93a', robe: true, head: 'none', fallback: 'mace' },
  kouzelnik: { cloth: '#2f4a9a', accent: '#e8c84a', trim: '#e8c84a', robe: true, head: 'wizard', fallback: 'staff' },
  mnich: { cloth: '#c46a1d', accent: '#7a2a1a', trim: '#f0c070', head: 'band', fallback: 'staff' },
  paladin: { cloth: '#dcd4c0', accent: '#4a3a9a', trim: '#d9a93a', head: 'none', cloak: '#8a1c2a', fallback: 'sword' },
  tulak: { cloth: '#3a3436', accent: '#7a1c1c', trim: '#6b5a4a', head: 'hood', cloak: '#2b2628', mask: true, fallback: 'dagger' },
  divutepec: { cloth: '#6b4a2e', accent: '#d08a30', trim: '#c9a046', head: 'goggles', fallback: 'hammer' },
};

const STEEL = '#a7b0ba';
const STEEL_HI = '#d6dde4';
const STEEL_DK = '#6d7680';
const GOLD = '#d9a93a';
const GOLD_HI = '#f4d77a';
const WOOD = '#7a5232';
const LEATHER_DK = '#3e2a1c';

/* --------------------------------------------------------------- */
/* Hlavní funkce                                                    */
/* --------------------------------------------------------------- */

/** Co z deníku se projeví na vzhledu postavy (sdílí pixelová i malovaná postavička). */
export function describeHero(c: Character, opts: { armorOn?: boolean; shieldOn?: boolean } = {}) {
  const traits: string[] = [];
  const race = String(c.race);
  const raceInfo = RACE_BY_ID[c.race];
  const cls = CLASS_STYLE[c.classId] ?? CLASS_STYLE.bojovnik;
  const armor = opts.armorOn === false ? undefined : ARMOR_BY_ID[c.armor];
  const shield = c.shield && opts.shieldOn !== false;
  const weaponId = c.weapons.find((w) => WEAPON_BY_ID[w]);
  let weapon: WeaponKind = weaponId ? WEAPON_KIND[weaponId] ?? 'sword' : cls.fallback;
  if (!weaponId && shield && (weapon === 'greataxe' || weapon === 'longbow' || weapon === 'staff')) weapon = 'mace';

  traits.push(raceInfo?.name ?? 'Postava', CLASS_BY_ID[c.classId]?.name ?? '');
  traits.push(armor ? `${armor.name} zbroj` : 'bez zbroje');
  if (shield) traits.push('štít');
  if (weaponId) traits.push(WEAPON_BY_ID[weaponId].name);

  /* --- vzhled z deníku --- */
  const t = normalize(c.appearance || '');
  const isElf = race.startsWith('elf') || race === 'pulelf';
  const isDwarf = race.startsWith('trpaslik');
  const isHalfling = race.startsWith('pulcik');
  const isGnome = race.startsWith('gnom');
  const isSmall = isHalfling || isGnome;
  const isOrc = race === 'pulork';
  const isTief = race === 'tiefling';
  const isDragon = race === 'drakorozeny';
  const look: Look = { skin: '#e0ac7e', hair: '#5b3a22', eyes: '#3a2414', beard: false, bald: false, longHair: false, scar: false };
  look.skin = isDragon ? DRAGON[c.dragonAncestry] ?? '#b63a32' : RACE_SKIN[race] ?? '#e0ac7e';
  if (race === 'elf-drow' || race === 'trpaslik-duergar' || race === 'gnom-svirfneblin') look.hair = '#e8e8ee';
  if (race === 'elf') look.hair = '#d8b45c';
  if (isOrc || isTief) look.hair = '#241d22';
  if (race === 'trpaslik-horsky') look.hair = '#b4512b';
  if (race === 'elf-drow') look.eyes = '#c04070';
  if (isElf) look.longHair = true;
  if (isDwarf) look.beard = true;
  if (race === 'trpaslik-duergar' || race === 'gnom-svirfneblin') look.bald = true;
  if (isTief) look.eyes = '#f0c030';
  if (race === 'aasimar') { look.eyes = '#e8d070'; look.hair = '#e0c070'; }
  if (isDragon) { look.hair = null; look.eyes = '#f0c030'; }

  if (t) {
    const hairRow = pick(wordAfterBefore(t, 'vlas\\p{L}*'), HAIR);
    if (hairRow && !isDragon) { look.hair = hairRow[1]; traits.push(`${hairRow[2]} vlasy`); }
    const eyeRow = pick(wordAfterBefore(t, 'oc(?:i|ima|ich)\\b'), EYES);
    if (eyeRow) look.eyes = eyeRow[1];
    if (/dlouh\p{L}* (\p{L}+ )?vlas|\bcop/u.test(t)) look.longHair = true;
    if (/kratk\p{L}* (\p{L}+ )?vlas|ostrihan|na jezka/u.test(t)) look.longHair = false;
    if (/plesat|holohlav|oholen\p{L}* hlav|lysy|lysin/u.test(t)) { look.bald = true; traits.push('pleš'); }
    if (/bez vous|oholen\p{L}* (tvar|obliceje)|hladce oholen/u.test(t)) look.beard = false;
    else if (/vous|bradk|kniry/u.test(t)) { look.beard = true; traits.push('vousy'); }
    if (/jizv/u.test(t)) { look.scar = true; traits.push('jizva'); }
    if (!isDragon && !isTief && !race.includes('drow')) {
      if (/tmav\p{L}* (plet|kuz)|sned|opalen|cokoladov/u.test(t)) look.skin = '#8d5a3b';
      else if (/bled\p{L}*|mlecn\p{L}* plet|svetl\p{L}* plet/u.test(t)) look.skin = '#f3d6bd';
    }
  }
  if (look.bald) look.hair = null;
  return { traits, race, raceInfo, cls, armor, shield, weaponId, weapon, isElf, isDwarf, isHalfling, isGnome, isSmall, isOrc, isTief, isDragon, look };
}

export type HeroLook = ReturnType<typeof describeHero>;

export function buildSprite(c: Character, opts: { armorOn?: boolean; shieldOn?: boolean } = {}): SpriteResult {
  const cv = new Canvas();
  const { traits, cls, armor, shield, weapon, isElf, isDwarf, isHalfling, isGnome, isSmall, isOrc, isTief, isDragon, look } = describeHero(c, opts);
  const skin = look.skin;
  const skinDk = shade(skin, -0.22);

  /* --- proporce podle rasy: malá hlava, široká ramena, úzký pas, štíhlé nohy --- */
  const P = isSmall ? { legH: 8, rows: [10, 10, 10, 9, 8, 8, 8, 9] }
    : isDwarf ? { legH: 8, rows: [14, 14, 14, 13, 13, 12, 12, 12, 12, 13] }
    : isOrc || isDragon ? { legH: 12, rows: [14, 14, 14, 13, 12, 11, 10, 9, 9, 9, 10, 10] }
    : isElf ? { legH: 13, rows: [11, 11, 11, 10, 9, 8, 7, 7, 7, 7, 8] }
    : { legH: 12, rows: [12, 12, 12, 11, 10, 9, 8, 8, 8, 8, 9] };
  const torsoH = P.rows.length;
  const legTop = FOOT - P.legH;
  const torsoTop = legTop - torsoH;
  const headBot = torsoTop - 2;
  const headTop = headBot - 6; // hlava 8 × 7, zepředu
  const hl = CX - 4;
  const eyeY = headTop + 3;
  const rowW = (i: number) => P.rows[Math.max(0, Math.min(torsoH - 1, i))];
  const rowL = (i: number) => CX - Math.ceil(rowW(i) / 2);
  const tl = rowL(0);
  const tr = tl + rowW(0) - 1;
  const ww = rowW(torsoH - 3);
  const wl = CX - Math.ceil(ww / 2);
  const wr = wl + ww - 1;
  const beltY = legTop - 2;
  /** vyplní řádky trupu (od, do včetně) s odsazením od okrajů */
  const torsoRows = (from: number, to: number, col: string, inset = 0) => {
    for (let i = from; i <= to; i++) cv.rect(rowL(i) + inset, torsoTop + i, rowW(i) - inset * 2, 1, col);
  };
  const torsoDots = (from: number, to: number, fn: (x: number, y: number) => string | undefined) => {
    for (let i = from; i <= to; i++) for (let x = rowL(i); x < rowL(i) + rowW(i); x++) { const col = fn(x, torsoTop + i); if (col) cv.dot(x, torsoTop + i, col); }
  };
  /** tlustá čára (paže, nohy) */
  const limb = (x0: number, y0: number, x1: number, y1: number, w: number, col: string) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    const steep = Math.abs(y1 - y0) >= Math.abs(x1 - x0);
    for (let s = 0; s <= n; s++) {
      const x = Math.round(x0 + ((x1 - x0) * s) / n), y = Math.round(y0 + ((y1 - y0) * s) / n);
      if (steep) cv.rect(x - Math.floor((w - 1) / 2), y, w, 1, col);
      else cv.rect(x, y - Math.floor((w - 1) / 2), 1, w, col);
    }
  };

  const heavy = armor?.type === 'heavy';
  const medium = armor?.type === 'medium';
  const light = armor?.type === 'light';
  const robeOn = !!cls.robe && !armor;
  const fullHelm = heavy && c.armor !== 'krouzkova';
  const leather = c.armor === 'prosivana' ? '#b39a6a' : '#7b4b2a';
  const chain = '#8f959d';
  const hide = '#86603e';
  const torsoColor = heavy ? STEEL : medium ? (c.armor === 'kozesinova' ? hide : chain) : light ? leather : cls.cloth;
  const sleeve = heavy ? STEEL : medium ? (c.armor === 'kozesinova' ? hide : chain) : light ? shade(leather, -0.08) : robeOn ? cls.cloth : c.classId === 'barbar' ? skin : shade(cls.cloth, -0.08);
  const pants = heavy ? STEEL : c.classId === 'mnich' ? shade(cls.cloth, -0.25) : '#4f3a2a';
  const boot = heavy ? STEEL_DK : '#4a3020';
  const gloves = heavy ? STEEL_DK : light || medium ? LEATHER_DK : skin;

  /* ============ vrstva 1: věci za tělem ============ */
  const cloak = cls.cloak && !robeOn ? cls.cloak : c.classId === 'paladin' ? '#8a1c2a' : undefined;
  if (cloak) {
    cv.part = 'cloak';
    const bottom = FOOT - 3;
    const spread = (y: number) => Math.min(3, Math.floor((y - torsoTop) / 4) + 1);
    for (let y = torsoTop; y <= bottom; y++) cv.rect(tl - spread(y), y, tr - tl + 1 + spread(y) * 2, 1, cloak);
    for (let y = torsoTop + 4; y <= bottom; y++) {
      cv.dot(tl - spread(y), y, shade(cloak, 0.25));
      if (y % 2 === 0) cv.dot(tr + spread(y) - 1, y, shade(cloak, -0.3));
    }
    for (let x = tl - 3; x <= tr + 3; x++) if ((x * 7) % 5 < 2) cv.clear(x, bottom); else if ((x * 3) % 4 === 0) cv.set(x, bottom + 1, shade(cloak, -0.15));
  }
  if (look.hair && look.longHair && !fullHelm && cls.head !== 'hood') {
    cv.part = 'hairback';
    cv.rect(hl - 1, headTop + 1, 10, 9, look.hair);
    for (let y = headTop + 3; y < headTop + 10; y += 2) { cv.dot(hl - 1, y, shade(look.hair, 0.25)); cv.dot(hl + 8, y + 1, shade(look.hair, -0.3)); }
  }
  if (isTief) {
    cv.part = 'tail';
    const tc = shade(skin, -0.12);
    const pts: [number, number][] = [[0, 0], [1, 1], [2, 2], [3, 3], [4, 4], [5, 4], [6, 3], [7, 2], [7, 1]];
    for (const [dx, dy] of pts) cv.rect(wr + 1 + dx, legTop + 1 + dy, 2, 1, tc);
    cv.rect(wr + 7, legTop - 1, 3, 2, '#7a1c1c'); cv.set(wr + 8, legTop - 2, '#7a1c1c');
    traits.push('ocas a rohy');
  }
  if (isDragon) {
    cv.part = 'tail';
    for (let i = 0; i < 7; i++) cv.rect(wr - 1 + i, legTop + 2 + i, 3, 2, shade(skin, -0.1));
    for (let i = 0; i < 7; i += 2) cv.dot(wr + i, legTop + 2 + i, shade(skin, 0.3));
    traits.push('šupiny');
  }
  if (weapon === 'bow' || weapon === 'longbow') {
    cv.part = 'quiver';
    cv.rect(tr - 2, torsoTop - 4, 3, 8, '#6b4a2e');
    cv.dots(tr - 2, torsoTop - 1, 3, 1, LEATHER_DK);
    for (let i = 0; i < 3; i++) { cv.part = 'arrow' + i; cv.rect(tr - 2 + i, torsoTop - 6, 1, 2, '#c9b48a'); cv.set(tr - 2 + i, torsoTop - 7, ['#c0392b', '#e8e2d2', '#c0392b'][i]); }
  }

  /* ============ vrstva 2: nohy v rozkročení, pokrčená kolena ============ */
  const lw = isDwarf ? 4 : 3;
  const kneeY = legTop + Math.floor(P.legH * 0.45);
  const bootTop = FOOT - (isSmall || isDwarf ? 3 : 4);
  const spreadK = isSmall || isDwarf ? 1 : 2;
  for (const name of ['legL', 'legR'] as const) {
    const dir = name === 'legL' ? -1 : 1;
    const hipX = dir < 0 ? CX - 2 : CX + 1;
    const kneeX = hipX + dir * spreadK;
    const ankleX = hipX + dir * (spreadK + 1);
    cv.part = name;
    limb(hipX, legTop, kneeX, kneeY, lw, pants);
    limb(kneeX, kneeY, ankleX, bootTop, lw, heavy ? STEEL : pants);
    const kx = kneeX - Math.floor((lw - 1) / 2);
    if (heavy || medium) {
      cv.part = name + 'k';
      cv.rect(kx, kneeY - 1, lw, 2, STEEL);
      cv.dots(kx, kneeY - 1, lw, 1, STEEL_HI);
      cv.part = name;
    } else {
      cv.dots(kx, kneeY, lw, 1, shade(pants, -0.25));
    }
    // boty špičkami dopředu (půlčík bos, s chlupatými nárty)
    cv.part = name + 'b';
    const ax = ankleX - Math.floor((lw - 1) / 2);
    const bx = ax - 1; // špičky dopředu
    if (isHalfling && !heavy) {
      cv.rect(ax, FOOT - 2, lw, 1, skin);
      cv.rect(bx, FOOT - 1, lw + 2, 1, skin);
      cv.dots(ax, FOOT - 2, lw, 1, look.hair ?? '#5b3a22');
    } else {
      cv.rect(ax, bootTop, lw, FOOT - bootTop - 1, boot);
      cv.rect(bx, FOOT - 2, lw + 2, 2, boot);
      cv.dots(ax, bootTop, lw, 1, heavy ? STEEL_HI : shade(boot, 0.3));
      cv.dots(bx, FOOT - 1, lw + 2, 1, heavy ? '#4a5058' : '#24160e');
    }
  }

  /* ============ vrstva 3: trup ============ */
  cv.part = 'torso';
  torsoRows(0, torsoH - 1, torsoColor);
  // sukně / šosy přes horní část nohou
  if (!robeOn) {
    cv.part = 'skirt';
    const sk = heavy ? STEEL : medium ? (c.armor === 'kozesinova' ? hide : chain) : light ? shade(leather, -0.1) : c.classId === 'barbar' ? hide : cls.cloth;
    for (let j = 0; j < 3; j++) cv.rect(wl - 1 - Math.floor(j / 2), legTop + j, ww + 2 + Math.floor(j / 2) * 2, 1, sk);
    cv.clear(CX - 1, legTop + 2); cv.clear(CX, legTop + 2);
    if (heavy) { cv.dots(wl - 1, legTop + 1, ww + 2, 1, STEEL_DK); cv.dots(wl - 1, legTop, ww + 2, 1, STEEL_HI); }
    cv.part = 'torso';
  }

  if (robeOn) {
    // roucho: rozšiřuje se dolů přes nohy
    cv.part = 'robe';
    const hemY = FOOT - 3;
    const rw = (y: number) => ww + Math.floor((y - legTop) / 3) * 2 + 2;
    for (let y = beltY; y <= hemY; y++) cv.rect(CX - Math.ceil(rw(y) / 2), y, rw(y), 1, cls.cloth);
    cv.dots(CX - Math.ceil(rw(hemY) / 2), hemY, rw(hemY), 1, cls.trim);
    cv.dots(CX - 1, torsoTop + 2, 1, hemY - torsoTop - 2, cls.trim);
    for (let y = legTop + 1; y < hemY; y++) { cv.dot(CX - 3 - Math.floor((y - legTop) / 5), y, shade(cls.cloth, -0.25)); cv.dot(CX + 2 + Math.floor((y - legTop) / 5), y, shade(cls.cloth, -0.25)); }
    cv.part = 'torso';
  }

  if (c.classId === 'barbar' && !armor) {
    torsoRows(0, torsoH - 3, skin);
    cv.dots(CX - 4, torsoTop + 3, 3, 1, skinDk); cv.dots(CX, torsoTop + 3, 3, 1, skinDk);
    cv.dots(CX - 1, torsoTop + 5, 1, 4, skinDk); cv.dots(CX - 3, torsoTop + 6, 2, 1, skinDk); cv.dots(CX + 1, torsoTop + 6, 2, 1, skinDk);
    cv.dots(CX + 1, torsoTop + 1, 1, 3, '#3c5cb8'); cv.dots(CX + 3, torsoTop + 1, 1, 2, '#3c5cb8');
    cv.part = 'fur';
    cv.rect(tl - 1, torsoTop - 1, 5, 3, '#c8b08a');
    for (let x = tl - 1; x < tl + 4; x += 2) cv.set(x, torsoTop + 2, '#c8b08a');
    cv.part = 'torso';
  } else if (heavy) {
    // kyrys s hřebenem a pásem plátů
    cv.dots(CX - 1, torsoTop + 1, 1, torsoH - 4, STEEL_HI);
    cv.dots(CX, torsoTop + 1, 1, torsoH - 4, STEEL_DK);
    cv.dots(rowL(0) + 1, torsoTop, rowW(0) - 2, 1, STEEL_HI);
    cv.dots(rowL(4), torsoTop + 4, rowW(4), 1, STEEL_DK);
    if (c.armor === 'dlahova') torsoDots(5, torsoH - 3, (x) => ((x - CX) % 2 === 0 ? STEEL_DK : undefined));
    if (c.armor === 'krouzkova' || c.armor === 'dratena') torsoDots(1, torsoH - 3, (x, y) => ((x + y) % 2 === 0 ? shade(STEEL, -0.18) : undefined));
    if (c.classId === 'paladin' || c.classId === 'klerik') {
      cv.part = 'tabard';
      const tab = c.classId === 'klerik' ? '#ece4d0' : cls.accent;
      cv.rect(CX - 3, torsoTop + 1, 5, torsoH + 3, tab);
      cv.rect(CX - 2, torsoTop + torsoH + 4, 3, 1, tab);
      cv.dots(CX - 3, torsoTop + 1, 5, 1, GOLD);
      const em = c.classId === 'klerik' ? GOLD : GOLD_HI;
      cv.dots(CX - 1, torsoTop + 3, 1, 5, em); cv.dots(CX - 2, torsoTop + 4, 3, 1, em);
      cv.part = 'torso';
    }
  } else if (medium) {
    if (c.armor === 'kozesinova') {
      torsoDots(1, torsoH - 3, (x, y) => (y % 2 === 0 && (x + y) % 3 === 0 ? shade(hide, 0.22) : undefined));
      cv.part = 'fur'; cv.rect(tl, torsoTop - 1, rowW(0), 2, '#c8b08a');
      for (let x = tl; x <= tr; x += 2) cv.set(x, torsoTop + 1, '#c8b08a');
      cv.part = 'torso';
    } else if (c.armor === 'supinova') {
      torsoDots(1, torsoH - 3, (x, y) => (y % 2 === 0 && (x + y / 2) % 2 === 0 ? shade(chain, 0.3) : y % 2 ? (x % 2 ? shade(chain, -0.25) : undefined) : undefined));
    } else {
      torsoDots(1, torsoH - 3, (x, y) => ((x + y) % 2 === 0 ? shade(chain, y % 4 === 0 ? 0.3 : -0.2) : undefined));
    }
    if (c.armor === 'kyrys' || c.armor === 'polovicni-platova') {
      cv.part = 'plate';
      for (let i = 1; i < torsoH - 3; i++) cv.rect(rowL(i) + 2, torsoTop + i, rowW(i) - 4, 1, STEEL);
      cv.dots(CX - 1, torsoTop + 2, 1, torsoH - 6, STEEL_HI);
      cv.part = 'torso';
    }
  } else if (light) {
    // kožená zbroj: pruhy, prošití, cvočky, šikmý řemen
    for (let i = 3; i < torsoH - 2; i += 3) cv.dots(rowL(i), torsoTop + i, rowW(i), 1, shade(leather, -0.22));
    if (c.armor === 'prosivana') torsoDots(1, torsoH - 3, (x, y) => ((x + y) % 4 === 0 ? shade(leather, -0.18) : undefined));
    if (c.armor === 'pobijena-kozena') torsoDots(1, torsoH - 3, (x, y) => (y % 3 === 0 && x % 3 === 0 ? '#d8d0b0' : undefined));
    for (let i = 0; i < torsoH - 3; i++) cv.dot(tl + 2 + i, torsoTop + i, LEATHER_DK);
  } else if (c.classId !== 'barbar') {
    // oděv: výstřih, lem, záhyby
    cv.dots(CX - 2, torsoTop, 3, 1, skin); cv.dot(CX - 1, torsoTop + 1, skinDk);
    cv.dots(CX - 3, torsoTop, 1, 3, cls.trim); cv.dots(CX + 1, torsoTop, 1, 3, cls.trim);
    for (let y = torsoTop + 4; y < beltY; y += 2) cv.dot(CX + 2, y, shade(cls.cloth, -0.2));
  }
  if (c.classId === 'klerik' && !heavy) {
    cv.dots(CX - 1, torsoTop + 3, 1, 4, GOLD); cv.dots(CX - 2, torsoTop + 4, 3, 1, GOLD); cv.dot(CX - 1, torsoTop + 3, GOLD_HI);
    traits.push('svatý symbol');
  }
  // opasek s přezkou a měšcem
  if (!(c.classId === 'barbar' && !armor)) {
    cv.part = 'belt';
    cv.rect(wl, beltY, ww, 2, robeOn ? cls.accent : heavy ? '#5a4632' : LEATHER_DK);
    cv.dots(CX - 2, beltY, 2, 2, GOLD); cv.dot(CX - 2, beltY, GOLD_HI);
    cv.part = 'pouch';
    cv.rect(wr - 1, beltY + 1, 2, 3, '#8a6038'); cv.dot(wr - 1, beltY + 1, '#5a3e24');
  } else {
    cv.part = 'belt';
    cv.rect(wl, beltY, ww, 2, hide);
    for (let x = wl; x <= wr; x += 2) cv.dot(x, beltY, shade(hide, 0.3));
  }
  if (cloak) { cv.part = 'clasp'; cv.rect(tl + 1, torsoTop, 2, 2, GOLD); cv.dot(tl + 1, torsoTop, GOLD_HI); }

  /* ============ vrstva 4: pokrčené paže a nárameníky ============ */
  const shY = torsoTop + 1;
  const elbowY = torsoTop + Math.max(4, Math.round(torsoH * 0.45));
  const handY = torsoTop + Math.max(6, torsoH - 3);
  // levá paže (na obrázku vlevo) drží zbraň před tělem
  const hxL = tl, elxL = tl - 3;
  cv.part = 'armL';
  limb(tl - 1, shY, elxL, elbowY, 3, sleeve);
  cv.part = 'forearmL';
  limb(elxL, elbowY, hxL, handY - 1, 3, robeOn ? cls.cloth : heavy ? STEEL : sleeve);
  if (robeOn) cv.dots(elxL - 1, elbowY + 1, 3, 1, cls.trim);
  if (heavy || medium) { cv.part = 'bracerL'; cv.rect(hxL - 2, handY - 3, 3, 2, heavy ? STEEL_DK : LEATHER_DK); }
  // pravá paže: loket ven, ruka v bok nebo za štítem
  const hxR = tr + 1, elxR = tr + 3;
  cv.part = 'armR';
  limb(tr + 1, shY, elxR, elbowY, 3, sleeve);
  cv.part = 'forearmR';
  limb(elxR, elbowY, hxR, handY - 1, 3, robeOn ? cls.cloth : heavy ? STEEL : sleeve);
  if (robeOn) cv.dots(elxR - 1, elbowY + 1, 3, 1, cls.trim);
  cv.part = 'handR';
  cv.rect(hxR - 1, handY - 1, 3, 2, gloves);
  // nárameníky
  if (heavy || medium || light) {
    const pc = heavy ? STEEL : medium ? (c.armor === 'kozesinova' ? '#c8b08a' : STEEL) : shade(leather, -0.12);
    const ph = heavy ? 4 : 3;
    for (const [x, name] of [[tl - 3, 'pauldL'], [tr - 1, 'pauldR']] as const) {
      cv.part = name;
      cv.rect(x, shY - 2, 5, ph, pc);
      cv.clear(x, shY - 2); cv.clear(x + 4, shY - 2);
      if (heavy) { cv.dots(x + 1, shY - 2, 3, 1, STEEL_HI); cv.dots(x, shY, 5, 1, STEEL_DK); cv.dot(x + 2, shY - 1, GOLD); }
      else cv.dots(x + 1, shY - 2, 3, 1, shade(pc, 0.25));
    }
  }

  /* ============ vrstva 5: hlava zepředu ============ */
  const HW = 8; // hlava 8 × 7, souměrná
  const hr = hl + HW - 1;
  const mir = (dx: number) => hl + HW - 1 - dx; // zrcadlový sloupec
  cv.part = 'neck';
  cv.rect(CX - 2, headBot + 1, 4, 1, skinDk);
  cv.part = 'head';
  cv.rect(hl, headTop, HW, 7, skin);
  cv.clear(hl, headTop); cv.clear(hr, headTop); cv.clear(hl, headBot); cv.clear(hr, headBot);
  if (isOrc) { cv.rect(hl - 1, eyeY + 1, HW + 2, 2, skin); }
  // světlo zleva: pravá tvář ve stínu
  cv.dots(hr, headTop + 1, 1, 5, shade(skin, -0.12));
  const brow = look.hair ? shade(look.hair, -0.15) : skinDk;
  for (const dx of [1, 2]) { cv.dot(hl + dx, eyeY - 1, isOrc ? shade(skin, -0.4) : brow); cv.dot(mir(dx), eyeY - 1, isOrc ? shade(skin, -0.4) : brow); }
  // oči hledí přímo dopředu: bělmo na vnější straně, zornice blíž ke středu
  cv.dot(hl + 2, eyeY, look.eyes); cv.dot(mir(2), eyeY, look.eyes);
  cv.dot(hl + 1, eyeY, '#f2ece0'); cv.dot(mir(1), eyeY, '#f2ece0');
  cv.dot(hl + 4, eyeY + 1, skinDk); // nos
  cv.dots(hl + 3, eyeY + 2, 2, 1, isOrc ? '#3a2a22' : shade(skin, -0.35));
  if (isGnome) { cv.dots(hl + 3, eyeY + 1, 2, 1, shade(skin, 0.1)); cv.dot(hl + 4, eyeY + 1, skinDk); }
  if (isOrc) { cv.dot(hl + 2, eyeY + 1, '#f6f1e2'); cv.dot(mir(2), eyeY + 1, '#f6f1e2'); traits.push('kly'); }
  if (cls.paint) { cv.dot(hl + 1, eyeY + 1, '#3c5cb8'); cv.dot(mir(1), eyeY + 1, '#3c5cb8'); }
  if (look.scar) { cv.dot(mir(2), eyeY - 2, '#9a3a32'); cv.dot(mir(1), eyeY - 1, '#9a3a32'); cv.dot(mir(1), eyeY + 1, '#9a3a32'); cv.dot(mir(2), eyeY + 2, '#9a3a32'); }
  if (isDragon) {
    cv.part = 'snout';
    cv.rect(hl + 2, eyeY + 1, 4, 3, shade(skin, 0.15));
    cv.dot(hl + 3, eyeY + 1, OUTLINE); cv.dot(hl + 4, eyeY + 1, OUTLINE);
    cv.dots(hl + 2, eyeY + 3, 4, 1, shade(skin, -0.35));
    cv.part = 'horns';
    for (let i = 0; i < 3; i++) { cv.set(hl - 1 - Math.floor(i / 2), headTop + 1 - i, '#e8dcc0'); cv.set(hr + 1 + Math.floor(i / 2), headTop + 1 - i, '#e8dcc0'); }
    cv.part = 'crest';
    for (let x = hl + 2; x < hr - 1; x += 2) { cv.set(x, headTop - 1, shade(skin, -0.25)); cv.set(x + 1, headTop - 2, shade(skin, -0.25)); }
  }
  // uši po obou stranách
  cv.part = 'ears';
  if (isElf) {
    for (let i = 0; i < 3; i++) { cv.set(hl - 1 - i, eyeY - i, skin); cv.set(hr + 1 + i, eyeY - i, skin); }
    cv.set(hl - 1, eyeY + 1, skin); cv.set(hr + 1, eyeY + 1, skin);
    traits.push('špičaté uši');
  } else if (!isDragon) {
    cv.rect(hl - 1, eyeY, 1, 2, skin); cv.rect(hr + 1, eyeY, 1, 2, skin);
    if (isGnome) { cv.set(hl - 2, eyeY - 1, skin); cv.set(hr + 2, eyeY - 1, skin); }
  }
  // vlasy
  if (look.hair && !fullHelm) {
    cv.part = 'hair';
    const h = look.hair, hi = shade(h, 0.3), dk = shade(h, -0.3);
    cv.rect(hl, headTop - 1, HW, 2, h);
    cv.clear(hl, headTop - 1); cv.clear(hr, headTop - 1);
    cv.rect(hl - 1, headTop, 1, 3, h); cv.rect(hr + 1, headTop, 1, 3, h);
    for (const dx of [0, 1, 3, 6, 7]) cv.set(hl + dx, headTop + 1, h); // ofina v pramenech
    cv.set(hl, headTop + 2, h); cv.set(hr, headTop + 2, h);
    cv.dots(hl + 1, headTop - 1, 3, 1, hi); cv.dot(hl + 5, headTop, dk);
    if (isHalfling) for (let x = hl; x <= hr; x += 2) cv.set(x, headTop - 2, h);
  } else if (!look.hair && !fullHelm && !isDragon) {
    cv.dots(hl + 1, headTop + 1, 2, 1, shade(skin, 0.35));
  }
  if (look.beard) {
    cv.part = 'beard';
    const bc = look.hair ?? '#8a6a4a';
    const len = isDwarf ? 6 : 0;
    cv.rect(hl, eyeY + 1, 1, 3, bc); cv.rect(hr, eyeY + 1, 1, 3, bc);
    cv.rect(hl + 1, eyeY + 2, HW - 2, 2, bc);
    for (let i = 0; i < len; i++) { const w = HW - 2 - Math.floor(i / 2) * 2; cv.rect(CX - Math.ceil(w / 2), eyeY + 4 + i, Math.max(2, w), 1, bc); }
    cv.part = 'stache';
    cv.rect(hl + 2, eyeY + 1, 4, 1, shade(bc, 0.12));
    cv.dots(hl + 3, eyeY + 2, 2, 1, shade(skin, -0.45));
    for (let y = eyeY + 4; y < eyeY + 4 + len; y += 2) { cv.dot(CX - 2, y, shade(bc, -0.25)); cv.dot(CX + 1, y + 1, shade(bc, 0.25)); }
    if (isDwarf) { cv.part = 'beardclasp'; cv.rect(CX - 1, eyeY + 2 + len, 2, 2, GOLD); }
  }
  if (isTief) {
    cv.part = 'horns';
    const hc = '#4a3434';
    for (const [dx, dy] of [[1, -1], [0, -2], [0, -3], [1, -4]] as const) { cv.set(hl + dx, headTop + dy, hc); cv.set(mir(dx), headTop + dy, shade(hc, -0.15)); }
    cv.dot(hl + 1, headTop - 4, '#7a5a5a');
  }

  /* ============ vrstva 6: pokrývka hlavy ============ */
  if (fullHelm) {
    cv.part = 'helm';
    cv.rect(hl - 1, headTop - 2, HW + 2, 9, STEEL);
    cv.clear(hl - 1, headTop - 2); cv.clear(hr + 1, headTop - 2);
    cv.dots(hl, headTop - 2, HW, 1, STEEL_HI); cv.dots(hl - 1, headTop - 1, 1, 5, STEEL_HI);
    cv.dots(CX - 1, headTop - 2, 1, 5, STEEL_HI); cv.dots(CX, headTop - 2, 1, 5, STEEL_DK);
    cv.dots(hl, eyeY, HW, 1, '#1d1714'); cv.dots(hl, eyeY - 1, HW, 1, STEEL_DK);
    for (let x = hl + 1; x < hr; x += 2) cv.dot(x, eyeY + 2, '#1d1714');
    cv.dot(hl - 1, eyeY + 1, GOLD); cv.dot(hr + 1, eyeY + 1, GOLD);
    if (c.classId === 'paladin' || c.classId === 'bojovnik') {
      cv.part = 'plume';
      const pc = c.classId === 'paladin' ? '#b0283a' : '#d8c8a0';
      for (let i = 0; i < 4; i++) cv.rect(CX - 1 + Math.floor(i / 2), headTop - 3 - i, 2, 1, pc);
      cv.rect(CX + 1, headTop - 6, 3, 1, pc); cv.rect(CX + 3, headTop - 5, 2, 1, pc);
      cv.dot(CX, headTop - 5, shade(pc, 0.3));
    }
    traits.push('helmice');
  } else if (heavy) {
    cv.part = 'coif';
    cv.rect(hl - 1, headTop - 2, HW + 2, 3, STEEL);
    cv.clear(hl - 1, headTop - 2); cv.clear(hr + 1, headTop - 2);
    cv.rect(hl - 1, headTop + 1, 1, 6, STEEL); cv.rect(hr + 1, headTop + 1, 1, 6, STEEL);
    cv.rect(hl, headBot, HW, 2, STEEL);
    for (let y = headTop - 2; y < headBot + 2; y++) for (let x = hl - 1; x <= hr + 1; x++) if ((x + y) % 2 === 0 && cv.g[y]?.[x]?.part === 'coif') cv.dot(x, y, STEEL_DK);
    traits.push('helmice');
  } else if (cls.head === 'wizard') {
    cv.part = 'hat';
    cv.rect(hl - 3, headTop - 1, HW + 6, 2, cls.cloth);
    for (let i = 0; i < 8; i++) { const w = Math.max(1, HW - Math.floor(i * 0.9)); cv.rect(CX - Math.ceil(w / 2) + Math.floor(i / 3), headTop - 2 - i, w, 1, cls.cloth); }
    cv.rect(CX + 2, headTop - 10, 2, 1, cls.cloth); cv.set(CX + 4, headTop - 9, cls.cloth);
    cv.dots(hl - 1, headTop - 2, HW + 2, 1, cls.accent);
    cv.dot(CX - 2, headTop - 5, GOLD_HI); cv.dot(CX + 1, headTop - 7, GOLD_HI);
    traits.push('čarodějný klobouk');
  } else if (cls.head === 'hood') {
    cv.part = 'hood';
    const hc = cls.cloak ?? cls.cloth;
    cv.rect(hl - 1, headTop - 2, HW + 2, 3, hc);
    cv.clear(hl - 1, headTop - 2); cv.clear(hr + 1, headTop - 2);
    cv.rect(hl - 2, headTop, 2, 7, hc); cv.rect(hr + 1, headTop, 2, 7, hc);
    cv.rect(hl - 2, headBot, HW + 4, 2, hc);
    cv.set(CX - 1, headTop - 3, hc); cv.set(CX, headTop - 3, hc);
    cv.dots(hl, headTop + 1, HW, 1, shade(skin, -0.45)); cv.dots(hl, headTop + 2, HW, 1, shade(skin, -0.25));
    cv.dots(hl, headTop - 2, HW - 2, 1, shade(hc, 0.22));
    traits.push('kápě');
  } else if (cls.head === 'bard') {
    cv.part = 'hat';
    const hat = '#6b2a3a';
    cv.rect(hl - 2, headTop - 1, HW + 4, 1, hat);
    cv.rect(hl, headTop - 3, HW, 2, hat);
    cv.dots(hl, headTop - 2, HW, 1, GOLD);
    cv.part = 'feather';
    for (let i = 0; i < 6; i++) cv.set(hr + Math.floor(i / 2), headTop - 3 - i, i < 3 ? '#f2ead0' : '#e8c84a');
    traits.push('klobouk s perem');
  } else if (cls.head === 'leaves') {
    cv.part = 'leaves';
    for (let x = hl - 1; x <= hr + 1; x++) cv.set(x, headTop - 1, x % 2 ? '#5aa13a' : '#3f7a2a');
    for (let x = hl - 1; x <= hr + 1; x += 3) cv.set(x, headTop - 2, '#8bbf4a');
    cv.dot(CX - 1, headTop - 1, '#e04a6a');
    traits.push('věnec z listí');
  } else if (cls.head === 'band') {
    cv.part = 'band';
    cv.rect(hl - 1, headTop + 1, HW + 2, 1, cls.accent);
    cv.rect(hr + 2, headTop + 2, 1, 2, cls.accent); cv.rect(hr + 3, headTop + 3, 1, 2, cls.accent);
  } else if (cls.head === 'goggles') {
    cv.part = 'goggles';
    cv.rect(hl - 1, headTop, HW + 2, 1, '#4a3426');
    cv.rect(hl, headTop - 1, 3, 2, '#b07028'); cv.rect(hr - 2, headTop - 1, 3, 2, '#b07028');
    cv.dot(hl + 1, headTop - 1, '#9fe0f0'); cv.dot(hr - 1, headTop - 1, '#9fe0f0');
    traits.push('brýle');
  }
  if (cls.mask && !heavy) {
    cv.part = 'mask';
    cv.rect(hl, eyeY + 1, HW, 3, cls.accent);
    cv.dots(hl, eyeY + 1, HW, 1, shade(cls.accent, 0.2));
    traits.push('šátek přes obličej');
  }

  /* ============ vrstva 7: štít, zbraň a ruka, která ji svírá ============ */
  if (shield) {
    cv.part = 'shield';
    const sx = tr, sy = torsoTop + 2;
    const em = c.classId === 'paladin' || c.classId === 'klerik' ? GOLD : cls.accent;
    if (heavy || medium) {
      const face = c.classId === 'paladin' ? cls.accent : c.classId === 'klerik' ? '#ece4d0' : '#8a2a2a';
      const sw = (i: number) => (i < 6 ? 8 : 8 - (i - 5) * 2);
      for (let i = 0; i < 9; i++) cv.rect(sx + (8 - sw(i)) / 2, sy + i, sw(i), 1, face);
      for (let i = 0; i < 9; i++) { cv.dot(sx + (8 - sw(i)) / 2, sy + i, STEEL_HI); cv.dot(sx + (8 - sw(i)) / 2 + sw(i) - 1, sy + i, STEEL_DK); }
      cv.dots(sx, sy, 8, 1, STEEL_HI);
      cv.dots(sx + 3, sy + 2, 2, 5, em); cv.dots(sx + 2, sy + 3, 4, 1, em); cv.dot(sx + 3, sy + 2, GOLD_HI);
    } else {
      const r = 4.2, ox = sx + 4, oy = sy + 4;
      for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) {
        const d = Math.hypot(x, y);
        if (d > r + 0.3) continue;
        cv.set(ox + x, oy + y, d > r - 0.9 ? STEEL : (Math.floor((x + 6) / 2) % 2 ? '#8a5a32' : '#9a6a3a'));
      }
      cv.rect(ox - 1, oy - 1, 2, 2, STEEL_HI); cv.dot(ox - 1, oy - 1, '#ffffff');
      cv.dot(ox - 2, oy + 2, em);
    }
  }
  {
    const wc = new Canvas();
    drawWeapon(wc, weapon, hxL, handY - 1, cls.accent);
    const lean = 0; // zbraň svisle před tělem
    wc.g.forEach((row, y) => row.forEach((cell, x) => {
      if (!cell) return;
      const nx = x + Math.round((y - (handY - 1)) * lean);
      if (nx >= 0 && nx < SPRITE_W) cv.g[y][nx] = cell;
    }));
  }
  cv.part = 'handL';
  cv.rect(hxL - 1, handY - 1, 3, 2, gloves);
  cv.dot(hxL - 1, handY, shade(gloves, -0.25));

  /* ============ stínování a obrys ============ */
  return { grid: outline(shadeCells(cv.g)), traits: traits.filter(Boolean) };
}

function drawWeapon(cv: Canvas, kind: WeaponKind, x: number, y: number, accent: string) {
  const blade = '#eef3f8', edge = '#9fb0c0', fuller = '#c6d2de', grip = '#4a3426', wrap = '#7a5a3a';
  const handle = (h: number) => { for (let i = 0; i < h; i++) cv.set(x, y + 1 + i, i % 2 ? grip : wrap); };
  const sword = (len: number, w: number, guard: number) => {
    cv.part = 'blade';
    for (let i = 0; i < len; i++) {
      const yy = y - 1 - i;
      const half = i >= len - 2 ? 0 : Math.floor(w / 2);
      cv.rect(x - half, yy, half * 2 + 1, 1, blade);
      if (half) { cv.dot(x + half, yy, edge); cv.dot(x, yy, i > 1 && i < len - 3 ? fuller : blade); }
    }
    cv.part = 'guard';
    cv.rect(x - guard, y, guard * 2 + 1, 1, GOLD); cv.dot(x - guard, y, GOLD_HI);
    cv.part = 'grip';
    handle(2);
    cv.part = 'pommel';
    cv.set(x, y + 3, GOLD);
  };
  switch (kind) {
    case 'sword': return sword(11, 3, 2);
    case 'shortsword': return sword(8, 3, 1);
    case 'greatsword': return sword(15, 3, 3);
    case 'rapier': {
      sword(13, 1, 1);
      cv.part = 'basket';
      cv.rect(x - 1, y - 1, 3, 2, GOLD); cv.dot(x - 1, y - 1, GOLD_HI);
      return;
    }
    case 'dagger': return sword(5, 3, 1);
    case 'sickle': {
      cv.part = 'haft'; handle(3); cv.set(x, y, WOOD);
      cv.part = 'blade';
      for (const [dx, dy] of [[0, -1], [0, -2], [-1, -3], [-2, -4], [-3, -3], [-4, -2]]) cv.set(x + dx, y + dy, blade);
      return;
    }
    case 'axe': case 'greataxe': {
      const top = kind === 'greataxe' ? 14 : 10;
      cv.part = 'haft';
      for (let i = -top; i <= 3; i++) cv.set(x, y + i, i > 0 ? (i % 2 ? grip : wrap) : WOOD);
      cv.part = 'axehead';
      const hy = y - top + 1;
      const bw = kind === 'greataxe' ? 4 : 3;
      for (let j = 0; j < 5; j++) cv.rect(x - bw - (j > 0 && j < 4 ? 1 : 0), hy + j, bw + (j > 0 && j < 4 ? 1 : 0), 1, blade);
      for (let j = 1; j < 4; j++) cv.dot(x - bw - 1, hy + j, '#ffffff');
      cv.dots(x - 1, hy + 1, 1, 3, edge);
      if (kind === 'greataxe') { for (let j = 0; j < 5; j++) cv.rect(x + 1, hy + j, j === 0 || j === 4 ? 2 : 3, 1, blade); cv.dots(x + 2, hy + 1, 1, 3, edge); }
      cv.part = 'haftcap'; cv.set(x, hy - 1, STEEL_DK);
      return;
    }
    case 'hammer': {
      cv.part = 'haft';
      for (let i = -9; i <= 3; i++) cv.set(x, y + i, i > 0 ? (i % 2 ? grip : wrap) : WOOD);
      cv.part = 'hammerhead';
      cv.rect(x - 2, y - 12, 5, 4, STEEL);
      cv.dots(x - 2, y - 12, 5, 1, STEEL_HI); cv.dots(x - 2, y - 12, 1, 4, STEEL_HI);
      return;
    }
    case 'mace': case 'club': {
      cv.part = 'haft';
      for (let i = -7; i <= 3; i++) cv.set(x, y + i, i > 0 ? (i % 2 ? grip : wrap) : WOOD);
      cv.part = 'macehead';
      if (kind === 'club') { cv.rect(x - 1, y - 11, 3, 5, WOOD); cv.dot(x - 1, y - 10, '#5a3a22'); return; }
      cv.rect(x - 1, y - 11, 3, 4, STEEL);
      cv.set(x, y - 12, STEEL); cv.set(x - 2, y - 9, STEEL); cv.set(x + 2, y - 9, STEEL);
      cv.dots(x - 1, y - 11, 1, 4, STEEL_HI);
      return;
    }
    case 'staff': {
      cv.part = 'haft';
      for (let i = -17; i <= 6; i++) cv.set(x, y + i, WOOD);
      for (let i = -17; i <= 6; i += 4) cv.dot(x, y + i, shade(WOOD, -0.3));
      cv.part = 'crook';
      cv.rect(x - 1, y - 19, 3, 2, shade(WOOD, -0.1));
      cv.part = 'gem';
      cv.rect(x - 1, y - 21, 2, 2, accent); cv.dot(x - 1, y - 21, '#ffffff');
      cv.part = 'glow';
      for (const [dx, dy] of [[-3, -22], [2, -23], [-3, -19], [3, -20]]) cv.set(x + dx, y + dy, shade(accent, 0.55));
      return;
    }
    case 'spear': {
      cv.part = 'haft';
      for (let i = -15; i <= 5; i++) cv.set(x, y + i, WOOD);
      cv.part = 'spearhead';
      for (let i = 0; i < 5; i++) { const w = i === 0 || i === 4 ? 1 : 3; cv.rect(x - Math.floor(w / 2), y - 16 - i, w, 1, blade); }
      cv.dot(x - 1, y - 18, '#ffffff');
      cv.part = 'tassel'; cv.rect(x - 1, y - 15, 3, 1, '#b0283a'); cv.dot(x - 1, y - 14, '#b0283a');
      return;
    }
    case 'bow': case 'longbow': {
      const h = kind === 'longbow' ? 10 : 7;
      cv.part = 'bow';
      for (let i = -h; i <= h; i++) { const dx = Math.round((i * i) / (h * 2.2)); cv.set(x - 2 + dx, y + i, i < 0 ? shade(WOOD, 0.15) : WOOD); }
      cv.part = 'string';
      for (let i = -h + 1; i < h; i++) cv.set(x + 2, y + i, '#efe6cc');
      return;
    }
    case 'crossbow': {
      cv.part = 'stock'; cv.rect(x - 5, y, 9, 2, WOOD); cv.dots(x - 5, y, 9, 1, shade(WOOD, 0.2));
      cv.part = 'prod'; cv.rect(x - 5, y - 3, 1, 8, STEEL);
      cv.part = 'bolt'; cv.rect(x - 7, y - 1, 6, 1, '#c9b48a'); cv.set(x - 8, y - 1, STEEL_HI);
      return;
    }
    case 'sling': { cv.part = 'sling'; cv.rect(x, y - 4, 1, 4, '#a07a4a'); cv.rect(x - 1, y - 6, 2, 2, '#7a7a7a'); return; }
    case 'orb': {
      cv.part = 'orb';
      cv.rect(x - 2, y - 5, 4, 4, shade(accent, 0.15)); cv.clear(x - 2, y - 5); cv.clear(x + 1, y - 5); cv.clear(x - 2, y - 2); cv.clear(x + 1, y - 2);
      cv.dot(x - 1, y - 4, '#ffffff');
      cv.part = 'glow';
      for (const [dx, dy] of [[-4, -6], [3, -7], [-3, -1], [0, -8]]) cv.set(x + dx, y + dy, shade(accent, 0.55));
      return;
    }
    case 'tome': {
      cv.part = 'tome'; cv.rect(x - 3, y - 2, 5, 5, '#3a1d4a');
      cv.dots(x - 3, y - 2, 5, 1, shade('#3a1d4a', 0.3)); cv.dots(x + 1, y - 1, 1, 4, '#e8e2d2');
      cv.dot(x - 1, y, accent);
      cv.part = 'glow'; for (const [dx, dy] of [[-4, -4], [1, -5]]) cv.set(x + dx, y + dy, shade(accent, 0.55));
      return;
    }
    case 'lute': {
      cv.part = 'lute';
      cv.rect(x - 2, y - 1, 5, 5, '#b07a3a'); cv.clear(x - 2, y - 1); cv.clear(x + 2, y - 1); cv.clear(x - 2, y + 3); cv.clear(x + 2, y + 3);
      cv.dot(x, y + 1, '#3a2a1e');
      cv.part = 'neckl'; cv.rect(x, y - 7, 1, 6, '#5a3a22'); cv.rect(x - 1, y - 8, 2, 1, '#5a3a22');
      return;
    }
    default: return;
  }
}

/** Temná, tlumená paleta: nižší sytost a jas, ale kontrastní světla. */
function grit(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  let r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, sat = 0;
  const l = (max + min) / 2;
  const d = max - min;
  if (d) {
    sat = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h /= 6;
  }
  const s2 = sat * 0.68;
  const l2 = Math.min(1, Math.pow(l, 1.22) * 0.94);
  const q = l2 < 0.5 ? l2 * (1 + s2) : l2 + s2 - l2 * s2, p2 = 2 * l2 - q;
  const hue = (t: number) => { t = (t + 1) % 1; return t < 1 / 6 ? p2 + (q - p2) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p2 + (q - p2) * (2 / 3 - t) * 6 : p2; };
  [r, g, b] = [hue(h + 1 / 3), hue(h), hue(h - 1 / 3)];
  return '#' + [r, g, b].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
}

/** Stínování po částech: světlo zleva shora, pravá strana každé části ve stínu, ostré hrany. */
function shadeCells(g: (Cell | null)[][]): Px[][] {
  const partAt = (x: number, y: number) => g[y]?.[x]?.part;
  // rozsah každé části v řádku kvůli stínu na pravé polovině
  const extent = g.map((row) => {
    const m = new Map<string, [number, number]>();
    row.forEach((cell, x) => { if (!cell) return; const e = m.get(cell.part); if (e) e[1] = x; else m.set(cell.part, [x, x]); });
    return m;
  });
  return g.map((row, y) =>
    row.map((cell, x) => {
      if (!cell) return null;
      if (cell.flat) return grit(cell.c);
      const p = cell.part;
      let f = 0;
      const right = partAt(x + 1, y), below = partAt(x, y + 1);
      // tmavá linka mezi různými díly (paže přes trup, vlasy přes tvář…)
      if (right && right !== p) f = -0.58;
      else if (below && below !== p) f = -0.5;
      else if (right !== p) f = -0.42;
      else if (below !== p) f = -0.26;
      else if (partAt(x - 1, y) !== p || partAt(x, y - 1) !== p) f = 0.2;
      else {
        const [a, b] = extent[y].get(p)!;
        if (b - a >= 4 && x > a + (b - a) * 0.75) f = -0.12;
      }
      return grit(f ? shade(cell.c, f) : cell.c);
    }),
  );
}

/** Černý obrys a bílý okraj samolepky. */
function outline(g: Px[][]): Px[][] {
  const H = g.length, W = g[0].length;
  const filled = (gg: Px[][], x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && !!gg[y][x];
  const a = g.map((row, y) => row.map((c, x) => c ?? ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => filled(g, x + dx, y + dy)) ? OUTLINE : null)));
  return a.map((row, y) => row.map((c, x) => c ?? ([[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([dx, dy]) => filled(a, x + dx, y + dy)) ? STICKER : null)));
}
