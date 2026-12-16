import type { Character } from './calc';
import { describeHero, type WeaponKind } from './sprite';

/**
 * Malovaná postava v temném gotickém stylu: hrubé tahy tuší, tlumené barvy,
 * hluboký stín na pravé straně, šrafování, světlo pochodně zleva a zrnitý papír.
 *
 * Postava se skládá z dílů nakreslených v jedné „vzorové“ soustavě souřadnic
 * (200 × 300, hlava 31–98, ramena 100, pas 176, boky 186, chodidla 288).
 * Podle rasy se díly přepočítají na jiné proporce (trpaslík podsaditý,
 * půlčík malý, elf štíhlý, půlork mohutný). Vše se řídí deníkem.
 */
export const DARK_W = 200;
export const DARK_H = 300;

type Pt = [number, number];
type Map = (x: number, y: number) => Pt;

interface Prop { hT: number; hB: number; hW: number; shY: number; hipY: number; shW: number; wW: number }

const INK = '#0a0706';

/* ---------- barvy: tlumené, temné ---------- */
function hexToHsl(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  if (!d) return [0, 0, l];
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h /= 6;
  return [h, s, l];
}
function hslToHex(h: number, s: number, l: number): string {
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = (t: number) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  return '#' + [f(h + 1 / 3), f(h), f(h - 1 / 3)].map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('');
}
/** ztlumí barvu do ponuré palety */
export function mute(hex: string, sat = 0.55, light = 0.78): string {
  const [h, s, l] = hexToHsl(hex);
  return hslToHex(h, s * sat, Math.min(0.92, l * light));
}
const lighten = (hex: string, f: number) => { const [h, s, l] = hexToHsl(hex); return hslToHex(h, s, Math.min(0.95, l + (1 - l) * f)); };
const darken = (hex: string, f: number) => { const [h, s, l] = hexToHsl(hex); return hslToHex(h, s, l * (1 - f)); };

const STEEL = '#6c6a64';
const STEEL_LT = '#8a8780';
const IRON = '#4a4844';
const BRASS = '#8a6a2a';
const BONE = '#cbbd9c';
const LEATHER = '#4a3424';
const LEATHER_DK = '#2e2016';
const WOOD = '#5a3e26';
const PANTS = '#3e3026';
const BOOT = '#241a12';
const FUR = '#8a7a5e';

const f1 = (n: number) => Math.round(n * 10) / 10;

