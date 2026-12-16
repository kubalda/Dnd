import type { Character } from './calc';
import { describeHero, type WeaponKind } from './sprite';

/**
 * Skládací malovaná postava: postava se skládá z vrstev přes sebe (plášť, toulec,
 * tělo podle rasy, zbroj, opasek, zbraň, štít, hlava, pokrývka hlavy) jako
 * oblékací panenka. Všechny vrstvy sdílejí jednu pózu a plátno 200 × 330.
 *
 * Každou vrstvu lze nahradit hotovým obrázkem (realistická malba se stejnou
 * pózou a průhledným pozadím). Obrázky se předávají mapou `klíč → adresa`,
 * klíče viz {@link layerKeys}. Kde obrázek chybí, kreslí se vrstva sama.
 */
export const PAINT_W = 200;
export const PAINT_H = 330;

export type LayerMap = Record<string, string>;

export interface PaintedResult {
  svg: string;
  traits: string[];
  /** klíče vrstev, které tahle postava používá (pro nahrání obrázků) */
  layers: { key: string; label: string; image: boolean }[];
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
/** trochu ztlumí sytost, ať barvy působí jako malba */
const soften = (c: string) => { const [r, g, b] = rgb(c); const m = (r + g + b) / 3; return hex([r, g, b].map((v) => m + (v - m) * 0.78)); };

/** obrázek vrstvy jen z https, z úložiště artefaktu (/_blob/) nebo jako vložený obrázek */
const safeImg = (u?: string) => (u && /^(https:\/\/|\/_blob\/|data:image\/(png|jpeg|webp);)/i.test(u) ? u : undefined);
const escAttr = (s: string) => s.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]!));

const OUT = '#140d08';
const S = `stroke="${OUT}" stroke-width="1.1" stroke-linejoin="round"`;
const METAL = '#a4acb4';
const BRASS = '#b0904a';
const BONE = '#d8d0b8';
const LEATHER = '#6a4a34';
const LEATHER_DK = '#3e2a1c';
const WOOD = '#7a5232';
const FUR = '#a8946e';

const RACE_KEY = (race: string) => race.split('-')[0];

export function layerKeys(): { key: string; label: string }[] {
  return [
    { key: 'plast', label: 'Plášť (vzadu)' },
    { key: 'toulec', label: 'Toulec' },
    { key: 'telo:<rasa>', label: 'Tělo podle rasy' },
    { key: 'zbroj:<zbroj|bez>', label: 'Zbroj nebo oděv' },
    { key: 'zbran:<druh>', label: 'Zbraň' },
    { key: 'stit:<erbovy|kulaty>', label: 'Štít' },
    { key: 'hlava:<rasa>', label: 'Hlava' },
    { key: 'pokryvka:<druh>', label: 'Pokrývka hlavy' },
  ];
}

