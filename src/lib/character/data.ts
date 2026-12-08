import { EXTENDED, RULE_BY_ID } from '../rules';

/**
 * Herní data pro tvorbu postavy (SRD 5.1, volný český převod).
 */

export type Ability = 'sil' | 'obr' | 'odl' | 'int' | 'mdr' | 'cha';
export const ABILITIES: Ability[] = ['sil', 'obr', 'odl', 'int', 'mdr', 'cha'];

export const ABILITY_INFO: Record<Ability, { short: string; name: string; upper: string }> = {
  sil: { short: 'SIL', name: 'Síla', upper: 'SÍLA' },
  obr: { short: 'OBR', name: 'Obratnost', upper: 'OBRATNOST' },
  odl: { short: 'ODL', name: 'Odolnost', upper: 'ODOLNOST' },
  int: { short: 'INT', name: 'Inteligence', upper: 'INTELIGENCE' },
  mdr: { short: 'MDR', name: 'Moudrost', upper: 'MOUDROST' },
  cha: { short: 'CHA', name: 'Charisma', upper: 'CHARISMA' },
};

export type Abilities = Record<Ability, number>;

/* ------------------------------------------------------------------ */
/* Dovednosti                                                          */
/* ------------------------------------------------------------------ */

export type SkillId =
  | 'akrobacie' | 'arkana' | 'atletika' | 'historie' | 'klamani' | 'lekarstvi'
  | 'nabozenstvi' | 'nenapadnost' | 'ovladani-zvirat' | 'patrani' | 'presvedcovani'
  | 'priroda' | 'preziti' | 'sikovnost-rukou' | 'vhled' | 'vnimani' | 'vystupovani' | 'zastrasovani';

export const SKILLS: { id: SkillId; name: string; ability: Ability }[] = [
  { id: 'akrobacie', name: 'Akrobacie', ability: 'obr' },
  { id: 'arkana', name: 'Arkána', ability: 'int' },
  { id: 'atletika', name: 'Atletika', ability: 'sil' },
  { id: 'historie', name: 'Historie', ability: 'int' },
  { id: 'klamani', name: 'Klamání', ability: 'cha' },
  { id: 'lekarstvi', name: 'Lékařství', ability: 'mdr' },
  { id: 'nabozenstvi', name: 'Náboženství', ability: 'int' },
  { id: 'nenapadnost', name: 'Nenápadnost', ability: 'obr' },
  { id: 'ovladani-zvirat', name: 'Ovládání zvířat', ability: 'mdr' },
  { id: 'patrani', name: 'Pátrání', ability: 'int' },
  { id: 'presvedcovani', name: 'Přesvědčování', ability: 'cha' },
  { id: 'priroda', name: 'Příroda', ability: 'int' },
  { id: 'preziti', name: 'Přežití', ability: 'mdr' },
  { id: 'sikovnost-rukou', name: 'Šikovnost rukou', ability: 'obr' },
  { id: 'vhled', name: 'Vhled', ability: 'mdr' },
  { id: 'vnimani', name: 'Vnímání', ability: 'mdr' },
  { id: 'vystupovani', name: 'Vystupování', ability: 'cha' },
  { id: 'zastrasovani', name: 'Zastrašování', ability: 'cha' },
];
export const SKILL_BY_ID = Object.fromEntries(SKILLS.map((s) => [s.id, s])) as Record<SkillId, (typeof SKILLS)[number]>;
export const ALL_SKILL_IDS = SKILLS.map((s) => s.id);

/* ------------------------------------------------------------------ */
/* Rasy                                                                */
/* ------------------------------------------------------------------ */

export type RaceId =
  | 'clovek'
  | 'elf' | 'elf-lesni' | 'elf-drow'
  | 'trpaslik' | 'trpaslik-horsky' | 'trpaslik-duergar'
  | 'pulcik' | 'pulcik-statny' | 'pulcik-duchomudr'
  | 'gnom' | 'gnom-lesni' | 'gnom-svirfneblin'
  | 'pulelf' | 'pulork' | 'tiefling' | 'drakorozeny';

const PH = 'Příručka hráče';
const MP = 'Průvodce Mečovým pobřežím';
const ELF_WEAPONS = ['dlouhy-mec', 'kratky-mec', 'kratky-luk', 'dlouhy-luk'];
const ELF_TRAITS = ['Bystré smysly', 'Elfí původ: výhoda proti okouzlení, magie tě neuspí', 'Trans (4 h meditace)'];
const DWARF_WEAPONS = ['valecna-sekera', 'rucni-sekera', 'lehke-kladivo', 'valecne-kladivo'];
const DWARF_TOOLS = 'jedno řemeslné náčiní dle volby: kovářské, pivovarnické nebo kamenické';
const DWARF_TRAITS = ['Trpasličí odolnost: výhoda proti jedu, odolnost vůči jedu', 'Znalost kamene'];
const HALFLING_TRAITS = ['Šťastlivec: přehoď 1 na k20', 'Statečnost: výhoda proti vyděšení', 'Hbitost'];
const GNOME_TRAITS = ['Gnómí lstivost: výhoda na záchrany INT/MDR/CHA proti magii'];
const SUN = 'Citlivost na sluneční světlo: nevýhoda na útoky a Vnímání zrakem na přímém slunci';

export interface Race {
  id: RaceId;
  name: string;
  /** základní rasa a poddruh */
  base: string;
  subrace?: string;
  ruleId: string;
  /** odkud poddruh je, pokud není ze SRD 5.1 */
  source?: string;
  /** zdatnost ve zbrojích (horský trpaslík) */
  armor?: ArmorType[];
  /** sesílací vlastnost rasových kouzel a triků */
  castAbility?: Ability;
  /** zdatnost v nástrojích */
  tools?: string;
  bonuses: Partial<Abilities>;
  /** rychlost v metrech */
  speed: number;
  size: string;
  skills: SkillId[];
  languages: string[];
  weapons: string[];
  traits: string[];
  /** +1 maximum životů za úroveň */
  hpPerLevel?: number;
  /** rychlost nesnižuje těžká zbroj */
  ignoresHeavyArmorSpeed?: boolean;
  darkvision?: boolean;
  /** půlelf: +1 ke dvěma vlastnostem a 2 dovednosti dle volby */
  choice?: { abilities: number; skills: number };
}