export function buildDarkFigure(c: Character, opts: { armorOn?: boolean; shieldOn?: boolean; id?: string; down?: boolean } = {}): { svg: string; traits: string[] } {
  const d = describeHero(c, opts);
  const { cls, armor, shield, weapon, look, isElf, isDwarf, isHalfling, isGnome, isSmall, isOrc, isTief, isDragon } = d;
  const traits = [...d.traits];

  /* --- proporce podle rasy --- */
  const P: Prop = isSmall ? { hT: 96, hB: 152, hW: 36, shY: 154, hipY: 220, shW: 58, wW: 40 }
    : isDwarf ? { hT: 66, hB: 128, hW: 40, shY: 130, hipY: 206, shW: 90, wW: 62 }
    : isOrc || isDragon ? { hT: 28, hB: 98, hW: 40, shY: 100, hipY: 186, shW: 90, wW: 52 }
    : isElf ? { hT: 30, hB: 97, hW: 32, shY: 100, hipY: 184, shW: 66, wW: 38 }
    : { hT: 31, hB: 98, hW: 36, shY: 100, hipY: 186, shW: 76, wW: 44 };
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  const clamp = (v: number) => Math.max(0, Math.min(1, v));
  const kTorso = (P.hipY - P.shY) / 86;
  const kLeg = (288 - P.hipY) / 102;
  /** hlava a vše na ní */
  const H: Map = (x, y) => [100 + ((x - 100) * P.hW) / 36, P.hT + ((y - 31) * (P.hB - P.hT)) / 67];
  /** tělo: trup se zužuje od ramen k pasu, nohy pod boky */
  const B: Map = (x, y) => {
    if (y <= 186) {
      const sx = lerp(P.shW / 76, P.wW / 44, clamp((y - 100) / 76));
      return [100 + (x - 100) * sx, P.shY + (y - 100) * kTorso];
    }
    return [100 + ((x - 100) * P.wW) / 44, P.hipY + (y - 186) * kLeg];
  };
  const k = kLeg; // měřítko výbavy v ruce
  const mirror = (pts: number[]): number[] => pts.map((v, i) => (i % 2 ? v : 200 - v));

  const out: string[] = [];
  const pts = (arr: number[], m: Map) => { const r: string[] = []; for (let i = 0; i < arr.length; i += 2) { const [x, y] = m(arr[i], arr[i + 1]); r.push(`${f1(x)},${f1(y)}`); } return r.join(' '); };
  const poly = (arr: number[], fill: string, m: Map = B, extra = '') => out.push(`<polygon points="${pts(arr, m)}" fill="${fill}"${extra}/>`);
  const line = (arr: number[], stroke: string, w: number, m: Map = B, extra = '') => out.push(`<polyline points="${pts(arr, m)}" fill="none" stroke="${stroke}" stroke-width="${w}"${extra}/>`);
  const ell = (x: number, y: number, rx: number, ry: number, fill: string, m: Map = H, extra = '') => {
    const [cx, cy] = m(x, y);
    out.push(`<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1((rx * P.hW) / 36)}" ry="${f1((ry * (P.hB - P.hT)) / 67)}" fill="${fill}"${extra}/>`);
  };
  /** díl v místních souřadnicích (zbraň, štít) */
  const local = (x: number, y: number, scale: number, body: string) => out.push(`<g transform="translate(${f1(x)} ${f1(y)}) scale(${f1(scale * 100) / 100})">${body}</g>`);

  /* --- barvy z deníku --- */
  const skin = mute(look.skin, 0.7, 0.82);
  const skinDk = darken(skin, 0.3);
  const hair = look.hair ? mute(look.hair, 0.6, 0.75) : null;
  const eyeGlint = lighten(mute(look.eyes, 0.8, 1), 0.45);
  const cloth = mute(cls.cloth);
  const accent = mute(cls.accent, 0.7, 0.85);
  const trim = mute(cls.trim, 0.6, 0.8);
  const heavy = armor?.type === 'heavy';
  const medium = armor?.type === 'medium';
  const light = armor?.type === 'light';
  const robeOn = !!cls.robe && !armor;
  const fullHelm = heavy && c.armor !== 'krouzkova';
  const barbarian = c.classId === 'barbar' && !armor;
  const hide = c.armor === 'kozesinova';
  const chainLike = c.armor === 'krouzkova' || c.armor === 'dratena' || c.armor === 'krouzkova-kosile' || c.armor === 'kyrys' || c.armor === 'polovicni-platova';
  const leatherC = c.armor === 'prosivana' ? '#6a5a3e' : LEATHER;
  const torsoFill = heavy ? (chainLike ? 'url(#dk-chain)' : STEEL) : medium ? (hide ? '#5a4632' : c.armor === 'supinova' ? 'url(#dk-scales)' : 'url(#dk-chain)') : light ? leatherC : cloth;
  const sleeve = heavy ? STEEL : medium ? (hide ? '#5a4632' : '#5a554c') : light ? darken(leatherC, 0.1) : barbarian ? skin : darken(cloth, 0.1);
  const pants = heavy ? IRON : c.classId === 'mnich' ? darken(cloth, 0.3) : PANTS;
  const gloves = heavy ? IRON : light || medium ? LEATHER : skin;

  /* ================= vrstva 1: za tělem ================= */
  const cloakC = cls.cloak && !robeOn ? mute(cls.cloak) : c.classId === 'paladin' ? mute('#8a1c2a') : undefined;
  if (cloakC) poly([60, 96, 140, 96, 156, 280, 146, 272, 136, 284, 124, 274, 112, 286, 100, 276, 88, 286, 76, 274, 64, 284, 54, 272, 44, 280], cloakC);
  if (hair && look.longHair && !fullHelm && cls.head !== 'hood') poly([80, 50, 120, 50, 127, 106, 117, 114, 111, 100, 89, 100, 83, 114, 73, 106], hair, H);
  if (isTief) {
    line([116, 196, 146, 222, 160, 254, 152, 278], darken(skin, 0.1), 5);
    poly([146, 272, 160, 284, 150, 290, 144, 280], darken(skin, 0.25));
    traits.push('ocas a rohy');
  }
  if (isDragon) { poly([112, 192, 124, 196, 176, 284, 162, 282], darken(skin, 0.12)); traits.push('šupiny'); }
  if (weapon === 'bow' || weapon === 'longbow') {
    poly([124, 74, 136, 70, 150, 150, 138, 154], WOOD);
    for (const [x, col] of [[126, '#7a2a22'], [131, BONE], [136, '#7a2a22']] as const) poly([x, 62, x + 4, 60, x + 6, 74, x + 2, 76], col);
  }

  /* ================= vrstva 2: nohy ================= */
  poly([82, 186, 98, 188, 96, 236, 92, 272, 74, 274, 78, 236], pants);
  poly([102, 188, 118, 186, 124, 236, 128, 272, 110, 274, 106, 236], pants);
  if (heavy || medium) {
    const g = heavy ? STEEL : IRON;
    poly([78, 240, 96, 240, 93, 270, 75, 270], g); poly([106, 240, 124, 240, 127, 270, 109, 270], g);
    poly([76, 230, 98, 230, 97, 242, 77, 242], STEEL_LT); poly([104, 230, 126, 230, 125, 242, 105, 242], STEEL_LT);
  }
  if (isHalfling && !heavy) {
    poly([70, 270, 92, 270, 94, 288, 62, 290], skin); poly([108, 270, 130, 270, 138, 290, 106, 288], skin);
    line([66, 274, 72, 270, 78, 274, 84, 270, 90, 274], hair ?? '#3a2a1c', 3); line([110, 274, 116, 270, 122, 274, 128, 270, 134, 274], hair ?? '#3a2a1c', 3);
  } else {
    poly([70, 264, 94, 264, 96, 288, 60, 290, 64, 278], heavy ? IRON : BOOT);
    poly([106, 264, 130, 264, 140, 290, 104, 288], heavy ? IRON : BOOT);
  }

  /* ================= vrstva 3: trup ================= */
  const TORSO = [62, 100, 138, 100, 132, 140, 122, 176, 78, 176, 68, 140];
  poly(TORSO, barbarian ? skin : torsoFill);
  if (barbarian) {
    line([82, 118, 98, 122], skinDk, 2.2); line([102, 122, 118, 118], skinDk, 2.2);
    line([100, 128, 100, 168], skinDk, 2); line([88, 142, 112, 142], skinDk, 1.6); line([90, 156, 110, 156], skinDk, 1.6);
    if (cls.paint) { line([76, 112, 84, 134], '#2c3e6a', 3); line([124, 112, 116, 134], '#2c3e6a', 3); }
    poly([56, 92, 84, 88, 90, 108, 70, 120, 50, 112], FUR);
  } else if (heavy && !chainLike) {
    line([66, 120, 134, 120], INK, 2); line([70, 140, 130, 140], INK, 2); line([74, 158, 126, 158], INK, 2);
    line([100, 102, 100, 174], STEEL_LT, 2.4);
    if (c.armor === 'dlahova') for (let x = 76; x <= 124; x += 8) line([x, 142, x, 174], INK, 1.4);
  } else if (c.armor === 'kyrys' || c.armor === 'polovicni-platova') {
    poly([70, 104, 130, 104, 124, 150, 100, 158, 76, 150], STEEL);
    line([100, 106, 100, 154], STEEL_LT, 2.2);
  } else if (hide) {
    poly([60, 96, 140, 96, 134, 112, 66, 112], FUR);
    for (let x = 66; x < 136; x += 8) line([x, 110, x + 3, 116], darken(FUR, 0.4), 2);
  } else if (light) {
    line([68, 104, 128, 168], LEATHER_DK, 5);
    for (let y = 120; y < 168; y += 12) line([72 + (y - 120) * 0.12, y, 128 - (y - 120) * 0.12, y], darken(leatherC, 0.4), 1.5, B, ' stroke-dasharray="3 3"');
    if (c.armor === 'pobijena-kozena') for (let y = 116; y < 168; y += 12) for (let x = 78; x < 124; x += 10) ell(x, y, 1.4, 1.4, BONE, B);
  } else if (!heavy && !medium) {
    poly([88, 100, 112, 100, 100, 124], skin);
    line([88, 100, 100, 124, 112, 100], trim, 2.4);
    line([108, 132, 112, 166], darken(cloth, 0.35), 2);
  }
  if ((c.classId === 'paladin' || c.classId === 'klerik') && (heavy || medium)) {
    poly([88, 104, 112, 104, 112, 200, 100, 208, 88, 200], c.classId === 'klerik' ? mute('#ece4d0') : accent);
    poly([97, 112, 103, 112, 103, 124, 110, 124, 110, 130, 103, 130, 103, 150, 97, 150, 97, 130, 90, 130, 90, 124, 97, 124], BRASS);
  } else if (c.classId === 'klerik') {
    poly([97, 116, 103, 116, 103, 124, 108, 124, 108, 130, 103, 130, 103, 144, 97, 144, 97, 130, 92, 130, 92, 124, 97, 124], BRASS);
  }
  if (c.classId === 'klerik') traits.push('svatý symbol');
  // šosy nebo roucho
  if (robeOn) {
    poly([76, 170, 124, 170, 148, 284, 52, 284], cloth);
    line([100, 172, 100, 284], trim, 2.4);
    line([52, 280, 148, 280], trim, 3);
    line([86, 190, 74, 278], darken(cloth, 0.35), 1.8); line([114, 190, 126, 278], darken(cloth, 0.35), 1.8);
  } else {
    const sk = barbarian ? FUR : heavy ? STEEL : medium ? (hide ? FUR : '#4a453e') : light ? darken(leatherC, 0.15) : darken(cloth, 0.15);
    poly([78, 174, 122, 174, 130, 208, 116, 201, 100, 212, 84, 201, 70, 208], sk);
  }
  // opasek
  poly([76, 168, 124, 168, 124, 180, 76, 180], robeOn ? accent : LEATHER_DK);
  poly([94, 166, 106, 166, 106, 182, 94, 182], BRASS);
  if (!robeOn && !barbarian) poly([112, 180, 120, 180, 121, 194, 111, 194], '#4a3420');
  if (cloakC) { ell(70, 100, 4, 4, BRASS, B); ell(130, 100, 4, 4, BRASS, B); }

  /* ================= vrstva 4: paže, zbraň, štít ================= */
  const armFill = robeOn ? cloth : sleeve;
  // levá paže (na obrázku vlevo) drží zbraň
  poly([62, 102, 50, 110, 44, 146, 56, 150, 64, 122], armFill);
  poly(robeOn ? [42, 144, 58, 148, 66, 176, 40, 178] : [44, 146, 56, 150, 62, 174, 48, 178], robeOn ? cloth : heavy ? STEEL : medium || light ? LEATHER : sleeve);
  if (!heavy && (c.classId === 'bojovnik' || c.classId === 'barbar' || c.classId === 'mnich')) { line([46, 156, 58, 158], BONE, 2); line([47, 164, 60, 166], BONE, 2); }
  const [hx, hy] = B(54, 180);
  local(hx, hy, k, weaponSvg(weapon, accent, (288 - hy) / k));
  poly([44, 172, 64, 172, 64, 188, 44, 188], gloves);
  // pravá paže: za štítem, nebo volně podél těla
  if (!shield) {
    poly(mirror([62, 102, 50, 110, 44, 146, 56, 150, 64, 122]), armFill);
    poly(mirror(robeOn ? [42, 144, 58, 148, 66, 176, 40, 178] : [44, 146, 56, 150, 62, 174, 48, 178]), robeOn ? cloth : heavy ? STEEL : medium || light ? LEATHER : sleeve);
    poly(mirror([44, 172, 64, 172, 64, 188, 44, 188]), gloves);
  } else {
    poly(mirror([62, 102, 50, 110, 44, 146, 56, 150, 64, 122]), armFill);
  }
  // nárameníky
  if (armor) {
    const pc = heavy ? STEEL : hide ? FUR : medium ? STEEL : darken(leatherC, 0.15);
    poly([49, 92, 76, 85, 82, 104, 68, 119, 45, 112], pc);
    poly(mirror([49, 92, 76, 85, 82, 104, 68, 119, 45, 112]), pc);
    if (heavy) { line([52, 100, 74, 94], STEEL_LT, 1.6); line(mirror([52, 100, 74, 94]), STEEL_LT, 1.6); }
  }
  if (shield) {
    const [sx, sy] = B(144, 160);
    const ss = Math.min(P.shW / 76, k) * 0.92;
    local(sx, sy, ss, shieldSvg(heavy || medium, c.classId, accent));
  }

  /* ================= vrstva 5: hlava ================= */
  poly([91, 84, 109, 84, 111, 100, 89, 100], skinDk, H);
  // uši
  if (isElf) { poly([83, 62, 66, 50, 82, 78], skin, H); poly(mirror([83, 62, 66, 50, 82, 78]), skin, H); traits.push('špičaté uši'); }
  else if (!isDragon) { poly([83, 62, 77, 66, 79, 78, 84, 78], skin, H); poly(mirror([83, 62, 77, 66, 79, 78, 84, 78]), skin, H); }
  if (isGnome) { poly([83, 60, 72, 56, 82, 72], skin, H); poly(mirror([83, 60, 72, 56, 82, 72]), skin, H); }
  // lebka a obličej
  if (isDragon) {
    poly([84, 48, 116, 48, 122, 64, 118, 84, 110, 98, 100, 102, 90, 98, 82, 84, 78, 64], skin, H);
    poly([92, 76, 108, 76, 110, 96, 100, 102, 90, 96], lighten(skin, 0.12), H);
    ell(96, 90, 1.6, 1.2, INK); ell(104, 90, 1.6, 1.2, INK);
    for (let y = 52; y < 74; y += 6) line([88, y, 112, y], darken(skin, 0.35), 1.2, H, ' stroke-dasharray="2 3"');
    poly([86, 50, 70, 26, 74, 22, 92, 46], BONE, H); poly(mirror([86, 50, 70, 26, 74, 22, 92, 46]), BONE, H);
  } else {
    poly([84, 54, 86, 42, 94, 36, 100, 35, 106, 36, 114, 42, 116, 54], skin, H);
    poly(isOrc ? [84, 52, 116, 52, 121, 66, 121, 84, 110, 96, 100, 99, 90, 96, 79, 84, 79, 66] : [86, 52, 114, 52, 118, 66, 116, 82, 108, 94, 100, 98, 92, 94, 84, 82, 82, 66], skin, H);
  }
  // oči: tmavé důlky, záblesk na osvětlené straně
  ell(92, 69, 5.4, 3.6, '#120c0a', H, ' opacity=".9"'); ell(108, 69, 5.4, 3.6, '#120c0a', H, ' opacity=".9"');
  const eyesAt = () => { ell(91.6, 69, 1.4, 1.1, eyeGlint); ell(107.6, 69, 1.2, 1, darken(eyeGlint, 0.45)); };
  eyesAt();
  if (!isDragon) {
    line([85, 63, 97, 65], INK, isOrc ? 4.4 : 3.4, H); line([103, 65, 115, 62], INK, isOrc ? 4.4 : 3.4, H);
    poly(isGnome ? [100, 68, 107, 82, 101, 86, 95, 82] : [100, 70, 104, 81, 98, 83], skinDk, H);
  }
  if (isOrc) { poly([92, 90, 94, 80, 96, 90], BONE, H); poly([104, 90, 106, 80, 108, 90], BONE, H); traits.push('kly'); }
  if (cls.paint) { line([88, 76, 86, 86], '#2c3e6a', 2.4, H); line([112, 76, 114, 86], '#2c3e6a', 2.4, H); }
  // vlasy
  if (hair && !fullHelm && !isDragon) poly([81, 66, 79, 46, 88, 35, 100, 31, 112, 35, 121, 46, 119, 66, 115, 53, 107, 50, 100, 45, 93, 50, 85, 53], hair, H);
  if (hair && isHalfling && !fullHelm) for (let x = 84; x <= 116; x += 8) ell(x, 38, 4, 4, hair);
  if (!hair && !isDragon && !fullHelm) line([90, 42, 98, 38], lighten(skin, 0.3), 2, H);
  // vousy
  if (look.beard && !isDragon) {
    const bc = hair ?? mute('#8a6a4a');
    poly(isDwarf ? [82, 78, 92, 90, 100, 94, 108, 90, 118, 78, 122, 100, 114, 130, 100, 142, 86, 130, 78, 100] : [84, 78, 92, 89, 100, 94, 108, 89, 116, 78, 118, 90, 110, 104, 100, 110, 90, 104, 82, 90], bc, H);
    if (isDwarf) { poly([96, 128, 104, 128, 104, 136, 96, 136], BRASS, H); line([94, 100, 92, 124], darken(bc, 0.5), 1.2, H); line([106, 100, 108, 124], darken(bc, 0.5), 1.2, H); }
  } else if (!isDragon && !cls.mask) {
    line([95, 89, 100, 91, 105, 89], darken(skin, 0.45), 2, H);
  }
  if (look.scar) { line([112, 56, 106, 86], '#7a2a22', 1.8, H); for (const y of [62, 70, 78]) line([106 - (y - 62) * 0.2, y, 113 - (y - 62) * 0.2, y + 1], '#7a2a22', 1.2, H); }
  if (isTief) {
    poly([88, 40, 78, 22, 82, 4, 90, 24, 97, 36], '#3a2a2a', H);
    poly(mirror([88, 40, 78, 22, 82, 4, 90, 24, 97, 36]), '#3a2a2a', H);
  }

  /* ================= vrstva 6: pokrývka hlavy ================= */
  if (fullHelm) {
    poly([80, 60, 82, 38, 92, 28, 100, 26, 108, 28, 118, 38, 120, 60, 118, 90, 108, 100, 92, 100, 82, 90], STEEL, H);
    poly([83, 65, 117, 65, 117, 72, 83, 72], '#050404', H);
    line([100, 28, 100, 64], STEEL_LT, 2.2, H);
    for (let x = 88; x <= 112; x += 6) ell(x, 84, 1.2, 1.6, '#050404');
    ell(91, 68.5, 1.3, 1, eyeGlint);
    if (c.classId === 'paladin' || c.classId === 'bojovnik') poly([98, 27, 104, 8, 122, 0, 134, 12, 120, 8, 108, 24], c.classId === 'paladin' ? mute('#b0283a') : BONE, H);
    traits.push('helmice');
  } else if (heavy) {
    out.push(`<path d="M${pts([78, 56, 80, 40, 90, 30, 100, 28, 110, 30, 120, 40, 122, 56, 124, 102, 112, 106, 88, 106, 76, 102], H).replace(/ /g, ' L')} Z M${pts([86, 54, 114, 54, 116, 80, 108, 92, 92, 92, 84, 80], H).replace(/ /g, ' L')} Z" fill="url(#dk-chain)" fill-rule="evenodd"/>`);
    traits.push('helmice');
  } else if (cls.head === 'wizard') {
    poly([64, 54, 136, 54, 128, 60, 72, 60], cloth, H);
    poly([80, 55, 120, 55, 112, 28, 118, 6, 132, -6, 106, 8, 96, 30], cloth, H);
    poly([79, 48, 121, 48, 120, 55, 80, 55], accent, H);
    ell(104, 34, 1.6, 1.6, lighten(accent, 0.4)); ell(110, 20, 1.2, 1.2, lighten(accent, 0.4));
    traits.push('čarodějný klobouk');
  } else if (cls.head === 'hood') {
    const hc = mute(cls.cloak ?? cls.cloth);
    out.push(`<path d="M${pts([76, 62, 80, 36, 92, 24, 100, 22, 108, 24, 120, 36, 124, 62, 130, 106, 70, 106], H).replace(/ /g, ' L')} Z M${pts([85, 52, 115, 52, 117, 80, 108, 94, 92, 94, 83, 80], H).replace(/ /g, ' L')} Z" fill="${hc}" fill-rule="evenodd"/>`);
    poly([84, 52, 116, 52, 117, 72, 100, 76, 83, 72], '#000', H, ' opacity=".72"');
    eyesAt();
    traits.push('kápě');
  } else if (cls.head === 'bard') {
    poly([70, 46, 134, 50, 128, 56, 74, 54], mute('#6b2a3a'), H);
    poly([84, 48, 86, 30, 110, 28, 118, 48], mute('#6b2a3a'), H);
    poly([84, 44, 118, 44, 118, 48, 84, 48], BRASS, H);
    poly([114, 36, 146, -2, 150, 2, 118, 40], BONE, H);
    traits.push('klobouk s perem');
  } else if (cls.head === 'leaves') {
    for (let x = 80; x <= 120; x += 6) ell(x, 46 - Math.abs(x - 100) * 0.12, 4, 2.4, x % 12 ? mute('#5aa13a') : mute('#3f7a2a'));
    traits.push('věnec z listí');
  } else if (cls.head === 'band') {
    poly([80, 50, 120, 50, 120, 56, 80, 56], accent, H);
    poly([120, 52, 134, 60, 132, 66, 120, 56], accent, H);
  } else if (cls.head === 'goggles') {
    poly([80, 46, 120, 46, 120, 50, 80, 50], LEATHER_DK, H);
    ell(91, 46, 6, 5, BRASS); ell(109, 46, 6, 5, BRASS);
    ell(91, 46, 3.6, 3, mute('#9fe0f0', 0.7, 0.9)); ell(109, 46, 3.6, 3, mute('#9fe0f0', 0.7, 0.7));
    traits.push('brýle');
  }
  if (cls.mask && !heavy) {
    poly([83, 76, 117, 76, 116, 90, 108, 100, 100, 102, 92, 100, 84, 90], accent, H);
    traits.push('šátek přes obličej');
  }

  const fig = out.join('');
  const svg = `<defs>
<radialGradient id="dk-bg" cx="28%" cy="34%" r="80%"><stop offset="0" stop-color="#6a4a2c"/><stop offset=".45" stop-color="#2a1e18"/><stop offset="1" stop-color="#080605"/></radialGradient>
<radialGradient id="dk-vig" cx="50%" cy="50%" r="70%"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></radialGradient>
<filter id="dk-rough" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="7"/><feDisplacementMap in="SourceGraphic" scale="2.2"/></filter>
<filter id="dk-black"><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"/></filter>
<filter id="dk-white"><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0"/></filter>
<filter id="dk-rim" x="-5%" y="-5%" width="110%" height="110%"><feOffset in="SourceAlpha" dx="1.6" dy="1" result="o"/><feComposite in="SourceAlpha" in2="o" operator="out" result="e"/><feFlood flood-color="#e0a060" flood-opacity=".6"/><feComposite in2="e" operator="in"/></filter>
<filter id="dk-grain"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" seed="3"/><feColorMatrix values="0 0 0 0 .1  0 0 0 0 .08  0 0 0 0 .06  0 0 0 .55 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
<clipPath id="dk-shadow"><path d="M104 -20 L220 -20 L220 320 L96 320 L104 262 L93 232 L106 196 L95 160 L108 128 L96 96 L106 60 L98 30 Z"/></clipPath>
<clipPath id="dk-hatchband"><path d="M86 -20 L108 -20 L102 30 L110 60 L100 96 L112 128 L99 160 L110 196 L97 232 L108 262 L100 320 L84 320 Z"/></clipPath>
<mask id="dk-mask"><use href="#dk-fig" filter="url(#dk-white)"/></mask>
<pattern id="dk-hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(-40)"><line x1="0" y1="0" x2="0" y2="4" stroke="${INK}" stroke-width="1.3"/></pattern>
<pattern id="dk-scales" width="8" height="6" patternUnits="userSpaceOnUse"><rect width="8" height="6" fill="#625d54"/><path d="M0 0 Q4 7 8 0" fill="#706a60" stroke="${INK}" stroke-width="1.1"/></pattern>
<pattern id="dk-chain" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="#5e5c58"/><circle cx="2.5" cy="2.5" r="1.6" fill="none" stroke="#2a2826" stroke-width="1"/></pattern>
</defs>
<rect width="${DARK_W}" height="${DARK_H}" fill="url(#dk-bg)"/>
<ellipse cx="100" cy="289" rx="${opts.down ? 92 : 64}" ry="9" fill="#000" opacity=".7"/>
<g${opts.down ? ' transform="translate(100 250) rotate(-90) scale(0.66) translate(-100 -160)"' : ' class="dark-breath"'}>
<g id="dk-fig" filter="url(#dk-rough)" stroke="${INK}" stroke-width="3" stroke-linejoin="round">${fig}</g>
<use href="#dk-fig" filter="url(#dk-black)" clip-path="url(#dk-shadow)" opacity=".62"/>
<rect width="${DARK_W}" height="${DARK_H}" fill="url(#dk-hatch)" mask="url(#dk-mask)" clip-path="url(#dk-hatchband)" opacity=".45"/>
<use href="#dk-fig" filter="url(#dk-rim)"/>
</g>
<rect width="${DARK_W}" height="${DARK_H}" fill="#fff" filter="url(#dk-grain)" opacity=".5"/>
<rect width="${DARK_W}" height="${DARK_H}" fill="url(#dk-vig)"/>`;
  // vlastní předpona id, aby se víc postav na stránce nepletlo
  return { svg: opts.id ? svg.replace(/dk-/g, `${opts.id}-`) : svg, traits: traits.filter(Boolean) };
}

