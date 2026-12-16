import { normalize } from '../text';
import { ARMOR_BY_ID, CLASS_BY_ID, RACE_BY_ID, WEAPON_BY_ID } from './data';
import type { Character } from './calc';

/**
 * Pixelová postavička podle deníku: rasa (kůže, výška, uši, rohy…), povolání
 * (pokrývka hlavy, oděv, plášť), nošená zbroj a štít, první zbraň a popis vzhledu
 * (vlasy, oči, vousy, pleš, jizva). Výsledkem je mřížka barev, kterou vykreslí SVG.
 */
export const SPRITE_W = 40;
export const SPRITE_H = 48;
const FOOT = 43;
const CX = 20;

export const OUTLINE = '#17110e';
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

function shade(hex: string, f: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f)));
  const r = ch((n >> 16) & 255), g = ch((n >> 8) & 255), b = ch(n & 255);
  return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
}

const HAIR: [RegExp, string, string][] = [
  [/^(cern|havran|uhlov)/, '#1f1a1c', 'černé'],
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
  [/^(sed|stribr|bil)/, '#b9c0c8'],
  [/^(zlat|jantar|zlut)/, '#e0b030'],
  [/^(cerven|rud|krvav)/, '#d03030'],
  [/^(fial)/, '#8a4ad0'],
  [/^(cern)/, '#151010'],
];

const DRAGON: Record<string, string> = {
  cerny: '#3b3a44', modry: '#3d6ec2', mosazny: '#c99a46', bronzovy: '#9a6a32', medeny: '#b8683e',
  zlaty: '#d9a93a', zeleny: '#4f8f45', cerveny: '#b63a32', stribrny: '#b8c0cc', bily: '#e2e6ea',
};

interface Look {
  skin: string;
  hair: string | null;
  hairName?: string;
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
/* Kreslení                                                         */
/* --------------------------------------------------------------- */

class Canvas {
  g: Px[][] = Array.from({ length: SPRITE_H }, () => Array<Px>(SPRITE_W).fill(null));
  set(x: number, y: number, c: string) {
    if (x >= 0 && y >= 0 && x < SPRITE_W && y < SPRITE_H) this.g[y][x] = c;
  }
  rect(x: number, y: number, w: number, h: number, c: string) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c);
  }
  /** zrcadlově podle středu postavy */
  mirror(x: number, y: number, c: string) {
    this.set(x, y, c);
    this.set(2 * CX - 1 - x, y, c);
  }
  get(x: number, y: number): Px {
    return x >= 0 && y >= 0 && x < SPRITE_W && y < SPRITE_H ? this.g[y][x] : null;
  }
}

type WeaponKind = 'sword' | 'shortsword' | 'greatsword' | 'rapier' | 'axe' | 'greataxe' | 'hammer' | 'mace' | 'staff' | 'spear' | 'bow' | 'longbow' | 'crossbow' | 'dagger' | 'sickle' | 'sling' | 'orb' | 'tome' | 'lute' | 'none';

const WEAPON_KIND: Record<string, WeaponKind> = {
  dyka: 'dagger', hul: 'staff', kopi: 'spear', kyj: 'mace', 'lehke-kladivo': 'hammer', ostep: 'spear',
  palcat: 'mace', 'rucni-sekera': 'axe', srp: 'sickle', 'kratky-luk': 'bow', 'lehka-kuse': 'crossbow',
  prak: 'sling', sipka: 'dagger', 'dlouhy-mec': 'sword', 'kratky-mec': 'shortsword', 'obourucni-mec': 'greatsword',
  'obourucni-sekera': 'greataxe', rapir: 'rapier', savle: 'sword', 'valecna-sekera': 'axe',
  'valecne-kladivo': 'hammer', 'dlouhy-luk': 'longbow', 'rucni-kuse': 'crossbow',
};