export const RACES: Race[] = [
  {
    id: 'clovek', name: 'Člověk', base: 'Člověk', ruleId: 'rasa-clovek',
    bonuses: { sil: 1, obr: 1, odl: 1, int: 1, mdr: 1, cha: 1 }, speed: 9, size: 'střední',
    skills: [], languages: ['obecná řeč', 'jeden další jazyk'], weapons: [], traits: [],
  },
  {
    id: 'elf', name: 'Elf (vznešený)', base: 'Elf', subrace: 'vznešený', ruleId: 'rasa-elf', bonuses: { obr: 2, int: 1 }, speed: 9, size: 'střední',
    skills: ['vnimani'], languages: ['obecná řeč', 'elfština', 'jeden další jazyk'],
    weapons: ELF_WEAPONS, darkvision: true, castAbility: 'int',
    traits: ['Vidění ve tmě (18 m)', ...ELF_TRAITS, 'Trik ze seznamu kouzelníka (INT)'],
  },
  {
    id: 'elf-lesni', name: 'Elf (lesní)', base: 'Elf', subrace: 'lesní', source: PH, ruleId: 'rasa-elf-lesni', bonuses: { obr: 2, mdr: 1 }, speed: 10.5, size: 'střední',
    skills: ['vnimani'], languages: ['obecná řeč', 'elfština'],
    weapons: ELF_WEAPONS, darkvision: true,
    traits: ['Vidění ve tmě (18 m)', ...ELF_TRAITS, 'Maska divočiny: skrýt se jde i za listím, deštěm, sněhem či mlhou'],
  },
  {
    id: 'elf-drow', name: 'Elf (temný – drow)', base: 'Elf', subrace: 'temný (drow)', source: PH, ruleId: 'rasa-elf-drow', bonuses: { obr: 2, cha: 1 }, speed: 9, size: 'střední',
    skills: ['vnimani'], languages: ['obecná řeč', 'elfština'],
    weapons: ['kratky-mec', 'rapir', 'rucni-kuse'], darkvision: true, castAbility: 'cha',
    traits: ['Vidění ve tmě (36 m)', ...ELF_TRAITS, SUN, 'Drowí magie: Tančící světla (od 3. úr. Vílí oheň, od 5. Tma), CHA'],
  },
  {
    id: 'trpaslik', name: 'Trpaslík (kopcový)', base: 'Trpaslík', subrace: 'kopcový', ruleId: 'rasa-trpaslik', bonuses: { odl: 2, mdr: 1 }, speed: 7.5, size: 'střední',
    skills: [], languages: ['obecná řeč', 'trpasličtina'], weapons: DWARF_WEAPONS,
    hpPerLevel: 1, ignoresHeavyArmorSpeed: true, darkvision: true, tools: DWARF_TOOLS,
    traits: ['Vidění ve tmě (18 m)', ...DWARF_TRAITS, 'Trpasličí houževnatost: +1 život za úroveň'],
  },
  {
    id: 'trpaslik-horsky', name: 'Trpaslík (horský)', base: 'Trpaslík', subrace: 'horský', source: PH, ruleId: 'rasa-trpaslik-horsky', bonuses: { odl: 2, sil: 2 }, speed: 7.5, size: 'střední',
    skills: [], languages: ['obecná řeč', 'trpasličtina'], weapons: DWARF_WEAPONS, armor: ['light', 'medium'],
    ignoresHeavyArmorSpeed: true, darkvision: true, tools: DWARF_TOOLS,
    traits: ['Vidění ve tmě (18 m)', ...DWARF_TRAITS, 'Trpasličí výcvik se zbrojí: lehké a střední zbroje'],
  },
  {
    id: 'trpaslik-duergar', name: 'Trpaslík (šedý – duergar)', base: 'Trpaslík', subrace: 'šedý (duergar)', source: MP, ruleId: 'rasa-trpaslik-duergar', bonuses: { odl: 2, sil: 1 }, speed: 7.5, size: 'střední',
    skills: [], languages: ['obecná řeč', 'trpasličtina', 'temnoobecná řeč'], weapons: DWARF_WEAPONS,
    ignoresHeavyArmorSpeed: true, darkvision: true, tools: DWARF_TOOLS, castAbility: 'int',
    traits: ['Vidění ve tmě (36 m)', ...DWARF_TRAITS, 'Duergarská nezlomnost: výhoda proti iluzím, okouzlení a ochromení', 'Duergarská magie: od 3. úr. Zvětšení, od 5. Neviditelnost (INT)', SUN],
  },
  {
    id: 'pulcik', name: 'Půlčík (lehkonohý)', base: 'Půlčík', subrace: 'lehkonohý', ruleId: 'rasa-pulcik', bonuses: { obr: 2, cha: 1 }, speed: 7.5, size: 'malá',
    skills: [], languages: ['obecná řeč', 'půlčičtina'], weapons: [],
    traits: [...HALFLING_TRAITS, 'Přirozeně nenápadný'],
  },
  {
    id: 'pulcik-statny', name: 'Půlčík (statný)', base: 'Půlčík', subrace: 'statný', source: PH, ruleId: 'rasa-pulcik-statny', bonuses: { obr: 2, odl: 1 }, speed: 7.5, size: 'malá',
    skills: [], languages: ['obecná řeč', 'půlčičtina'], weapons: [],
    traits: [...HALFLING_TRAITS, 'Nezlomnost statných: výhoda proti jedu, odolnost vůči jedu'],
  },
  {
    id: 'pulcik-duchomudr', name: 'Půlčík (duchomudrý)', base: 'Půlčík', subrace: 'duchomudrý', source: MP, ruleId: 'rasa-pulcik-duchomudr', bonuses: { obr: 2, mdr: 1 }, speed: 7.5, size: 'malá',
    skills: [], languages: ['obecná řeč', 'půlčičtina'], weapons: [],
    traits: [...HALFLING_TRAITS, 'Tichá řeč: telepatie k jednomu tvorovi do 9 m'],
  },
  {
    id: 'gnom', name: 'Gnóm (skalní)', base: 'Gnóm', subrace: 'skalní', ruleId: 'rasa-gnom', bonuses: { int: 2, odl: 1 }, speed: 7.5, size: 'malá',
    skills: [], languages: ['obecná řeč', 'gnómština'], weapons: [], darkvision: true,
    tools: 'dráteníkovo náčiní',
    traits: ['Vidění ve tmě (18 m)', ...GNOME_TRAITS, 'Znalost artefaktů', 'Dráteník'],
  },
  {
    id: 'gnom-lesni', name: 'Gnóm (lesní)', base: 'Gnóm', subrace: 'lesní', source: PH, ruleId: 'rasa-gnom-lesni', bonuses: { int: 2, obr: 1 }, speed: 7.5, size: 'malá',
    skills: [], languages: ['obecná řeč', 'gnómština'], weapons: [], darkvision: true, castAbility: 'int',
    traits: ['Vidění ve tmě (18 m)', ...GNOME_TRAITS, 'Přirozený iluzionista: trik Drobná iluze (INT)', 'Mluva s malými zvířaty'],
  },
  {
    id: 'gnom-svirfneblin', name: 'Gnóm (hlubinný – svirfneblin)', base: 'Gnóm', subrace: 'hlubinný (svirfneblin)', source: MP, ruleId: 'rasa-gnom-svirfneblin', bonuses: { int: 2, obr: 1 }, speed: 7.5, size: 'malá',
    skills: [], languages: ['obecná řeč', 'gnómština', 'temnoobecná řeč'], weapons: [], darkvision: true,
    traits: ['Vidění ve tmě (36 m)', ...GNOME_TRAITS, 'Kamenné maskování: výhoda na Nenápadnost ve skalách'],
  },
  {
    id: 'pulelf', name: 'Půlelf', base: 'Půlelf', ruleId: 'rasa-pulelf', bonuses: { cha: 2 }, speed: 9, size: 'střední',
    skills: [], languages: ['obecná řeč', 'elfština', 'jeden další jazyk'], weapons: [], darkvision: true,
    choice: { abilities: 2, skills: 2 },
    traits: ['Vidění ve tmě (18 m)', 'Elfí původ: výhoda proti okouzlení, magie tě neuspí', 'Všestrannost: 2 dovednosti dle volby'],
  },
  {
    id: 'pulork', name: 'Půlork', base: 'Půlork', ruleId: 'rasa-pulork', bonuses: { sil: 2, odl: 1 }, speed: 9, size: 'střední',
    skills: ['zastrasovani'], languages: ['obecná řeč', 'orkština'], weapons: [], darkvision: true,
    traits: ['Vidění ve tmě (18 m)', 'Hrozivý', 'Neúprosná výdrž: 1× za dlouhý odpočinek zůstaneš na 1 životě', 'Divoké útoky: kritický zásah +1 kostka'],
  },
  {
    id: 'tiefling', name: 'Tiefling', base: 'Tiefling', ruleId: 'rasa-tiefling', bonuses: { cha: 2, int: 1 }, speed: 9, size: 'střední',
    skills: [], languages: ['obecná řeč', 'pekelština'], weapons: [], darkvision: true,
    traits: ['Vidění ve tmě (18 m)', 'Pekelná odolnost: odolnost vůči ohni', 'Pekelné dědictví: Taumaturgie (od 3. úr. Pekelné pokárání, od 5. Tma)'],
  },
  {
    id: 'drakorozeny', name: 'Drakorozený', base: 'Drakorozený', ruleId: 'rasa-drakorozeny', bonuses: { sil: 2, cha: 1 }, speed: 9, size: 'střední',
    skills: [], languages: ['obecná řeč', 'dračí řeč'], weapons: [],
    traits: ['Dračí předek', 'Dechová zbraň', 'Odolnost vůči typu zranění předka'],
  },
];
export const RACE_BY_ID = Object.fromEntries(RACES.map((r) => [r.id, r])) as Record<RaceId, Race>;

