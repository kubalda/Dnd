import { ARMORS, CLASS_BY_ID, WEAPONS, type Weapon } from './data';
import { activeFightingStyle, derive, isWeaponProficient, weaponAttack, type Character } from './calc';
import { isArmorName, itemWeight, type InventoryItem } from './play';
import { RULE_BY_ID, type Rule } from '../rules';
import { itemByName } from '../items';
import { normalize } from '../text';
import { fmtMod } from '../text';

/** Kartička předmětu: barva podle druhu, drahokam podle vzácnosti, hodnoty spočítané pro postavu. */
export type CardKind = 'zbran' | 'obrana' | 'spotr' | 'vybava' | 'magie'
  | 'sk-zak' | 'sk-odv' | 'sk-ves' | 'sk-pri' | 'sk-oca' | 'sk-ilu' | 'sk-nek' | 'sk-pre';
export type CardRarity = 'bezny' | 'neobvykly' | 'vzacny' | 'velmi' | 'leg';
export type CardIcon = 'dmg' | 'range' | 'kg' | 'str' | 'time' | 'light' | 'heal';
export type CardArt =
  | 'staff'
  | 'sword'
  | 'axe'
  | 'dagger'
  | 'mace'
  | 'spear'
  | 'bow'
  | 'crossbow'
  | 'shield'
  | 'mail'
  | 'potion'
  | 'arrows'
  | 'rope'
  | 'torch'
  | 'ring'
  | 'scroll'
  | 'pack'
  | 'tool'
  | 'book'
  | 'coin'
  | 'gem'
  | 'bag'
  | 'lantern'
  | 'candle'
  | 'clothes'
  | 'cloak'
  | 'boots'
  | 'hat'
  | 'helmet'
  | 'quill'
  | 'ink'
  | 'paper'
  | 'chest'
  | 'barrel'
  | 'sack'
  | 'pot'
  | 'bedroll'
  | 'tent'
  | 'food'
  | 'waterskin'
  | 'mug'
  | 'chain'
  | 'key'
  | 'lock'
  | 'hammer'
  | 'pick'
  | 'shovel'
  | 'crowbar'
  | 'spyglass'
  | 'magnifier'
  | 'mirror'
  | 'bell'
  | 'hourglass'
  | 'scales'
  | 'whistle'
  | 'animal'
  | 'cart'
  | 'boat'
  | 'saddle'
  | 'lute'
  | 'drum'
  | 'flute'
  | 'dice'
  | 'kit'
  | 'wand'
  | 'orb'
  | 'holy'
  | 'leaf'
  | 'whip'
  | 'flail'
  | 'polearm'
  | 'trident'
  | 'sling'
  | 'net'
  | 'blowgun'
  | 'caltrops'
  | 'trap'
  | 'ladder'
  | 'quiver'
  | 'tube'
  | 'pole'
  | 'soap'
  | 'chalk'
  | 'tattoo';

export interface ItemCardInfo {
  kind: CardKind;
  rarity: CardRarity;
  art: CardArt | import('./spellCard').SpellArt;
  name: string;
  type: string;
  cost: string;
  /** měna ceny: zl, st, md, el, pl */
  coin: string;
  hex: { value: string; label: string; tone: 'atk' | 'def' | 'heal' | 'plain' };
  left?: { icon: CardIcon; text: string };
  right?: { icon: CardIcon; text: string };
  text: string;
  /** rozpis výpočtu pro detail */
  calc: [string, string][];
  rule?: Rule;
}

const nm = (s: string) => normalize(s).trim();
const fmtKg = (kg: number) => `${kg.toLocaleString('cs', { maximumFractionDigits: 2 })} kg`;

export function rarityOf(vz?: string): CardRarity {
  const v = nm(vz ?? '');
  if (v.includes('legend') || v.includes('artefakt')) return 'leg';
  if (v.includes('velmi')) return 'velmi';
  if (v.includes('vzac')) return 'vzacny';
  if (v.includes('neobvykl')) return 'neobvykly';
  return 'bezny';
}

function findWeapon(names: string[]): Weapon | undefined {
  return WEAPONS.find((w) => names.some((n) => n === nm(w.name) || n.startsWith(nm(w.name) + ' ') || n.endsWith(' ' + nm(w.name)) || n.includes(`(${nm(w.name)})`)));
}

function weaponArt(w: Weapon): CardArt {
  return guessArt(nm(w.name), '');
}