export function buildPaintedFigure(c: Character, opts: { armorOn?: boolean; shieldOn?: boolean; id?: string; down?: boolean; images?: LayerMap } = {}): PaintedResult {
  const d = describeHero(c, opts);
  const { cls, armor, shield, look, isElf, isDwarf, isHalfling, isGnome, isSmall, isOrc, isTief, isDragon } = d;
  let weapon: WeaponKind = d.weapon;
  const traits = [...d.traits];
  const id = opts.id ?? 'pf';
  const images = opts.images ?? {};
  const race = String(c.race);

  /* --- přechody barev: každá barva dostane svůj přechod světlo → stín --- */
  const grads = new Map<string, string>();
  const G = (col: string) => {
    const key = col.toLowerCase();
    let gid = grads.get(key);
    if (!gid) {
      gid = `${id}-g${grads.size}`;
      grads.set(key, gid);
    }
    return `url(#${gid})`;
  };

  const skin = soften(look.skin);
  const hair = look.hair ? soften(look.hair) : null;
  const eyes = look.eyes;
  const cloth = soften(cls.cloth);
  const accent = soften(cls.accent);
  const trim = soften(cls.trim);
  const heavy = armor?.type === 'heavy';
  const medium = armor?.type === 'medium';
  const light = armor?.type === 'light';
  const robeOn = !!cls.robe && !armor;
  const barbarian = c.classId === 'barbar' && !armor;
  const fullHelm = heavy && c.armor !== 'krouzkova';
  const cloakC = cls.cloak && !robeOn ? soften(cls.cloak) : c.classId === 'paladin' ? soften('#8a1c2a') : undefined;
  const hoodUp = cls.head === 'hood' && !heavy;
  // luk drží volná ruka; se štítem jde luk na záda
  const bowInHand = (weapon === 'bow' || weapon === 'longbow') && !shield;
  const bowOnBack = (weapon === 'bow' || weapon === 'longbow') && shield;

  const L: { key: string; label: string; svg: string }[] = [];
  const layer = (key: string, label: string, svg: string) => { if (svg) L.push({ key, label, svg }); };

  /* ================= plášť a věci na zádech ================= */
  if (cloakC) {
    layer('plast', 'Plášť', `<path d="M66 106 Q50 140 44 200 Q37 262 40 308 Q56 300 70 306 Q86 298 100 306 Q116 298 130 306 Q146 300 160 308 Q163 262 156 200 Q150 140 134 106 Z" fill="${G(cloakC)}" ${S}/>
<g filter="url(#${id}-soft)" opacity=".55" fill="none" stroke="#000" stroke-width="2.4"><path d="M56 160 Q50 230 52 300"/><path d="M146 160 Q152 230 150 300"/><path d="M70 200 Q66 260 68 302"/></g>`);
  }
  if (hair && look.longHair && !fullHelm && !hoodUp) {
    layer('vlasy-vzadu', 'Dlouhé vlasy', `<path d="M80 50 Q78 90 74 120 Q86 126 100 118 Q114 126 126 120 Q122 90 120 50 Z" fill="${G(hair)}" ${S}/>`);
  }
  if (weapon === 'bow' || weapon === 'longbow' || bowOnBack) {
    layer('toulec', 'Toulec', `<path d="M56 72 L72 64 L98 152 L82 160 Z" fill="${G(LEATHER_DK)}" ${S}/><path d="M60 82 L74 76" stroke="${BRASS}" stroke-width="2"/>
${[0, 1, 2, 3].map((i) => `<path d="M${54 + i * 5} ${70 - i * 2} l-4 -14 l6 2 z" fill="${i % 2 ? BONE : '#7a2a22'}" ${S}/>`).join('')}`);
  }
  if (bowOnBack) {
    layer('zbran-zada', 'Luk na zádech', `<path d="M130 70 Q160 150 120 250" fill="none" stroke="${OUT}" stroke-width="6.4"/><path d="M130 70 Q160 150 120 250" fill="none" stroke="${G(WOOD)}" stroke-width="4"/>`);
  }
  if (isTief) {
    layer('ocas', 'Ocas', `<path d="M112 196 Q150 220 160 260 Q166 286 150 296" fill="none" stroke="${OUT}" stroke-width="7"/><path d="M112 196 Q150 220 160 260 Q166 286 150 296" fill="none" stroke="${darken(skin, 0.15)}" stroke-width="4.6"/><path d="M146 290 L156 300 L144 304 Z" fill="${darken(skin, 0.3)}" ${S}/>`);
    traits.push('ocas a rohy');
  }
  if (isDragon) {
    layer('ocas', 'Ocas', `<path d="M110 190 Q150 230 176 300 L160 302 Q140 240 104 200 Z" fill="${G(darken(skin, 0.1))}" ${S}/>`);
    traits.push('šupiny');
  }

  /* ================= tělo (podle rasy) ================= */
  const pants = heavy ? METAL : c.classId === 'mnich' ? darken(cloth, 0.3) : '#4e4036';
  const boot = heavy ? darken(METAL, 0.25) : '#5a4030';
  const bare = isHalfling && !heavy;
  layer(`telo:${RACE_KEY(race)}`, 'Tělo', `<path d="M85 196 Q80 230 82 254 Q82 272 84 288 L97 288 Q99 262 99 240 Q100 214 100 198 Z" fill="${G(pants)}" ${S}/>
<path d="M115 196 Q120 230 118 254 Q118 272 116 288 L103 288 Q101 262 101 240 Q100 214 100 198 Z" fill="${G(pants)}" ${S}/>
${bare
    ? `<path d="M82 280 Q78 296 74 306 Q88 310 98 306 L97 280 Z" fill="${G(skin)}" ${S}/><path d="M118 280 Q122 296 126 306 Q112 310 102 306 L103 280 Z" fill="${G(skin)}" ${S}/><path d="M80 284 q4 -4 8 0 q4 -4 8 0 M104 284 q4 -4 8 0 q4 -4 8 0" fill="none" stroke="${hair ?? '#5a3a22'}" stroke-width="2.4"/>`
    : `<path d="M80 258 Q78 290 74 306 Q88 312 100 307 L98 258 Z" fill="${G(boot)}" ${S}/><path d="M120 258 Q122 290 126 306 Q112 312 101 307 L102 258 Z" fill="${G(boot)}" ${S}/>
<path d="M79 258 Q89 252 99 258 L99 266 Q89 260 79 266 Z" fill="${lighten(boot, 0.12)}" ${S}/><path d="M101 258 Q111 252 121 258 L121 266 Q111 260 101 266 Z" fill="${darken(boot, 0.2)}" ${S}/>`}
<path d="M68 110 Q100 100 132 110 L128 150 Q124 172 122 198 L78 198 Q76 172 72 150 Z" fill="${G(barbarian ? skin : cloth)}" ${S}/>
<path d="M90 86 L110 86 L111 104 L89 104 Z" fill="${darken(skin, 0.18)}" ${S}/>`);

  /* ================= zbroj nebo oděv ================= */
  const TORSO = 'M72 112 Q100 104 128 112 L124 150 Q121 170 120 186 L80 186 Q79 170 76 150 Z';
  const arms = (sleeve: string) => `<path d="M62 112 Q53 140 55 166 L69 166 Q70 140 75 116 Z" fill="${G(sleeve)}" ${S}/><path d="M126 114 Q138 138 141 160 L128 163 Q124 140 120 118 Z" fill="${G(sleeve)}" ${S}/>`;
  const fore = (col: string) => `<path d="M55 158 L69 158 L70 186 L56 188 Z" fill="${G(col)}" ${S}/><path d="M128 158 L141 155 L158 180 L150 188 Z" fill="${G(col)}" ${S}/>`;
  const pauld = (col: string, big = false) => big
    ? `<path d="M54 106 Q66 90 88 102 L86 128 Q68 130 52 122 Z" fill="${G(col)}" ${S}/><path d="M146 106 Q134 90 112 102 L114 128 Q132 130 148 122 Z" fill="${G(col)}" ${S}/>`
    : `<path d="M60 108 Q68 96 84 104 L82 124 Q68 126 57 118 Z" fill="${G(col)}" ${S}/><path d="M140 108 Q132 96 116 104 L118 124 Q132 126 143 118 Z" fill="${G(col)}" ${S}/>`;
  const tassets = (col: string) => `<path d="M80 188 L120 188 L124 216 L110 211 L100 220 L90 211 L76 216 Z" fill="${G(col)}" ${S}/>`;
  const strap = `<path d="M74 116 L122 178" stroke="#2a1c12" stroke-width="5.5"/><path d="M74 116 L122 178" stroke="${LEATHER}" stroke-width="2.2"/>`;
  let armorSvg = '';
  const armorKey = `zbroj:${armor ? c.armor : 'bez'}`;
  if (!armor) {
    if (barbarian) {
      armorSvg = `${arms(skin)}${fore(skin)}
<path d="M84 126 Q92 132 99 128 M101 128 Q108 132 116 126 M100 132 L100 176 M88 150 Q100 154 112 150 M90 166 Q100 170 110 166" fill="none" stroke="${darken(skin, 0.35)}" stroke-width="1.4"/>
${cls.paint ? `<path d="M80 118 L86 140 M120 118 L114 140" stroke="#2c4a8a" stroke-width="2.6"/>` : ''}
<path d="M56 104 Q60 92 72 96 Q80 90 88 100 Q86 112 76 118 Q64 122 54 116 Z" fill="${G(FUR)}" ${S}/>
<path d="M78 182 L122 182 L128 222 Q116 214 100 224 Q84 214 72 222 Z" fill="${G(FUR)}" ${S}/>`;
    } else if (robeOn) {
      armorSvg = `<path d="M70 110 Q100 100 130 110 L132 160 Q140 240 148 306 Q100 314 52 306 Q60 240 68 160 Z" fill="${G(cloth)}" ${S}/>
<path d="M100 108 L100 308" stroke="${trim}" stroke-width="2.4"/><path d="M53 300 Q100 308 147 300" fill="none" stroke="${trim}" stroke-width="3"/>
<path d="M88 104 L100 124 L112 104" fill="none" stroke="${trim}" stroke-width="2.4"/>
<path d="M62 112 Q50 140 48 176 L72 176 Q72 140 75 116 Z" fill="${G(cloth)}" ${S}/><path d="M126 114 Q144 140 150 172 L130 178 Q124 140 120 118 Z" fill="${G(cloth)}" ${S}/>
<path d="M48 172 L72 172 M130 174 L150 168" stroke="${trim}" stroke-width="2.4"/>
<g filter="url(#${id}-soft)" opacity=".5" stroke="#000" stroke-width="2" fill="none"><path d="M84 200 Q78 250 74 300"/><path d="M116 200 Q122 250 126 300"/></g>`;
    } else {
      armorSvg = `${arms(darken(cloth, 0.08))}${fore(darken(cloth, 0.08))}
<path d="M88 104 L100 122 L112 104" fill="${G(skin)}" ${S}/>
<path d="M80 188 L120 188 L123 212 L77 212 Z" fill="${G(darken(cloth, 0.1))}" ${S}/>
${c.classId === 'mnich' ? `<path d="M72 120 L128 176" stroke="${accent}" stroke-width="6"/>` : ''}`;
    }
  } else if (light) {
    const lc = c.armor === 'prosivana' ? '#9a8058' : LEATHER;
    armorSvg = `${arms(darken(lc, 0.25))}
<path d="${TORSO}" fill="${G(lc)}" ${S}/><path d="${TORSO}" fill="url(#${id}-${c.armor === 'prosivana' ? 'quilt' : 'tool'})"/>
${strap}
${c.armor === 'pobijena-kozena' ? [118, 132, 146, 160, 174].map((y) => [84, 94, 104, 114].map((x) => `<circle cx="${x}" cy="${y}" r="1.5" fill="${BONE}"/>`).join('')).join('') : ''}
${pauld(lc)}${fore(lc)}${tassets(lc)}`;
  } else if (medium) {
    const hide = c.armor === 'kozesinova';
    const base = hide ? '#6a5038' : '#7a7e82';
    const pat = hide ? '' : c.armor === 'supinova' ? 'scales' : 'chain';
    armorSvg = `${arms(hide ? '#5a4232' : '#6a6e72')}
<path d="${TORSO}" fill="${G(base)}" ${S}/>${pat ? `<path d="${TORSO}" fill="url(#${id}-${pat})"/>` : ''}
${c.armor === 'kyrys' || c.armor === 'polovicni-platova' ? `<path d="M76 114 Q100 106 124 114 L120 152 Q100 162 80 152 Z" fill="${G(METAL)}" ${S}/><path d="M100 110 L100 156" stroke="#f4f6f8" stroke-opacity=".6" stroke-width="1.4"/>` : ''}
${hide ? `<path d="M64 108 Q70 96 82 102 Q92 96 100 104 Q108 96 118 102 Q130 96 136 108 Q128 118 118 114 Q108 120 100 114 Q92 120 82 114 Q72 118 64 108 Z" fill="${G(FUR)}" ${S}/>` : ''}
${pauld(hide ? FUR : c.armor === 'polovicni-platova' ? METAL : '#6a6e72')}${fore(LEATHER)}${tassets(hide ? '#5a4232' : '#6a6e72')}`;
  } else if (heavy) {
    if (c.armor === 'krouzkova') {
      armorSvg = `${arms('#6a6e72')}<path d="${TORSO}" fill="${G('#7a7e82')}" ${S}/><path d="${TORSO}" fill="url(#${id}-chain)"/>
<path d="M76 186 L124 186 L130 236 L70 236 Z" fill="${G('#6a6e72')}" ${S}/><path d="M76 186 L124 186 L130 236 L70 236 Z" fill="url(#${id}-chain)"/>${fore(LEATHER)}`;
    } else {
      armorSvg = `${arms(METAL)}
<path d="M72 112 Q100 102 128 112 L124 150 Q121 170 120 186 L80 186 Q79 170 76 150 Z" fill="${G(METAL)}" ${S}/>
<path d="M100 108 L100 184" stroke="#f4f6f8" stroke-opacity=".6" stroke-width="1.4"/><path d="M78 150 Q100 158 122 150 M80 168 Q100 176 120 168" fill="none" stroke="#2a2e34" stroke-width="1.4"/>
${c.armor === 'dlahova' ? [84, 92, 100, 108, 116].map((x) => `<path d="M${x} 152 L${x} 184" stroke="#2a2e34" stroke-width="1.2"/>`).join('') : ''}
${pauld(METAL, true)}${fore(METAL)}
<path d="M78 186 L122 186 L126 214 L74 214 Z" fill="${G(METAL)}" ${S}/><path d="M76 200 L124 200" stroke="#2a2e34" stroke-width="1.2"/>`;
    }
  }
  if ((c.classId === 'paladin' || c.classId === 'klerik') && (heavy || medium)) {
    const tab = c.classId === 'klerik' ? '#e8e0cc' : accent;
    armorSvg += `<path d="M88 112 L112 112 L114 230 L100 240 L86 230 Z" fill="${G(tab)}" ${S}/><path d="M97 124 h6 v12 h9 v6 h-9 v26 h-6 v-26 h-9 v-6 h9 z" fill="${BRASS}" ${S}/>`;
  } else if (c.classId === 'klerik') {
    armorSvg += `<path d="M97 124 h6 v10 h7 v6 h-7 v16 h-6 v-16 h-7 v-6 h7 z" fill="${BRASS}" ${S}/>`;
  }
  if (c.classId === 'klerik') traits.push('svatý symbol');
  layer(armorKey, armor ? `${armor.name} zbroj` : 'Oděv', armorSvg);
  layer('opasek', 'Opasek', `<rect x="78" y="182" width="44" height="8" rx="1.5" fill="${G(robeOn ? accent : LEATHER_DK)}" ${S}/><rect x="96" y="180.5" width="9" height="11" rx="1.5" fill="none" stroke="${BRASS}" stroke-width="2"/>
${robeOn || barbarian ? '' : `<path d="M110 190 L120 190 L121 204 L109 204 Z" fill="${G(LEATHER_DK)}" ${S}/>`}${cloakC ? `<circle cx="74" cy="106" r="3.6" fill="${BRASS}" ${S}/><circle cx="126" cy="106" r="3.6" fill="${BRASS}" ${S}/>` : ''}`);

  /* ================= zbraň, ruce, štít ================= */
  const gl = heavy ? darken(METAL, 0.2) : skin;
  if (!bowOnBack) layer(`zbran:${weapon}`, 'Zbraň', weaponSvg(weapon, accent, G, bowInHand));
  layer('ruce', 'Ruce', `<ellipse cx="62" cy="197" rx="7" ry="9" fill="${G(gl)}" ${S}/>${shield ? '' : `<ellipse cx="156" cy="190" rx="6.5" ry="7.5" fill="${G(gl)}" ${S}/>`}`);
  if (bowInHand) layer('uchop', 'Úchop luku', `<rect x="167" y="180" width="9" height="18" rx="3" fill="${G(LEATHER_DK)}" ${S}/>`);
  if (shield) {
    const heater = heavy || medium;
    const em = c.classId === 'paladin' || c.classId === 'klerik';
    const face = c.classId === 'paladin' ? accent : c.classId === 'klerik' ? '#e8e0cc' : soften('#8a2a22');
    layer(`stit:${heater ? 'erbovy' : 'kulaty'}`, 'Štít', heater
      ? `<path d="M126 150 L176 150 L176 196 Q176 226 151 244 Q126 226 126 196 Z" fill="${G(face)}" ${S}/><path d="M126 150 L176 150 L176 196 Q176 226 151 244 Q126 226 126 196 Z" fill="none" stroke="${METAL}" stroke-width="3"/>
${em ? `<path d="M147 160 h8 v20 h14 v8 h-14 v36 h-8 v-36 h-14 v-8 h14 z" fill="${c.classId === 'klerik' ? BRASS : BONE}" ${S}/>` : `<path d="M128 180 L151 200 L174 180 L174 192 L151 212 L128 192 Z" fill="${BONE}" ${S}/>`}`
      : `<circle cx="150" cy="194" r="30" fill="${G(WOOD)}" ${S}/><path d="M122 184 L178 184 M121 204 L179 204" stroke="${OUT}" stroke-width="1"/><circle cx="150" cy="194" r="28" fill="none" stroke="${G(METAL)}" stroke-width="4"/><circle cx="150" cy="194" r="7" fill="${G(METAL)}" ${S}/>`);
  }

  /* ================= hlava ================= */
  const ears = isElf || race === 'pulelf'
    ? `<path d="M86 60 L70 44 L85 74 Z" fill="${G(skin)}" ${S}/><path d="M114 60 L130 44 L115 74 Z" fill="${G(skin)}" ${S}/>`
    : isDragon ? '' : `<path d="M86 60 Q80 58 80 66 Q81 74 86 74 Z" fill="${G(skin)}" ${S}/><path d="M114 60 Q120 58 120 66 Q119 74 114 74 Z" fill="${G(skin)}" ${S}/>`;
  if (isElf) traits.push('špičaté uši');
  let headSvg = '';
  if (hoodUp) {
    const hc = cloakC ?? cloth;
    headSvg += `<path d="M76 66 Q74 26 100 20 Q126 26 124 66 L128 102 Q114 112 100 110 Q86 112 72 102 Z" fill="${G(hc)}" ${S}/>`;
  } else if (cloakC) {
    headSvg += `<path d="M70 106 Q76 82 100 80 Q124 82 130 106 Q116 116 100 112 Q84 116 70 106 Z" fill="${G(cloakC)}" ${S}/>`;
  }
  headSvg += ears;
  if (isDragon) {
    headSvg += `<path d="M84 50 Q84 30 100 28 Q116 30 116 50 L118 72 Q114 92 100 98 Q86 92 82 72 Z" fill="${G(skin)}" ${S}/>
<path d="M90 70 Q100 66 110 70 L108 90 Q100 96 92 90 Z" fill="${lighten(skin, 0.15)}" ${S}/><circle cx="96" cy="84" r="1.2" fill="${OUT}"/><circle cx="104" cy="84" r="1.2" fill="${OUT}"/>
<path d="M86 40 Q74 26 72 12 Q80 22 92 32 Z M114 40 Q126 26 128 12 Q120 22 108 32 Z" fill="${G(BONE)}" ${S}/>
<path d="M88 46 h24 M86 54 h28" stroke="${darken(skin, 0.3)}" stroke-width="1" stroke-dasharray="2 2"/>`;
  } else {
    headSvg += `<path d="${isOrc ? 'M82 54 Q82 34 100 32 Q118 34 118 54 L120 72 Q116 90 100 96 Q84 90 80 72 Z' : 'M84 54 Q84 34 100 32 Q116 34 116 54 L116 70 Q114 86 100 94 Q86 86 84 70 Z'}" fill="${G(skin)}" ${S}/>
<path d="M86 74 Q92 90 100 93 Q108 90 114 74 Q110 86 100 88 Q90 86 86 74 Z" fill="#4a3020" opacity=".3"/>`;
  }
  // oči, obočí, nos, ústa
  const iris = eyes;
  headSvg += `<path d="M88 55 Q92 53 96 55 M104 55 Q108 53 112 55" stroke="${hair ? darken(hair, 0.3) : darken(skin, 0.5)}" stroke-width="${isOrc ? 2.6 : 1.8}" fill="none"/>
<ellipse cx="92" cy="61" rx="3.3" ry="1.7" fill="#f0e6d6"/><ellipse cx="108" cy="61" rx="3.3" ry="1.7" fill="#d8ccbb"/>
<circle cx="92.4" cy="61" r="1.45" fill="${iris}"/><circle cx="107.6" cy="61" r="1.45" fill="${darken(iris, 0.15)}"/><circle cx="92.4" cy="61" r=".6" fill="#000"/><circle cx="107.6" cy="61" r=".6" fill="#000"/>
<path d="M88.6 59.6 Q92 58 95.6 59.6 M104.4 59.6 Q108 58 111.6 59.6" stroke="#2a1a10" stroke-width=".9" fill="none"/>`;
  if (!isDragon) {
    headSvg += isGnome
      ? `<path d="M100 62 Q106 72 103 78 Q99 80 96 76" fill="${G(skin)}" ${S}/>`
      : `<path d="M100 62 Q103 71 101 75 Q99 76 97.5 75" stroke="${darken(skin, 0.4)}" stroke-width="1.1" fill="none"/>`;
  }
  if (isOrc) { headSvg += `<path d="M93 84 L94 78 L96 84 Z M104 84 L106 78 L107 84 Z" fill="${BONE}" ${S}/>`; traits.push('kly'); }
  if (cls.paint) headSvg += `<path d="M87 66 L86 76 M113 66 L114 76" stroke="#2c4a8a" stroke-width="2"/>`;
  if (hair && !fullHelm && !isDragon && !hoodUp) {
    headSvg += `<path d="M82 60 Q78 28 100 26 Q124 28 118 60 Q117 44 108 40 Q102 47 92 42 Q85 48 82 60 Z" fill="${G(hair)}" ${S}/>`;
    if (isHalfling) headSvg += [86, 94, 102, 110].map((x) => `<circle cx="${x}" cy="32" r="4.6" fill="${G(hair)}" ${S}/>`).join('');
  } else if (!hair && !isDragon && !fullHelm && !hoodUp) {
    headSvg += `<path d="M90 40 Q96 36 102 37" stroke="${lighten(skin, 0.35)}" stroke-width="2" fill="none"/>`;
  }
  if (look.beard && !isDragon) {
    const bc = hair ?? '#8a6a4a';
    headSvg += isDwarf
      ? `<path d="M84 70 Q86 84 92 88 Q100 92 108 88 Q114 84 116 70 Q120 96 114 120 Q106 136 100 140 Q94 136 86 120 Q80 96 84 70 Z" fill="${G(bc)}" ${S}/><rect x="96" y="122" width="8" height="6" fill="${BRASS}" ${S}/><path d="M94 96 Q92 110 94 120 M106 96 Q108 110 106 120" fill="none" stroke="${darken(bc, 0.4)}" stroke-width="1"/>`
      : `<path d="M85 72 Q86 86 92 90 Q100 96 108 90 Q114 86 115 72 Q116 92 108 100 Q100 104 92 100 Q84 92 85 72 Z" fill="${G(bc)}" ${S}/><path d="M93 80 Q100 77 107 80" stroke="${darken(bc, 0.2)}" stroke-width="2.4" fill="none"/>`;
  } else if (!isDragon && !cls.mask) {
    headSvg += `<path d="M95 82 Q100 84 105 82" stroke="#7a4434" stroke-width="1.3" fill="none"/>`;
  }
  if (look.scar) headSvg += `<path d="M110 50 L106 74" stroke="#8a3a2e" stroke-width="1.4"/><path d="M105 56 l6 1 M104 64 l6 1" stroke="#8a3a2e" stroke-width=".9"/>`;
  if (isTief) headSvg += `<path d="M88 40 Q78 26 82 10 Q86 24 94 34 Z M112 40 Q122 26 118 10 Q114 24 106 34 Z" fill="${G('#4a3434')}" ${S}/>`;
  if (hoodUp) {
    const hc = cloakC ?? cloth;
    headSvg += `<path d="M82 66 Q80 34 100 30 Q120 34 118 66" fill="none" stroke="${G(hc)}" stroke-width="6"/><path d="M84 52 Q100 44 116 52 L116 60 Q100 54 84 60 Z" fill="#000" opacity=".45" filter="url(#${id}-soft)"/>`;
    traits.push('kápě');
  }
  layer(`hlava:${RACE_KEY(race)}`, 'Hlava', headSvg);

  /* ================= pokrývka hlavy ================= */
  let hat = '', hatKey = '';
  if (fullHelm) {
    hatKey = 'helmice';
    hat = `<path d="M80 64 Q78 28 100 24 Q122 28 120 64 L118 90 Q110 100 100 100 Q90 100 82 90 Z" fill="${G(METAL)}" ${S}/>
<path d="M82 58 L118 58 L118 64 L82 64 Z" fill="#0a0808"/><path d="M100 26 L100 98" stroke="#f4f6f8" stroke-opacity=".55" stroke-width="1.4"/>
${[88, 94, 106, 112].map((x) => `<circle cx="${x}" cy="76" r="1.2" fill="#0a0808"/>`).join('')}
${c.classId === 'paladin' || c.classId === 'bojovnik' ? `<path d="M98 26 Q104 4 128 0 Q120 10 124 20 Q112 14 104 28 Z" fill="${G(c.classId === 'paladin' ? soften('#b0283a') : BONE)}" ${S}/>` : ''}`;
    traits.push('helmice');
  } else if (heavy) {
    hatKey = 'kukla';
    hat = `<path d="M76 66 Q74 28 100 24 Q126 28 124 66 L126 104 Q100 112 74 104 Z M86 56 Q86 40 100 38 Q114 40 114 56 L114 70 Q112 86 100 92 Q88 86 86 70 Z" fill="${G('#7a7e82')}" fill-rule="evenodd" ${S}/>
<path d="M76 66 Q74 28 100 24 Q126 28 124 66 L126 104 Q100 112 74 104 Z M86 56 Q86 40 100 38 Q114 40 114 56 L114 70 Q112 86 100 92 Q88 86 86 70 Z" fill="url(#${id}-chain)" fill-rule="evenodd"/>`;
    traits.push('helmice');
  } else if (cls.head === 'wizard') {
    hatKey = 'carodejny-klobouk';
    hat = `<path d="M64 44 Q100 36 136 44 Q130 52 100 50 Q70 52 64 44 Z" fill="${G(cloth)}" ${S}/>
<path d="M80 44 Q84 26 96 14 Q106 4 126 -6 Q112 10 110 22 Q116 34 120 44 Z" fill="${G(cloth)}" ${S}/>
<path d="M80 42 Q100 36 120 42 L119 46 Q100 40 81 46 Z" fill="${accent}" ${S}/><circle cx="104" cy="28" r="1.6" fill="${lighten(accent, 0.5)}"/><circle cx="110" cy="16" r="1.2" fill="${lighten(accent, 0.5)}"/>`;
    traits.push('čarodějný klobouk');
  } else if (cls.head === 'bard') {
    hatKey = 'klobouk-s-perem';
    hat = `<path d="M70 40 Q100 32 134 42 Q128 48 100 46 Q76 48 70 40 Z" fill="${G(soften('#6b2a3a'))}" ${S}/><path d="M84 40 Q86 24 100 22 Q114 24 118 40 Z" fill="${G(soften('#6b2a3a'))}" ${S}/>
<path d="M84 36 Q100 32 117 36 L118 40 Q100 36 84 40 Z" fill="${BRASS}"/><path d="M114 30 Q134 10 150 -4 Q140 14 118 34 Z" fill="${G(BONE)}" ${S}/>`;
    traits.push('klobouk s perem');
  } else if (cls.head === 'leaves') {
    hatKey = 'venec';
    hat = [80, 86, 92, 98, 104, 110, 116, 120].map((x, i) => `<ellipse cx="${x}" cy="${40 - Math.abs(x - 100) * 0.12}" rx="4.4" ry="2.4" transform="rotate(${i % 2 ? 30 : -30} ${x} 40)" fill="${G(i % 2 ? soften('#5aa13a') : soften('#3f7a2a'))}" ${S}/>`).join('') + `<circle cx="96" cy="38" r="1.8" fill="#c04a6a"/>`;
    traits.push('věnec z listí');
  } else if (cls.head === 'band') {
    hatKey = 'celenka';
    hat = `<path d="M82 44 Q100 40 118 44 L118 50 Q100 46 82 50 Z" fill="${accent}" ${S}/><path d="M118 46 Q128 50 134 60 L130 62 Q124 54 118 50 Z" fill="${accent}" ${S}/>`;
  } else if (cls.head === 'goggles') {
    hatKey = 'bryle';
    hat = `<path d="M82 42 L118 42 L118 46 L82 46 Z" fill="${LEATHER_DK}"/><circle cx="92" cy="42" r="5.5" fill="${G(BRASS)}" ${S}/><circle cx="108" cy="42" r="5.5" fill="${G(BRASS)}" ${S}/><circle cx="92" cy="42" r="3.4" fill="#9ad0e0"/><circle cx="108" cy="42" r="3.4" fill="#7ab0c0"/>`;
    traits.push('brýle');
  }
  if (cls.mask && !heavy) {
    hat += `<path d="M84 68 Q100 64 116 68 L114 84 Q108 94 100 95 Q92 94 86 84 Z" fill="${G(accent)}" ${S}/>`;
    traits.push('šátek přes obličej');
  }
  if (hat) layer(`pokryvka:${hatKey || 'satek'}`, 'Pokrývka hlavy', hat);

  /* ================= složení ================= */
  // proporce podle rasy: celé tělo se přepočítá kolem chodidel, hlava zůstane přirozeně velká
  const bodyT = isSmall ? 'translate(100 310) scale(0.74) translate(-100 -310)'
    : isDwarf ? 'translate(100 310) scale(1.14 0.8) translate(-100 -310)'
    : isOrc || isDragon ? 'translate(100 310) scale(1.1 1.02) translate(-100 -310)'
    : isElf ? 'translate(100 310) scale(0.94 1.02) translate(-100 -310)' : '';
  const headT = isSmall ? 'translate(100 96) scale(1.22) translate(-100 -96)'
    : isDwarf ? 'translate(100 96) scale(0.92 1.22) translate(-100 -96)' : '';
  const headKeys = new Set([`hlava:${RACE_KEY(race)}`, `pokryvka:${hatKey || 'satek'}`, 'vlasy-vzadu']);
  const body = L.map((l) => {
    const img = safeImg(images[l.key]);
    const inner = img ? `<image href="${escAttr(img)}" x="0" y="0" width="${PAINT_W}" height="${PAINT_H}" preserveAspectRatio="xMidYMax meet"/>` : l.svg;
    return `<g data-vrstva="${escAttr(l.key)}"${headKeys.has(l.key) && headT ? ` transform="${headT}"` : ''}>${inner}</g>`;
  }).join('');

  const defs = [...grads.entries()].map(([col, gid]) => `<linearGradient id="${gid}" x1="0" x2="1"><stop offset="0" stop-color="${lighten(col, 0.16)}"/><stop offset=".55" stop-color="${col}"/><stop offset="1" stop-color="${darken(col, 0.55)}"/></linearGradient>`).join('');
  const pose = opts.down ? 'translate(100 290) rotate(-90) scale(0.62) translate(-100 -170)' : '';
  const svg = `<defs>${defs}
<radialGradient id="${id}-bg" cx="40%" cy="35%" r="75%"><stop offset="0" stop-color="#3e3226"/><stop offset="1" stop-color="#100c09"/></radialGradient>
<linearGradient id="${id}-shade" x1="0" x2="1"><stop offset=".42" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></linearGradient>
<radialGradient id="${id}-light" cx="30%" cy="25%" r="60%"><stop offset="0" stop-color="#ffd9a0" stop-opacity=".22"/><stop offset="1" stop-color="#ffd9a0" stop-opacity="0"/></radialGradient>
<filter id="${id}-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.4"/></filter>
<filter id="${id}-white"><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0"/></filter>
<pattern id="${id}-tool" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M7 1 Q12 7 7 13 Q2 7 7 1 Z" fill="none" stroke="#d8b080" stroke-opacity=".28" stroke-width=".8"/></pattern>
<pattern id="${id}-quilt" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 0 L8 8 M8 0 L0 8" stroke="#3a2a1a" stroke-opacity=".35" stroke-width=".8"/></pattern>
<pattern id="${id}-chain" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.3" fill="none" stroke="#2a2c30" stroke-opacity=".7" stroke-width=".7"/></pattern>
<pattern id="${id}-scales" width="7" height="5" patternUnits="userSpaceOnUse"><path d="M0 0 Q3.5 6 7 0" fill="#ffffff" fill-opacity=".12" stroke="#2a2c30" stroke-opacity=".75" stroke-width=".8"/></pattern>
<mask id="${id}-m"><use href="#${id}-fig" filter="url(#${id}-white)"/></mask>
</defs>
<rect width="${PAINT_W}" height="${PAINT_H}" fill="url(#${id}-bg)"/>
<ellipse cx="100" cy="310" rx="${opts.down ? 90 : 66}" ry="8" fill="#000" opacity=".55"/>
<g${pose ? ` transform="${pose}"` : ' class="paint-breath"'}><g${bodyT ? ` transform="${bodyT}"` : ''}>
<g id="${id}-fig">${body}</g>
<rect x="-40" y="-40" width="280" height="420" fill="url(#${id}-shade)" mask="url(#${id}-m)"/>
<rect x="-40" y="-40" width="280" height="420" fill="url(#${id}-light)" mask="url(#${id}-m)"/>
</g></g>`;
  return { svg, traits: traits.filter(Boolean), layers: L.map((l) => ({ key: l.key, label: l.label, image: !!images[l.key] })) };
}

