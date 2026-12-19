import { derive, type Character } from './calc';
import { getRule, type Rule } from '../rules';
import { spellRuleId } from './spells';
import { fmtMod, normalize } from '../text';
import type { CardKind, CardRarity, ItemCardInfo } from './itemCard';

/** Ilustrace kouzla podle druhu energie nebo účinku. */
export type SpellArt =
  | 's-fire' | 's-cold' | 's-lightning' | 's-thunder' | 's-acid' | 's-poison' | 's-necrotic' | 's-radiant'
  | 's-force' | 's-psychic' | 's-heal' | 's-ward' | 's-light' | 's-sleep' | 's-charm' | 's-eye'
  | 's-hand' | 's-portal' | 's-summon' | 's-mask' | 's-voice' | 's-plant' | 's-shape' | 's-spark';

const SCHOOL: Record<string, CardKind> = {
  zaklinani: 'sk-zak', odvrhovani: 'sk-odv', vesteni: 'sk-ves', privolavani: 'sk-pri', vyvolavani: 'sk-pri',
  ocarovani: 'sk-oca', iluze: 'sk-ilu', nekromancie: 'sk-nek', premena: 'sk-pre', transmutace: 'sk-pre',
};

const DMG: [RegExp, SpellArt, string][] = [
  [/ohniv/, 's-fire', 'ohnivé'], [/chladn|mraziv|ledov/, 's-cold', 'chladné'], [/bleskov|elektr/, 's-lightning', 'bleskové'],
  [/hromov/, 's-thunder', 'hromové'], [/kyselin/, 's-acid', 'kyselinové'], [/jedov/, 's-poison', 'jedové'],
  [/nekroti/, 's-necrotic', 'nekrotické'], [/zariv/, 's-radiant', 'zářivé'], [/silov/, 's-force', 'silové'], [/psychick/, 's-psychic', 'psychické'],
];

const ART_RULES: [RegExp, SpellArt][] = [
  [/lec|ziska zpet|obnov.*zivot|zivoty navic|prodlouzen/, 's-heal'],
  [/svetl|zar\b|plapol|tanciciho/, 's-light'],
  [/usp|spanek|spi\b/, 's-sleep'],
  [/neviditel|iluz|prelud|zdani|maska|preoblec|klam/, 's-mask'],
  [/teleport|mlzny krok|presun|dimenz|bran/, 's-portal'],
  [/privola|vyvola|duch|sluzebn|familiar|ozivl/, 's-summon'],
  [/okouzl|podman|zmat|stras|hrdinstv|pozehn|svest/, 's-charm'],
  [/odhal|zjist|vestb|vidis|nasledovni|pruzkum|detekc|vycit/, 's-eye'],
  [/ruka|chapadl/, 's-hand'],
  [/mluv|rec|jazyk|zprav|posel|hlas|slov/, 's-voice'],
  [/rostlin|tran|sliz|vin|stromu|trnit/, 's-plant'],
  [/promen|zvets|zmens|tvar|kuz|zvir/, 's-shape'],
  [/oc\b|obranne cislo|ochran|stit|zbroj|odol|zahrad/, 's-ward'],
];

export interface SpellCardInfo extends ItemCardInfo {
  level: number;
  concentration: boolean;
  ritual: boolean;
  school: string;
}

