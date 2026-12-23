import type { Character } from './calc';
import { describeHero, type WeaponKind } from './sprite';
import { normalize } from '../text';

/**
 * Plochá „vektorová“ postavička: jednoduché tvary, silné tmavé zaoblené obrysy,
 * ploché tlumené barvy a jen náznak stínu. Celá postava zepředu, uprostřed,
 * na tmavě hnědém pozadí s černým oválným stínem pod nohama (plátno 2 : 3).
 *
 * Z deníku přebírá rasu (kůže, uši, rohy, výška a stavba), vlasy, oči, vousy,
 * jizvu, oděv podle povolání, nošenou zbroj a štít, první zbraň a kouzelný
 * nádech u sesílatelů. Do SVG nejde žádný text z deníku, jen barvy z tabulek.
 */
export const FLAT_W = 200;
export const FLAT_H = 300;

export interface FlatResult {
  svg: string;
  traits: string[];
}

/* ---------- barvy ---------- */
function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function hex([r, g, b]: number[]): string {
  return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}
const lighten = (c: string, f: number) => hex(rgb(c).map((v) => v + (255 - v) * f));
const darken = (c: string, f: number) => hex(rgb(c).map((v) => v * (1 - f)));
/** tlumená barva: méně sytá a o kousek tmavší */
const mute = (c: string, sat = 0.72) => {
  const [r, g, b] = rgb(c);
  const m = (r + g + b) / 3;
  return hex([r, g, b].map((v) => (m + (v - m) * sat) * 0.86));
};

const OUT = '#1a120b';
const STEEL = '#9aa2a8';
const STEEL_DK = '#6e767d';
const BRASS = '#b8944e';
const LEATHER = '#7a5438';
const LEATHER_DK = '#4a3424';
const WOOD = '#7a5636';
const BONE = '#e2d8c0';
const FUR = '#a08c6a';
const SHADE = 'fill="#000" opacity=".13" stroke="none"';

/** barva kouzelného nádechu podle povolání */
const MAGIC: Record<string, string> = {
  carodej: '#f09a3a',
  cernokneznik: '#a070e0',
  kouzelnik: '#8ab8f0',
  druid: '#8ccf5a',
  klerik: '#f0d070',
  bard: '#f0c860',
};

/** proporce podle rasy: tělo (šířka, výška) a hlava */
function build(race: string, f: { isElf: boolean; isDwarf: boolean; isHalfling: boolean; isGnome: boolean; isOrc: boolean; isDragon: boolean }) {
  if (f.isGnome) return { sx: 0.8, sy: 0.66, hs: 0.86 };
  if (f.isHalfling) return { sx: 0.84, sy: 0.7, hs: 0.86 };
  if (f.isDwarf) return { sx: 1.16, sy: 0.8, hs: 1.04 };
  if (f.isOrc || f.isDragon) return { sx: 1.1, sy: 1.04, hs: 1.02 };
  if (f.isElf && race !== 'pulelf') return { sx: 0.94, sy: 1.03, hs: 0.97 };
  return { sx: 1, sy: 1, hs: 1 };
}