export interface DragonAncestry {
  id: string;
  name: string;
  damage: string;
  area: string;
  save: Ability;
}
export const DRAGON_ANCESTRIES: DragonAncestry[] = [
  { id: 'cerny', name: 'Černý', damage: 'kyselina', area: 'čára 1,5 × 9 m', save: 'obr' },
  { id: 'modry', name: 'Modrý', damage: 'elektřina', area: 'čára 1,5 × 9 m', save: 'obr' },
  { id: 'mosazny', name: 'Mosazný', damage: 'oheň', area: 'čára 1,5 × 9 m', save: 'obr' },
  { id: 'bronzovy', name: 'Bronzový', damage: 'elektřina', area: 'čára 1,5 × 9 m', save: 'obr' },
  { id: 'medeny', name: 'Měděný', damage: 'kyselina', area: 'čára 1,5 × 9 m', save: 'obr' },
  { id: 'zlaty', name: 'Zlatý', damage: 'oheň', area: 'kužel 4,5 m', save: 'obr' },
  { id: 'zeleny', name: 'Zelený', damage: 'jed', area: 'kužel 4,5 m', save: 'odl' },
  { id: 'cerveny', name: 'Červený', damage: 'oheň', area: 'kužel 4,5 m', save: 'obr' },
  { id: 'stribrny', name: 'Stříbrný', damage: 'chlad', area: 'kužel 4,5 m', save: 'odl' },
  { id: 'bily', name: 'Bílý', damage: 'chlad', area: 'kužel 4,5 m', save: 'odl' },
];

/* ------------------------------------------------------------------ */
/* Zázemí                                                              */
/* ------------------------------------------------------------------ */

export type BackgroundId =
  | 'akolyta' | 'bavic' | 'cechovni-remeslnik' | 'kriminalnik' | 'lidovy-hrdina' | 'mudrc'
  | 'namornik' | 'poustevnik' | 'slechtic' | 'ulicnik' | 'vojak' | 'vlastni';

export interface Background {
  id: BackgroundId;
  name: string;
  skills: SkillId[];
  /** nástroje a jazyky */
  other: string;
  equipment: string;
  money: number;
  /** počet jazyků dle volby */
  langs: number;
  feature: string;
}