/** zbraň v místních souřadnicích: počátek = střed dlaně, osa y dolů; `reach` = vzdálenost k zemi */
function weaponSvg(kind: WeaponKind, accent: string, reach: number): string {
  const blade = '#9aa0a6', bladeLt = '#c4c8cc', haft = WOOD, R = Math.max(60, reach - 2);
  const p = (pts: number[], fill: string, extra = '') => {
    const pairs: string[] = [];
    for (let i = 0; i < pts.length; i += 2) pairs.push(`${f1(pts[i])},${f1(pts[i + 1])}`);
    return `<polygon points="${pairs.join(' ')}" fill="${fill}"${extra}/>`;
  };
  const glow = (x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r * 2.4}" fill="${lighten(accent, 0.3)}" opacity=".18" stroke="none"/><circle cx="${x}" cy="${y}" r="${r}" fill="${lighten(accent, 0.35)}"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.3}" r="${r * 0.35}" fill="#f4efe0" stroke="none"/>`;
  const swordDown = (len: number, w: number, guard: number) =>
    p([-guard, 0, guard + 2, 0, guard + 2, 6, -guard, 6], BRASS) + p([-w / 2, 6, w / 2 + 1, 6, w / 2, len - 8, 0, len, -w / 2 - 1, len - 8], blade) +
    `<line x1="${-w / 2 + 1}" y1="10" x2="${-w / 2 + 0.5}" y2="${len - 10}" stroke="${bladeLt}" stroke-width="1.4"/>` + `<circle cx="1" cy="-12" r="3.4" fill="${BRASS}"/>`;
  switch (kind) {
    case 'sword': return swordDown(R, 7, 18);
    case 'greatsword': return swordDown(R, 10, 22);
    case 'shortsword': return swordDown(Math.min(R, 52), 7, 12);
    case 'dagger': return swordDown(26, 6, 9);
    case 'rapier': return `<path d="M-10 6 Q0 -10 12 6" fill="none" stroke="${BRASS}" stroke-width="2.4"/>` + swordDown(R, 3, 8);
    case 'sickle': return p([-1, -4, 2, -4, 2, 30, -1, 30], haft) + `<path d="M0 -4 Q-4 -28 18 -30 Q2 -22 4 -4 Z" fill="${blade}"/>`;
    case 'axe': case 'greataxe': {
      const top = kind === 'greataxe' ? -96 : -64, bottom = kind === 'greataxe' ? R : 26;
      const head = p([-2, top + 4, -24, top - 6, -30, top + 14, -24, top + 34, -2, top + 24], blade);
      const back = kind === 'greataxe' ? p([4, top + 4, 26, top - 6, 32, top + 14, 26, top + 34, 4, top + 24], blade) : '';
      return p([-2, top, 3, top, 3, bottom, -2, bottom], haft) + head + back + `<line x1="-28" y1="${top}" x2="-28" y2="${top + 28}" stroke="${bladeLt}" stroke-width="1.4"/>`;
    }
    case 'hammer': return p([-2, -70, 3, -70, 3, 28, -2, 28], haft) + p([-16, -86, 18, -86, 18, -64, -16, -64], blade) + `<line x1="-14" y1="-84" x2="16" y2="-84" stroke="${bladeLt}" stroke-width="1.4"/>`;
    case 'mace': return p([-2, -44, 3, -44, 3, 24, -2, 24], haft) + p([-10, -66, 0, -72, 11, -66, 13, -52, 0, -42, -12, -52], IRON) + `<line x1="0" y1="-70" x2="0" y2="-44" stroke="${INK}" stroke-width="1.6"/>`;
    case 'club': return p([-2, -30, 3, -30, 3, 24, -2, 24], haft) + p([-7, -64, 8, -64, 6, -28, -4, -28], darken(haft, 0.1));
    case 'staff': return p([-2, -116, 3, -116, 4, R, -2, R], haft) + `<path d="M0 -116 Q-12 -124 -6 -136 Q6 -140 8 -126" fill="none" stroke="${haft}" stroke-width="5"/>` + glow(1, -128, 5);
    case 'spear': return p([-2, -110, 3, -110, 3, R, -2, R], haft) + p([0, -140, 7, -118, 0, -108, -6, -118], blade) + p([-5, -108, 6, -108, 5, -102, -4, -102], mute('#8a2222'));
    case 'bow': case 'longbow': {
      const h = kind === 'longbow' ? 86 : 60;
      return `<path d="M-6 ${-h} Q-30 0 -6 ${h}" fill="none" stroke="${haft}" stroke-width="5.5"/><line x1="-6" y1="${-h}" x2="-6" y2="${h}" stroke="${BONE}" stroke-width="1"/>`;
    }
    case 'crossbow': return p([-30, -4, 12, -4, 12, 4, -30, 4], haft) + `<path d="M-26 -22 Q-34 0 -26 22" fill="none" stroke="${IRON}" stroke-width="4"/>` + p([-40, -1.5, -4, -1.5, -4, 1.5, -40, 1.5], BONE);
    case 'sling': return `<path d="M0 0 Q4 30 -6 44" fill="none" stroke="${LEATHER}" stroke-width="2"/><circle cx="-6" cy="46" r="5" fill="${LEATHER_DK}"/>`;
    case 'orb': return glow(0, -22, 11);
    case 'tome': return p([-16, -14, 14, -18, 16, 14, -14, 18], mute('#3a1d4a')) + p([-12, -10, 10, -13, 12, 10, -10, 13], 'none', ' stroke="#8a7a5e" stroke-width="1"') + glow(0, 0, 3);
    case 'lute': return `<ellipse cx="0" cy="14" rx="15" ry="20" fill="${mute('#b07a3a')}"/><circle cx="0" cy="12" r="4" fill="${INK}"/>` + p([-2, -6, 3, -6, 3, -60, -2, -60], haft) + p([-6, -72, 7, -72, 5, -58, -4, -58], haft);
    default: return '';
  }
}

function shieldSvg(heater: boolean, classId: string, accent: string): string {
  if (heater) {
    const face = classId === 'paladin' ? accent : classId === 'klerik' ? mute('#ece4d0') : mute('#8a2222');
    const emblem = classId === 'paladin' || classId === 'klerik'
      ? `<polygon points="-4,-40 4,-40 4,-18 22,-18 22,-10 4,-10 4,38 -4,38 -4,-10 -22,-10 -22,-18 -4,-18" fill="${classId === 'klerik' ? BRASS : BONE}" stroke-width="2.2"/>`
      : `<polygon points="-30,-10 0,12 30,-10 30,2 0,24 -30,2" fill="${BONE}" stroke-width="2.2"/>`;
    return `<polygon points="-30,-50 30,-50 30,8 0,56 -30,8" fill="${face}"/>${emblem}`;
  }
  return `<circle r="32" fill="${WOOD}"/><line x1="-30" y1="-10" x2="30" y2="-10" stroke="${INK}" stroke-width="1.4"/><line x1="-31" y1="8" x2="31" y2="8" stroke="${INK}" stroke-width="1.4"/><circle r="30" fill="none" stroke="${IRON}" stroke-width="4"/><circle r="8" fill="${IRON}"/><circle cx="-2" cy="-2" r="2.4" fill="${STEEL_LT}" stroke="none"/>`;
}