/** Barvy a doplňky povolání. */
const CLASS_STYLE: Record<string, { cloth: string; accent: string; robe?: boolean; cloak?: string; head?: 'wizard' | 'hood' | 'bard' | 'leaves' | 'band' | 'goggles' | 'none'; mask?: boolean; fallback: WeaponKind; paint?: boolean }> = {
  barbar: { cloth: '#7a5236', accent: '#a03a2a', head: 'none', fallback: 'greataxe', paint: true },
  bard: { cloth: '#a2304c', accent: '#e0b040', head: 'bard', fallback: 'lute', cloak: '#5b2a6b' },
  bojovnik: { cloth: '#7a2e2e', accent: '#c9a046', head: 'none', fallback: 'sword' },
  carodej: { cloth: '#8e1f3b', accent: '#f0a030', robe: true, head: 'none', fallback: 'orb' },
  cernokneznik: { cloth: '#3d2a5c', accent: '#9a5ae0', robe: true, head: 'hood', cloak: '#2a1d40', fallback: 'tome' },
  druid: { cloth: '#3f6b35', accent: '#8bbf4a', robe: true, head: 'leaves', fallback: 'staff' },
  hranicar: { cloth: '#4d5b2e', accent: '#8a6a3a', head: 'hood', cloak: '#3e5a2c', fallback: 'longbow' },
  klerik: { cloth: '#dcd4c0', accent: '#d9a93a', robe: true, head: 'none', fallback: 'mace' },
  kouzelnik: { cloth: '#2f4a9a', accent: '#e8c84a', robe: true, head: 'wizard', fallback: 'staff' },
  mnich: { cloth: '#c46a1d', accent: '#7a2a1a', head: 'band', fallback: 'staff' },
  paladin: { cloth: '#dcd4c0', accent: '#4a3a9a', head: 'none', cloak: '#8a1c2a', fallback: 'sword' },
  tulak: { cloth: '#3a3436', accent: '#7a1c1c', head: 'hood', cloak: '#2b2628', mask: true, fallback: 'dagger' },
  divutepec: { cloth: '#6b4a2e', accent: '#d08a30', head: 'goggles', fallback: 'hammer' },
};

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
  const look: Look = { skin: '#e0ac7e', hair: '#5b3a22', eyes: '#2a1a12', beard: false, bald: false, longHair: false, scar: false };
  const isElf = race.startsWith('elf') || race === 'pulelf';
  const isDwarf = race.startsWith('trpaslik');
  const isSmall = race.startsWith('pulcik') || race.startsWith('gnom');
  const isOrc = race === 'pulork';
  const isTief = race === 'tiefling';
  const isDragon = race === 'drakorozeny';
  const raceSkin: Record<string, string> = {
    clovek: '#e0ac7e', elf: '#f1cba2', 'elf-lesni': '#c98f5f', 'elf-drow': '#4b4558', trpaslik: '#dba27c',
    'trpaslik-horsky': '#d69a72', 'trpaslik-duergar': '#8a8b90', pulcik: '#e8b48a', 'pulcik-statny': '#e2aa80',
    'pulcik-duchomudr': '#ecbd96', gnom: '#efc29c', 'gnom-lesni': '#d9a678', 'gnom-svirfneblin': '#8e8b87',
    pulelf: '#e6b48c', pulork: '#8fa36b', tiefling: '#b5463f',
  };
  look.skin = isDragon ? DRAGON[c.dragonAncestry] ?? '#b63a32' : raceSkin[race] ?? '#e0ac7e';
  if (race === 'elf-drow' || race === 'trpaslik-duergar' || race === 'gnom-svirfneblin') look.hair = '#e8e8ee';
  if (race === 'elf') look.hair = '#d8b45c';
  if (isOrc || isTief) look.hair = '#1f1a1c';
  if (race === 'trpaslik-horsky') look.hair = '#b4512b';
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

  /* --- tělo podle rasy --- */
  const body = isSmall ? { legH: 6, torsoH: 7, w: 8 } : isDwarf ? { legH: 6, torsoH: 8, w: 12 } : isOrc ? { legH: 10, torsoH: 11, w: 12 } : isDragon ? { legH: 10, torsoH: 11, w: 12 } : { legH: 10, torsoH: 10, w: 10 };
  const legTop = FOOT - body.legH;
  const torsoTop = legTop - body.torsoH;
  const headBot = torsoTop - 1;
  const headTop = headBot - 7;
  const tl = CX - body.w / 2;
  const tr = CX + body.w / 2 - 1;
  const handY = torsoTop + body.torsoH - 1;

  const heavy = armor?.type === 'heavy';
  const medium = armor?.type === 'medium';
  const light = armor?.type === 'light';
  const steel = '#a3acb6';
  const chain = '#8d9299';
  const leather = c.armor === 'prosivana' ? '#b39a6a' : '#7b4b2a';
  const hide = '#86603e';
  const torsoColor = heavy ? steel : medium ? (c.armor === 'kozesinova' ? hide : chain) : light ? leather : cls.cloth;
  const pants = heavy ? '#7d8691' : '#4a3426';
  const boots = heavy ? '#6b7480' : '#3a271b';
  const sleeve = heavy ? steel : medium ? chain : light ? leather : cls.robe ? cls.cloth : c.classId === 'barbar' ? look.skin : shade(cls.cloth, -0.1);

  /* --- za tělem: plášť, ocas, toulec --- */
  const cloak = cls.cloak && !(cls.robe && !armor) ? cls.cloak : c.classId === 'paladin' ? '#8a1c2a' : undefined;
  if (cloak) {
    cv.rect(tl - 2, torsoTop, body.w + 4, FOOT - torsoTop - 2, shade(cloak, -0.15));
    cv.rect(tl - 3, torsoTop + 3, 1, FOOT - torsoTop - 6, shade(cloak, -0.25));
    cv.rect(tr + 3, torsoTop + 3, 1, FOOT - torsoTop - 6, shade(cloak, -0.25));
  }
  if (isTief) {
    const tc = shade(look.skin, -0.2);
    for (let i = 0; i < 6; i++) cv.set(tr + 2 + Math.floor(i / 2), legTop + 2 + i, tc);
    cv.set(tr + 5, legTop + 7, tc); cv.set(tr + 6, legTop + 6, tc); cv.set(tr + 6, legTop + 5, '#7a1c1c');
    traits.push('ocas a rohy');
  }
  if (isDragon) {
    const tc = shade(look.skin, -0.2);
    for (let i = 0; i < 5; i++) cv.rect(tr + 1 + i, legTop + 3 + i, 2, 1, tc);
    traits.push('šupiny');
  }
  if (weapon === 'bow' || weapon === 'longbow') {
    cv.rect(tr - 1, torsoTop - 3, 2, 7, '#6b4a2e');
    cv.set(tr - 1, torsoTop - 4, '#d9d2c0'); cv.set(tr, torsoTop - 4, '#c0392b');
  }

  /* --- nohy --- */
  const legW = Math.max(3, Math.floor(body.w / 2) - 1);
  cv.rect(CX - legW - 1, legTop, legW, body.legH - 2, pants);
  cv.rect(CX + 1, legTop, legW, body.legH - 2, pants);
  cv.rect(CX - legW - 1, FOOT - 2, legW + 1, 2, boots);
  cv.rect(CX + 1, FOOT - 2, legW + 1, 2, boots);
  if (heavy) { cv.mirror(CX - legW + 0, legTop + Math.floor(body.legH / 2) - 1, '#d2d8de'); }

  /* --- trup --- */
  cv.rect(tl, torsoTop, body.w, body.torsoH, torsoColor);
  if (c.classId === 'barbar' && !armor) {
    cv.rect(tl, torsoTop, body.w, body.torsoH - 3, look.skin);
    cv.rect(tl, torsoTop + body.torsoH - 3, body.w, 3, hide);
    for (let i = 0; i < body.w; i += 2) cv.set(tl + i, torsoTop + body.torsoH, hide);
    cv.set(CX - 2, torsoTop + 3, shade(look.skin, -0.15)); cv.set(CX + 1, torsoTop + 3, shade(look.skin, -0.15));
  }
  // dlouhé roucho přes nohy
  if (cls.robe && !armor) {
    cv.rect(tl - 1, legTop, body.w + 2, body.legH - 2, cls.cloth);
    cv.rect(CX - 1, legTop + 1, 2, body.legH - 3, shade(cls.cloth, -0.18));
    cv.rect(tl - 1, FOOT - 3, body.w + 2, 1, cls.accent);
  }
  // opasek
  if (!(cls.robe && !armor)) cv.rect(tl, legTop - 1, body.w, 1, heavy ? '#5a4632' : '#3a2a1e');
  else cv.rect(tl, legTop - 1, body.w, 1, cls.accent);
  cv.set(CX - 1, legTop - 1, '#e0b84a');
  // detaily zbroje
  if (heavy) {
    cv.rect(tl, torsoTop, body.w, 2, '#c9d0d8');
    cv.rect(tl + 1, torsoTop + 4, body.w - 2, 1, '#7d8691');
    if (c.classId === 'paladin' || c.classId === 'klerik') {
      // tabard s erbem jako u rytíře na předloze
      cv.rect(CX - 3, torsoTop + 2, 6, body.torsoH + body.legH - 4, cls.accent === '#d9a93a' ? '#e8e2d2' : cls.accent);
      const em = c.classId === 'klerik' ? '#d9a93a' : '#e8c84a';
      cv.rect(CX - 1, torsoTop + 3, 2, 5, em); cv.rect(CX - 2, torsoTop + 4, 4, 2, em);
    }
  } else if (medium) {
    for (let y = torsoTop + 1; y < torsoTop + body.torsoH - 1; y += 2) for (let x = tl + (y % 4 === 0 ? 0 : 1); x <= tr; x += 2) cv.set(x, y, shade(torsoColor, -0.18));
    if (c.armor === 'kyrys' || c.armor === 'polovicni-platova') cv.rect(tl + 1, torsoTop + 1, body.w - 2, 4, steel);
  } else if (light) {
    cv.rect(CX - 1, torsoTop, 2, body.torsoH - 1, shade(leather, -0.2));
    cv.set(tl + 1, torsoTop + 2, '#c9a046'); cv.set(tr - 1, torsoTop + 2, '#c9a046');
  } else if (c.classId !== 'barbar') {
    cv.rect(CX - 1, torsoTop, 2, 3, shade(cls.cloth, -0.25));
    cv.set(tl + 1, torsoTop + 1, cls.accent); cv.set(tr - 1, torsoTop + 1, cls.accent);
  }
  if (c.classId === 'klerik' && !heavy) {
    cv.rect(CX - 1, torsoTop + 3, 2, 3, '#d9a93a'); cv.set(CX - 2, torsoTop + 4, '#d9a93a'); cv.set(CX + 1, torsoTop + 4, '#d9a93a');
    traits.push('svatý symbol');
  }
  // ramena
  const pauldron = heavy ? '#c9d0d8' : medium ? steel : light ? shade(leather, -0.15) : null;
  if (pauldron) { cv.rect(tl - 3, torsoTop, 3, 3, pauldron); cv.rect(tr + 1, torsoTop, 3, 3, pauldron); }

  /* --- ruce --- */
  // paže se zbraní je pokrčená v lokti, zbraň drží vztyčenou jako na předloze
  const raised = weapon !== 'none' && weapon !== 'crossbow' && weapon !== 'lute' && weapon !== 'tome';
  const wy = raised ? torsoTop + Math.min(5, body.torsoH - 2) : handY;
  cv.rect(tl - 3, torsoTop + 1, 3, wy - torsoTop - 1, sleeve);
  cv.rect(tr + 1, torsoTop + 1, 3, body.torsoH - 2, sleeve);
  const hand = heavy ? '#7d8691' : look.skin;
  cv.rect(tl - 4, wy - 1, 3, 2, hand);
  cv.rect(tr + 1, handY - 1, 3, 2, hand);
  const hx = tl - 4; // ruka se zbraní (vlevo na obrázku), zbraň stojí vně paže
  const sx = tr + 2; // ruka se štítem

  /* --- hlava --- */
  const hl = CX - 4;
  cv.rect(hl, headTop, 8, 8, look.skin);
  cv.rect(CX - 1, headBot, 2, 1, shade(look.skin, -0.15));
  if (isDragon) {
    // čenich a hřebínek
    cv.rect(hl + 1, headTop + 5, 6, 3, shade(look.skin, 0.12));
    cv.set(hl + 2, headTop + 6, OUTLINE); cv.set(hl + 5, headTop + 6, OUTLINE);
    cv.set(hl - 1, headTop - 1, shade(look.skin, -0.3)); cv.set(hl - 1, headTop, shade(look.skin, -0.3));
    cv.set(hl + 8, headTop - 1, shade(look.skin, -0.3)); cv.set(hl + 8, headTop, shade(look.skin, -0.3));
    cv.rect(CX - 1, headTop - 1, 2, 1, shade(look.skin, -0.3));
  }
  // oči
  const eyeY = headTop + 3;
  cv.set(hl + 2, eyeY, look.eyes); cv.set(hl + 5, eyeY, look.eyes);
  cv.set(hl + 2, eyeY - 1, shade(look.skin, -0.25)); cv.set(hl + 5, eyeY - 1, shade(look.skin, -0.25));
  if (!isDragon) cv.rect(hl + 3, eyeY + 3, 2, 1, shade(look.skin, -0.3));
  if (race.startsWith('gnom')) cv.rect(hl + 3, eyeY + 1, 2, 2, shade(look.skin, -0.12));
  if (isOrc) { cv.set(hl + 2, eyeY + 3, '#f2efe4'); cv.set(hl + 5, eyeY + 3, '#f2efe4'); traits.push('kly'); }
  if (cls.paint) { cv.set(hl + 1, eyeY + 1, '#3c5cb8'); cv.set(hl + 6, eyeY + 1, '#3c5cb8'); }
  if (look.scar) { cv.set(hl + 6, eyeY - 1, '#9a3a32'); cv.set(hl + 6, eyeY + 1, '#9a3a32'); cv.set(hl + 5, eyeY + 2, '#9a3a32'); }
  // uši
  if (isElf) {
    cv.set(hl - 1, eyeY, look.skin); cv.set(hl - 2, eyeY - 1, look.skin);
    cv.set(hl + 8, eyeY, look.skin); cv.set(hl + 9, eyeY - 1, look.skin);
    traits.push('špičaté uši');
  } else if (!isDragon) {
    cv.set(hl - 1, eyeY + 1, shade(look.skin, -0.1)); cv.set(hl + 8, eyeY + 1, shade(look.skin, -0.1));
  }
  // vlasy
  if (look.hair) {
    cv.rect(hl, headTop - 1, 8, 2, look.hair);
    cv.set(hl - 1, headTop, look.hair); cv.set(hl + 8, headTop, look.hair);
    cv.rect(hl - 1, headTop + 1, 1, 2, look.hair); cv.rect(hl + 8, headTop + 1, 1, 2, look.hair);
    cv.set(hl + 1, headTop + 1, look.hair); cv.set(hl + 5, headTop + 1, look.hair);
    if (look.longHair) {
      cv.rect(hl - 1, headTop + 3, 1, 7, look.hair); cv.rect(hl + 8, headTop + 3, 1, 7, look.hair);
      if (!isElf) { cv.set(hl - 1, headTop + 2, look.hair); cv.set(hl + 8, headTop + 2, look.hair); }
    }
  }
  if (look.beard) {
    const bc = look.hair ?? '#8a6a4a';
    cv.rect(hl, eyeY + 2, 8, 3, bc);
    cv.rect(hl + 1, eyeY + 5, 6, isDwarf ? 3 : 1, bc);
    if (isDwarf) cv.rect(hl + 2, eyeY + 8, 4, 1, bc);
    cv.rect(hl + 3, eyeY + 2, 2, 1, shade(bc, -0.3));
    cv.set(hl + 3, eyeY + 3, shade(look.skin, -0.3)); cv.set(hl + 4, eyeY + 3, shade(look.skin, -0.3));
  }
  if (isTief) {
    const hc = '#3a2a2a';
    cv.mirror(hl + 1, headTop - 2, hc); cv.mirror(hl, headTop - 3, hc); cv.mirror(hl, headTop - 4, hc); cv.mirror(hl + 1, headTop - 5, hc);
  }

  /* --- pokrývka hlavy --- */
  if (heavy) {
    cv.rect(hl - 1, headTop - 2, 10, 9, steel);
    cv.rect(hl, headTop - 2, 8, 1, '#c9d0d8');
    cv.rect(hl, eyeY, 8, 1, '#26201c');
    cv.rect(CX - 1, eyeY + 1, 2, 4, '#7d8691');
    for (let x = hl + 1; x < hl + 7; x += 2) cv.set(x, eyeY + 3, '#26201c');
    if (c.classId === 'paladin') { cv.rect(CX - 1, headTop - 5, 2, 3, cls.cloak ?? '#8a1c2a'); cv.set(CX, headTop - 6, '#8a1c2a'); }
    traits.push('helmice');
  } else if (cls.head === 'wizard') {
    cv.rect(hl - 2, headTop - 1, 12, 2, cls.cloth);
    cv.rect(hl, headTop - 4, 8, 3, cls.cloth);
    cv.rect(hl + 1, headTop - 7, 6, 3, cls.cloth);
    cv.rect(hl + 2, headTop - 9, 4, 2, cls.cloth);
    cv.rect(hl + 4, headTop - 11, 2, 2, cls.cloth); cv.set(hl + 6, headTop - 11, cls.cloth);
    cv.rect(hl, headTop - 2, 8, 1, cls.accent);
    cv.set(hl + 3, headTop - 6, cls.accent);
    traits.push('čarodějný klobouk');
  } else if (cls.head === 'hood') {
    const hc = cls.cloak ?? cls.cloth;
    cv.rect(hl - 1, headTop - 2, 10, 3, hc);
    cv.rect(hl - 2, headTop, 2, 8, hc); cv.rect(hl + 8, headTop, 2, 8, hc);
    cv.rect(hl, headTop + 1, 8, 1, shade(hc, -0.3));
    cv.set(CX - 1, headTop - 3, hc); cv.set(CX, headTop - 3, hc);
    traits.push('kápě');
  } else if (cls.head === 'bard') {
    cv.rect(hl - 2, headTop - 1, 12, 1, cls.accent === '#e0b040' ? '#6b2a3a' : cls.cloth);
    cv.rect(hl, headTop - 3, 8, 2, '#6b2a3a');
    cv.set(hl + 7, headTop - 4, '#f0e0a0'); cv.set(hl + 8, headTop - 5, '#f0e0a0'); cv.set(hl + 9, headTop - 6, '#e8c84a'); cv.set(hl + 9, headTop - 7, '#e8c84a');
    traits.push('klobouk s perem');
  } else if (cls.head === 'leaves') {
    for (let x = hl - 1; x <= hl + 8; x += 2) { cv.set(x, headTop - 1, '#5aa13a'); cv.set(x + 1, headTop - 2, '#8bbf4a'); }
    traits.push('věnec z listí');
  } else if (cls.head === 'band') {
    cv.rect(hl - 1, headTop + 1, 10, 1, cls.accent); cv.set(hl + 9, headTop + 2, cls.accent); cv.set(hl + 10, headTop + 3, cls.accent);
  } else if (cls.head === 'goggles') {
    cv.rect(hl - 1, headTop, 10, 1, '#4a3426');
    cv.rect(hl, headTop - 1, 3, 2, '#d08a30'); cv.rect(hl + 5, headTop - 1, 3, 2, '#d08a30');
    cv.set(hl + 1, headTop - 1, '#9fe0f0'); cv.set(hl + 6, headTop - 1, '#9fe0f0');
    traits.push('brýle');
  }
  if (cls.mask && !heavy) {
    cv.rect(hl, eyeY + 2, 8, 3, cls.accent);
    cv.rect(hl + 1, eyeY + 2, 6, 1, shade(cls.accent, -0.25));
    traits.push('šátek přes obličej');
  }

  /* --- štít --- */
  if (shield) {
    const sy = torsoTop + 2;
    const face = heavy ? '#b8c0c8' : '#8a5a32';
    cv.rect(sx - 1, sy, 7, 8, face);
    cv.rect(sx, sy + 8, 5, 1, face); cv.set(sx + 2, sy + 9, face);
    cv.rect(sx - 1, sy, 7, 1, '#d9b45a');
    const em = c.classId === 'paladin' || c.classId === 'klerik' ? '#d9a93a' : cls.accent;
    cv.rect(sx + 2, sy + 2, 1, 5, em); cv.rect(sx + 1, sy + 3, 3, 1, em);
  }

  /* --- zbraň --- */
  drawWeapon(cv, weapon, hx, wy - 1, cls.accent);

  /* --- stínování a obrys --- */
  const shaded = shadeGrid(cv.g);
  return { grid: outline(shaded), traits: traits.filter(Boolean) };
}