export const BACKGROUNDS: Background[] = [
  { id: 'akolyta', name: 'Akolyta', skills: ['vhled', 'nabozenstvi'], other: 'dva jazyky dle volby', equipment: 'svatý symbol, modlitební kniha, 5 tyčinek kadidla, roucho, obyčejné šaty', langs: 2, money: 15, feature: 'Útočiště věrných' },
  { id: 'bavic', name: 'Bavič', skills: ['akrobacie', 'vystupovani'], other: 'maskovací sada, jeden hudební nástroj', equipment: 'hudební nástroj, dárek od obdivovatele, kostým', langs: 0, money: 15, feature: 'Na přání publika' },
  { id: 'cechovni-remeslnik', name: 'Cechovní řemeslník', skills: ['vhled', 'presvedcovani'], other: 'jedno řemeslné náčiní, jeden jazyk', equipment: 'řemeslné náčiní, doporučující dopis od cechu, cestovní šaty', langs: 1, money: 15, feature: 'Členství v cechu' },
  { id: 'kriminalnik', name: 'Kriminálník', skills: ['klamani', 'nenapadnost'], other: 'herní sada, zlodějské náčiní', equipment: 'páčidlo, tmavé šaty s kápí', langs: 0, money: 15, feature: 'Kontakt v podsvětí' },
  { id: 'lidovy-hrdina', name: 'Lidový hrdina', skills: ['ovladani-zvirat', 'preziti'], other: 'řemeslné náčiní, pozemní vozidla', equipment: 'řemeslné náčiní, lopata, železný hrnec, obyčejné šaty', langs: 0, money: 10, feature: 'Venkovská pohostinnost' },
  { id: 'mudrc', name: 'Mudrc', skills: ['arkana', 'historie'], other: 'dva jazyky dle volby', equipment: 'lahvička inkoustu, brk, nožík, dopis s nezodpovězenou otázkou, obyčejné šaty', langs: 2, money: 10, feature: 'Badatel' },
  { id: 'namornik', name: 'Námořník', skills: ['atletika', 'vnimani'], other: 'navigátorské náčiní, vodní vozidla', equipment: 'kyj, 15 m hedvábného lana, talisman, obyčejné šaty', langs: 0, money: 10, feature: 'Lodní plavba' },
  { id: 'poustevnik', name: 'Poustevník', skills: ['lekarstvi', 'nabozenstvi'], other: 'bylinkářská sada, jeden jazyk', equipment: 'pouzdro na svitky s poznámkami, zimní přikrývka, bylinkářská sada, obyčejné šaty', langs: 1, money: 5, feature: 'Objev' },
  { id: 'slechtic', name: 'Šlechtic', skills: ['historie', 'presvedcovani'], other: 'herní sada, jeden jazyk', equipment: 'jemné šaty, pečetní prsten, rodokmen', langs: 1, money: 25, feature: 'Výsada postavení' },
  { id: 'ulicnik', name: 'Uličník', skills: ['sikovnost-rukou', 'nenapadnost'], other: 'maskovací sada, zlodějské náčiní', equipment: 'malý nůž, mapa rodného města, ochočená myš, památka na rodiče, obyčejné šaty', langs: 0, money: 10, feature: 'Městská tajemství' },
  { id: 'vojak', name: 'Voják', skills: ['atletika', 'zastrasovani'], other: 'herní sada, pozemní vozidla', equipment: 'odznak hodnosti, trofej z boje, kostky, obyčejné šaty', langs: 0, money: 10, feature: 'Vojenská hodnost' },
  { id: 'vlastni', name: 'Vlastní', skills: [], other: 'dva nástroje nebo jazyky dle domluvy', equipment: 'dle domluvy s PJ', langs: 0, money: 10, feature: 'dle domluvy s PJ' },
];
export const BACKGROUND_BY_ID = Object.fromEntries(BACKGROUNDS.map((b) => [b.id, b])) as Record<BackgroundId, Background>;

/* ------------------------------------------------------------------ */
/* Zbraně a zbroje                                                     */
/* ------------------------------------------------------------------ */

export type WeaponCat = 'simple' | 'martial';
export interface Weapon {
  id: string;
  name: string;
  cat: WeaponCat;
  ranged: boolean;
  damage: string;
  type: string;
  finesse?: boolean;
  light?: boolean;
  heavy?: boolean;
  twoHanded?: boolean;
  thrown?: boolean;
  versatile?: string;
}

export const WEAPONS: Weapon[] = [
  { id: 'dyka', name: 'Dýka', cat: 'simple', ranged: false, damage: '1k4', type: 'bodné', finesse: true, light: true, thrown: true },
  { id: 'hul', name: 'Hůl', cat: 'simple', ranged: false, damage: '1k6', type: 'drtivé', versatile: '1k8' },
  { id: 'kopi', name: 'Kopí', cat: 'simple', ranged: false, damage: '1k6', type: 'bodné', thrown: true, versatile: '1k8' },
  { id: 'kyj', name: 'Kyj', cat: 'simple', ranged: false, damage: '1k4', type: 'drtivé', light: true },
  { id: 'lehke-kladivo', name: 'Lehké kladivo', cat: 'simple', ranged: false, damage: '1k4', type: 'drtivé', light: true, thrown: true },
  { id: 'ostep', name: 'Oštěp', cat: 'simple', ranged: false, damage: '1k6', type: 'bodné', thrown: true },
  { id: 'palcat', name: 'Palcát', cat: 'simple', ranged: false, damage: '1k6', type: 'drtivé' },
  { id: 'rucni-sekera', name: 'Ruční sekera', cat: 'simple', ranged: false, damage: '1k6', type: 'sečné', light: true, thrown: true },
  { id: 'srp', name: 'Srp', cat: 'simple', ranged: false, damage: '1k4', type: 'sečné', light: true },
  { id: 'kratky-luk', name: 'Krátký luk', cat: 'simple', ranged: true, damage: '1k6', type: 'bodné', twoHanded: true },
  { id: 'lehka-kuse', name: 'Lehká kuše', cat: 'simple', ranged: true, damage: '1k8', type: 'bodné', twoHanded: true },
  { id: 'prak', name: 'Prak', cat: 'simple', ranged: true, damage: '1k4', type: 'drtivé' },
  { id: 'sipka', name: 'Šipka', cat: 'simple', ranged: true, damage: '1k4', type: 'bodné', finesse: true, thrown: true },
  { id: 'dlouhy-mec', name: 'Dlouhý meč', cat: 'martial', ranged: false, damage: '1k8', type: 'sečné', versatile: '1k10' },
  { id: 'kratky-mec', name: 'Krátký meč', cat: 'martial', ranged: false, damage: '1k6', type: 'bodné', finesse: true, light: true },
  { id: 'obourucni-mec', name: 'Obouruční meč', cat: 'martial', ranged: false, damage: '2k6', type: 'sečné', heavy: true, twoHanded: true },
  { id: 'obourucni-sekera', name: 'Obouruční sekera', cat: 'martial', ranged: false, damage: '1k12', type: 'sečné', heavy: true, twoHanded: true },
  { id: 'rapir', name: 'Rapír', cat: 'martial', ranged: false, damage: '1k8', type: 'bodné', finesse: true },
  { id: 'savle', name: 'Šavle', cat: 'martial', ranged: false, damage: '1k6', type: 'sečné', finesse: true, light: true },
  { id: 'valecna-sekera', name: 'Válečná sekera', cat: 'martial', ranged: false, damage: '1k8', type: 'sečné', versatile: '1k10' },
  { id: 'valecne-kladivo', name: 'Válečné kladivo', cat: 'martial', ranged: false, damage: '1k8', type: 'drtivé', versatile: '1k10' },
  { id: 'dlouhy-luk', name: 'Dlouhý luk', cat: 'martial', ranged: true, damage: '1k8', type: 'bodné', heavy: true, twoHanded: true },
  { id: 'rucni-kuse', name: 'Ruční kuše', cat: 'martial', ranged: true, damage: '1k6', type: 'bodné', light: true },
];
export const WEAPON_BY_ID = Object.fromEntries(WEAPONS.map((w) => [w.id, w])) as Record<string, Weapon>;

