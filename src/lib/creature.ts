import type { MonsterInfo } from './bestiary';
import { SKILLS } from './character/data';

/**
 * Vlastní bytost: ukládají se jen vstupy, vše ostatní se dopočítá podle pravidel
 * (životy z kostek podle velikosti, ZK a zdatnostní bonus z nebezpečnosti,
 * záchrany, dovednosti, pasivní Vnímání, SO a útoky).
 */
export interface CreatureDraft {
  /** 0 drobná … 5 gigantická */
  size: number;
  /** id typu z CREATURE_KINDS */
  kind: string;
  /** upřesnění v závorce, např. „goblinoid“ */
  tag: string;
  align: string;
  ac: number;
  acSrc: string;
  /** počet kostek životů */
  hd: number;
  walk: number;
  fly: number;
  hover: boolean;
  swim: number;
  climb: number;
  burrow: number;
  /** SIL OBR ODL INT MDR CHA */
  vl: number[];
  cr: string;
  /** indexy vlastností se zdatností v záchraně */
  saves: number[];
  /** id dovedností se zdatností */
  skills: string[];
  /** id dovedností s dvojnásobnou zdatností */
  expert: string[];
  vuln: string;
  res: string;
  imm: string;
  condImm: string[];
  darkvision: number;
  blindsight: number;
  tremorsense: number;
  truesight: number;
  languages: string;
  telepathy: number;
}

export const SIZES = [
  { name: 'Drobná', die: 4, m: 'Drobný', f: 'Drobná', n: 'Drobné' },
  { name: 'Malá', die: 6, m: 'Malý', f: 'Malá', n: 'Malé' },
  { name: 'Střední', die: 8, m: 'Střední', f: 'Střední', n: 'Střední' },
  { name: 'Velká', die: 10, m: 'Velký', f: 'Velká', n: 'Velké' },
  { name: 'Obrovská', die: 12, m: 'Obrovský', f: 'Obrovská', n: 'Obrovské' },
  { name: 'Gigantická', die: 20, m: 'Gigantický', f: 'Gigantická', n: 'Gigantické' },
] as const;

/** Typy bytostí: jméno, rod (kvůli shodě s velikostí) a skupina v bestiáři. */
export const CREATURE_KINDS: { id: string; name: string; g: 'm' | 'f' | 'n'; group: string }[] = [
  { id: 'aberace', name: 'aberace', g: 'f', group: 'Aberace' },
  { id: 'bes', name: 'běs', g: 'm', group: 'Běsi' },
  { id: 'drak', name: 'drak', g: 'm', group: 'Draci' },
  { id: 'elemental', name: 'elementál', g: 'm', group: 'Elementálové' },
  { id: 'humanoid', name: 'humanoid', g: 'm', group: 'Humanoidi' },
  { id: 'nebestan', name: 'nebešťan', g: 'm', group: 'Nebešťané' },
  { id: 'nemrtvy', name: 'nemrtvý', g: 'm', group: 'Nemrtví' },
  { id: 'obr', name: 'obr', g: 'm', group: 'Obři' },
  { id: 'rostlina', name: 'rostlina', g: 'f', group: 'Rostliny' },
  { id: 'sliz', name: 'sliz', g: 'm', group: 'Slizy' },
  { id: 'vila', name: 'víla', g: 'f', group: 'Víly' },
  { id: 'vytvor', name: 'výtvor', g: 'm', group: 'Výtvory' },
  { id: 'zruda', name: 'zrůda', g: 'f', group: 'Zrůdy' },
  { id: 'zvire', name: 'zvíře', g: 'n', group: 'Zvířata' },
];

export const ALIGNMENTS = [
  'zákonně dobré', 'neutrálně dobré', 'chaoticky dobré',
  'zákonně neutrální', 'neutrální', 'chaoticky neutrální',
  'zákonně zlé', 'neutrálně zlé', 'chaoticky zlé',
  'bez přesvědčení', 'libovolné přesvědčení',
];

export const CONDITIONS = [
  'okouzlený', 'vyděšený', 'uchopený', 'ochromený', 'zkamenělý', 'sražený', 'zadržený',
  'omráčený', 'otrávený', 'oslepený', 'ohluchlý', 'neschopný', 'v bezvědomí', 'vyčerpání',
];