const strip = (s: string) => s.replace(/\[\[([^\]|]+\|)?([^\]]+)\]\]/g, '$2').replace(/[*_#>]/g, '').replace(/\s+/g, ' ').trim();
const field = (b: string, k: string) => strip(new RegExp(`\\*\\*${k}:\\*\\*\\s*([^\\n]*?)(?=\\s\\*\\*[A-ZČŘŠŽÚ][^*]*:\\*\\*|\\n|$)`).exec(b)?.[1] ?? '').replace(/\.$/, '');

function shortTime(t: string): string {
  const n = normalize(t);
  if (/bonus/.test(n)) return 'bonus';
  if (/reakc/.test(n)) return 'reakce';
  if (/^1 akce/.test(n)) return 'akce';
  return t.replace(/minut[ay]?/, 'min').replace(/hodin[ay]?/, 'h').replace(/\s*\(.*$/, '');
}
function shortRange(r: string): string {
  if (!r) return '—';
  const m = /^sebe\s*\((.+)\)/.exec(r);
  if (m) return m[1].replace(/^poloměr\s*/, '⌀ ').replace(/^(\d)/, '$1');
  return r.replace(/^na sebe$/, 'sebe');
}

/** Kostky zranění/léčení z popisu; u triků násobí počet kostek podle úrovně postavy (5., 11., 17.). */
function dice(text: string, cantrip: boolean, level: number): string | undefined {
  const m = /(\d+)k(\d+)(\s*\+\s*(\d+|tv[aá] oprava[^.,;]*))?/.exec(text);
  if (!m) return undefined;
  let n = Number(m[1]);
  if (cantrip && /5\. úr|roste|úrovn/.test(text)) n *= level >= 17 ? 4 : level >= 11 ? 3 : level >= 5 ? 2 : 1;
  const plus = m[4] ? (/^\d+$/.test(m[4]) ? `+${m[4]}` : '+mod') : '';
  return `${n}k${m[2]}${plus}`;
}

export function spellCard(c: Character, s: { name: string; level: number }): SpellCardInfo {
  const d = derive(c);
  const rule: Rule | undefined = getRule(spellRuleId(s.name));
  const b = rule?.b ?? '';
  const head = /^\*([^*\n]+)\*/.exec(b)?.[1] ?? '';
  const school = (/(?:Trik|stupeň),?\s*([^.(]+)/.exec(head)?.[1] ?? '').trim();
  const ritual = /rituál/.test(head);
  const doba = field(b, 'Doba');
  const dosah = field(b, 'Dosah');
  const trvani = field(b, 'Trvání');
  const komp = field(b, 'Komponenty');
  const conc = /soustředění/.test(trvani);
  const body = strip(b.replace(/^\*[^\n]*\n\n/, '').replace(/\n\n\*\*Mají:\*\*[\s\S]*$/, ''));
  const nb = normalize(body);
  const cantrip = s.level === 0;

  const adjs = [...nb.matchAll(/(\S+)\s+zraneni/g)].map((m) => m[1]);
  const dmg = adjs.map((a) => DMG.find(([re]) => re.test(a))).find(Boolean) ?? (/zraneni/.test(nb) ? DMG.find(([re]) => re.test(nb)) : undefined);
  const heal = /ziska zpet|obnovi|leci/.test(nb) && /zivot/.test(nb);
  const saveM = /záchran[aěuy]?[^.]{0,20}?\bna (SIL|OBR|ODL|INT|MDR|CHA)/.exec(body) ?? /(SIL|OBR|ODL|INT|MDR|CHA)[^.]{0,6}záchran/.exec(body);
  const attack = /útok kouzlem|útok kouzla|kouzelný útok|útoku kouzlem/.test(body);
  const dc = d.spell?.dc;
  const atk = d.spell?.attack;
  const dmgDice = dmg || heal ? dice(body, cantrip, d.level) : undefined;

  const nn = normalize(`${s.name} ${body}`);
  const art: SpellArt = dmg && !heal ? dmg[1] : (heal ? 's-heal' : ART_RULES.find(([re]) => re.test(nn))?.[1]) ?? 's-spark';
  const kind: CardKind = SCHOOL[normalize(school).split(' ')[0]] ?? 'magie';
  const rarity: CardRarity = s.level === 0 ? 'bezny' : s.level <= 2 ? 'neobvykly' : s.level <= 4 ? 'vzacny' : s.level <= 6 ? 'velmi' : 'leg';

  let hex: ItemCardInfo['hex'];
  if (dmgDice && heal && !dmg) hex = { value: dmgDice, label: 'léčí', tone: 'heal' };
  else if (dmgDice && dmg) hex = { value: dmgDice, label: dmg[2], tone: 'atk' };
  else if (saveM && dc) hex = { value: String(dc), label: `SO ${saveM[1]}`, tone: 'def' };
  else if (attack && atk !== undefined) hex = { value: fmtMod(atk), label: 'útok', tone: 'atk' };
  else hex = { value: cantrip ? '∞' : `${s.level}.`, label: cantrip ? 'trik' : 'stupeň', tone: 'plain' };

  const first = body.split(/(?<=[.!])\s/)[0] ?? '';
  const calc: [string, string][] = [];
  if (doba) calc.push(['Sesílání', doba]);
  if (dosah) calc.push(['Dosah', dosah]);
  if (komp) calc.push(['Komponenty', komp]);
  if (trvani) calc.push(['Trvání', trvani]);
  if (attack && atk !== undefined) calc.push(['Útok kouzlem', `${fmtMod(atk)} (zdatnost + ${d.spell ? d.spell.ability.toUpperCase() : ''})`]);
  if (saveM && dc) calc.push(['Záchrana', `${saveM[1]} proti SO ${dc}`]);
  if (dmgDice) calc.push([heal && !dmg ? 'Léčení' : 'Zranění', `${dmgDice}${dmg ? ` ${dmg[2]}` : ''}${cantrip && /5\. úr|roste/.test(body) ? ` (na ${d.level}. úrovni)` : ''}`]);

  return {
    kind, rarity, art: art as unknown as ItemCardInfo['art'], rule,
    name: s.name.charAt(0).toLocaleUpperCase('cs') + s.name.slice(1),
    type: [cantrip ? 'Trik' : `${s.level}. stupeň`, school].filter(Boolean).join(' · '),
    cost: cantrip ? 'T' : String(s.level), coin: cantrip ? 'trik' : 'st.',
    hex,
    left: doba ? { icon: 'time', text: shortTime(doba) } : undefined,
    right: dosah ? { icon: 'range', text: shortRange(dosah) } : undefined,
    text: rule ? (first.length > 80 ? first.slice(0, 78).replace(/\s+\S*$/, '') + '…' : first) : 'Popis kouzla v kodexu není.',
    calc, level: s.level, concentration: conc, ritual, school,
  };
}
