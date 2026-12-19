import { derive, type Character } from './calc';
import { getRule, type Rule } from '../rules';
import { spellRuleId } from './spells';
import { fmtMod, normalize } from '../text';
import type { CardKind, CardRarity, ItemCardInfo } from './itemCard';

/** Ilustrace kouzla: „s:motiv:živel“ (kreslí components/spellArt.ts). */
export type SpellArt = `s:${string}`;

const SCHOOL: Record<string, CardKind> = {
  zaklinani: 'sk-zak', odvrhovani: 'sk-odv', vesteni: 'sk-ves', privolavani: 'sk-pri', vyvolavani: 'sk-pri',
  ocarovani: 'sk-oca', iluze: 'sk-ilu', nekromancie: 'sk-nek', premena: 'sk-pre', transmutace: 'sk-pre',
};

const DMG: [RegExp, string, string][] = [
  [/ohniv/, 'fire', 'ohnivé'], [/chladn|mraziv|ledov/, 'cold', 'chladné'], [/bleskov|elektr/, 'lightning', 'bleskové'],
  [/hromov/, 'thunder', 'hromové'], [/kyselin/, 'acid', 'kyselinové'], [/jedov/, 'poison', 'jedové'],
  [/nekroti/, 'necrotic', 'nekrotické'], [/zariv/, 'radiant', 'zářivé'], [/silov/, 'force', 'silové'], [/psychick/, 'psychic', 'psychické'],
  [/bodn|secn|drtiv/, 'earth', 'fyzické'],
];

/** Živel podle názvu kouzla (první shoda). */
const ENERGY_BY_NAME: [RegExp, string][] = [
  [/ohn|plam|spal|zhav|horic|upal|pyro|meteor|dracni dech|vybuch/, 'fire'],
  [/mraz|(^|\s)led(u|ov[aey]?|ena)?\b|snih|snehov|chlad|omrzl|plisk/, 'cold'],
  [/blesk|bour/, 'lightning'], [/(^|\s)hrom(?!ad)|duniv/, 'thunder'], [/kyselin|zirav|vitriol/, 'acid'],
  [/jed|nemoc|nakaz|(^|\s)mor\b|pachnouc|zamoren|vadnut|hmyz/, 'poison'],
  [/nekro|smrt|nemrtv|vysav|upir|umirac|kletb|zhoub|predstiran|stinov|hadar|klec dus|zahub|ubliz/, 'necrotic'],
  [/zar|svat|bozsk|posvat|slunec|denni svetlo|usvit|nebes|pozehn|modlitb|vir[ay]|majak|krizack|hrdin|obrad|chram/, 'radiant'],
  [/silov|magicka strela|tajemny vyboj|tajemn[ay] (ruka|mec)|magova ruka/, 'force'],
  [/psych|dusevn|mysl|synapt|silen|telepat|myslen|zmat|pomat/, 'psychic'],
  [/rostl|trn|reva|zaplet|kura|strom|haj|bobul|porost|zvir|prirod|lesn|druid|jmel|chowanc|pes\b|or[ea]?\b/, 'nature'],
  [/(^|\s)vod|vln|tsunami|priliv/, 'water'], [/kamen|zem|prach|pisec|otres|kost|mazivo/, 'earth'],
  [/vitr|vetr|poryv|smrst|(^|\s)let\b|levit|pirk|vzduch|zefyr|mlh|mlz|oblak|plynn/, 'air'],
  [/(^|\s)stin|(^|\s)tma|temn|mrakot|cerna|oslep/, 'shadow'],
];