export type ArmorType = 'light' | 'medium' | 'heavy';
export interface Armor {
  id: string;
  name: string;
  type: ArmorType;
  base: number;
  strReq?: number;
  stealthDis?: boolean;
}
export const ARMORS: Armor[] = [
  { id: 'prosivana', name: 'Prošívaná', type: 'light', base: 11, stealthDis: true },
  { id: 'kozena', name: 'Kožená', type: 'light', base: 11 },
  { id: 'pobijena-kozena', name: 'Pobíjená kožená', type: 'light', base: 12 },
  { id: 'kozesinova', name: 'Kožešinová', type: 'medium', base: 12 },
  { id: 'krouzkova-kosile', name: 'Kroužková košile', type: 'medium', base: 13 },
  { id: 'supinova', name: 'Šupinová', type: 'medium', base: 14, stealthDis: true },
  { id: 'kyrys', name: 'Kyrys', type: 'medium', base: 14 },
  { id: 'polovicni-platova', name: 'Poloviční plátová', type: 'medium', base: 15, stealthDis: true },
  { id: 'krouzkova', name: 'Kroužková', type: 'heavy', base: 14, stealthDis: true },
  { id: 'dratena', name: 'Drátěná', type: 'heavy', base: 16, strReq: 13, stealthDis: true },
  { id: 'dlahova', name: 'Dlahová', type: 'heavy', base: 17, strReq: 15, stealthDis: true },
  { id: 'platova', name: 'Plátová', type: 'heavy', base: 18, strReq: 15, stealthDis: true },
];
export const ARMOR_BY_ID = Object.fromEntries(ARMORS.map((a) => [a.id, a])) as Record<string, Armor>;
export const ARMOR_TYPE_LABEL: Record<ArmorType, string> = { light: 'lehká', medium: 'střední', heavy: 'těžká' };

/* ------------------------------------------------------------------ */
/* Povolání                                                            */
/* ------------------------------------------------------------------ */

export type ClassId =
  | 'barbar' | 'bard' | 'bojovnik' | 'carodej' | 'cernokneznik' | 'druid'
  | 'hranicar' | 'klerik' | 'kouzelnik' | 'mnich' | 'paladin' | 'tulak'
  /** jen se soukromým rozšířením (mimo SRD) */
  | 'divutepec';

/** artificer: poloviční sesilatel, ale pozice už od 1. úrovně (polovina úrovně zaokrouhlená nahoru) */
export type CasterType = 'full' | 'half' | 'pact' | 'artificer';

export interface ClassDef {
  id: ClassId;
  name: string;
  ruleId: string;
  hitDie: number;
  saves: Ability[];
  primary: string;
  armor: ArmorType[];
  shields: boolean;
  /** kategorie zbraní nebo konkrétní id */
  weapons: (WeaponCat | string)[];
  weaponsText: string;
  armorText: string;
  tools?: string;
  skillCount: number;
  /** null = libovolné */
  skillList: SkillId[] | null;
  features: { name: string; text: string }[];
  /** nejvýš tolik druhů zbraní, kolik dává výchozí výbava povolání (PHB) */
  maxWeapons: number;
  spellcasting?: { ability: Ability; type: CasterType; cantrips?: number; known?: string };
  /** výchozí výbava pro předvyplnění kroku 5 */
  defaults: { armor: string; shield: boolean; weapons: string[]; gear: string };
  /** výbava z povolání kromě zbroje a zbraní */
  pack: string;
  /** výrazná přednastavená vlastnost pro rychlý návrh rozdělení */
  priority: Ability[];
}

const SIMPLE: WeaponCat = 'simple';
const MARTIAL: WeaponCat = 'martial';