/** zbraň v ruce (pravá ruka postavy = vlevo na obrázku, dlaň kolem 62,197; luk drží druhá ruka) */
function weaponSvg(kind: WeaponKind, accent: string, G: (c: string) => string, bowInHand: boolean): string {
  const sword = (len: number, w: number) => `<path d="M${62 - w / 2} 206 L${62 + w / 2} 206 L${62 + w / 2 - 1} ${206 + len - 8} L62 ${206 + len} L${62 - w / 2 + 1} ${206 + len - 8} Z" fill="${G(METAL)}" ${S}/>
<rect x="${62 - 14}" y="200" width="28" height="5" rx="2" fill="${G(BRASS)}" ${S}/><circle cx="62" cy="186" r="3.5" fill="${G(BRASS)}" ${S}/>`;
  switch (kind) {
    case 'sword': return sword(94, 8);
    case 'greatsword': return sword(102, 11);
    case 'shortsword': return sword(58, 8);
    case 'dagger': return sword(28, 7);
    case 'rapier': return `<path d="M52 204 Q62 190 72 204" fill="none" stroke="${BRASS}" stroke-width="2.4"/>` + sword(96, 3);
    case 'sickle': return `<path d="M60 190 L64 190 L64 224 L60 224 Z" fill="${G(WOOD)}" ${S}/><path d="M62 224 Q60 250 82 250 Q68 242 66 224 Z" fill="${G(METAL)}" ${S}/>`;
    case 'axe': return `<path d="M60 186 L64 186 L64 262 L60 262 Z" fill="${G(WOOD)}" ${S}/><path d="M60 236 Q40 236 34 252 Q42 272 60 262 Z" fill="${G(METAL)}" ${S}/>`;
    case 'greataxe': return `<path d="M60 150 L65 150 L65 300 L60 300 Z" fill="${G(WOOD)}" ${S}/><path d="M60 150 Q36 146 28 166 Q36 188 60 182 Z M65 150 Q89 146 97 166 Q89 188 65 182 Z" fill="${G(METAL)}" ${S}/>`;
    case 'hammer': return `<path d="M60 186 L64 186 L64 266 L60 266 Z" fill="${G(WOOD)}" ${S}/><rect x="46" y="262" width="32" height="18" rx="2" fill="${G(METAL)}" ${S}/>`;
    case 'mace': return `<path d="M60 186 L64 186 L64 246 L60 246 Z" fill="${G(WOOD)}" ${S}/><path d="M62 242 L74 250 L72 266 L62 272 L52 266 L50 250 Z" fill="${G(METAL)}" ${S}/>`;
    case 'club': return `<path d="M58 190 L66 190 L72 262 Q62 270 52 262 Z" fill="${G(WOOD)}" ${S}/>`;
    case 'staff': return `<path d="M60 40 L65 40 L66 306 L59 306 Z" fill="${G(WOOD)}" ${S}/><path d="M62 40 Q50 30 56 18 Q68 14 70 28" fill="none" stroke="${WOOD}" stroke-width="4.4"/><circle cx="62" cy="28" r="15" fill="${lighten(accent, 0.3)}" opacity=".16"/><circle cx="62" cy="28" r="5" fill="${G(lighten(accent, 0.35))}" ${S}/><circle cx="60.5" cy="26.5" r="1.6" fill="#fff8e8"/>`;
    case 'spear': return `<path d="M60 30 L64 30 L64 306 L60 306 Z" fill="${G(WOOD)}" ${S}/><path d="M62 0 L70 24 L62 34 L54 24 Z" fill="${G(METAL)}" ${S}/><path d="M56 34 L68 34 L67 40 L57 40 Z" fill="#7a2a22" ${S}/>`;
    case 'bow': case 'longbow': {
      if (!bowInHand) return '';
      const top = kind === 'longbow' ? 56 : 96, bot = kind === 'longbow' ? 318 : 282;
      return `<path d="M163 ${top} Q192 190 160 ${bot}" fill="none" stroke="${OUT}" stroke-width="7.4" stroke-linecap="round"/><path d="M163 ${top} Q192 190 160 ${bot}" fill="none" stroke="${G(WOOD)}" stroke-width="5" stroke-linecap="round"/><path d="M163 ${top + 2} L160 ${bot - 2}" stroke="${BONE}" stroke-width=".9" opacity=".85"/>`;
    }
    case 'crossbow': return `<rect x="30" y="192" width="56" height="8" rx="2" fill="${G(WOOD)}" ${S}/><path d="M38 176 Q30 196 38 216" fill="none" stroke="${OUT}" stroke-width="5"/><path d="M38 176 Q30 196 38 216" fill="none" stroke="${METAL}" stroke-width="3"/><path d="M24 195 L70 195" stroke="${BONE}" stroke-width="1.6"/>`;
    case 'sling': return `<path d="M62 204 Q66 236 56 252" fill="none" stroke="${LEATHER}" stroke-width="2"/><circle cx="56" cy="255" r="5" fill="${G(LEATHER_DK)}" ${S}/>`;
    case 'orb': return `<circle cx="62" cy="178" r="22" fill="${lighten(accent, 0.3)}" opacity=".16"/><circle cx="62" cy="178" r="10" fill="${G(lighten(accent, 0.3))}" ${S}/><circle cx="58" cy="174" r="3" fill="#fff8e8"/>`;
    case 'tome': return `<path d="M46 196 L76 190 L80 222 L50 228 Z" fill="${G(soften('#4a2a5a'))}" ${S}/><path d="M50 200 L74 195 L77 218 L53 223 Z" fill="none" stroke="${BRASS}" stroke-width="1"/><circle cx="63" cy="209" r="3" fill="${lighten(accent, 0.4)}"/>`;
    case 'lute': return `<ellipse cx="66" cy="226" rx="16" ry="22" fill="${G(soften('#b07a3a'))}" ${S}/><circle cx="66" cy="222" r="4.4" fill="${OUT}"/><path d="M64 204 L68 204 L70 150 L66 150 Z" fill="${G(WOOD)}" ${S}/>`;
    default: return '';
  }
}