export function buildFlatFigure(c: Character, opts: { armorOn?: boolean; shieldOn?: boolean; id?: string; down?: boolean } = {}): FlatResult {
  const d = describeHero(c, opts);
  const { cls, armor, shield, look, isElf, isDwarf, isHalfling, isGnome, isOrc, isTief, isDragon } = d;
  const weapon: WeaponKind = d.weapon;
  const id = opts.id ?? 'ff';
  const race = String(c.race);
  const klass = String(c.classId);

  const heavy = armor?.type === 'heavy';
  const medium = armor?.type === 'medium';
  const light = armor?.type === 'light';
  const chain = c.armor === 'krouzkova' || c.armor === 'krouzkova-kosile';
  const helmet = heavy && c.armor !== 'krouzkova';
  const coif = c.armor === 'krouzkova';
  // slova z popisu vzhledu vybírají další díly
  const txt = normalize(c.appearance || '');
  const hoodUp = (cls.head === 'hood' || /kapuc|kap[ei]\b|kapi/.test(txt)) && !heavy;
  const dreads = /dred|copank|copanky/.test(txt);
  const goggles = /bryl/.test(txt) && cls.head !== 'goggles';
  const goatee = /bradk|kozi brad/.test(txt);
  const spirit = /lisk|familiar|duchov\p{L}* (zvir|spole)/u.test(txt) || klass === 'druid';
  const robe = !!cls.robe && !heavy && !medium;
  const bareChest = klass === 'barbar' && !armor;
  const bare = isHalfling && !heavy;

  const skin = look.skin;
  const skinDk = darken(skin, 0.32);
  const hair = look.hair ? mute(look.hair, 0.8) : null;
  const cloth = mute(cls.cloth, 0.55);
  const accent = mute(cls.accent, 0.65);
  const trim = mute(cls.trim, 0.8);
  const cloakCol = cls.cloak ? mute(cls.cloak, 0.5) : null;
  const magic = MAGIC[klass];

  const { sx: sx0, sy: sy0, hs: hs0 } = build(race, { isElf, isDwarf, isHalfling, isGnome, isOrc, isDragon });
  // kreslené, ale dospělé proporce: hlava zhruba šestina postavy
  const hs = hs0 * 0.92;
  const sx = sx0 * 0.98;
  const sy = sy0 * 1.04;
  const neckY = 270 - (270 - 126) * sy;
  const bodyT = `translate(100 270) scale(${sx} ${sy}) translate(-100 -270)`;
  const headT = `translate(100 ${neckY.toFixed(2)}) scale(${hs}) translate(-100 -126)`;
  const sw = (s: number) => (3.4 / s).toFixed(2);

  /* ================= TĚLO ================= */
  const body: string[] = [];

  // plášť vzadu
  if (cloakCol) {
    body.push(`<path d="M72 128 Q50 190 48 250 L54 268 L60 254 L68 272 L76 256 L86 270 L94 258 L106 270 L114 256 L124 272 L132 256 L140 268 L146 254 L152 262 Q150 190 128 128 Z" fill="${cloakCol}"/>`);
    body.push(`<path d="M128 128 Q150 190 148 262 Q132 266 118 266 Q132 200 120 130 Z" ${SHADE}/>`);
  }
  // toulec přes záda
  const bowish = weapon === 'bow' || weapon === 'longbow';
  if (bowish || klass === 'hranicar') {
    body.push(`<g transform="rotate(24 130 160)"><path d="M126 102 L132 86 L136 104 M134 100 L142 86 L144 104" fill="${BONE}" stroke-width="2"/><rect x="120" y="100" width="22" height="74" rx="6" fill="${LEATHER}"/><path d="M120 112 H142" fill="none" stroke-width="2"/></g>`);
  }
  // loutna na zádech (bard)
  if (klass === 'bard' || weapon === 'lute') {
    body.push(`<path d="M134 214 L60 76" fill="none" stroke-width="10"/><path d="M134 214 L60 76" fill="none" stroke="${WOOD}" stroke-width="5"/>`);
    body.push(`<rect x="50" y="58" width="14" height="22" rx="3" transform="rotate(-28 57 69)" fill="${darken(WOOD, 0.2)}"/>`);
    body.push(`<ellipse cx="136" cy="216" rx="20" ry="25" transform="rotate(-28 136 216)" fill="${mute('#b07a3a')}"/><circle cx="133" cy="210" r="5" fill="${OUT}" stroke="none"/>`);
  }

  // nohy
  const pants = heavy ? STEEL : bareChest ? LEATHER : klass === 'mnich' ? darken(cloth, 0.25) : mute('#55463a');
  body.push(`<path d="M76 186 L124 186 L125 250 L102 250 L100 206 L98 250 L75 250 Z" fill="${pants}"/>`);
  body.push(`<path d="M110 186 L124 186 L125 250 L113 250 Z" ${SHADE}/>`);
  if (heavy) body.push(`<path d="M80 222 Q87 216 94 222 M106 222 Q113 216 120 222" fill="none" stroke-width="2"/>`);
  if (klass === 'mnich') body.push(`<path d="M76 236 H98 M102 236 H124" fill="none" stroke="${trim}" stroke-width="3"/>`);

  // boty nebo bosé nohy
  if (bare) {
    body.push(`<path d="M97 244 H78 Q72 256 68 262 Q66 270 76 270 H97 Z" fill="${skin}"/><path d="M103 244 H122 Q128 256 132 262 Q134 270 124 270 H103 Z" fill="${skin}"/>`);
    body.push(`<path d="M76 252 l3 -5 l3 5 l3 -5 M118 252 l3 -5 l3 5 l3 -5" fill="none" stroke="${hair ?? '#5b3a22'}" stroke-width="2"/>`);
  } else {
    const boot = heavy ? STEEL_DK : bareChest ? FUR : mute('#5a3e2a');
    body.push(`<path d="M98 240 H76 V256 Q66 260 68 270 H98 Z" fill="${boot}"/><path d="M102 240 H124 V256 Q134 260 132 270 H102 Z" fill="${boot}"/>`);
    body.push(`<path d="M75 246 H98 M102 246 H125" fill="none" stroke-width="2"/>`);
  }

  // dlouhé roucho (sesílatelé bez těžší zbroje)
  if (robe) {
    body.push(`<path d="M74 176 L126 176 L140 258 Q100 266 60 258 Z" fill="${cloth}"/>`);
    body.push(`<path d="M112 176 L126 176 L140 258 Q128 261 118 262 Q122 220 112 176 Z" ${SHADE}/>`);
    body.push(`<path d="M62 250 Q100 258 138 250" fill="none" stroke="${trim}" stroke-width="3"/>`);
    body.push(`<path d="M100 196 V262" fill="none" stroke-width="2"/>`);
  }

  // trup
  const torsoD = 'M68 134 Q68 126 78 126 L122 126 Q132 126 132 134 L127 194 L73 194 Z';
  body.push(`<path d="${torsoD}" fill="${bareChest ? skin : cloth}"/>`);
  body.push(`<path d="M114 126 L122 126 Q132 126 132 134 L127 194 L115 194 Z" ${SHADE}/>`);
  if (bareChest) {
    body.push(`<path d="M86 150 Q93 156 99 150 M101 150 Q107 156 114 150 M92 172 H108 M92 182 H108" fill="none" stroke="${skinDk}" stroke-width="2"/>`);
    body.push(`<path d="M70 132 L84 126 L130 186 L118 194 Z" fill="${FUR}"/>`);
    body.push(`<path d="M84 140 l6 10 M90 136 l6 10" fill="none" stroke="${mute('#a03a2a')}" stroke-width="3"/>`);
  } else if (!heavy) {
    // výstřih
    body.push(`<path d="M90 126 L100 142 L110 126 Z" fill="${skin}" stroke-width="2"/>`);
    body.push(`<path d="M88 126 L100 146 L112 126" fill="none" stroke="${trim}" stroke-width="2.6"/>`);
  }

  // zbroj
  if (light) {
    body.push(`<path d="M74 132 L92 132 L100 150 L108 132 L126 132 L123 190 L77 190 Z" fill="${LEATHER}"/>`);
    body.push(`<path d="M80 150 H92 M108 150 H120 M80 166 H120" fill="none" stroke-width="2"/>`);
    if (c.armor === 'pobijena-kozena') body.push([88, 112, 84, 116].map((x, i) => `<circle cx="${x}" cy="${i < 2 ? 158 : 176}" r="1.8" fill="${BRASS}" stroke="none"/>`).join(''));
  } else if (medium) {
    const col = c.armor === 'kozesinova' ? LEATHER : STEEL;
    body.push(`<path d="M72 132 L128 132 L125 192 L75 192 Z" fill="${col}"/>`);
    if (chain) body.push(`<path d="M76 146 H124 M76 158 H124 M76 170 H124 M77 182 H123" fill="none" stroke="${STEEL_DK}" stroke-width="2" stroke-dasharray="3 3"/>`);
    else if (c.armor === 'supinova') body.push([142, 154, 166, 178].map((y) => `<path d="M76 ${y} q6 6 12 0 q6 6 12 0 q6 6 12 0 q6 6 12 0" fill="none" stroke="${STEEL_DK}" stroke-width="2"/>`).join(''));
    else if (c.armor === 'kozesinova') body.push(`<path d="M68 136 Q100 148 132 136 L130 146 Q100 158 70 146 Z" fill="${FUR}"/>`);
    else body.push(`<path d="M100 136 V188 M84 150 Q100 160 116 150" fill="none" stroke="${STEEL_DK}" stroke-width="2"/>`);
  } else if (heavy) {
    body.push(`<path d="M70 132 Q70 126 80 126 L120 126 Q130 126 130 132 L126 192 L74 192 Z" fill="${STEEL}"/>`);
    if (chain) body.push(`<path d="M74 142 H126 M74 154 H126 M74 166 H126 M75 178 H125" fill="none" stroke="${STEEL_DK}" stroke-width="2" stroke-dasharray="3 3"/>`);
    else body.push(`<path d="M100 132 V188 M80 164 Q100 172 120 164 M78 178 Q100 186 122 178" fill="none" stroke="${STEEL_DK}" stroke-width="2.2"/><path d="M84 136 Q90 132 96 136" fill="none" stroke="#e8eef2" stroke-width="2"/>`);
    body.push(`<path d="M86 124 Q100 132 114 124 L112 132 Q100 138 88 132 Z" fill="${STEEL_DK}"/>`);
  }
  // tabard paladina a klerika přes zbroj
  if ((klass === 'paladin' || klass === 'klerik') && (heavy || medium)) {
    body.push(`<path d="M86 134 L114 134 L116 214 L100 222 L84 214 Z" fill="${cloth}"/>`);
    body.push(`<path d="M100 150 V178 M90 160 H110" fill="none" stroke="${accent}" stroke-width="4"/>`);
  }

  // roztřepený lem tuniky
  if (!robe && !heavy && !bareChest) body.push(`<path d="M73 190 L127 190 L129 212 L121 205 L115 218 L107 207 L100 220 L93 207 L85 218 L79 205 L71 212 Z" fill="${darken(cloth, 0.12)}"/>`);
  // popruh přes hruď s kroužkem
  if (!heavy && !bareChest && (light || !armor)) body.push(`<path d="M76 128 L128 186 L122 192 L70 134 Z" fill="${LEATHER}"/><circle cx="99" cy="157" r="6" fill="none" stroke-width="5.4"/><circle cx="99" cy="157" r="6" fill="none" stroke="${BRASS}" stroke-width="2.6"/>`);
  if (light || (!armor && !robe && !bareChest)) body.push([[84, 140], [116, 140], [88, 176], [112, 176]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.6" fill="${BRASS}" stroke="none"/>`).join(''));

  // opasek
  if (robe) {
    body.push(`<path d="M74 172 H126 L126 180 H74 Z" fill="${accent}"/><path d="M92 180 L88 204 M96 180 L98 200" fill="none" stroke="${accent}" stroke-width="3"/>`);
  } else {
    body.push(`<rect x="72" y="184" width="56" height="9" rx="2" fill="${klass === 'mnich' ? accent : LEATHER_DK}"/>`);
    if (klass !== 'mnich') body.push(`<rect x="94" y="182" width="12" height="13" rx="2" fill="none" stroke="${BRASS}" stroke-width="2.4"/>`);
    body.push(`<path d="M110 192 H124 V206 Q117 212 110 206 Z" fill="${LEATHER}"/>`);
  }
  // spony pláště
  if (cloakCol) body.push(`<circle cx="80" cy="130" r="4" fill="${BRASS}" stroke-width="2"/><circle cx="120" cy="130" r="4" fill="${BRASS}" stroke-width="2"/>`);
  // svatý symbol klerika
  if (klass === 'klerik' && !heavy && !medium) body.push(`<path d="M100 140 V156" fill="none" stroke-width="1.6"/><circle cx="100" cy="160" r="5" fill="${mute('#d9a93a')}" stroke-width="2"/>`);

  // paže
  const sleeve = heavy ? STEEL : bareChest ? skin : cloth;
  const armPose: 'down' | 'up' | 'hip' = shield ? 'down' : magic ? 'up' : 'hip';
  const rh = armPose === 'up' ? [158, 142] : armPose === 'hip' ? [128, 188] : [136, 198];
  if (robe) {
    body.push(`<path d="M70 130 Q56 136 54 152 L48 194 L76 194 L78 150 Z" fill="${sleeve}"/>`);
    if (armPose === 'down') body.push(`<path d="M130 130 Q144 136 146 152 L152 194 L124 194 L122 150 Z" fill="${sleeve}"/>`);
    body.push(`<path d="M49 188 H75${armPose === 'down' ? ' M125 188 H151' : ''}" fill="none" stroke="${trim}" stroke-width="3"/>`);
  } else {
    body.push(`<path d="M70 130 Q60 134 58 150 L56 192 L72 192 L76 150 Z" fill="${sleeve}"/>`);
    if (armPose === 'down') {
      body.push(`<path d="M130 130 Q140 134 142 150 L144 192 L128 192 L124 150 Z" fill="${sleeve}"/>`);
      body.push(`<path d="M134 136 Q141 142 142 152 L144 192 L136 192 Z" ${SHADE}/>`);
    }
  }
  if (armPose !== 'down') {
    const arm = armPose === 'up' ? 'M130 136 L150 170 L158 146' : 'M130 136 L152 166 L130 186';
    const fore = armPose === 'up' ? 'M152 166 L157 150' : 'M147 172 L136 182';
    body.push(`<path d="${arm}" fill="none" stroke-width="${robe ? 22 : 18}"/><path d="${arm}" fill="none" stroke="${sleeve}" stroke-width="${robe ? 15 : 11.5}"/>`);
    if (!heavy && !robe) body.push(`<path d="${fore}" fill="none" stroke-width="16"/><path d="${fore}" fill="none" stroke="${LEATHER}" stroke-width="10"/>`);
  }
  if (heavy) body.push(`<ellipse cx="70" cy="134" rx="15" ry="10" fill="${STEEL}"/><ellipse cx="130" cy="134" rx="15" ry="10" fill="${STEEL}"/><path d="M58 138 Q70 132 82 138 M118 138 Q130 132 142 138" fill="none" stroke="${STEEL_DK}" stroke-width="2"/>`);
  else if (medium) body.push(`<ellipse cx="70" cy="133" rx="12" ry="7" fill="${c.armor === 'kozesinova' ? FUR : STEEL}"/><ellipse cx="130" cy="133" rx="12" ry="7" fill="${c.armor === 'kozesinova' ? FUR : STEEL}"/>`);
  if (!heavy && !robe) body.push(`<path d="M57 172 L73 172 L72 190 L56 190 Z" fill="${LEATHER}"/><circle cx="61" cy="181" r="1.4" fill="${BRASS}" stroke="none"/><circle cx="68" cy="181" r="1.4" fill="${BRASS}" stroke="none"/>`);

  // zbraň v ruce (vlevo z pohledu diváka) a ruce
  const hand = heavy ? STEEL : skin;
  const [w, rot] = weaponSvg(weapon, accent, magic);
  if (w) body.push(`<g transform="translate(64 198) rotate(${rot})">${w}</g>`);
  const leftHold = w || weapon === 'orb' || weapon === 'tome';
  body.push(handSvg(weapon === 'orb' ? 'palm' : leftHold ? 'grip' : 'rest', 64, 198, hand, false));
  if (weapon === 'orb') body.push(`<g transform="translate(64 198)">${orbSvg(accent)}</g>`);
  if (weapon === 'tome') body.push(`<g transform="translate(64 198) rotate(8)"><rect x="-12" y="-8" width="24" height="30" rx="2" fill="${mute('#5a3270')}"/><path d="M-8 -4 V18" fill="none" stroke="${BRASS}" stroke-width="2"/><circle cx="3" cy="7" r="4" fill="${lighten(magic ?? accent, 0.2)}" stroke-width="1.6"/></g>`);

  // kouzelný nádech u pravé ruky
  body.push(handSvg(armPose === 'up' ? 'palm' : armPose === 'hip' ? 'hip' : 'grip', rh[0], rh[1], hand, true));
  if (armPose === 'up' && magic) {
    const hi = lighten(magic, 0.45);
    const [x, y] = rh;
    body.push(`<circle cx="${x}" cy="${y - 20}" r="22" fill="${magic}" opacity=".16" stroke="none"/>`);
    if (klass === 'bard' && !spirit) {
      body.push(`<g fill="${magic}" stroke="${hi}" stroke-width="1.6"><path d="M${x - 6} ${y - 14} V${y - 34} L${x + 8} ${y - 38} V${y - 18}" fill="none" stroke="${magic}" stroke-width="2.6"/><ellipse cx="${x - 9}" cy="${y - 14}" rx="4.4" ry="3.2"/><ellipse cx="${x + 5}" cy="${y - 18}" rx="4.4" ry="3.2"/></g>`);
    } else if (spirit) {
      body.push(`<g transform="translate(${x - 2} ${y - 12})" fill="${magic}" stroke="${hi}" stroke-width="1.4" opacity=".92"><path d="M-2 0 Q-6 -10 -1 -17 L-3 -27 L2 -21 L6 -27 L7 -18 L13 -16 L8 -12 Q10 -4 7 0 Z"/><path d="M-2 0 Q-16 2 -15 -10 Q-13 -5 -5 -5" fill="none" stroke="${magic}" stroke-width="3.4"/><circle cx="4" cy="-18" r="1" fill="${OUT}" stroke="none"/></g>`);
    } else {
      body.push(`<path d="M${x} ${y - 8} Q${x - 12} ${y - 22} ${x - 2} ${y - 38} Q${x} ${y - 26} ${x + 8} ${y - 30} Q${x + 12} ${y - 14} ${x} ${y - 8} Z" fill="${magic}" stroke="${hi}" stroke-width="1.6" opacity=".9"/>`);
    }
    body.push(`<path d="M${x - 16} ${y - 18} Q${x - 18} ${y - 40} ${x - 2} ${y - 46} M${x + 14} ${y - 12} Q${x + 22} ${y - 24} ${x + 16} ${y - 36}" fill="none" stroke="${magic}" stroke-width="2.4" opacity=".8"/>`);
  }

  // štít na pravé paži
  if (shield) {
    const heater = heavy || medium;
    const face = klass === 'paladin' || klass === 'klerik' ? cloth : mute('#7a2e2e');
    if (heater) {
      body.push(`<path d="M116 156 H160 V184 Q160 212 138 224 Q116 212 116 184 Z" fill="${STEEL}"/>`);
      body.push(`<path d="M122 162 H154 V184 Q154 206 138 216 Q122 206 122 184 Z" fill="${face}" stroke-width="2"/>`);
      body.push(`<path d="M138 168 V206 M126 182 H150" fill="none" stroke="${klass === 'paladin' || klass === 'klerik' ? accent : mute('#d9a93a')}" stroke-width="4"/>`);
    } else {
      body.push(`<circle cx="138" cy="190" r="24" fill="${WOOD}"/><circle cx="138" cy="190" r="24" fill="none" stroke="${STEEL}" stroke-width="5"/><circle cx="138" cy="190" r="24" fill="none"/>`);
      body.push(`<path d="M120 182 H156 M120 198 H156" fill="none" stroke="${darken(WOOD, 0.3)}" stroke-width="2"/><circle cx="138" cy="190" r="6" fill="${STEEL}" stroke-width="2"/>`);
    }
  }

  /* ================= HLAVA ================= */
  const back: string[] = [];
  const head: string[] = [];

  // vlasy vzadu (dlouhé)
  if (hair && look.longHair && !hoodUp && !helmet && !coif) back.push(`<path d="M70 84 Q68 50 100 50 Q132 50 130 84 L136 134 Q118 142 100 138 Q82 142 64 134 Z" fill="${hair}"/>`);
  // krk
  back.push(`<path d="M90 106 L110 106 L111 132 L89 132 Z" fill="${skin}"/><path d="M90 114 Q100 120 110 114 L110 106 L90 106 Z" fill="#000" opacity=".15" stroke="none"/>`);

  // kápě vzadu
  const hoodCol = cloakCol ?? cloth;
  if (hoodUp) head.push(`<path d="M64 104 Q58 42 100 40 Q142 42 136 104 L140 130 L60 130 Z" fill="${hoodCol}"/>`);

  // uši
  const ear = (dL: string, dR: string) => head.push(`<path d="${dL}" fill="${skin}"/><path d="${dR}" fill="${skin}"/>`);
  if (!isDragon && !hoodUp && !helmet && !coif) {
    if (isElf && race !== 'pulelf') ear('M78 84 L46 64 Q54 88 78 100 Z', 'M122 84 L154 64 Q146 88 122 100 Z');
    else if (race === 'pulelf' || isTief) ear('M78 84 L58 72 Q60 94 78 100 Z', 'M122 84 L142 72 Q140 94 122 100 Z');
    else if (isOrc) ear('M78 84 L60 78 Q62 98 78 102 Z', 'M122 84 L140 78 Q138 98 122 102 Z');
    else if (isHalfling || isGnome) ear('M78 82 L64 70 Q60 94 78 100 Z', 'M122 82 L136 70 Q140 94 122 100 Z');
    else ear('M78 84 Q68 82 68 92 Q68 102 78 100 Z', 'M122 84 Q132 82 132 92 Q132 102 122 100 Z');
  }
  // rohy tieflinga (za hlavou)
  if (isTief) head.push(`<path d="M84 64 Q70 46 76 26 Q84 44 96 58 Z" fill="${mute('#3e2c30')}"/><path d="M116 64 Q130 46 124 26 Q116 44 104 58 Z" fill="${mute('#3e2c30')}"/>`);
  // drakorozený: rohy dozadu
  if (isDragon) head.push(`<path d="M80 70 Q64 54 62 32 Q76 50 92 60 Z" fill="${BONE}"/><path d="M120 70 Q136 54 138 32 Q124 50 108 60 Z" fill="${BONE}"/>`);

  // obličej
  if (isDragon) {
    head.push(`<path d="M74 86 Q74 54 100 54 Q126 54 126 86 Q126 104 118 114 Q100 124 82 114 Q74 104 74 86 Z" fill="${skin}"/>`);
    head.push(`<path d="M86 64 Q100 58 114 64 M90 72 Q100 68 110 72" fill="none" stroke="${skinDk}" stroke-width="2"/>`);
  } else {
    head.push(`<ellipse cx="100" cy="88" rx="${isDwarf || isOrc ? 28 : 26}" ry="27" fill="${skin}"/>`);
  }
  head.push(`<path d="M112 62 Q130 86 114 114 Q126 106 126 88 Q126 70 112 62 Z" ${SHADE}/>`);

  // oči
  const slit = isDragon || isTief;
  for (const ex of [90, 110]) {
    if (slit) head.push(`<ellipse cx="${ex}" cy="88" rx="4.6" ry="4" fill="${look.eyes}" stroke-width="1.6"/><path d="M${ex} 85 V91" fill="none" stroke-width="1.6"/>`);
    else head.push(`<path d="M${ex - 5.5} 89 Q${ex} 85 ${ex + 5.5} 89 Q${ex} 92 ${ex - 5.5} 89 Z" fill="#e9dfcc" stroke="none"/><circle cx="${ex + 0.5}" cy="89" r="2.4" fill="${look.eyes}" stroke="none"/><path d="M${ex - 6} 88.6 Q${ex} 84.6 ${ex + 6} 88.2" fill="none" stroke-width="2.2"/>`);
  }
  // obočí
  const brow = hair ? darken(hair, 0.25) : skinDk;
  head.push(`<path d="M84 79 Q90 76 95 79 M105 79 Q110 76 116 79" fill="none" stroke="${brow}" stroke-width="2.6"/>`);
  // nos
  if (isDragon) head.push(`<circle cx="95" cy="104" r="1.6" fill="${OUT}" stroke="none"/><circle cx="105" cy="104" r="1.6" fill="${OUT}" stroke="none"/>`);
  else if (isGnome) head.push(`<ellipse cx="100" cy="98" rx="5.5" ry="4.6" fill="${lighten(skin, 0.05)}" stroke-width="2"/>`);
  else if (isOrc) head.push(`<path d="M95 99 Q100 95 105 99" fill="none" stroke="${skinDk}" stroke-width="2"/><circle cx="97" cy="99" r="1.2" fill="${OUT}" stroke="none"/><circle cx="103" cy="99" r="1.2" fill="${OUT}" stroke="none"/>`);
  else head.push(`<path d="M100 88 Q97 99 99 102 Q103 104 107 101" fill="none" stroke="${skinDk}" stroke-width="2.2"/>`);

  // vousy, ústa, kly
  if (goatee && !isDragon) {
    const bc = hair ?? '#e8e8ee';
    head.push(`<path d="M92 108 Q100 112 108 106" fill="none" stroke-width="2"/><path d="M93 113 Q100 116 107 113 L104 128 L100 122 L97 130 Z" fill="${bc}"/>`);
  } else if (look.beard && !isDragon) {
    const bc = hair ?? '#e8e8ee';
    const long = isDwarf ? 146 : 132;
    head.push(`<path d="M75 92 Q76 ${long - 12} 100 ${long} Q124 ${long - 12} 125 92 Q118 106 100 104 Q82 106 75 92 Z" fill="${bc}"/>`);
    head.push(`<path d="M88 104 Q100 98 112 104 Q100 109 88 104 Z" fill="${darken(bc, 0.12)}"/>`);
    head.push(`<path d="M94 109 Q100 112 106 107" fill="none" stroke-width="1.8"/>`);
    if (isDwarf) head.push(`<path d="M92 124 L100 132 L108 124" fill="none" stroke="${darken(bc, 0.3)}" stroke-width="2"/>`);
  } else {
    head.push(`<path d="M92 108 Q100 112 108 105" fill="none" stroke-width="2"/>`);
  }
  if (isOrc) head.push(`<path d="M91 108 L93 100 L96 108 Z" fill="${BONE}" stroke-width="1.4"/><path d="M104 108 L107 100 L109 108 Z" fill="${BONE}" stroke-width="1.4"/>`);
  if (look.scar) head.push(`<path d="M113 79 L119 97" fill="none" stroke="${mute('#8a3a32')}" stroke-width="2"/>`);
  if (klass === 'barbar' && !helmet) head.push(`<path d="M80 94 L88 96 M80 98 L88 100" fill="none" stroke="${mute('#3a5a9a')}" stroke-width="2.4"/>`);

  // šátek přes ústa (tulák)
  if (cls.mask && !heavy) head.push(`<path d="M75 96 Q100 106 125 96 L122 112 Q112 126 100 126 Q88 126 78 112 Z" fill="${darken(cloth, 0.15)}"/>`);

  // vlasy vpředu
  if (hair && !hoodUp && !helmet && !coif) {
    head.push(`<path d="M73 88 Q66 52 100 50 Q134 52 127 88 Q124 70 112 64 Q104 72 92 66 Q82 70 73 88 Z" fill="${hair}"/>`);
    head.push(`<path d="M86 56 Q96 52 106 54" fill="none" stroke="${lighten(hair, 0.3)}" stroke-width="2.4"/>`);
  } else if (!hair && !isDragon && !hoodUp && !helmet && !coif) {
    head.push(`<path d="M86 66 Q92 62 98 63" fill="none" stroke="${lighten(skin, 0.4)}" stroke-width="2.4"/>`);
  }

  // kápě vpředu (lem kolem obličeje)
  if (hoodUp) {
    head.push(`<path fill-rule="evenodd" d="M62 108 Q56 40 100 38 Q144 40 138 108 L132 132 L68 132 Z M76 94 Q76 62 100 60 Q124 62 124 94 Q122 118 100 120 Q78 118 76 94 Z" fill="${hoodCol}"/>`);
    head.push(`<path d="M120 44 Q140 60 136 108 L130 130 L124 130 Q128 70 112 44 Z" ${SHADE}/>`);
  }
  // dredy s mosaznými korálky (visí i z kápě)
  if (dreads && hair && !helmet && !coif) {
    head.push([[70, 146], [76, 156], [124, 156], [130, 146], [81, 138], [119, 138]].map(([x, len]) =>
      `<path d="M${x} 84 Q${x + (x < 100 ? -3 : 3)} ${(76 + len) / 2} ${x} ${len}" fill="none" stroke-width="9"/><path d="M${x} 84 Q${x + (x < 100 ? -3 : 3)} ${(84 + len) / 2} ${x} ${len}" fill="none" stroke="${hair}" stroke-width="5"/><rect x="${x - 3.5}" y="${len - 16}" width="7" height="5" rx="1" fill="${BRASS}" stroke-width="1.4"/>`).join(''));
  }
  // kroužková kukla
  if (coif) {
    head.push(`<path fill-rule="evenodd" d="M66 110 Q60 46 100 44 Q140 46 134 110 L130 134 L70 134 Z M78 94 Q78 66 100 64 Q122 66 122 94 Q120 116 100 118 Q80 116 78 94 Z" fill="${STEEL}"/>`);
    head.push(`<path d="M72 80 Q100 60 128 80 M70 100 H82 M118 100 H130" fill="none" stroke="${STEEL_DK}" stroke-width="2" stroke-dasharray="3 3"/>`);
  }
  // přilba (těžká zbroj)
  if (helmet) {
    head.push(`<path d="M70 104 Q64 44 100 42 Q136 44 130 104 L120 108 L120 86 Q118 70 100 68 Q82 70 80 86 L80 108 Z" fill="${STEEL}"/>`);
    head.push(`<path d="M97 66 L103 66 L102 98 L98 98 Z" fill="${STEEL_DK}" stroke-width="2"/><path d="M80 52 Q88 46 96 46" fill="none" stroke="#e8eef2" stroke-width="2.4"/>`);
    if (klass === 'paladin' || klass === 'bojovnik') head.push(`<path d="M100 42 Q110 18 134 20 Q116 28 106 44 Z" fill="${cloakCol ?? accent}"/>`);
  }

  // brýle na čele (i přes kápi)
  if (goggles && !helmet) head.push(`<path d="M74 64 Q100 56 126 64 L126 70 Q100 62 74 70 Z" fill="${LEATHER_DK}"/><circle cx="89" cy="62" r="8.5" fill="${BRASS}"/><circle cx="89" cy="62" r="5.4" fill="${mute('#5aa0b8')}" stroke-width="1.6"/><circle cx="111" cy="62" r="8.5" fill="${BRASS}"/><circle cx="111" cy="62" r="5.4" fill="${mute('#5aa0b8')}" stroke-width="1.6"/>`);
  // pokrývka hlavy podle povolání
  if (!helmet && !coif && !hoodUp) {
    switch (cls.head) {
      case 'wizard':
        head.push(`<path d="M74 66 Q90 40 102 26 Q112 20 128 24 Q114 28 110 38 Q118 50 126 66 Z" fill="${cloth}"/>`);
        head.push(`<ellipse cx="100" cy="66" rx="40" ry="8" fill="${cloth}"/>`);
        head.push(`<path d="M76 60 Q100 54 124 60 L125 65 Q100 60 75 65 Z" fill="${accent}"/>`);
        head.push(spark(104, 40, 5, accent));
        break;
      case 'bard':
        head.push(`<path d="M74 64 Q74 42 100 40 Q126 42 126 64 Z" fill="${cloth}"/>`);
        head.push(`<ellipse cx="100" cy="64" rx="34" ry="6" fill="${darken(cloth, 0.15)}"/>`);
        head.push(`<path d="M118 54 Q144 30 152 10 Q144 38 124 60 Z" fill="${trim}"/>`);
        break;
      case 'leaves':
        head.push([[76, 70, -60], [84, 60, -35], [94, 55, -12], [106, 55, 12], [116, 60, 35], [124, 70, 60]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="9" transform="rotate(${r} ${x} ${y})" fill="${mute('#5f9a45')}" stroke-width="2"/>`).join(''));
        break;
      case 'band':
        head.push(`<path d="M73 70 Q100 62 127 70 L127 78 Q100 70 73 78 Z" fill="${accent}"/><path d="M74 74 L62 86 M74 76 L66 92" fill="none" stroke="${accent}" stroke-width="3"/>`);
        break;
      case 'goggles':
        head.push(`<path d="M72 66 Q100 58 128 66 L128 72 Q100 64 72 72 Z" fill="${LEATHER_DK}"/>`);
        head.push(`<circle cx="89" cy="65" r="8" fill="${BRASS}"/><circle cx="89" cy="65" r="5" fill="${mute('#8fc0c8')}" stroke-width="1.6"/><circle cx="111" cy="65" r="8" fill="${BRASS}"/><circle cx="111" cy="65" r="5" fill="${mute('#8fc0c8')}" stroke-width="1.6"/><path d="M87 63 l3 -2 M109 63 l3 -2" fill="none" stroke="#fff" stroke-width="1.6"/>`);
        break;
      default:
        break;
    }
  }

  /* ================= SLOŽENÍ ================= */
  const fig = `<g transform="${headT}" stroke-width="${sw(hs)}">${back.join('')}</g><g transform="${bodyT}" stroke-width="${sw(Math.sqrt(sx * sy))}">${body.join('')}</g><g transform="${headT}" stroke-width="${sw(hs)}">${head.join('')}</g>`;
  const pose = opts.down ? 'translate(100 250) rotate(-90) scale(.62) translate(-100 -170)' : '';
  const svg = `<defs><radialGradient id="${id}-bg" cx="50%" cy="42%" r="70%"><stop offset="0" stop-color="#2e2318"/><stop offset=".6" stop-color="#241B13"/><stop offset="1" stop-color="#110c08"/></radialGradient></defs>
<rect width="${FLAT_W}" height="${FLAT_H}" fill="url(#${id}-bg)"/>
<ellipse cx="100" cy="272" rx="${(opts.down ? 74 : 50 * sx).toFixed(1)}" ry="8" fill="#000" opacity=".6"/>
<g class="flat-fig" transform="${pose}" stroke="${OUT}" stroke-linejoin="round" stroke-linecap="round">${fig}</g>`;
  return { svg, traits: d.traits };
}

/**
 * Ruka s prsty: grip = pěst svírající zbraň, palm = otevřená dlaň nahoru,
 * hip = ruka opřená v bok, rest = volně svěšená. mirror = pravá ruka postavy.
 */
function handSvg(kind: 'grip' | 'palm' | 'hip' | 'rest', x: number, y: number, fill: string, mirror: boolean): string {
  const shapes: Record<string, string> = {
    grip: `<path d="M-7 -7 Q-7 -10 -4 -10 L4 -10 Q7 -10 7 -7 L7 6 Q7 9 4 9 L-4 9 Q-7 9 -7 6 Z" fill="${fill}"/><path d="M-6 -4 H3 M-6 0 H3 M-6 4 H3" fill="none" stroke-width="1.5"/><path d="M4 -9 Q11 -6 10 0 Q9 3 5 2" fill="${fill}" stroke-width="2"/>`,
    palm: `<path d="M-9 8 L-9 -5 Q-9 -8 -6.8 -8 Q-4.6 -8 -4.6 -5 L-4.6 -11 Q-4.6 -14 -2.3 -14 Q0 -14 0 -11 L0 -13 Q0 -16 2.3 -16 Q4.6 -16 4.6 -13 L4.6 -10 Q4.6 -13 6.8 -13 Q9 -13 9 -10 L9 -1 L13 -6 Q15 -8 17 -6 Q18 -4 16 -2 L10 8 Q7 12 0 12 Q-7 12 -9 8 Z" fill="${fill}" stroke-width="2"/><path d="M-4 4 Q0 7 5 4" fill="none" stroke-width="1.2" opacity=".5"/>`,
    hip: `<path d="M-8 -6 Q-2 -11 7 -8 L9 4 Q8 9 3 9 L-5 9 Q-9 8 -9 3 Z" fill="${fill}" stroke-width="2"/><path d="M-8 0 H6 M-8 4 H6" fill="none" stroke-width="1.4"/><path d="M-7 -6 Q-13 -3 -10 2" fill="${fill}" stroke-width="1.8"/>`,
    rest: `<path d="M-7 -8 L7 -8 L8 2 L7 10 Q7 12 5 12 Q3 12 3 10 L3 12 Q3 14 1 14 Q-1 14 -1 12 L-1 12 Q-1 14 -3 14 Q-5 14 -5 12 L-5 10 Q-7 11 -8 9 Z" fill="${fill}" stroke-width="2"/><path d="M7 -4 Q12 -1 9 5" fill="${fill}" stroke-width="1.8"/>`,
  };
  return `<g transform="translate(${x} ${y}) scale(${mirror ? -1.15 : 1.15} 1.15)">${shapes[kind]}</g>`;
}

/** čtyřcípá jiskra */
function spark(x: number, y: number, r: number, col: string): string {
  const k = r * 0.28;
  return `<path d="M${x} ${y - r} L${x + k} ${y - k} L${x + r} ${y} L${x + k} ${y + k} L${x} ${y + r} L${x - k} ${y + k} L${x - r} ${y} L${x - k} ${y - k} Z" fill="${col}" stroke-width="1.4"/>`;
}

function orbSvg(accent: string): string {
  const col = lighten(accent, 0.25);
  return `<circle cx="0" cy="-16" r="20" fill="${col}" opacity=".22" stroke="none"/><circle cx="0" cy="-16" r="10" fill="${col}"/><circle cx="-3" cy="-19" r="3" fill="#fff" opacity=".8" stroke="none"/>`;
}

/** zbraň v místních souřadnicích ruky (ruka v 0,0, osa y dolů); vrací [svg, natočení] */
function weaponSvg(k: WeaponKind, accent: string, magic?: string): [string, number] {
  const blade = (len: number, w: number, guard: number) =>
    `<path d="M${-w / 2} 12 L${w / 2} 12 L${w / 2} ${12 + len - w} L0 ${12 + len} L${-w / 2} ${12 + len - w} Z" fill="${STEEL}"/>` +
    `<path d="M0 16 V${8 + len - w}" fill="none" stroke="#d8dee2" stroke-width="1.6"/>` +
    `<rect x="${-guard / 2}" y="7" width="${guard}" height="6" rx="3" fill="${BRASS}"/>` +
    `<rect x="-3" y="-14" width="6" height="22" rx="2" fill="${LEATHER_DK}"/><circle cx="0" cy="-16" r="4" fill="${BRASS}"/>`;
  const pole = (top: number, bottom = 72, wdt = 6) => `<rect x="${-wdt / 2}" y="${top}" width="${wdt}" height="${bottom - top}" rx="2.5" fill="${WOOD}"/>`;
  switch (k) {
    case 'sword': return [blade(54, 9, 24), 10];
    case 'shortsword': return [blade(38, 8, 20), 10];
    case 'greatsword': return [blade(58, 12, 32), 0];
    case 'dagger': return [blade(22, 7, 14), 12];
    case 'rapier': return [blade(60, 4, 14) + `<path d="M-8 9 Q-12 -6 0 -12" fill="none" stroke="${BRASS}" stroke-width="2.6"/>`, 10];
    case 'axe': return [pole(-48, 14, 5) + `<path d="M-2 -48 Q-20 -54 -24 -38 Q-20 -22 -2 -28 Z" fill="${STEEL}"/>`, -8];
    case 'greataxe': return [pole(-104) + `<path d="M-3 -104 Q-26 -110 -32 -88 Q-26 -66 -3 -72 Z M3 -104 Q26 -110 32 -88 Q26 -66 3 -72 Z" fill="${STEEL}"/>`, -10];
    case 'hammer': return [pole(-44, 14, 5) + `<rect x="-14" y="-58" width="28" height="16" rx="3" fill="${STEEL}"/>`, -6];
    case 'mace': return [pole(-38, 14, 5) + `<path d="M0 -58 L9 -50 L9 -38 L0 -32 L-9 -38 L-9 -50 Z" fill="${STEEL}"/><path d="M0 -58 V-32" fill="none" stroke="${STEEL_DK}" stroke-width="2"/>`, -6];
    case 'club': return [`<path d="M-3 14 L3 14 L8 -46 Q0 -54 -8 -46 Z" fill="${WOOD}"/><path d="M-2 -30 l4 -2 M-3 -40 l4 -2" fill="none" stroke-width="1.6"/>`, -8];
    case 'staff': {
      const orb = magic ?? lighten(accent, 0.2);
      return [pole(-150) + `<path d="M0 -150 Q-12 -160 -6 -170 Q6 -174 8 -162" fill="none" stroke-width="8"/><path d="M0 -150 Q-12 -160 -6 -170 Q6 -174 8 -162" fill="none" stroke="${WOOD}" stroke-width="4"/><circle cx="0" cy="-162" r="14" fill="${orb}" opacity=".25" stroke="none"/><circle cx="0" cy="-162" r="5.5" fill="${orb}" stroke-width="2"/>`, -7];
    }
    case 'spear': return [pole(-150) + `<path d="M0 -180 L8 -158 L0 -148 L-8 -158 Z" fill="${STEEL}"/><rect x="-5" y="-150" width="10" height="8" rx="2" fill="${mute('#7a2a22')}" stroke-width="2"/>`, -7];
    case 'sickle': return [pole(-10, 14, 5) + `<path d="M0 -8 Q-2 -36 -22 -34 Q-10 -28 -6 -8 Z" fill="${STEEL}"/>`, -6];
    case 'bow': case 'longbow': {
      const h = k === 'longbow' ? 86 : 66;
      return [`<path d="M15 ${-h} L15 ${h}" fill="none" stroke="${BONE}" stroke-width="1.4"/><path d="M15 ${-h} Q-15 0 15 ${h}" fill="none" stroke-width="8"/><path d="M15 ${-h} Q-15 0 15 ${h}" fill="none" stroke="${WOOD}" stroke-width="4"/>`, 0];
    }
    case 'crossbow': return [`<rect x="-3.5" y="-8" width="7" height="56" rx="2" fill="${WOOD}"/><path d="M-22 36 Q0 52 22 36" fill="none" stroke-width="7"/><path d="M-22 36 Q0 52 22 36" fill="none" stroke="${STEEL}" stroke-width="3.4"/><path d="M-22 36 L0 30 L22 36" fill="none" stroke="${BONE}" stroke-width="1.2"/>`, 0];
    case 'sling': return [`<path d="M0 6 Q6 26 -2 42" fill="none" stroke="${LEATHER}" stroke-width="2.4"/><ellipse cx="-2" cy="46" rx="6" ry="5" fill="${LEATHER_DK}"/>`, 0];
    default: return ['', 0];
  }
}