export const CLASSES: ClassDef[] = [
  {
    id: 'barbar', name: 'Barbar', ruleId: 'povolani-barbar', hitDie: 12, maxWeapons: 3, saves: ['sil', 'odl'], primary: 'SIL',
    armor: ['light', 'medium'], shields: true, weapons: [SIMPLE, MARTIAL],
    armorText: 'lehké, střední, štíty', weaponsText: 'jednoduché a válečné',
    skillCount: 2, skillList: ['ovladani-zvirat', 'atletika', 'zastrasovani', 'priroda', 'vnimani', 'preziti'],
    features: [
      { name: 'Zuřivost', text: '2× za dlouhý odpočinek, bonusová akce: výhoda na SIL, +2 ke zranění na blízko, odolnost vůči sečnému, bodnému a drtivému.' },
      { name: 'Obrana bez zbroje', text: 'Bez zbroje OČ = 10 + OBR + ODL (štít povolen).' },
    ],
    defaults: { armor: '', shield: false, weapons: ['obourucni-sekera', 'rucni-sekera', 'ostep'], gear: 'obouruční sekera, 2 ruční sekery, výbava průzkumníka, 4 oštěpy' },
    pack: 'výbava průzkumníka',
    priority: ['sil', 'odl', 'obr', 'mdr', 'cha', 'int'],
  },
  {
    id: 'bard', name: 'Bard', ruleId: 'povolani-bard', hitDie: 8, maxWeapons: 2, saves: ['obr', 'cha'], primary: 'CHA',
    armor: ['light'], shields: false, weapons: [SIMPLE, 'rucni-kuse', 'dlouhy-mec', 'rapir', 'kratky-mec'],
    armorText: 'lehké', weaponsText: 'jednoduché, ruční kuše, dlouhý meč, rapír, krátký meč', tools: 'tři hudební nástroje',
    skillCount: 3, skillList: null,
    features: [
      { name: 'Sesílání kouzel', text: '2 triky, 4 známá kouzla 1. stupně (CHA).' },
      { name: 'Bardská inspirace', text: 'Bonusovou akcí dáš spojenci k6 k jednomu hodu. Použití = oprava CHA za dlouhý odpočinek.' },
    ],
    spellcasting: { ability: 'cha', type: 'full', cantrips: 2, known: '4 známá kouzla' },
    defaults: { armor: 'kozena', shield: false, weapons: ['rapir', 'dyka'], gear: 'rapír, výbava diplomata, loutna, kožená zbroj, dýka' },
    pack: 'výbava diplomata, loutna',
    priority: ['cha', 'obr', 'odl', 'mdr', 'int', 'sil'],
  },
  {
    id: 'bojovnik', name: 'Bojovník', ruleId: 'povolani-bojovnik', hitDie: 10, maxWeapons: 3, saves: ['sil', 'odl'], primary: 'SIL nebo OBR',
    armor: ['light', 'medium', 'heavy'], shields: true, weapons: [SIMPLE, MARTIAL],
    armorText: 'všechny, štíty', weaponsText: 'jednoduché a válečné',
    skillCount: 2, skillList: ['akrobacie', 'ovladani-zvirat', 'atletika', 'historie', 'vhled', 'zastrasovani', 'vnimani', 'preziti'],
    features: [
      { name: 'Bojový styl', text: 'Vyber jeden bojový styl.' },
      { name: 'Druhý dech', text: 'Bonusová akce, 1× za krátký odpočinek: obnovíš si 1k10 + úroveň životů.' },
    ],
    defaults: { armor: 'dratena', shield: true, weapons: ['dlouhy-mec', 'lehka-kuse'], gear: 'drátěná zbroj, dlouhý meč a štít, lehká kuše s 20 šipkami, výbava do podzemí' },
    pack: '20 šipek, výbava do podzemí',
    priority: ['sil', 'odl', 'obr', 'mdr', 'cha', 'int'],
  },
  {
    id: 'carodej', name: 'Čaroděj', ruleId: 'povolani-carodej', hitDie: 6, maxWeapons: 2, saves: ['odl', 'cha'], primary: 'CHA',
    armor: [], shields: false, weapons: ['dyka', 'sipka', 'prak', 'hul', 'lehka-kuse'],
    armorText: 'žádné', weaponsText: 'dýky, šipky, praky, hole, lehké kuše',
    skillCount: 2, skillList: ['arkana', 'klamani', 'vhled', 'zastrasovani', 'presvedcovani', 'nabozenstvi'],
    features: [
      { name: 'Sesílání kouzel', text: '4 triky, 2 známá kouzla (CHA).' },
      { name: 'Dračí pokrevní linie', text: '+1 maximum životů za úroveň; bez zbroje OČ = 13 + OBR; mluvíš dračí řečí.' },
    ],
    spellcasting: { ability: 'cha', type: 'full', cantrips: 4, known: '2 známá kouzla' },
    defaults: { armor: '', shield: false, weapons: ['lehka-kuse', 'dyka'], gear: 'lehká kuše s 20 šipkami, váček na komponenty, výbava do podzemí, 2 dýky' },
    pack: '20 šipek, váček na komponenty, výbava do podzemí',
    priority: ['cha', 'odl', 'obr', 'mdr', 'int', 'sil'],
  },
  {
    id: 'cernokneznik', name: 'Černokněžník', ruleId: 'povolani-cernokneznik', hitDie: 8, maxWeapons: 3, saves: ['mdr', 'cha'], primary: 'CHA',
    armor: ['light'], shields: false, weapons: [SIMPLE],
    armorText: 'lehké', weaponsText: 'jednoduché',
    skillCount: 2, skillList: ['arkana', 'klamani', 'historie', 'zastrasovani', 'patrani', 'priroda', 'nabozenstvi'],
    features: [
      { name: 'Mimosvětský patron – Démon', text: 'Když srazíš nepřítele na 0 životů, získáš dočasné životy = oprava CHA + úroveň.' },
      { name: 'Paktová magie', text: '2 triky, 2 známá kouzla; pozice se obnoví po krátkém odpočinku (CHA).' },
    ],
    spellcasting: { ability: 'cha', type: 'pact', cantrips: 2, known: '2 známá kouzla' },
    defaults: { armor: 'kozena', shield: false, weapons: ['lehka-kuse', 'dyka'], gear: 'lehká kuše s 20 šipkami, váček na komponenty, učencova výbava, kožená zbroj, 2 dýky' },
    pack: '20 šipek, váček na komponenty, učencova výbava',
    priority: ['cha', 'odl', 'obr', 'mdr', 'int', 'sil'],
  },
  {
    id: 'druid', name: 'Druid', ruleId: 'povolani-druid', hitDie: 8, maxWeapons: 2, saves: ['int', 'mdr'], primary: 'MDR',
    armor: ['light', 'medium'], shields: true,
    weapons: ['kyj', 'dyka', 'sipka', 'ostep', 'palcat', 'hul', 'savle', 'srp', 'prak', 'kopi'],
    armorText: 'lehké, střední, štíty (nekovové)', weaponsText: 'kyje, dýky, šipky, oštěpy, palcáty, hole, šavle, srpy, praky, kopí', tools: 'bylinkářská sada',
    skillCount: 2, skillList: ['arkana', 'ovladani-zvirat', 'vhled', 'lekarstvi', 'priroda', 'vnimani', 'nabozenstvi', 'preziti'],
    features: [
      { name: 'Druidština', text: 'Tajný jazyk druidů.' },
      { name: 'Sesílání kouzel', text: '2 triky; denně připravíš oprava MDR + úroveň kouzel (MDR).' },
    ],
    spellcasting: { ability: 'mdr', type: 'full', cantrips: 2, known: 'připravená: MDR + úroveň' },
    defaults: { armor: 'kozena', shield: true, weapons: ['savle'], gear: 'dřevěný štít, šavle, kožená zbroj, výbava průzkumníka, druidské ohnisko' },
    pack: 'výbava průzkumníka, druidské ohnisko',
    priority: ['mdr', 'odl', 'obr', 'int', 'cha', 'sil'],
  },
  {
    id: 'hranicar', name: 'Hraničář', ruleId: 'povolani-hranicar', hitDie: 10, maxWeapons: 3, saves: ['sil', 'obr'], primary: 'OBR a MDR',
    armor: ['light', 'medium'], shields: true, weapons: [SIMPLE, MARTIAL],
    armorText: 'lehké, střední, štíty', weaponsText: 'jednoduché a válečné',
    skillCount: 3, skillList: ['ovladani-zvirat', 'atletika', 'vhled', 'patrani', 'priroda', 'vnimani', 'nenapadnost', 'preziti'],
    features: [
      { name: 'Oblíbený nepřítel', text: 'Výhoda při stopování a vzpomínání na zvolený typ tvorů.' },
      { name: 'Znalec přírody', text: 'V oblíbeném terénu se družina neztratí a cestuje rychleji.' },
    ],
    spellcasting: { ability: 'mdr', type: 'half', known: 'od 2. úrovně' },
    defaults: { armor: 'supinova', shield: false, weapons: ['kratky-mec', 'dlouhy-luk'], gear: 'šupinová zbroj, 2 krátké meče, výbava průzkumníka, dlouhý luk a toulec s 20 šípy' },
    pack: 'toulec s 20 šípy, výbava průzkumníka',
    priority: ['obr', 'mdr', 'odl', 'sil', 'int', 'cha'],
  },
  {
    id: 'klerik', name: 'Klerik', ruleId: 'povolani-klerik', hitDie: 8, maxWeapons: 2, saves: ['mdr', 'cha'], primary: 'MDR',
    armor: ['light', 'medium', 'heavy'], shields: true, weapons: [SIMPLE],
    armorText: 'lehké, střední, těžké (doména života), štíty', weaponsText: 'jednoduché',
    skillCount: 2, skillList: ['historie', 'vhled', 'lekarstvi', 'presvedcovani', 'nabozenstvi'],
    features: [
      { name: 'Sesílání kouzel', text: '3 triky; připravíš oprava MDR + úroveň kouzel (MDR).' },
      { name: 'Božská doména – Život', text: 'Těžké zbroje; vždy připravené Léčení zranění a Požehnání. Učedník života: léčení +2 + stupeň kouzla.' },
    ],
    spellcasting: { ability: 'mdr', type: 'full', cantrips: 3, known: 'připravená: MDR + úroveň' },
    defaults: { armor: 'supinova', shield: true, weapons: ['palcat', 'lehka-kuse'], gear: 'palcát, šupinová zbroj, lehká kuše s 20 šipkami, výbava kněze, štít, svatý symbol' },
    pack: '20 šipek, výbava kněze, svatý symbol',
    priority: ['mdr', 'odl', 'sil', 'cha', 'obr', 'int'],
  },
  {
    id: 'kouzelnik', name: 'Kouzelník', ruleId: 'povolani-kouzelnik', hitDie: 6, maxWeapons: 1, saves: ['int', 'mdr'], primary: 'INT',
    armor: [], shields: false, weapons: ['dyka', 'sipka', 'prak', 'hul', 'lehka-kuse'],
    armorText: 'žádné', weaponsText: 'dýky, šipky, praky, hole, lehké kuše',
    skillCount: 2, skillList: ['arkana', 'historie', 'vhled', 'patrani', 'lekarstvi', 'nabozenstvi'],
    features: [
      { name: 'Sesílání kouzel', text: '3 triky; kniha kouzel se 6 kouzly; připravíš oprava INT + úroveň kouzel (INT).' },
      { name: 'Kouzelné zotavení', text: '1× denně po krátkém odpočinku obnovíš pozice do poloviny úrovně.' },
    ],
    spellcasting: { ability: 'int', type: 'full', cantrips: 3, known: 'kniha: 6 kouzel; připravená: INT + úroveň' },
    defaults: { armor: '', shield: false, weapons: ['hul'], gear: 'hůl, váček na komponenty, učencova výbava, kniha kouzel' },
    pack: 'váček na komponenty, učencova výbava, kniha kouzel',
    priority: ['int', 'odl', 'obr', 'mdr', 'cha', 'sil'],
  },
  {
    id: 'mnich', name: 'Mnich', ruleId: 'povolani-mnich', hitDie: 8, maxWeapons: 2, saves: ['sil', 'obr'], primary: 'OBR a MDR',
    armor: [], shields: false, weapons: [SIMPLE, 'kratky-mec'],
    armorText: 'žádné', weaponsText: 'jednoduché, krátké meče', tools: 'jeden řemeslný nebo hudební nástroj',
    skillCount: 2, skillList: ['akrobacie', 'atletika', 'historie', 'vhled', 'nabozenstvi', 'nenapadnost'],
    features: [
      { name: 'Obrana bez zbroje', text: 'Bez zbroje a štítu OČ = 10 + OBR + MDR.' },
      { name: 'Bojová umění', text: 'S mnišskými zbraněmi OBR místo SIL, beze zbraně k4, bonusový úder beze zbraně.' },
    ],
    defaults: { armor: '', shield: false, weapons: ['kratky-mec', 'sipka'], gear: 'krátký meč, výbava do podzemí, 10 šipek' },
    pack: 'výbava do podzemí',
    priority: ['obr', 'mdr', 'odl', 'sil', 'int', 'cha'],
  },
  {
    id: 'paladin', name: 'Paladin', ruleId: 'povolani-paladin', hitDie: 10, maxWeapons: 3, saves: ['mdr', 'cha'], primary: 'SIL a CHA',
    armor: ['light', 'medium', 'heavy'], shields: true, weapons: [SIMPLE, MARTIAL],
    armorText: 'všechny, štíty', weaponsText: 'jednoduché a válečné',
    skillCount: 2, skillList: ['atletika', 'vhled', 'zastrasovani', 'lekarstvi', 'presvedcovani', 'nabozenstvi'],
    features: [
      { name: 'Božský smysl', text: 'Akcí vycítíš do 18 m nebeské bytosti, ďábly a nemrtvé (1 + CHA za dlouhý odpočinek).' },
      { name: 'Vkládání rukou', text: 'Zásoba léčení 5 × úroveň životů.' },
    ],
    spellcasting: { ability: 'cha', type: 'half', known: 'od 2. úrovně' },
    defaults: { armor: 'dratena', shield: true, weapons: ['dlouhy-mec', 'ostep'], gear: 'drátěná zbroj, dlouhý meč a štít, 5 oštěpů, výbava kněze, svatý symbol' },
    pack: 'výbava kněze, svatý symbol',
    priority: ['sil', 'cha', 'odl', 'mdr', 'obr', 'int'],
  },
  {
    id: 'tulak', name: 'Rogue', ruleId: 'povolani-tulak', hitDie: 8, maxWeapons: 3, saves: ['obr', 'int'], primary: 'OBR',
    armor: ['light'], shields: false, weapons: [SIMPLE, 'rucni-kuse', 'dlouhy-mec', 'rapir', 'kratky-mec'],
    armorText: 'lehké', weaponsText: 'jednoduché, ruční kuše, dlouhý meč, rapír, krátký meč', tools: 'zlodějské náčiní',
    skillCount: 4, skillList: ['akrobacie', 'atletika', 'klamani', 'vhled', 'zastrasovani', 'patrani', 'vnimani', 'vystupovani', 'presvedcovani', 'sikovnost-rukou', 'nenapadnost'],
    features: [
      { name: 'Odbornost', text: 'U dvou zdatných dovedností (nebo zlodějského náčiní) zdvojnásobíš zdatnostní bonus.' },
      { name: 'Zákeřný útok', text: 'Jednou za tah +Xk6 zranění při výhodě nebo se spojencem vedle cíle.' },
      { name: 'Zlodějská hantýrka', text: 'Tajný jazyk a znamení podsvětí.' },
    ],
    defaults: { armor: 'kozena', shield: false, weapons: ['rapir', 'kratky-luk', 'dyka'], gear: 'rapír, krátký luk s 20 šípy, lupičova výbava, kožená zbroj, 2 dýky, zlodějské náčiní' },
    pack: '20 šípů, lupičova výbava, zlodějské náčiní',
    priority: ['obr', 'odl', 'mdr', 'int', 'cha', 'sil'],
  },
  ...(EXTENDED
    ? [{
        id: 'divutepec', name: 'Divutepec', ruleId: 'povolani-divutepec', hitDie: 8, maxWeapons: 3, saves: ['odl', 'int'], primary: 'INT',
        armor: ['light', 'medium'], shields: true, weapons: [SIMPLE],
        armorText: 'lehké, střední, štíty', weaponsText: 'jednoduché', tools: 'zlodějské náčiní, kutilské nářadí, jedno řemeslnické nářadí',
        skillCount: 2, skillList: ['arkana', 'historie', 'lekarstvi', 'patrani', 'priroda', 'sikovnost-rukou', 'vnimani'],
        features: [
          { name: 'Magické kutilství', text: 'Akcí dáš drobnému předmětu jednoduchou magickou vlastnost (světlo, nahrávka, zvuk či pach, obrázek).' },
          { name: 'Sesílání kouzel', text: '2 triky, připravená kouzla = INT + ½ úrovně (INT); ohniskem je nářadí.' },
        ],
        spellcasting: { ability: 'int', type: 'artificer', cantrips: 2, known: 'INT + ½ úrovně připravených' },
        defaults: { armor: 'pobijena-kozena', shield: false, weapons: ['lehka-kuse', 'dyka'], gear: '' },
        pack: '20 šipek, zlodějské náčiní, výbava do podzemí',
        priority: ['int', 'odl', 'obr', 'mdr', 'cha', 'sil'],
      } satisfies ClassDef]
    : []),
];
// výchozí výbava se bere přímo z hesla povolání v pravidla-cz.json („**Výchozí výbava:** …“)
for (const c of CLASSES) {
  const m = /\*\*Výchozí výbava:\*\*\s*(.+?)\.?\s*$/m.exec(RULE_BY_ID.get(c.ruleId)?.b ?? '');
  if (m) c.defaults.gear = m[1].trim();
}
export const CLASS_BY_ID = Object.fromEntries(CLASSES.map((c) => [c.id, c])) as Record<ClassId, ClassDef>;

