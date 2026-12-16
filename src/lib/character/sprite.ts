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
export const SPRITE_W = 52;
export const SPRITE_H = 66;
const FOOT = 62;
const CX = 26;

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
  pulelf: '#e6b48c', pulork: '#8fa36b', tiefling: '#b5463f',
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

type WeaponKind = 'sword' | 'shortsword' | 'greatsword' | 'rapier' | 'axe' | 'greataxe' | 'hammer' | 'mace' | 'club' | 'staff' | 'spear' | 'bow' | 'longbow' | 'crossbow' | 'dagger' | 'sickle' | 'sling' | 'orb' | 'tome' | 'lute' | 'none';

const WEAPON_KIND: Record<string, WeaponKind> = {
  dyka: 'dagger', hul: 'staff', kopi: 'spear', kyj: 'club', 'lehke-kladivo': 'hammer', ostep: 'spear',
  palcat: 'mace', 'rucni-sekera': 'axe', srp: 'sickle', 'kratky-luk': 'bow', 'lehka-kuse': 'crossbow',
  prak: 'sling', sipka: 'dagger', 'dlouhy-mec': 'sword', 'kratky-mec': 'shortsword', 'obourucni-mec': 'greatsword',
  'obourucni-sekera': 'greataxe', rapir: 'rapier', savle: 'sword', 'valecna-sekera': 'axe',
  'valecne-kladivo': 'hammer', 'dlouhy-luk': 'longbow', 'rucni-kuse': 'crossbow',
};