/** Motiv podle názvu kouzla (pořadí: konkrétní napřed). */
const MOTIF_BY_NAME: [RegExp, string][] = [
  [/vyvolani plamene|vytvoreni ohne|ovladani plamenu/, 'flame'], [/mazivo/, 'drop'], [/zpusobeni zraneni/, 'claw'], [/oslep/, 'eye'],
  [/lecka|silova klec|zvireci pouto/, 'shackle'], [/stit proti|odvraceni cepeli/, 'ward'], [/umirac/, 'bell'], [/plast|zbroj/, 'armor'], [/zvireci (pouto|smysly|posel)/, 'beast'], [/nalezeni (vetsiho )?ore|prizracny or/, 'steed'],
  [/mesicni/, 'moon'], [/slunec|denni svetlo|usvit/, 'sun'], [/meteor/, 'meteor'],
  [/retezovy blesk/, 'chain'], [/pruchod zdi|dvere|(^|\s)brana|teleport|mzik|presun|eteric|slovo navratu|astraln|okamzite privol|tajemna brana/, 'portal'],
  [/krok|skok|rychly ustup|bez stopy|volnost pohybu|chuze po vode|pavouci splh/, 'step'],
  [/sfericke spout|sferi?c?k?e? spout/, 'shackle'], [/sfera nezran|odolna koule|polosfer/, 'ward'],
  [/bariera cepel|vybuch mecu|ocelovy vetrny|oblak dyk/, 'sword_rain'],
  [/ledova stena/, 'ice_wall'], [/trn/, 'thorns'], [/vodni stena|vodni koule/, 'wave'], [/vetrna stena|ochranny vitr/, 'wind'],
  [/stena|bariera/, 'wall'],
  [/koule|planouci|bourkova/, 'orb'],
  [/kuzel|horici ruce|sprsk|sprej|dech|spalovac/, 'cone'],
  [/(^|\s)sip|toulec|salv|palb|obrana sipu/, 'arrow'],
  [/paprsek|lakadlo/, 'ray'],
  [/strela|vyboj|carodejnicky blesk|chaosu|katapult|kamen\b|magicky kamen|strep/, 'bolt'],
  [/bour|privolani blesku|krupobiti|pocasi|plisk/, 'storm'],
  [/oblak|mlh|mlz|plynna/, 'cloud'],
  [/blesk/, 'lightning'], [/ledovy nuz|omrzl/, 'icicle'], [/mraz|(^|\s)led(u|ov[aey]?)?\b|snih|snehov/, 'snow'],
  [/tsunami|priliv|vln/, 'wave'], [/(^|\s)vod/, 'water'],
  [/uder/, 'smite'],
  [/cepel|(^|\s)mec|zbran|(^|\s)hul|kyj|(^|\s)bic(?! mysli)/, 'blade'],
  [/upiri dotek|chapad|paze|hlad/, 'claw'],
  [/ruka|ruce|dotek|stisk|sevren/, 'hand'],
  [/oziveni predmet|oziveni (?!mrtv)/, 'summon'],
  [/oziv|vzkries|zmrtvych|navraceni|prevteleni|usetreni|pokojny|regener|umirajic/, 'phoenix'],
  [/leciv[eay]? slov/, 'healword'],
  [/(^|\s)lec|uzdrav|vitalit|zivot/, 'heart'],
  [/smrt|ublizeni|uvadnut|vadnut|vysavan|nemrtv|umirac|tanec smrti|predstiran|klec dus|negativni/, 'skull'],
  [/zbroj|kura|kamenna kuze|plast|stit viry|koruna hvezd/, 'armor'],
  [/glyf|symbol|(^|\s)runa/, 'rune'],
  [/antimag|rozptyl|protikouz|sejmuti|odvraceni|zahnani|vypuz/, 'dispel'],
  [/stit|ochran|odolan|pouto|straz|utociste|zakaz|pevnost|nezranit|pojistka|kruh moci|aura cistoty|absorb|pohlceni/, 'ward'],
  [/identif|vedeni legend|porozum|jazyk|pismo|nebeske pismo/, 'book'],
  [/odhal|videni|(^|\s)oko|jasnozriv|vestb|vesten|sledovan|spatren|nalezeni|pravd|predvidav|rozmluva|spojeni s|smysly|tajemne oko|zjeven/, 'eye'],
  [/myslen|telepat|mysl|dusevn|sugesc|nutkan|ovladnut|uchvacen|zmat|pomat|souboj|ukol|hypnot|rozkaz|vynucen|synapt|vezeni|silen|vsude nepratele|psychick/, 'mind'],
  [/okouzl|pratel|uklidnen|sympat|antipat/, 'charm'],
  [/strach|des|zly pohled|pokaran|zahrozen/, 'fear'],
  [/usp|spanek|drimot|(^|\s)sen\b|sen o/, 'sleep'],
  [/neviditel|ukryt|neodhalit/, 'invisible'],
  [/zrcadl|rozmazan|simulakr|klon|promitnut/, 'mirror'],
  [/iluz|prevlek|zdani|obraz|fata morg|prizracn[ay] (sil|zabij)|klam|mask|oklaman|halucin|naprogram|mimosvet|tichy obraz|vetsi obraz/, 'mask'],
  [/zpomal|zrychl|zastaveni casu|cas\b/, 'time'],
  [/(^|\s)or[ea]?\b|prizracny or/, 'steed'],
  [/zvir|chowanc|pes\b|zvirec/, 'beast'],
  [/hmyz|zamoreni/, 'insect'], [/pavuc/, 'web'],
  [/privol|vyvol|sluh|sluzeb|homunk|spojenec|volani|strazce/, 'summon'],
  [/rostl|reva|zaplet|strom|haj|bobul|porost|jmel|probuzeni|druid/, 'plant'],
  [/zemetres|otres|vybuchujici zem|kosti zem|pohyb zeme/, 'quake'], [/zem|kamen|pisec|prach(?!ovy cert)/, 'rock'],
  [/smrst|prachovy cert|vir\b/, 'tornado'], [/vitr|vetr|poryv|zefyr/, 'wind'],
  [/(^|\s)let\b|levit|chuze vetrem/, 'wings'], [/pirk/, 'feather'],
  [/tancici svetl|vili ohen|svetla/, 'motes'], [/svetl|zar|vecny plamen/, 'light'],
  [/(^|\s)tma|(^|\s)stin|mrakot/, 'dark'],
  [/znehyb|spout|uvezn|klec|leck|prikov|bludist|zaplet/, 'shackle'],
  [/tajemny zamek/, 'lock'], [/otevreni|zamek/, 'key'],
  [/usta/, 'mouth'], [/zprav|poselstv|slov|vysmech|sepot|mluven|vymluvnost|posel/, 'speech'],
  [/poplach|zvon/, 'bell'],
  [/kletb|zhoub|(^|\s)hex/, 'curse'],
  [/pozehn|modlitb|bozsk|svat|posvat|vir[ay]|majak|nebes|obrad|posvecen|krizack|aura/, 'holy'],
  [/jed|nemoc|nakaz|(^|\s)mor\b|zamoren|pachnouc/, 'sickness'],
  [/jidl|hostin|ocisten|napoj/, 'feast'],
  [/zvetseni|zmenseni/, 'grow'], [/promen|zmena (podoby|tvaru)|zvireci podoby|tvar/, 'shape'],
  [/chys|sidlo|truhla|svatyne|chram/, 'house'],
  [/znameni|navadeny|jisty zasah/, 'target'],
  [/posilen|hrdinstv|pomoc|prizen|vedeni|divokost/, 'fist'],
  [/tanec|smich|kejklir|taumaturg/, 'dance'],
  [/disk/, 'disk'], [/provaz/, 'rope'], [/gravit/, 'gravity'],
  [/ohn|plam|spal|zhav|horic|upal|pyro|ohniv/, 'flame'], [/(^|\s)hrom(?!ad)|duniv/, 'thunder'], [/kyselin|zirav|vitriol/, 'drop'],
];