export const FIGHTING_STYLES = [
  { id: 'lukostrelba', name: 'Lukostřelba', text: '+2 k útokům zbraněmi na dálku.' },
  { id: 'obrana', name: 'Obrana', text: '+1 k OČ, když nosíš zbroj.' },
  { id: 'souboj', name: 'Souboj', text: '+2 ke zranění jednoruční zbraní na blízko bez další zbraně.' },
  { id: 'obourucni', name: 'Obouruční zbraně', text: 'Přehoď 1 a 2 na kostkách zranění obouruční zbraně.' },
  { id: 'ochrana', name: 'Ochrana', text: 'Reakcí dáš nevýhodu útoku na spojence vedle tebe (se štítem).' },
  { id: 'dve-zbrane', name: 'Boj dvěma zbraněmi', text: 'Přičítáš opravu i ke zranění druhé zbraně.' },
] as const;
export type FightingStyle = (typeof FIGHTING_STYLES)[number]['id'];

export const ALIGNMENTS = [
  'zákonně dobré', 'neutrálně dobré', 'chaoticky dobré',
  'zákonně neutrální', 'neutrální', 'chaoticky neutrální',
  'zákonně zlé', 'neutrálně zlé', 'chaoticky zlé',
];

/** Kouzla pro rychlé přidání (úroveň 0 = trik). Ta s `ruleId` mají heslo v pravidlech. */
export interface SpellSuggestion {
  name: string;
  level: number;
  ruleId?: string;
  classes: ClassId[];
}
export const SPELL_SUGGESTIONS: SpellSuggestion[] = [
  { name: 'Ohnivý šíp', level: 0, ruleId: 'kouzlo-ohnivy-sip', classes: ['carodej', 'kouzelnik', 'divutepec'] },
  { name: 'Světlo', level: 0, ruleId: 'kouzlo-svetlo', classes: ['bard', 'klerik', 'carodej', 'kouzelnik', 'divutepec'] },
  { name: 'Mrazivý paprsek', level: 0, classes: ['carodej', 'kouzelnik', 'divutepec'] },
  { name: 'Mágova ruka', level: 0, classes: ['bard', 'carodej', 'cernokneznik', 'kouzelnik', 'divutepec'] },
  { name: 'Posvátný plamen', level: 0, classes: ['klerik'] },
  { name: 'Vedení', level: 0, classes: ['klerik', 'druid', 'divutepec'] },
  { name: 'Taumaturgie', level: 0, classes: ['klerik'] },
  { name: 'Tajemný výboj', level: 0, classes: ['cernokneznik'] },
  { name: 'Zlomyslný výsměch', level: 0, classes: ['bard'] },
  { name: 'Hromová rána', level: 0, classes: ['druid'] },
  { name: 'Druidské řemeslo', level: 0, classes: ['druid'] },
  { name: 'Magická střela', level: 1, ruleId: 'kouzlo-magicka-strela', classes: ['carodej', 'kouzelnik'] },
  { name: 'Štít', level: 1, ruleId: 'kouzlo-stit', classes: ['carodej', 'kouzelnik'] },
  { name: 'Uspání', level: 1, ruleId: 'kouzlo-uspani', classes: ['bard', 'carodej', 'kouzelnik'] },
  { name: 'Léčení zranění', level: 1, ruleId: 'kouzlo-leceni-zraneni', classes: ['bard', 'klerik', 'druid', 'paladin', 'hranicar', 'divutepec'] },
  { name: 'Požehnání', level: 1, classes: ['klerik', 'paladin'] },
  { name: 'Okouzlení osoby', level: 1, classes: ['bard', 'carodej', 'cernokneznik', 'druid', 'kouzelnik'] },
  { name: 'Odhalení magie', level: 1, classes: ['bard', 'klerik', 'druid', 'paladin', 'hranicar', 'carodej', 'kouzelnik', 'divutepec'] },
  { name: 'Hromová vlna', level: 1, classes: ['bard', 'druid', 'carodej', 'kouzelnik'] },
  { name: 'Pekelné pokárání', level: 1, classes: ['cernokneznik'] },
  { name: 'Kletba', level: 1, classes: ['cernokneznik'] },
  { name: 'Lovcovo znamení', level: 1, classes: ['hranicar'] },
  { name: 'Ohnivá koule', level: 3, ruleId: 'kouzlo-ohniva-koule', classes: ['carodej', 'kouzelnik'] },
];