interface ClassStyle {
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

export function buildSprite(c: Character, opts: { armorOn?: boolean; shieldOn?: boolean } = {}): SpriteResult {
  const cv = new Canvas();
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
  const skin = look.skin;
  const skinDk = shade(skin, -0.22);

  /* --- proporce podle rasy --- */
  const P = isSmall ? { legH: 9, torsoH: 10, sw: 12, ww: 10 }
    : isDwarf ? { legH: 10, torsoH: 12, sw: 17, ww: 16 }
    : isOrc ? { legH: 16, torsoH: 15, sw: 18, ww: 14 }
    : isDragon ? { legH: 16, torsoH: 15, sw: 17, ww: 13 }
    : isElf ? { legH: 17, torsoH: 14, sw: 14, ww: 11 }
    : { legH: 16, torsoH: 14, sw: 15, ww: 12 };
  const legTop = FOOT - P.legH;
  const torsoTop = legTop - P.torsoH;
  const headBot = torsoTop - 2;
  const headTop = headBot - 9;
  const hl = CX - 5; // levý okraj hlavy (10 px)
  const rowW = (i: number) => P.sw - Math.round(((P.sw - P.ww) * i) / Math.max(1, P.torsoH - 1));
  const tl = CX - P.sw / 2; // levý okraj ramen
  const tr = CX + P.sw / 2 - 1;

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

  /* ============ vrstva 1: věci za tělem ============ */
  const cloak = cls.cloak && !robeOn ? cls.cloak : c.classId === 'paladin' ? '#8a1c2a' : undefined;
  if (cloak) {
    cv.part = 'cloak';
    const bottom = FOOT - 2;
    for (let y = torsoTop; y <= bottom; y++) {
      const spread = Math.min(4, Math.floor((y - torsoTop) / 5) + 2);
      cv.rect(tl - spread, y, P.sw + spread * 2, 1, cloak);
    }
    // podšívka a záhyby
    for (let y = torsoTop + 6; y <= bottom; y++) {
      cv.dot(tl - Math.min(4, Math.floor((y - torsoTop) / 5) + 2), y, shade(cloak, 0.25));
      if ((y - torsoTop) % 2 === 0) { cv.dot(tl - 1, y, shade(cloak, -0.25)); cv.dot(tr + 1, y, shade(cloak, -0.25)); }
    }
    for (let x = tl - 4; x <= tr + 4; x++) if ((x * 7) % 5 < 2) cv.clear(x, bottom); else if ((x * 3) % 4 === 0) cv.set(x, bottom + 1, shade(cloak, -0.15));
  }
  if (look.hair && look.longHair && !fullHelm && cls.head !== 'hood') {
    cv.part = 'hairback';
    cv.rect(hl - 1, headTop + 2, 12, 12, look.hair);
    for (let y = headTop + 4; y < headTop + 14; y += 2) { cv.dot(hl - 1, y, shade(look.hair, 0.25)); cv.dot(hl + 10, y + 1, shade(look.hair, -0.25)); }
  }
  if (isTief) {
    cv.part = 'tail';
    const tc = shade(skin, -0.12);
    const pts: [number, number][] = [[0, 0], [1, 1], [2, 2], [3, 3], [4, 4], [5, 5], [6, 5], [7, 4], [8, 3], [8, 2]];
    for (const [dx, dy] of pts) cv.rect(tr + 1 + dx, legTop + 2 + dy, 2, 2, tc);
    cv.rect(tr + 8, legTop + 1, 3, 2, '#7a1c1c'); cv.set(tr + 9, legTop, '#7a1c1c');
    traits.push('ocas a rohy');
  }
  if (isDragon) {
    cv.part = 'tail';
    for (let i = 0; i < 8; i++) cv.rect(tr - 1 + i, legTop + 3 + i, 3, 2, shade(skin, -0.1));
    for (let i = 0; i < 8; i += 2) cv.dot(tr + i, legTop + 3 + i, shade(skin, 0.3));
    traits.push('šupiny');
  }
  if (weapon === 'bow' || weapon === 'longbow') {
    cv.part = 'quiver';
    cv.rect(tr - 2, torsoTop - 4, 4, 10, '#6b4a2e');
    cv.dots(tr - 2, torsoTop, 4, 1, LEATHER_DK);
    for (let i = 0; i < 3; i++) { cv.part = 'arrow' + i; cv.rect(tr - 2 + i, torsoTop - 7, 1, 3, '#c9b48a'); cv.set(tr - 2 + i, torsoTop - 8, ['#c0392b', '#e8e2d2', '#c0392b'][i]); }
  }

  /* ============ vrstva 2: nohy ============ */
  const lw = Math.max(4, Math.floor(P.ww / 2) - 1);
  const legL = CX - 1 - lw;
  const legR = CX + 1;
  const bootH = isSmall ? 3 : 4;
  for (const [x0, name] of [[legL, 'legL'], [legR, 'legR']] as const) {
    const dir = name === 'legL' ? -1 : 1;
    const off = (y: number) => Math.floor((y - legTop) / 4) * dir;
    cv.part = name;
    for (let y = legTop; y < FOOT - bootH; y++) cv.rect(x0 + off(y), y, lw, 1, pants);
    const knee = legTop + Math.floor((P.legH - bootH) / 2);
    const x = x0 + off(knee);
    if (heavy) {
      cv.dots(x, knee - 1, lw, 1, STEEL_DK);
      cv.dots(x + 1, knee, lw - 2, 2, STEEL_HI);
      cv.dot(x + Math.floor(lw / 2), knee, '#ffffff');
    } else {
      cv.dots(x, knee, lw, 1, shade(pants, -0.25));
      cv.dot(x + 1, knee - 1, shade(pants, 0.2));
    }
    // boty vytočené ven (půlčík bos, s chlupatými nárty)
    cv.part = name + 'b';
    const bx = x0 + off(FOOT - 1) - (dir < 0 ? 2 : 0);
    const bw = lw + 2;
    if (isHalfling && !heavy) {
      cv.rect(bx, FOOT - bootH, bw, bootH, skin);
      cv.dots(bx, FOOT - bootH, bw, 1, look.hair ?? '#5b3a22');
      cv.dot(bx + 2, FOOT - bootH + 1, look.hair ?? '#5b3a22');
    } else {
      cv.rect(bx + (dir < 0 ? 2 : 0), FOOT - bootH, lw, 2, boot);
      cv.rect(bx, FOOT - bootH + 2, bw, bootH - 2, boot);
      cv.dots(bx + (dir < 0 ? 2 : 0), FOOT - bootH, lw, 1, heavy ? STEEL_HI : shade(boot, 0.3));
      cv.dots(bx, FOOT - 1, bw, 1, heavy ? '#4a5058' : '#24160e');
      if (!heavy) cv.dot(bx + (dir < 0 ? 3 : 1), FOOT - bootH + 1, GOLD);
    }
  }

  /* ============ vrstva 3: trup ============ */
  cv.part = 'torso';
  for (let i = 0; i < P.torsoH; i++) {
    const w = rowW(i);
    cv.rect(CX - w / 2, torsoTop + i, w, 1, torsoColor);
  }
  const wl = CX - P.ww / 2; // levý okraj pasu
  const wr = CX + P.ww / 2 - 1;
  const beltY = legTop - 2;

  if (robeOn) {
    // roucho: rozšiřuje se dolů přes nohy
    cv.part = 'robe';
    for (let y = legTop - 1; y < FOOT - bootH + 1; y++) {
      const w = P.ww + Math.floor((y - legTop) / 3) * 2;
      cv.rect(CX - w / 2, y, w, 1, cls.cloth);
    }
    const hemY = FOOT - bootH;
    const hemW = P.ww + Math.floor((hemY - legTop) / 3) * 2;
    cv.dots(CX - hemW / 2, hemY, hemW, 1, cls.trim);
    cv.dots(CX - 1, torsoTop + 2, 2, hemY - torsoTop - 2, cls.trim);
    for (let y = legTop + 2; y < hemY; y += 1) { cv.dot(CX - 4 - Math.floor((y - legTop) / 6), y, shade(cls.cloth, -0.2)); cv.dot(CX + 3 + Math.floor((y - legTop) / 6), y, shade(cls.cloth, -0.2)); }
    cv.part = 'torso';
  }

  if (c.classId === 'barbar' && !armor) {
    for (let i = 0; i < P.torsoH - 4; i++) { const w = rowW(i); cv.rect(CX - w / 2, torsoTop + i, w, 1, skin); }
    cv.dots(CX - 4, torsoTop + 4, 3, 1, skinDk); cv.dots(CX + 1, torsoTop + 4, 3, 1, skinDk);
    cv.dots(CX - 1, torsoTop + 6, 1, 5, skinDk); cv.dots(CX - 3, torsoTop + 8, 2, 1, skinDk); cv.dots(CX + 1, torsoTop + 8, 2, 1, skinDk);
    // kožešinový bederní pás a ramenní kožešina
    cv.part = 'fur';
    cv.rect(wl - 1, beltY - 2, P.ww + 2, 5, hide);
    for (let x = wl - 1; x <= wr + 1; x += 2) { cv.set(x, beltY + 3, hide); cv.dot(x, beltY - 1, shade(hide, 0.3)); }
    cv.rect(tl - 1, torsoTop - 1, 6, 4, '#c8b08a');
    for (let x = tl - 1; x < tl + 5; x += 2) cv.dot(x, torsoTop + 2, '#a08a64');
    cv.part = 'torso';
    // válečné barvy na hrudi
    cv.dots(CX + 2, torsoTop + 1, 1, 4, '#3c5cb8'); cv.dots(CX + 4, torsoTop + 2, 1, 3, '#3c5cb8');
  } else if (heavy) {
    // kyrys s hřebenem, pás plátů (fauld), nýty
    const ridge = CX - 1;
    cv.dots(ridge, torsoTop + 1, 1, P.torsoH - 4, STEEL_HI);
    cv.dots(ridge + 1, torsoTop + 1, 1, P.torsoH - 4, STEEL_DK);
    cv.dots(CX - rowW(0) / 2 + 1, torsoTop, rowW(0) - 2, 1, STEEL_HI);
    for (let k = 0; k < 3; k++) {
      const y = beltY - 2 + k * 2;
      const w = P.ww + k * 2;
      cv.rect(CX - w / 2, y, w, 2, k % 2 ? shade(STEEL, -0.05) : STEEL);
      cv.dots(CX - w / 2, y + 1, w, 1, STEEL_DK);
    }
    if (c.armor === 'dlahova') for (let x = Math.ceil(CX - rowW(3) / 2) + 1; x < CX + rowW(3) / 2 - 1; x += 2) cv.dots(x, torsoTop + 3, 1, P.torsoH - 7, STEEL_DK);
    if (c.armor === 'krouzkova' || c.armor === 'dratena') for (let y = torsoTop + 2; y < beltY - 2; y++) for (let x = Math.ceil(CX - rowW(y - torsoTop) / 2); x < CX + rowW(y - torsoTop) / 2; x++) if ((x + y) % 2 === 0) cv.dot(x, y, shade(STEEL, -0.18));
    if (c.classId === 'paladin' || c.classId === 'klerik') {
      // tabard se znakem
      cv.part = 'tabard';
      const tab = c.classId === 'klerik' ? '#ece4d0' : cls.accent;
      cv.rect(CX - 4, torsoTop + 2, 8, P.torsoH + 5, tab);
      cv.rect(CX - 3, torsoTop + P.torsoH + 7, 6, 1, tab);
      cv.dots(CX - 4, torsoTop + 2, 8, 1, GOLD);
      const em = c.classId === 'klerik' ? GOLD : GOLD_HI;
      cv.dots(CX - 1, torsoTop + 4, 2, 7, em); cv.dots(CX - 3, torsoTop + 6, 6, 2, em);
      cv.dot(CX - 1, torsoTop + 4, '#fff6d0');
      cv.part = 'torso';
    }
  } else if (medium) {
    if (c.armor === 'kozesinova') {
      for (let y = torsoTop + 1; y < beltY; y += 2) for (let x = Math.ceil(CX - rowW(y - torsoTop) / 2) + ((y / 2) % 2); x < CX + rowW(y - torsoTop) / 2; x += 3) cv.dot(x, y, shade(hide, 0.22));
      cv.part = 'fur'; cv.rect(tl, torsoTop - 1, P.sw, 3, '#c8b08a');
      for (let x = tl; x < tl + P.sw; x += 2) cv.set(x, torsoTop + 2, '#c8b08a');
      cv.part = 'torso';
    } else if (c.armor === 'supinova') {
      for (let y = torsoTop + 1; y < beltY; y += 2) for (let x = Math.ceil(CX - rowW(y - torsoTop) / 2) + ((y / 2) % 2); x < CX + rowW(y - torsoTop) / 2; x += 2) { cv.dot(x, y, shade(chain, 0.3)); cv.dot(x, y + 1, shade(chain, -0.25)); }
    } else {
      for (let y = torsoTop + 1; y < beltY; y++) for (let x = Math.ceil(CX - rowW(y - torsoTop) / 2); x < CX + rowW(y - torsoTop) / 2; x++) if ((x + y) % 2 === 0) cv.dot(x, y, shade(chain, y % 4 === 0 ? 0.3 : -0.2));
    }
    if (c.armor === 'kyrys' || c.armor === 'polovicni-platova') {
      cv.part = 'plate';
      for (let i = 1; i < P.torsoH - 4; i++) { const w = rowW(i) - 4; cv.rect(CX - w / 2, torsoTop + i, w, 1, STEEL); }
      cv.dots(CX - 1, torsoTop + 2, 1, P.torsoH - 7, STEEL_HI);
      cv.dot(CX - rowW(1) / 2 + 2, torsoTop + 2, GOLD); cv.dot(CX + rowW(1) / 2 - 3, torsoTop + 2, GOLD);
      cv.part = 'torso';
    }
  } else if (light) {
    // kožená zbroj: pruhy, prošití, cvočky
    for (let y = torsoTop + 3; y < beltY; y += 3) cv.dots(Math.ceil(CX - rowW(y - torsoTop) / 2), y, rowW(y - torsoTop), 1, shade(leather, -0.22));
    if (c.armor === 'prosivana') for (let y = torsoTop + 1; y < beltY; y++) for (let x = Math.ceil(CX - rowW(y - torsoTop) / 2); x < CX + rowW(y - torsoTop) / 2; x++) if ((x + y) % 4 === 0 || (x - y) % 4 === 0) cv.dot(x, y, shade(leather, -0.18));
    if (c.armor === 'pobijena-kozena') for (let y = torsoTop + 2; y < beltY; y += 3) for (let x = Math.ceil(CX - rowW(y - torsoTop) / 2) + 1; x < CX + rowW(y - torsoTop) / 2; x += 3) cv.dot(x, y, '#d8d0b0');
    // šikmý řemen přes hruď
    for (let i = 0; i < P.torsoH - 3; i++) cv.dot(CX - rowW(0) / 2 + 2 + i, torsoTop + i, LEATHER_DK);
  } else if (c.classId !== 'barbar') {
    // oděv: výstřih, lem, záhyby
    cv.dots(CX - 2, torsoTop, 4, 1, skin); cv.dots(CX - 1, torsoTop + 1, 2, 1, skin); cv.dot(CX - 1, torsoTop + 2, skinDk);
    cv.dots(CX - 3, torsoTop, 1, 3, cls.trim); cv.dots(CX + 2, torsoTop, 1, 3, cls.trim);
    for (let y = torsoTop + 4; y < beltY; y += 2) cv.dot(CX + 2, y, shade(cls.cloth, -0.2));
    if (!robeOn) cv.dots(wl, beltY - 1, P.ww, 1, cls.trim);
  }
  if (c.classId === 'klerik' && !heavy) {
    cv.dots(CX - 1, torsoTop + 4, 2, 5, GOLD); cv.dots(CX - 3, torsoTop + 5, 6, 2, GOLD); cv.dot(CX - 1, torsoTop + 4, GOLD_HI);
    traits.push('svatý symbol');
  }
  // opasek s přezkou a měšcem
  if (!(c.classId === 'barbar' && !armor)) {
    cv.part = 'belt';
    cv.rect(wl, beltY, P.ww, 2, robeOn ? cls.accent : heavy ? '#5a4632' : LEATHER_DK);
    cv.dots(CX - 2, beltY, 3, 2, GOLD); cv.dot(CX - 1, beltY, GOLD_HI); cv.dot(CX - 1, beltY + 1, robeOn ? cls.accent : LEATHER_DK);
    cv.part = 'pouch';
    cv.rect(wr - 3, beltY + 2, 3, 3, '#8a6038'); cv.dots(wr - 3, beltY + 2, 3, 1, '#5a3e24'); cv.dot(wr - 2, beltY + 3, GOLD);
  }
  if (cloak) { cv.part = 'clasp'; cv.rect(CX - 1 - 4, torsoTop, 2, 2, GOLD); cv.rect(CX + 3, torsoTop, 2, 2, GOLD); cv.dot(CX - 5, torsoTop, GOLD_HI); cv.dot(CX + 3, torsoTop, GOLD_HI); }

  /* ============ vrstva 4: ramena a paže ============ */
  const raised = weapon !== 'none' && weapon !== 'crossbow' && weapon !== 'lute' && weapon !== 'tome';
  const armTop = torsoTop + 1;
  const handY = torsoTop + P.torsoH - 2; // horní řádek ruky u svěšené paže
  const wy = raised ? torsoTop + Math.min(6, P.torsoH - 4) : handY; // ruka se zbraní
  const gloves = heavy ? STEEL_DK : light || medium ? LEATHER_DK : skin;
  // levá paže (na obrázku vlevo) drží zbraň
  cv.part = 'armL';
  cv.rect(tl - 4, armTop, 4, wy - armTop, sleeve);
  if (robeOn) cv.rect(tl - 5, wy - 3, 5, 3, cls.cloth);
  cv.part = 'handL';
  cv.rect(tl - 5, wy - 1, 4, 3, gloves);
  cv.dots(tl - 5, wy, 1, 1, shade(gloves, -0.25));
  // pravá paže drží štít nebo visí
  cv.part = 'armR';
  cv.rect(tr + 1, armTop, 4, handY - armTop, sleeve);
  if (robeOn) { cv.rect(tr + 1, handY - 3, 5, 3, cls.cloth); cv.dots(tr + 1, handY - 1, 5, 1, cls.trim); }
  cv.part = 'handR';
  cv.rect(tr + 1, handY, 4, 3, gloves);
  // nárameníky
  if (heavy || medium || light) {
    const pc = heavy ? STEEL : medium ? (c.armor === 'kozesinova' ? '#c8b08a' : STEEL) : shade(leather, -0.12);
    for (const [x, name] of [[tl - 5, 'pauldL'], [tr, 'pauldR']] as const) {
      cv.part = name;
      cv.rect(x, torsoTop - 1, 6, 2, pc); cv.rect(x + 1, torsoTop + 1, 4, heavy ? 3 : 2, pc);
      if (heavy) { cv.dots(x + 1, torsoTop - 1, 4, 1, STEEL_HI); cv.dots(x + 1, torsoTop + 2, 4, 1, STEEL_DK); cv.dot(x + 2, torsoTop, '#e8c84a'); }
    }
  }
  if (robeOn) { cv.dots(tl - 5, wy - 1, 5, 1, cls.trim); }

  /* ============ vrstva 5: hlava ============ */
  cv.part = 'neck';
  cv.rect(CX - 2, headBot + 1, 4, 2, skinDk);
  cv.part = 'head';
  cv.rect(hl, headTop, 10, 10, skin);
  cv.clear(hl, headTop); cv.clear(hl + 9, headTop); cv.clear(hl, headBot); cv.clear(hl + 9, headBot);
  // tvář ve stínu (světlo zleva), stín pod obočím
  cv.dots(hl + 6, headTop + 1, 3, 8, shade(skin, -0.2)); cv.dots(hl + 1, headTop + 4, 8, 1, shade(skin, -0.12));
  if (isOrc) { cv.rect(hl - 1, headTop + 5, 12, 4, skin); }
  // obličej
  const eyeY = headTop + 5;
  const brow = look.hair ? shade(look.hair, -0.15) : skinDk;
  cv.dots(hl + 2, eyeY - 1, 2, 1, isOrc ? shade(skin, -0.4) : brow);
  cv.dots(hl + 6, eyeY - 1, 2, 1, isOrc ? shade(skin, -0.4) : brow);
  cv.dot(hl + 3, eyeY, look.eyes); cv.dot(hl + 6, eyeY, look.eyes);
  cv.dot(hl + 2, eyeY, shade(skin, -0.3)); cv.dot(hl + 7, eyeY, shade(skin, -0.3));
  cv.dot(hl + 6, eyeY, shade(look.eyes, -0.2));
  cv.dot(hl + 3, eyeY + 1, skinDk); cv.dot(hl + 6, eyeY + 1, skinDk);
  if (isGnome) { cv.dots(hl + 4, eyeY + 1, 2, 2, shade(skin, -0.1)); cv.dot(hl + 5, eyeY + 2, skinDk); }
  else cv.dot(hl + 5, eyeY + 2, skinDk);
  cv.dots(hl + 4, eyeY + 3, 2, 1, isOrc ? '#3a2a22' : shade(skin, -0.35));
  if (!isDragon && !isOrc) { cv.dot(hl + 1, eyeY + 2, shade(skin, -0.08)); cv.dot(hl + 8, eyeY + 2, shade(skin, -0.08)); }
  if (isOrc) { cv.dot(hl + 3, eyeY + 2, '#f6f1e2'); cv.dot(hl + 6, eyeY + 2, '#f6f1e2'); cv.dot(hl + 3, eyeY + 3, '#f6f1e2'); cv.dot(hl + 6, eyeY + 3, '#f6f1e2'); traits.push('kly'); }
  if (cls.paint) { cv.dots(hl + 1, eyeY + 1, 1, 2, '#3c5cb8'); cv.dots(hl + 8, eyeY + 1, 1, 2, '#3c5cb8'); }
  if (look.scar) { cv.dot(hl + 7, eyeY - 2, '#9a3a32'); cv.dot(hl + 7, eyeY - 1, '#9a3a32'); cv.dot(hl + 7, eyeY + 1, '#9a3a32'); cv.dot(hl + 6, eyeY + 2, '#9a3a32'); }
  if (isDragon) {
    // čenich, nozdry, hřebínek a rohy
    cv.part = 'snout';
    cv.rect(hl + 2, eyeY + 1, 6, 4, shade(skin, 0.18));
    cv.dot(hl + 3, eyeY + 2, OUTLINE); cv.dot(hl + 6, eyeY + 2, OUTLINE);
    cv.dots(hl + 3, eyeY + 4, 4, 1, shade(skin, -0.35));
    cv.part = 'horns';
    for (let i = 0; i < 4; i++) { cv.set(hl - 1 - Math.floor(i / 2), headTop + 1 - i, '#e8dcc0'); cv.set(hl + 10 + Math.floor(i / 2), headTop + 1 - i, '#e8dcc0'); }
    cv.part = 'crest';
    for (let x = hl + 2; x < hl + 8; x += 2) { cv.set(x, headTop - 1, shade(skin, -0.25)); cv.set(x + 1, headTop - 2, shade(skin, -0.25)); }
    for (let y = headTop + 1; y < headTop + 4; y++) for (let x = hl + 1; x < hl + 9; x += 2) cv.dot(x + (y % 2), y, shade(skin, 0.14));
  }
  // uši
  cv.part = 'ears';
  if (isElf) {
    for (let i = 0; i < 4; i++) { cv.set(hl - 1 - i, eyeY - i, skin); cv.set(hl + 10 + i, eyeY - i, skin); }
    cv.set(hl - 1, eyeY + 1, skin); cv.set(hl + 10, eyeY + 1, skin);
    traits.push('špičaté uši');
  } else if (!isDragon) {
    cv.rect(hl - 1, eyeY, 1, 3, skin); cv.rect(hl + 10, eyeY, 1, 3, skin);
    if (isGnome) { cv.set(hl - 2, eyeY - 1, skin); cv.set(hl + 11, eyeY - 1, skin); }
    cv.dot(hl - 1, eyeY + 1, skinDk); cv.dot(hl + 10, eyeY + 1, skinDk);
  }
  // vlasy
  if (look.hair && !fullHelm) {
    cv.part = 'hair';
    const h = look.hair, hi = shade(h, 0.3), dk = shade(h, -0.3);
    cv.rect(hl, headTop - 1, 10, 3, h);
    cv.rect(hl - 1, headTop, 1, 5, h); cv.rect(hl + 10, headTop, 1, 5, h);
    cv.set(hl, headTop + 2, h); cv.set(hl + 9, headTop + 2, h); cv.set(hl, headTop + 3, h); cv.set(hl + 9, headTop + 3, h);
    // ofina v pramenech
    for (const x of [1, 2, 4, 7, 8]) cv.set(hl + x, headTop + 2, h);
    for (const x of [1, 7]) cv.set(hl + x, headTop + 3, h);
    cv.dots(hl + 2, headTop - 1, 3, 1, hi); cv.dot(hl + 1, headTop, hi); cv.dot(hl + 6, headTop, hi);
    cv.dot(hl + 3, headTop + 1, dk); cv.dot(hl + 6, headTop + 1, dk);
    if (isHalfling) for (let x = hl; x < hl + 10; x += 2) cv.set(x, headTop - 2, h);
  } else if (!look.hair && !fullHelm && !isDragon) {
    cv.dots(hl + 2, headTop + 1, 2, 1, shade(skin, 0.35));
  }
  if (look.beard) {
    cv.part = 'beard';
    const bc = look.hair ?? '#8a6a4a';
    const len = isDwarf ? 9 : 2;
    cv.rect(hl, eyeY + 1, 1, 4, bc); cv.rect(hl + 9, eyeY + 1, 1, 4, bc);
    cv.rect(hl + 1, eyeY + 3, 8, 2 + Math.min(len, 2), bc);
    for (let i = 0; i < len - 2; i++) { const w = 8 - Math.floor(i / 2) * 2; cv.rect(CX - w / 2, eyeY + 7 + i, w, 1, bc); }
    // knír a pramínky
    cv.part = 'stache';
    cv.rect(hl + 2, eyeY + 2, 6, 1, shade(bc, 0.12)); cv.set(hl + 1, eyeY + 3, shade(bc, 0.12)); cv.set(hl + 8, eyeY + 3, shade(bc, 0.12));
    cv.dots(hl + 4, eyeY + 3, 2, 1, shade(skin, -0.4));
    for (let y = eyeY + 5; y < eyeY + 5 + len; y += 2) { cv.dot(CX - 2, y, shade(bc, -0.25)); cv.dot(CX + 1, y + 1, shade(bc, 0.25)); }
    if (isDwarf) { cv.part = 'beardclasp'; cv.rect(CX - 1, eyeY + 6 + len - 3, 2, 2, GOLD); }
  }
  if (isTief) {
    cv.part = 'horns';
    const hc = '#4a3434', hh = '#7a5a5a';
    const L: [number, number][] = [[2, 0], [1, -1], [1, -2], [0, -3], [0, -4], [1, -5]];
    for (const [dx, dy] of L) { cv.rect(hl + dx, headTop + dy, 2, 1, hc); cv.rect(hl + 8 - dx, headTop + dy, 2, 1, hc); }
    cv.dot(hl + 1, headTop - 5, hh); cv.dot(hl + 9, headTop - 5, hh);
  }

  /* ============ vrstva 6: pokrývka hlavy ============ */
  if (fullHelm) {
    cv.part = 'helm';
    cv.rect(hl - 1, headTop - 2, 12, 12, STEEL);
    cv.clear(hl - 1, headTop - 2); cv.clear(hl + 10, headTop - 2);
    cv.dots(hl, headTop - 2, 10, 1, STEEL_HI); cv.dots(hl - 1, headTop - 1, 1, 6, STEEL_HI);
    cv.dots(CX - 1, headTop - 2, 1, 7, STEEL_HI); cv.dots(CX, headTop - 2, 1, 7, STEEL_DK);
    cv.dots(hl, eyeY, 10, 1, '#1d1714'); cv.dots(hl + 1, eyeY - 1, 8, 1, STEEL_DK);
    for (let x = hl + 1; x < hl + 9; x += 2) { cv.dot(x, eyeY + 2, '#1d1714'); cv.dot(x, eyeY + 3, '#1d1714'); }
    cv.dot(hl, headTop + 2, GOLD); cv.dot(hl + 9, headTop + 2, GOLD);
    if (c.classId === 'paladin' || c.classId === 'bojovnik') {
      cv.part = 'plume';
      const pc = c.classId === 'paladin' ? '#b0283a' : '#d8c8a0';
      for (let i = 0; i < 5; i++) cv.rect(CX - 1 + Math.floor(i / 2), headTop - 3 - i, 2, 1, pc);
      cv.rect(CX + 1, headTop - 8, 3, 1, pc); cv.dot(CX, headTop - 5, shade(pc, 0.3));
    }
    traits.push('helmice');
  } else if (heavy) {
    // kroužková kukla
    cv.part = 'coif';
    cv.rect(hl - 1, headTop - 2, 12, 4, STEEL); cv.rect(hl - 1, headTop + 2, 2, 9, STEEL); cv.rect(hl + 9, headTop + 2, 2, 9, STEEL);
    cv.rect(hl, headBot, 10, 2, STEEL);
    for (let y = headTop - 2; y < headBot + 2; y++) for (let x = hl - 1; x < hl + 11; x++) if ((x + y) % 2 === 0 && cv.g[y]?.[x]?.part === 'coif') cv.dot(x, y, STEEL_DK);
    traits.push('helmice');
  } else if (cls.head === 'wizard') {
    cv.part = 'hat';
    cv.rect(hl - 3, headTop - 1, 16, 2, cls.cloth);
    for (let i = 0; i < 9; i++) { const w = 10 - Math.floor(i * 0.9); cv.rect(CX - w / 2 + Math.floor(i / 4), headTop - 2 - i, w, 1, cls.cloth); }
    cv.rect(CX + 2, headTop - 11, 2, 1, cls.cloth); cv.rect(CX + 3, headTop - 12, 2, 1, cls.cloth); cv.set(CX + 5, headTop - 12, cls.cloth);
    cv.dots(hl - 1, headTop - 2, 12, 1, cls.accent);
    cv.dot(CX - 2, headTop - 6, GOLD_HI); cv.dot(CX + 1, headTop - 8, GOLD_HI); cv.dot(CX - 1, headTop - 4, GOLD_HI);
    cv.dot(CX - 2, headTop - 5, cls.accent); cv.dot(CX - 3, headTop - 6, cls.accent); cv.dot(CX - 1, headTop - 6, cls.accent); cv.dot(CX - 2, headTop - 7, cls.accent);
    traits.push('čarodějný klobouk');
  } else if (cls.head === 'hood') {
    cv.part = 'hood';
    const hc = cls.cloak ?? cls.cloth;
    cv.rect(hl - 1, headTop - 3, 12, 4, hc);
    cv.rect(hl - 2, headTop, 3, 10, hc); cv.rect(hl + 9, headTop, 3, 10, hc);
    cv.rect(hl - 2, headBot, 14, 3, hc);
    cv.set(CX - 1, headTop - 4, hc); cv.set(CX, headTop - 4, hc); cv.set(CX + 1, headTop - 5, hc);
    // stín kápě v obličeji
    cv.dots(hl + 1, headTop + 1, 8, 1, shade(skin, -0.45)); cv.dots(hl + 1, headTop + 2, 8, 1, shade(skin, -0.3));
    cv.dots(hl - 1, headTop - 2, 1, 10, shade(hc, 0.25));
    cv.dots(hl, headTop - 3, 10, 1, shade(hc, 0.2));
    traits.push('kápě');
  } else if (cls.head === 'bard') {
    cv.part = 'hat';
    const hat = '#6b2a3a';
    cv.rect(hl - 3, headTop - 1, 16, 2, hat);
    cv.rect(hl, headTop - 4, 10, 3, hat);
    cv.dots(hl, headTop - 2, 10, 1, GOLD);
    cv.part = 'feather';
    const fc = '#f2ead0';
    for (let i = 0; i < 7; i++) { cv.set(hl + 9 + Math.floor(i / 2), headTop - 3 - i, i < 3 ? fc : '#e8c84a'); cv.set(hl + 10 + Math.floor(i / 2), headTop - 3 - i, shade(fc, -0.15)); }
    traits.push('klobouk s perem');
  } else if (cls.head === 'leaves') {
    cv.part = 'leaves';
    for (let x = hl - 1; x <= hl + 10; x++) cv.set(x, headTop - 1, x % 2 ? '#5aa13a' : '#3f7a2a');
    for (let x = hl - 1; x <= hl + 10; x += 3) { cv.set(x, headTop - 2, '#8bbf4a'); cv.set(x + 1, headTop - 3, '#8bbf4a'); }
    cv.dot(CX, headTop - 1, '#e04a6a');
    traits.push('věnec z listí');
  } else if (cls.head === 'band') {
    cv.part = 'band';
    cv.rect(hl - 1, headTop + 1, 12, 2, cls.accent);
    cv.rect(hl + 10, headTop + 3, 2, 1, cls.accent); cv.rect(hl + 11, headTop + 4, 2, 2, cls.accent);
  } else if (cls.head === 'goggles') {
    cv.part = 'goggles';
    cv.rect(hl - 1, headTop + 1, 12, 1, '#4a3426');
    cv.rect(hl, headTop - 1, 4, 3, '#b07028'); cv.rect(hl + 6, headTop - 1, 4, 3, '#b07028');
    cv.dots(hl + 1, headTop, 2, 1, '#9fe0f0'); cv.dots(hl + 7, headTop, 2, 1, '#9fe0f0'); cv.dot(hl + 1, headTop, '#ffffff'); cv.dot(hl + 7, headTop, '#ffffff');
    traits.push('brýle');
  }
  if (cls.mask && !heavy) {
    cv.part = 'mask';
    cv.rect(hl, eyeY + 1, 10, 4, cls.accent);
    cv.dots(hl + 1, eyeY + 1, 8, 1, shade(cls.accent, 0.2));
    cv.dots(hl + 3, eyeY + 3, 1, 2, shade(cls.accent, -0.3)); cv.dots(hl + 6, eyeY + 3, 1, 2, shade(cls.accent, -0.3));
    traits.push('šátek přes obličej');
  }

  /* ============ vrstva 7: štít a zbraň ============ */
  if (shield) {
    cv.part = 'shield';
    const sx = tr + 2, sy = torsoTop + 2;
    const em = c.classId === 'paladin' || c.classId === 'klerik' ? GOLD : cls.accent;
    if (heavy || medium) {
      // erbový štít
      const face = c.classId === 'paladin' ? cls.accent : c.classId === 'klerik' ? '#ece4d0' : '#8a2a2a';
      for (let i = 0; i < 13; i++) { const w = i < 8 ? 10 : 10 - (i - 7) * 2; cv.rect(sx + (10 - w) / 2, sy + i, w, 1, face); }
      for (let i = 0; i < 13; i++) { const w = i < 8 ? 10 : 10 - (i - 7) * 2; cv.dot(sx + (10 - w) / 2, sy + i, STEEL_HI); cv.dot(sx + (10 - w) / 2 + w - 1, sy + i, STEEL_DK); }
      cv.dots(sx, sy, 10, 1, STEEL_HI);
      cv.dots(sx + 4, sy + 2, 2, 8, em); cv.dots(sx + 2, sy + 4, 6, 2, em); cv.dot(sx + 4, sy + 2, GOLD_HI);
    } else {
      // kulatý dřevěný štít s kovaným okrajem
      const r = 5.5, ox = sx + 5, oy = sy + 6;
      for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) {
        const d = Math.hypot(x + 0.5, y + 0.5);
        if (d > r + 0.4) continue;
        cv.set(ox + x, oy + y, d > r - 1 ? STEEL : (Math.floor((x + 6) / 3) % 2 ? '#8a5a32' : '#9a6a3a'));
      }
      cv.rect(ox - 1, oy - 1, 3, 3, STEEL_HI); cv.dot(ox, oy, '#ffffff');
      for (const [x, y] of [[-4, -3], [3, -4], [-3, 4], [4, 3]]) cv.dot(ox + x, oy + y, STEEL_DK);
      cv.dot(ox - 3, oy - 4, em);
    }
  }
  {
    const wc = new Canvas();
    drawWeapon(wc, weapon, tl - 3, wy - 1, cls.accent);
    const lean = ['bow', 'longbow', 'crossbow', 'tome', 'lute', 'orb', 'none'].includes(weapon) ? 0 : 0.45;
    wc.g.forEach((row, y) => row.forEach((cell, x) => {
      if (!cell) return;
      const nx = x + Math.round((y - (wy - 1)) * lean);
      if (nx >= 0 && nx < SPRITE_W) cv.g[y][nx] = cell;
    }));
  }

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
    cv.dot(x - Math.floor(w / 2), y - len + 1, '#ffffff');
    cv.part = 'guard';
    cv.rect(x - guard, y, guard * 2 + 1, 1, GOLD); cv.dot(x - guard, y, GOLD_HI); cv.dot(x, y, '#c03040');
    cv.part = 'grip';
    handle(3);
    cv.part = 'pommel';
    cv.rect(x - 1, y + 4, 3, 2, GOLD); cv.dot(x - 1, y + 4, GOLD_HI);
  };
  switch (kind) {
    case 'sword': return sword(15, 3, 3);
    case 'shortsword': return sword(10, 3, 2);
    case 'greatsword': return sword(21, 4, 4);
    case 'rapier': {
      sword(18, 1, 2);
      cv.part = 'basket';
      cv.rect(x - 2, y - 1, 5, 3, GOLD); cv.dots(x - 1, y, 3, 1, '#7a5a1a'); cv.dot(x - 2, y - 1, GOLD_HI);
      return;
    }
    case 'dagger': sword(6, 3, 2); return;
    case 'sickle': {
      cv.part = 'haft'; handle(4); cv.set(x, y, WOOD);
      cv.part = 'blade';
      const pts: [number, number][] = [[0, -1], [0, -2], [-1, -3], [-2, -4], [-3, -4], [-4, -3], [-5, -2]];
      for (const [dx, dy] of pts) cv.set(x + dx, y + dy, blade);
      cv.dot(x - 5, y - 2, '#ffffff');
      return;
    }
    case 'axe': case 'greataxe': {
      const top = kind === 'greataxe' ? 19 : 13;
      cv.part = 'haft';
      for (let i = -top; i <= 4; i++) cv.set(x, y + i, i > 0 ? (i % 2 ? grip : wrap) : WOOD);
      cv.dots(x, y - top, 1, top, shade(WOOD, 0.15));
      cv.part = 'axehead';
      const hy = y - top + 1;
      const bw = kind === 'greataxe' ? 5 : 4;
      for (let j = 0; j < 7; j++) { const w = j === 0 || j === 6 ? bw : j === 1 || j === 5 ? bw + 1 : bw + 1; cv.rect(x - w, hy + j, w, 1, blade); }
      for (let j = 1; j < 6; j++) cv.dot(x - bw - 1, hy + j, '#ffffff');
      cv.dots(x - 2, hy + 1, 1, 5, edge);
      if (kind === 'greataxe') { for (let j = 0; j < 7; j++) cv.rect(x + 1, hy + j, j === 0 || j === 6 ? 4 : 5, 1, blade); cv.dots(x + 3, hy + 1, 1, 5, edge); }
      cv.part = 'haftcap'; cv.rect(x - 1, hy - 1, 3, 1, STEEL_DK);
      return;
    }
    case 'hammer': {
      cv.part = 'haft';
      for (let i = -12; i <= 4; i++) cv.set(x, y + i, i > 0 ? (i % 2 ? grip : wrap) : WOOD);
      cv.part = 'hammerhead';
      cv.rect(x - 3, y - 16, 7, 5, STEEL);
      cv.dots(x - 3, y - 16, 7, 1, STEEL_HI); cv.dots(x - 3, y - 12, 7, 1, STEEL_DK); cv.dots(x - 3, y - 16, 1, 5, STEEL_HI);
      cv.dot(x, y - 14, GOLD);
      return;
    }
    case 'mace': case 'club': {
      cv.part = 'haft';
      for (let i = -9; i <= 4; i++) cv.set(x, y + i, i > 0 ? (i % 2 ? grip : wrap) : WOOD);
      cv.part = 'macehead';
      if (kind === 'club') { cv.rect(x - 1, y - 14, 3, 6, WOOD); cv.dot(x - 1, y - 13, '#5a3a22'); cv.dot(x + 1, y - 11, '#5a3a22'); return; }
      cv.rect(x - 2, y - 14, 5, 5, STEEL);
      cv.set(x, y - 15, STEEL); cv.set(x - 3, y - 12, STEEL); cv.set(x + 3, y - 12, STEEL); cv.set(x, y - 8, STEEL);
      cv.dots(x - 2, y - 14, 1, 5, STEEL_HI); cv.dots(x + 2, y - 14, 1, 5, STEEL_DK); cv.dot(x, y - 12, GOLD);
      return;
    }
    case 'staff': {
      cv.part = 'haft';
      for (let i = -22; i <= 6; i++) cv.set(x, y + i, WOOD);
      for (let i = -22; i <= 6; i += 4) cv.dot(x, y + i, shade(WOOD, -0.3));
      cv.part = 'crook';
      cv.rect(x - 2, y - 24, 5, 2, shade(WOOD, -0.1)); cv.set(x - 2, y - 25, WOOD); cv.set(x + 2, y - 25, WOOD);
      cv.part = 'gem';
      cv.rect(x - 1, y - 27, 3, 3, accent); cv.dot(x - 1, y - 27, '#ffffff'); cv.dot(x + 1, y - 25, shade(accent, -0.3));
      cv.part = 'glow';
      for (const [dx, dy] of [[-3, -29], [3, -28], [-4, -25], [4, -26]]) cv.set(x + dx, y + dy, shade(accent, 0.55));
      return;
    }
    case 'spear': {
      cv.part = 'haft';
      for (let i = -20; i <= 6; i++) cv.set(x, y + i, WOOD);
      cv.part = 'spearhead';
      for (let i = 0; i < 6; i++) { const w = i < 2 ? 1 : i < 5 ? 3 : 1; cv.rect(x - Math.floor(w / 2), y - 21 - i, w, 1, blade); }
      cv.dot(x - 1, y - 24, '#ffffff'); cv.dots(x, y - 25, 1, 4, edge);
      cv.part = 'tassel'; cv.rect(x - 1, y - 20, 3, 1, '#b0283a'); cv.dot(x - 1, y - 19, '#b0283a'); cv.dot(x + 1, y - 18, '#b0283a');
      return;
    }
    case 'bow': case 'longbow': {
      const h = kind === 'longbow' ? 13 : 9;
      cv.part = 'bow';
      for (let i = -h; i <= h; i++) { const dx = Math.round((i * i) / (h * 2.2)); cv.set(x - 3 + dx, y + i, WOOD); if (Math.abs(i) < h - 1) cv.dot(x - 3 + dx, y + i, i < 0 ? shade(WOOD, 0.2) : WOOD); }
      cv.rect(x - 3, y - 1, 2, 3, LEATHER_DK);
      cv.part = 'string';
      for (let i = -h + 1; i < h; i++) cv.set(x + 2, y + i, '#efe6cc');
      return;
    }
    case 'crossbow': {
      cv.part = 'stock'; cv.rect(x - 6, y, 11, 2, WOOD); cv.dots(x - 6, y, 11, 1, shade(WOOD, 0.2));
      cv.part = 'prod'; cv.rect(x - 6, y - 4, 2, 10, STEEL); cv.dots(x - 6, y - 4, 1, 10, STEEL_HI);
      cv.part = 'string'; cv.rect(x - 3, y - 3, 1, 8, '#efe6cc');
      cv.part = 'bolt'; cv.rect(x - 8, y - 1, 7, 1, '#c9b48a'); cv.set(x - 9, y - 1, STEEL_HI);
      return;
    }
    case 'sling': { cv.part = 'sling'; cv.rect(x, y - 5, 1, 5, '#a07a4a'); cv.rect(x - 1, y - 7, 3, 2, '#7a7a7a'); cv.dot(x - 1, y - 7, '#b0b0b0'); return; }
    case 'orb': {
      cv.part = 'orb';
      cv.rect(x - 2, y - 5, 5, 5, shade(accent, 0.15)); cv.clear(x - 2, y - 5); cv.clear(x + 2, y - 5); cv.clear(x - 2, y - 1); cv.clear(x + 2, y - 1);
      cv.dot(x - 1, y - 4, '#ffffff'); cv.dot(x, y - 3, '#fff6d0'); cv.dot(x + 1, y - 2, shade(accent, -0.25));
      cv.part = 'glow';
      for (const [dx, dy] of [[-4, -7], [3, -8], [-4, -2], [5, -4], [0, -9]]) cv.set(x + dx, y + dy, shade(accent, 0.55));
      return;
    }
    case 'tome': {
      cv.part = 'tome'; cv.rect(x - 3, y - 2, 6, 7, '#3a1d4a');
      cv.dots(x - 3, y - 2, 6, 1, shade('#3a1d4a', 0.3)); cv.dots(x + 2, y - 1, 1, 6, '#e8e2d2');
      cv.dots(x - 1, y, 2, 3, accent); cv.dot(x - 1, y, '#ffffff');
      cv.part = 'glow'; for (const [dx, dy] of [[-4, -4], [2, -5], [-1, -6]]) cv.set(x + dx, y + dy, shade(accent, 0.55));
      return;
    }
    case 'lute': {
      cv.part = 'lute';
      cv.rect(x - 3, y - 1, 6, 6, '#b07a3a'); cv.clear(x - 3, y - 1); cv.clear(x + 2, y - 1); cv.clear(x - 3, y + 4); cv.clear(x + 2, y + 4);
      cv.rect(x - 1, y + 1, 2, 2, '#3a2a1e');
      cv.part = 'neckl'; cv.rect(x, y - 9, 1, 8, '#5a3a22'); cv.rect(x - 1, y - 11, 3, 2, '#5a3a22');
      cv.dots(x, y - 8, 1, 8, '#efe6cc');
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
      if (partAt(x + 1, y) !== p) f = -0.42;
      else if (partAt(x, y + 1) !== p) f = -0.26;
      else if (partAt(x - 1, y) !== p || partAt(x, y - 1) !== p) f = 0.2;
      else {
        const [a, b] = extent[y].get(p)!;
        if (b - a >= 4 && x > a + (b - a) * 0.58) f = -0.2;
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