/** Obrázek podle názvu předmětu (první shoda vyhrává, proto jsou konkrétní pravidla nahoře). */
const ART_RULES: [RegExp, CardArt][] = [
  [/tetovani/, 'tattoo'],
  [/^hul$|(^|\s)hul\b|berla(?!.*ohnisko)/, 'staff'],
  [/mech na vodu|vodni mech/, 'waterskin'], [/zlodejsk/, 'key'], [/tarok|balicek karet|kostk|sachy|trojboj/, 'dice'], [/rukopis/, 'book'],
  [/pouzdro na sipky|toulec/, 'quiver'], [/sipky|(^|\s)sip|naboj|strelivo|jehly|kule do praku|^sipka$/, 'arrows'],
  [/kuse/, 'crossbow'], [/(^|\s)luk/, 'bow'],
  [/(^|\s)bic/, 'whip'], [/remdih|cepin|(^|\s)cep\b/, 'flail'], [/halapartna|kusa|dlouha sekera/, 'polearm'],
  [/trojzubec/, 'trident'], [/(^|\s)kopi|ostep|pika|drevec/, 'spear'], [/prak/, 'sling'], [/foukack/, 'blowgun'], [/(^|\s)sit$|^sit\b/, 'net'],
  [/sekera|sekyra/, 'axe'], [/dyka|srp|nuz|nozik/, 'dagger'], [/kropac|krumpac/, 'pick'],
  [/kladivo|perlik/, 'hammer'], [/palcat|kyj|palice|ranni/, 'mace'], [/(^|\s)mec\b|savle|rapir/, 'sword'],
  [/stit/, 'shield'], [/prilba|helma/, 'helmet'], [/klobouk/, 'hat'], [/boty|bot\b|holinky/, 'boots'],
  [/plast|roucho|prsosiny/, 'cloak'], [/obleceni|saty|odev|kostym/, 'clothes'],
  [/lucern|lampa/, 'lantern'], [/svic/, 'candle'], [/pochod/, 'torch'],
  [/inkoustove pero|(^|\s)brk|pero/, 'quill'], [/inkoust/, 'ink'], [/papir|pergamen/, 'paper'], [/pecetni vosk|svitek|dopis|mapa(?!.*tubus)/, 'scroll'],
  [/tubus/, 'tube'], [/kniha|grimoar|kompendium|archiv|atlas|kronika|rukopis|pojednani|slabikar|demonomikon/, 'book'],
  [/lektvar|elixir|olej|(^|\s)jed\b|protijed|lahvick|lahev|flakon|kyselina|svecena voda|parfem|alchymisticky ohen|lahvicka/, 'potion'],
  [/lano/, 'rope'], [/retez|^okovy/, 'chain'], [/(^|\s)klic/, 'key'], [/zamek/, 'lock'],
  [/lopata/, 'shovel'], [/pacidlo|beranidlo/, 'crowbar'], [/dalekohled/, 'spyglass'], [/lupa/, 'magnifier'], [/zrcatko|zrcadlo/, 'mirror'],
  [/zvonek|zvonkov/, 'bell'], [/presypaci/, 'hourglass'], [/vahy/, 'scales'], [/pistalka|roh tiche/, 'whistle'],
  [/truhla/, 'chest'], [/sud|soudek/, 'barrel'], [/pytel|(^|\s)vak|kos$/, 'sack'], [/kotlik|hrnec|nadobicko|kadidelnice|hmozdir/, 'pot'],
  [/karimatka|prikryvka|deka/, 'bedroll'], [/stan/, 'tent'], [/zasoby|krmivo|davka jidla|korale?k nasyceni/, 'food'],
  [/mech na vodu|vodni mech/, 'waterskin'], [/dzban|karafa|korbel|lahvice|pohar|vedro/, 'mug'],
  [/kun|ponik|osel|mula|velbloud|slon|mastif|pes\b/, 'animal'], [/vuz|povoz|dvoukolak|sane|sprezeni/, 'cart'],
  [/(^|\s)lod|clun|galera|drakkar|veslice|plachetnice/, 'boat'], [/sedlo|udidlo|uzda|sedlove/, 'saddle'],
  [/loutna|lyra|viola|cimbal/, 'lute'], [/buben/, 'drum'], [/fletna|salmaj|dudy|lesni roh/, 'flute'],
  [/kostk|sachy|trojboj|balicek karet|tarok/, 'dice'],
  [/hulka|zezlo/, 'wand'], [/koule|kristal|stre?p|rubin/, 'orb'], [/svaty symbol|emblem|relik|ochranny znak/, 'holy'],
  [/jmeli|totem|ratolest|druidske ohnisko/, 'leaf'], [/amulet|prsten/, 'ring'],
  [/hrebik|skoba|jezci|kulickova lozisk/, 'caltrops'], [/past/, 'trap'], [/zebrik/, 'ladder'], [/(^|\s)tyc/, 'pole'],
  [/mydlo/, 'soap'], [/krida/, 'chalk'], [/kladkostroj|kotvick|rybarsk/, 'rope'],
  [/zbroj|kosile|kyrys/, 'mail'],
  [/balicek|batoh|torna|brasn|mesec/, 'pack'],
  [/lecitelska souprava|horolezecka/, 'kit'],
  [/naradi|souprava|nacini|nastroj|pomuck|potreby|suroviny|pocitadlo/, 'tool'],
  [/drahokam|perla|ohnisk/, 'gem'], [/mince|zlataky/, 'coin'],
];