/** Počáteční bohatství místo výbavy z povolání: počet k4 × násobek (zl). */
export const STARTING_WEALTH: Record<ClassId, { dice: number; mult: number }> = {
  barbar: { dice: 2, mult: 10 }, bard: { dice: 5, mult: 10 }, bojovnik: { dice: 5, mult: 10 },
  carodej: { dice: 3, mult: 10 }, cernokneznik: { dice: 4, mult: 10 }, druid: { dice: 2, mult: 10 },
  hranicar: { dice: 5, mult: 10 }, klerik: { dice: 5, mult: 10 }, kouzelnik: { dice: 4, mult: 10 },
  mnich: { dice: 5, mult: 1 }, paladin: { dice: 5, mult: 10 }, tulak: { dice: 4, mult: 10 },
  divutepec: { dice: 5, mult: 10 },
};

/** Jazyky k výběru (běžné a exotické). */
export const LANGUAGES = {
  bezne: ['obecná řeč', 'elfština', 'gnómština', 'obrština', 'orčtina', 'půlčičtina', 'skřetí řeč', 'trpasličtina'],
  exoticke: ['démonština', 'drakonština', 'hlubinná řeč', 'infernálština', 'nebeština', 'prvotní řeč', 'sylvánština', 'temnoobecná řeč'],
};