export const DAMAGE_TYPES = [
  'bodné', 'sečné', 'drtivé', 'ohnivé', 'chladné', 'bleskové', 'hromové',
  'kyselinové', 'jedové', 'nekrotické', 'zářivé', 'psychické', 'silové',
];

/** Nebezpečnost → zkušenosti a zdatnostní bonus (tabulka z pravidel pro PJ). */
export const CR_TABLE: { cr: string; n: number; xp: number; pb: number }[] = [
  { cr: '0', n: 0, xp: 10, pb: 2 },
  { cr: '1/8', n: 0.125, xp: 25, pb: 2 },
  { cr: '1/4', n: 0.25, xp: 50, pb: 2 },
  { cr: '1/2', n: 0.5, xp: 100, pb: 2 },
  ...[200, 450, 700, 1100, 1800, 2300, 2900, 3900, 5000, 5900, 7200, 8400, 10000, 11500, 13000, 15000, 18000, 20000, 22000, 25000, 33000, 41000, 50000, 62000, 75000, 90000, 105000, 120000, 135000, 155000].map(
    (xp, i) => ({ cr: String(i + 1), n: i + 1, xp, pb: 2 + Math.floor(i / 4) }),
  ),
];

export const ABILITY_NAMES = ['Síla', 'Obratnost', 'Odolnost', 'Inteligence', 'Moudrost', 'Charisma'];
const SHORT = ['SIL', 'OBR', 'ODL', 'INT', 'MDR', 'CHA'];

export function newCreature(): CreatureDraft {
  return {
    size: 2, kind: 'humanoid', tag: '', align: 'neutrální',
    ac: 12, acSrc: '', hd: 2,
    walk: 6, fly: 0, hover: false, swim: 0, climb: 0, burrow: 0,
    vl: [10, 10, 10, 10, 10, 10], cr: '1/4',
    saves: [], skills: [], expert: [],
    vuln: '', res: '', imm: '', condImm: [],
    darkvision: 0, blindsight: 0, tremorsense: 0, truesight: 0,
    languages: 'obecná řeč', telepathy: 0,
  };
}

export const mod = (score: number) => Math.floor((score - 10) / 2);
const signed = (n: number) => (n >= 0 ? `+${n}` : `−${-n}`);
const plusMinus = (n: number) => (n === 0 ? '' : n > 0 ? ` + ${n}` : ` − ${-n}`);

/** 1 sáh, 2–4 sáhy, 5 sáhů. */
export function sahy(n: number): string {
  const w = n === 1 ? 'sáh' : n >= 2 && n <= 4 ? 'sáhy' : 'sáhů';
  return `${String(n).replace('.', ',')} ${w}`;
}

export const crInfo = (cr: string) => CR_TABLE.find((c) => c.cr === cr) ?? CR_TABLE[0];
export const hitDie = (d: CreatureDraft) => SIZES[d.size]?.die ?? 8;

export function averageHp(d: CreatureDraft): number {
  const hd = Math.max(1, Math.round(d.hd));
  return Math.max(1, Math.floor((hd * (hitDie(d) + 1)) / 2) + hd * mod(d.vl[2]));
}

export function skillBonus(d: CreatureDraft, id: string): number {
  const s = SKILLS.find((x) => x.id === id);
  const i = s ? SHORT.indexOf(s.ability.toUpperCase()) : 0;
  const pb = crInfo(d.cr).pb;
  const prof = d.expert.includes(id) ? 2 * pb : d.skills.includes(id) ? pb : 0;
  return mod(d.vl[i]) + prof;
}

/** SO záchrany proti schopnosti bytosti: 8 + zdatnostní bonus + oprava vlastnosti. */
export const saveDc = (d: CreatureDraft, ability: number) => 8 + crInfo(d.cr).pb + mod(d.vl[ability]);
/** Útočný bonus: zdatnostní bonus + oprava vlastnosti. */
export const attackBonus = (d: CreatureDraft, ability: number) => crInfo(d.cr).pb + mod(d.vl[ability]);

export function typeLine(d: CreatureDraft): string {
  const k = CREATURE_KINDS.find((x) => x.id === d.kind) ?? CREATURE_KINDS[4];
  const size = SIZES[d.size] ?? SIZES[2];
  return `${size[k.g]} ${k.name}${d.tag.trim() ? ` (${d.tag.trim()})` : ''}, ${d.align}`;
}