function guessArt(n: string, druh: string): CardArt {
  const s = `${n} ${nm(druh)}`.trim();
  for (const [re, a] of ART_RULES) if (re.test(n)) return a;
  for (const [re, a] of ART_RULES) if (re.test(s)) return a;
  return 'bag';
}

/** Spočítá, co se má na kartě ukázat, pro danou postavu. */
export function itemCard(c: Character, it: InventoryItem): ItemCardInfo {
  const rule = (it.ruleId ? RULE_BY_ID.get(it.ruleId) : undefined) ?? itemByName(it.name);
  const names = [nm(it.name), ...(rule ? [nm(rule.t)] : [])];
  const d = derive(c);
  const rarity = rarityOf(rule?.vz);
  const magic = !!rule?.vz && rarity !== 'bezny';
  const kg = itemWeight(it);
  const m = (rule?.cena ?? '').match(/^([\d\s.,]+)\s*(md|st|el|zl|pl)\b/);
  const cost = m ? m[1].trim() : '—';
  const coin = m ? m[2] : 'zl';
  const name = it.name.charAt(0).toLocaleUpperCase('cs') + it.name.slice(1);
  const base = { rarity, name, cost, coin, rule, calc: [] as [string, string][] };

  const w = findWeapon(names);
  if (w) {
    const a = weaponAttack({
      weapon: w, strMod: d.mods.sil, dexMod: d.mods.obr, prof: d.prof, proficient: isWeaponProficient(CLASS_BY_ID[c.classId], c.race, w),
      classId: c.classId, fightingStyle: activeFightingStyle(c), level: d.level,
    });
    const props = [w.finesse && 'jemná', w.light && 'lehká', w.thrown && 'vrhací', w.heavy && 'těžká', w.twoHanded && 'obouruční', w.versatile && `všestranná (${w.versatile})`].filter(Boolean).join(', ');
    const ab = a.ability === 'sil' ? 'SIL' : 'OBR';
    const abMod = a.ability === 'sil' ? d.mods.sil : d.mods.obr;
    const profUsed = a.toHit - abMod;
    return {
      ...base, kind: magic ? 'magie' : 'zbran', art: weaponArt(w),
      type: `${w.cat === 'martial' ? 'Válečná' : 'Jednoduchá'} zbraň ${w.ranged ? 'na dálku' : 'na blízko'}`,
      hex: { value: fmtMod(a.toHit), label: 'útok', tone: 'atk' },
      left: { icon: 'dmg', text: a.damage.replace(/\s+\S+$/, '') },
      right: w.ranged ? { icon: 'range', text: 'dálka' } : w.thrown ? { icon: 'range', text: 'hod' } : { icon: 'range', text: '1,5 m' },
      text: [`${a.damage}.`, props && props[0].toUpperCase() + props.slice(1) + '.'].filter(Boolean).join(' '),
      calc: [
        ['Útok', `${ab} ${fmtMod(abMod)}${profUsed ? ` a zdatnost ${fmtMod(profUsed)}` : ' (bez zdatnosti)'} = ${fmtMod(a.toHit)}`],
        ['Zranění', a.damage],
        ...(a.note ? [['Pozn.', a.note] as [string, string]] : []),
      ],
    };
  }

  const armor = ARMORS.find((x) => names.some((n) => isArmorName(n, x.name)));
  if (armor) {
    const dex = armor.type === 'light' ? d.mods.obr : armor.type === 'medium' ? Math.min(2, d.mods.obr) : 0;
    const ac = armor.base + dex;
    const kind = { light: 'Lehká', medium: 'Střední', heavy: 'Těžká' }[armor.type as 'light' | 'medium' | 'heavy'] ?? '';
    return {
      ...base, kind: magic ? 'magie' : 'obrana', art: 'mail', type: `${kind} zbroj`,
      hex: { value: String(ac), label: 'OČ', tone: 'def' },
      left: armor.strReq ? { icon: 'str', text: `SIL ${armor.strReq}` } : { icon: 'time', text: armor.type === 'light' ? '1 min' : armor.type === 'medium' ? '5 min' : '10 min' },
      right: { icon: 'kg', text: fmtKg(kg) },
      text: [armor.stealthDis ? 'Nevýhoda na Nenápadnost.' : '', armor.type === 'heavy' ? 'OBR se k OČ nepřičítá.' : armor.type === 'medium' ? 'OBR se přičítá nejvýš +2.' : 'Přičítá se celá OBR.'].filter(Boolean).join(' '),
      calc: [['OČ', dex ? `${armor.base} + OBR ${fmtMod(dex)} = ${ac}` : `${ac}${armor.type === 'heavy' ? ' (těžká zbroj, OBR se nepřičítá)' : ''}`], ['Obléct', armor.type === 'light' ? '1 minuta' : armor.type === 'medium' ? '5 minut' : '10 minut'], ...(armor.strReq ? [['Požadavek', `SIL ${armor.strReq} – postava má ${d.abilities.sil}${d.abilities.sil >= armor.strReq ? ', splněno' : ', rychlost −3 m'}`] as [string, string]] : [])],
    };
  }

  if (names.some((n) => n === 'stit' || n.startsWith('stit '))) {
    return {
      ...base, kind: magic ? 'magie' : 'obrana', art: 'shield', type: 'Štít',
      hex: { value: '+2', label: 'OČ', tone: 'def' }, left: { icon: 'kg', text: fmtKg(kg) }, right: { icon: 'str', text: '1 ruka' },
      text: 'Přidává +2 k obrannému číslu. Zabírá jednu ruku.', calc: [['Obranné číslo', `s nošenou zbrojí a štítem ${d.ac}`]],
    };
  }

  const druh = rule?.druh ?? '';
  const art = guessArt(names.join(' '), druh);
  if (/(^|\s)(lektvar )?lecen[ií]|(^|\s)lecivy lektvar/.test(names.join(' '))) {
    return {
      ...base, kind: 'spotr', art: 'potion', type: druh || 'Lektvar',
      hex: { value: '2k4+2', label: 'léčí', tone: 'heal' }, left: { icon: 'time', text: 'akce' }, right: { icon: 'kg', text: fmtKg(kg) },
      text: 'Vypij nebo podej jinému: obnoví 2k4+2 životů.', calc: [['Průměr', '7 životů']],
    };
  }
  const consumable = art === 'arrows' || /lektvar|strelivo|^jed|elixir/.test(nm(druh)) || /(^|\s)lektvar/.test(names.join(' '));
  const first = (rule?.b ?? '').replace(/^\*[^\n]*\n\n/, '').replace(/\[\[([^\]|]+\|)?([^\]]+)\]\]/g, '$2').replace(/[*_#>]/g, '').split(/(?<=\.)\s/)[0] ?? '';
  return {
    ...base, kind: magic ? 'magie' : consumable ? 'spotr' : 'vybava', art, type: druh || (consumable ? 'Spotřební' : 'Výbava'),
    hex: { value: it.qty > 1 ? String(it.qty) : kg ? fmtKg(kg).replace(' kg', '') : '—', label: it.qty > 1 ? 'kusů' : 'kg', tone: 'plain' },
    left: { icon: 'kg', text: kg ? fmtKg(kg * it.qty) : '—' },
    right: rule?.sl ? { icon: 'light', text: 'sladění' } : undefined,
    text: it.note?.trim() || (first.length > 72 ? first.slice(0, 70).replace(/\s+\S*$/, '') + '…' : first) || 'Vlastní předmět.',
  };
}