const MOTIF_BY_SCHOOL: Record<string, string> = {
  'sk-odv': 'ward', 'sk-ves': 'eye', 'sk-oca': 'mind', 'sk-ilu': 'mask', 'sk-nek': 'skull', 'sk-pri': 'summon', 'sk-pre': 'shape', 'sk-zak': 'burst',
};
const ENERGY_BY_SCHOOL: Record<string, string> = {
  'sk-odv': 'cold', 'sk-ves': 'water', 'sk-oca': 'psychic', 'sk-ilu': 'arcane', 'sk-nek': 'necrotic', 'sk-pri': 'lightning', 'sk-pre': 'nature', 'sk-zak': 'fire',
};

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

  const kind: CardKind = SCHOOL[normalize(school).split(' ')[0]] ?? 'magie';
  const nm = normalize(s.name);
  const energy = ENERGY_BY_NAME.find(([re]) => re.test(nm))?.[1] ?? (heal ? 'nature' : dmg ? dmg[1] : ENERGY_BY_SCHOOL[kind] ?? 'arcane');
  const fallback = heal ? 'heart' : dmg ? (attack ? 'bolt' : /dotyk/.test(dosah) ? 'hand' : /polomer|kouli|krychl|valec|oblast/.test(nb) ? 'burst' : 'bolt') : MOTIF_BY_SCHOOL[kind] ?? 'arcane';
  const motif = MOTIF_BY_NAME.find(([re]) => re.test(nm))?.[1] ?? fallback;
  const art: SpellArt = `s:${motif}:${energy}`;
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