export function creatureToMonster(d: CreatureDraft): MonsterInfo {
  const k = CREATURE_KINDS.find((x) => x.id === d.kind) ?? CREATURE_KINDS[4];
  const c = crInfo(d.cr);
  const hd = Math.max(1, Math.round(d.hd));
  const conBonus = hd * mod(d.vl[2]);

  const speed = [sahy(d.walk)];
  if (d.burrow) speed.push(`hrabání ${sahy(d.burrow)}`);
  if (d.climb) speed.push(`šplhání ${sahy(d.climb)}`);
  if (d.fly) speed.push(`létání ${sahy(d.fly)}${d.hover ? ' (vznáší se)' : ''}`);
  if (d.swim) speed.push(`plavání ${sahy(d.swim)}`);

  const rows: [string, string][] = [];
  const saves = [...d.saves].sort((a, b) => a - b).map((i) => `${SHORT[i]} ${signed(mod(d.vl[i]) + c.pb)}`);
  if (saves.length) rows.push(['Záchrany', saves.join(', ')]);
  const skills = SKILLS.filter((s) => d.skills.includes(s.id) || d.expert.includes(s.id)).map((s) => `${s.name} ${signed(skillBonus(d, s.id))}`);
  if (skills.length) rows.push(['Dovednosti', skills.join(', ')]);
  if (d.vuln.trim()) rows.push(['Zranitelnost', d.vuln.trim()]);
  if (d.res.trim()) rows.push(['Odolnost', d.res.trim()]);
  if (d.imm.trim()) rows.push(['Imunita vůči zranění', d.imm.trim()]);
  if (d.condImm.length) rows.push(['Imunita vůči stavům', CONDITIONS.filter((x) => d.condImm.includes(x)).join(', ')]);
  const senses: string[] = [];
  if (d.blindsight) senses.push(`slepecký zrak ${sahy(d.blindsight)}`);
  if (d.darkvision) senses.push(`vidění ve tmě ${sahy(d.darkvision)}`);
  if (d.tremorsense) senses.push(`citlivost na otřesy ${sahy(d.tremorsense)}`);
  if (d.truesight) senses.push(`pravdivé vidění ${sahy(d.truesight)}`);
  senses.push(`pasivní Vnímání ${10 + skillBonus(d, 'vnimani')}`);
  rows.push(['Smysly', senses.join(', ')]);
  const langs = [d.languages.trim(), d.telepathy ? `telepatie ${sahy(d.telepathy)}` : ''].filter(Boolean).join(', ');
  rows.push(['Jazyky', langs || '—']);

  return {
    typ: typeLine(d),
    sk: k.group,
    oc: `${d.ac}${d.acSrc.trim() ? ` (${d.acSrc.trim()})` : ''}`,
    zv: `${averageHp(d)} (${hd}k${hitDie(d)}${plusMinus(conBonus)})`,
    rych: speed.join(', '),
    vl: d.vl,
    r: rows,
    cr: c.cr,
    crn: c.n,
    xp: c.xp,
    pb: c.pb,
    obr: null,
  };
}

export interface AttackDraft {
  name: string;
  ranged: boolean;
  /** 0 = Síla, 1 = Obratnost */
  ability: number;
  reach: number;
  range: number;
  longRange: number;
  dice: number;
  die: number;
  dmg: string;
}

/** Řádek útoku ve stejném tvaru jako statbloky v bestiáři. */
export function attackLine(d: CreatureDraft, a: AttackDraft): string {
  const m = mod(d.vl[a.ability]);
  const avg = Math.max(1, Math.floor((a.dice * (a.die + 1)) / 2) + m);
  const where = a.ranged ? `dostřel ${a.range}/${sahy(a.longRange)}` : `dosah ${sahy(a.reach)}`;
  const name = a.name.trim() || (a.ranged ? 'Útok na dálku' : 'Útok na blízko');
  return `**${name}.** *Útok zbraní ${a.ranged ? 'na dálku' : 'na blízko'}:* ${signed(attackBonus(d, a.ability))} k zásahu, ${where}, jeden cíl. *Zásah:* ${a.dmg} zranění ${avg} (${a.dice}k${a.die}${plusMinus(m)}).`;
}