function drawWeapon(cv: Canvas, kind: WeaponKind, x: number, y: number, accent: string) {
  const blade = '#f1f5fa', edge = '#a9b8c8', wood = '#7a5232', grip = '#4a3426', gold = '#d9a93a';
  const vblade = (len: number, w: number) => {
    cv.rect(x - 1, y, 3, 1, gold); cv.set(x, y + 1, grip); cv.set(x, y + 2, gold);
    cv.rect(x - (w > 1 ? 1 : 0), y - len, w, len, blade);
    if (w > 1) cv.rect(x, y - len, 1, len, edge);
    if (w > 2) cv.rect(x - 1, y - len, 1, len, '#f4f7fa');
    cv.set(x, y - len - 1, blade);
  };
  switch (kind) {
    case 'sword': return vblade(11, 2);
    case 'shortsword': return vblade(8, 2);
    case 'greatsword': cv.rect(x - 2, y, 5, 1, gold); return vblade(15, 3);
    case 'rapier': cv.rect(x - 1, y - 1, 3, 1, gold); return vblade(13, 1);
    case 'dagger': cv.rect(x - 1, y, 3, 1, gold); cv.rect(x, y - 5, 1, 5, blade); cv.set(x, y + 1, grip); return;
    case 'sickle': cv.rect(x, y - 2, 1, 4, wood); cv.set(x - 1, y - 3, blade); cv.set(x - 2, y - 3, blade); cv.set(x - 3, y - 2, blade); return;
    case 'axe': case 'greataxe': {
      const top = kind === 'greataxe' ? 13 : 8;
      cv.rect(x, y - top, 1, top + 3, wood);
      const bw = kind === 'greataxe' ? 4 : 3;
      cv.rect(x - bw, y - top + 1, bw, 4, blade); cv.rect(x - bw, y - top + 1, 1, 4, edge);
      if (kind === 'greataxe') cv.rect(x + 1, y - top + 1, 3, 4, blade);
      return;
    }
    case 'hammer': cv.rect(x, y - 8, 1, 11, wood); cv.rect(x - 2, y - 10, 5, 3, edge); cv.rect(x - 2, y - 10, 5, 1, blade); return;
    case 'mace': cv.rect(x, y - 6, 1, 9, wood); cv.rect(x - 1, y - 9, 3, 3, edge); cv.set(x, y - 10, edge); cv.set(x - 2, y - 8, edge); cv.set(x + 2, y - 8, edge); return;
    case 'staff': cv.rect(x, y - 16, 1, 21, wood); cv.rect(x - 1, y - 18, 3, 2, accent); cv.set(x, y - 19, shade(accent, 0.5)); return;
    case 'spear': cv.rect(x, y - 15, 1, 20, wood); cv.rect(x, y - 19, 1, 4, blade); cv.set(x - 1, y - 16, blade); cv.set(x + 1, y - 16, blade); return;
    case 'bow': case 'longbow': {
      const h = kind === 'longbow' ? 9 : 6;
      for (let i = -h; i <= h; i++) cv.set(x - 2 + Math.round(Math.abs(i) * Math.abs(i) / (h * 2)) - 0, y + i, wood);
      for (let i = -h + 1; i < h; i++) cv.set(x + 1, y + i, '#e8e2d2');
      return;
    }
    case 'crossbow': cv.rect(x - 4, y - 1, 8, 1, wood); cv.rect(x - 4, y - 3, 1, 5, edge); cv.rect(x - 2, y - 2, 1, 3, '#e8e2d2'); return;
    case 'sling': cv.rect(x, y - 3, 1, 3, '#a07a4a'); cv.set(x - 1, y - 4, '#6b6b6b'); return;
    case 'orb': cv.rect(x - 1, y - 3, 3, 3, shade(accent, 0.25)); cv.set(x, y - 2, '#fff6d0'); cv.set(x - 2, y - 4, shade(accent, 0.5)); cv.set(x + 2, y - 5, shade(accent, 0.5)); return;
    case 'tome': cv.rect(x - 2, y - 2, 4, 4, '#3a1d4a'); cv.rect(x - 1, y - 1, 2, 2, accent); return;
    case 'lute': cv.rect(x - 2, y - 2, 4, 4, '#a0703a'); cv.set(x - 1, y - 1, '#3a2a1e'); cv.rect(x, y - 7, 1, 5, '#5a3a22'); cv.rect(x - 1, y - 8, 2, 1, '#5a3a22'); return;
    default: return;
  }
}

/** Jednoduché světlo zleva shora: hrany vpravo a dole tmavší, nahoře světlejší. */
function shadeGrid(g: Px[][]): Px[][] {
  return g.map((row, y) =>
    row.map((c, x) => {
      if (!c || c === OUTLINE) return c;
      const right = row[x + 1], below = g[y + 1]?.[x], above = g[y - 1]?.[x];
      if (!right || !below) return shade(c, -0.22);
      if (!above) return shade(c, 0.12);
      return c;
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
