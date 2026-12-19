import { ARMORS, CLASS_BY_ID, WEAPONS, type Weapon } from './data';
import { activeFightingStyle, derive, isWeaponProficient, weaponAttack, type Character } from './calc';
import { isArmorName, itemWeight, type InventoryItem } from './play';
import { RULE_BY_ID, type Rule } from '../rules';
import { itemByName } from '../items';
import { normalize } from '../text';
import { fmtMod } from '../text';

/** Kartička předmětu: barva podle druhu, drahokam podle vzácnosti, hodnoty spočítané pro postavu. */
export type CardKind = 'zbran' | 'obrana' | 'spotr' | 'vybava' | 'magie';
export type CardRarity = 'bezny' | 'neobvykly' | 'vzacny' | 'velmi' | 'leg';
export type CardIcon = 'dmg' | 'range' | 'kg' | 'str' | 'time' | 'light' | 'heal';
export type CardArt = 'staff' | 'sword' | 'axe' | 'dagger' | 'mace' | 'spear' | 'bow' | 'crossbow' | 'shield' | 'mail' | 'potion' | 'arrows' | 'rope' | 'torch' | 'ring' | 'scroll' | 'pack' | 'tool' | 'book' | 'coin' | 'gem' | 'bag';

export interface ItemCardInfo {
  kind: CardKind;
  rarity: CardRarity;
  art: CardArt;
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
  const n = nm(w.name);
  if (/kuse/.test(n)) return 'crossbow';
  if (/luk/.test(n)) return 'bow';
  if (/sekera|halapartna|sekerka/.test(n)) return 'axe';
  if (/dyka|srp/.test(n)) return 'dagger';
  if (/kopi|ostep|pika|trojzubec|kopi/.test(n)) return 'spear';
  if (/^hul$/.test(n)) return 'staff';
  if (/kladivo|palcat|kyj|cep|ranni|palice|bic/.test(n)) return 'mace';
  return 'sword';
}

function guessArt(n: string, druh: string): CardArt {
  const s = `${n} ${nm(druh)}`;
  if (/nuz|nozik/.test(s)) return 'dagger';
  if (/lektvar|elixir|olej|(^|\s)jed|protijed|lahev|lahvicka|flakon/.test(s)) return 'potion';
  if (/sip|strel|naboj|sipk/.test(s)) return 'arrows';
  if (/lano|provaz/.test(s)) return 'rope';
  if (/pochod|lucern|svicka|lampa/.test(s)) return 'torch';
  if (/prsten|amulet|nahrdel/.test(s)) return 'ring';
  if (/svitek|mapa|dopis/.test(s)) return 'scroll';
  if (/kniha|denik|grimoar|modlitebn/.test(s)) return 'book';
  if (/balicek|batoh|torna|vak|mesec|brasn/.test(s)) return 'pack';
  if (/naradi|souprava|nacini|nastroj|pomuck/.test(s)) return 'tool';
  if (/drahokam|perla|krystal|ohnisk/.test(s)) return 'gem';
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
