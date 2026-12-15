import { normalize } from '../text';
import { itemByName } from '../items';

/**
 * Hmotnosti běžných věcí v kg (pravidla uvádějí libry; 1 lb ≈ 0,5 kg).
 * Klíč je název bez diakritiky a malými písmeny.
 */
const RAW: Record<string, number> = {
  // zbraně
  'dyka': 0.5, 'hul': 2, 'kopi': 1.5, 'kyj': 1, 'lehke kladivo': 1, 'ostep': 1, 'palcat': 2, 'rucni sekera': 1, 'srp': 1,
  'kratky luk': 1, 'lehka kuse': 2.5, 'prak': 0, 'sipka': 0.125, 'dlouhy mec': 1.5, 'kratky mec': 1, 'obourucni mec': 3,
  'obourucni sekera': 3.5, 'rapir': 1, 'savle': 1.5, 'valecna sekera': 2, 'valecne kladivo': 1, 'dlouhy luk': 1, 'rucni kuse': 1.5,
  'velky kyj': 5, 'cep': 1, 'halapartna': 3, 'kopi jezdecke': 3, 'trojzubec': 2, 'bic': 1.5, 'sit': 1.5, 'tezka kuse': 9, 'foukacka': 0.5,
  // zbroje a štít
  'prosivana zbroj': 4, 'kozena zbroj': 5, 'pobijena kozena zbroj': 6.5, 'kozesinova zbroj': 6, 'krouzkova kosile zbroj': 10,
  'supinova zbroj': 22.5, 'kyrys zbroj': 10, 'polovicni platova zbroj': 20, 'krouzkova zbroj': 20, 'dratena zbroj': 27.5,
  'dlahova zbroj': 30, 'platova zbroj': 32.5, 'stit': 3,
  // balíčky výbavy
  'lupicova vybava': 22.25, 'vybava diplomata': 18, 'vybava do podzemi': 30.75, 'vybava bavice': 19, 'vybava pruzkumnika': 29.5,
  'vybava kneze': 12, 'ucencova vybava': 5,
  // střelivo
  '20 sipek': 2.5, '10 sipek': 1.25, '20 sipu': 0.5, 'toulec s 20 sipy': 1, 'toulec': 0.5, '20 sipek do kuse': 0.75,
  // nástroje a ohniska
  'vacek na komponenty': 1, 'kniha kouzel': 1.5, 'druidske ohnisko': 1, 'svaty symbol': 0.5, 'zlodejske naradi': 0.5, 'zlodejske nacini': 0.5,
  'loutna': 1, 'hudebni nastroj': 1.5, 'fletna': 0.5, 'buben': 1.5, 'maskovaci sada': 1.5, 'bylinkarska sada': 1.5, 'herni sada': 0,
  'remeslne nacini': 2.5, 'navigatorske nacini': 1, 'trayilska sada': 1,
  // oblečení a drobnosti
  'obycejne saty': 1.5, 'jemne saty': 3, 'cestovni saty': 2, 'kostym': 2, 'roucho': 2, 'tmave saty s kapi': 1.5, 'plast': 2,
  'lano': 5, 'konopne lano': 5, '15 m hedvabneho lana': 2.5, 'hedvabne lano': 2.5, 'pacidlo': 2.5, 'lopata': 2.5, 'zelezny hrnec': 5,
  'zimni prikryvka': 1.5, 'prikryvka': 1.5, 'spacak': 3.5, 'stan': 10, 'lucerna': 1, 'pochoden': 0.5, 'louc': 0.5, 'svicka': 0,
  'modlitebni kniha': 2.5, 'kniha': 2.5, 'pouzdro na svitky s poznamkami': 0.5, 'pouzdro na svitky': 0.5, 'mapa': 0, 'dopis': 0,
  'lahvicka inkoustu': 0, 'brk': 0, 'nozik': 0, 'maly nuz': 0, 'kostky': 0, 'talisman': 0.5, 'pecetni prsten': 0, 'rodokmen': 0,
  'odznak hodnosti': 0, 'trofej z boje': 0, 'krabicka na troud': 0.5, 'mech na vodu': 2.5, 'ploskev': 2.5, 'davka jidla': 1, 'zasoby': 1,
  'batoh': 2.5, 'mesec': 0.5, 'lektvar leceni': 0.25, 'lektvar': 0.25, 'zrcatko': 0.25, 'kladivo': 1.5, 'skoby': 2.5, 'retez': 5,
  'ochocena mys': 0, 'pamatka na rodice': 0, 'darek od obdivovatele': 0, 'doporucujici dopis od cechu': 0,
  'dopis s nezodpovezenou otazkou': 0, '5 tycinek kadidla': 0, 'kadidlo': 0,
};

const TABLE = new Map(Object.entries(RAW).map(([k, v]) => [normalize(k), v]));
const KEYS = [...TABLE.keys()].sort((a, b) => b.length - a.length);

/** Odhad hmotnosti 1 kusu podle názvu; neznámá věc = undefined. */
export function guessWeight(name: string): number | undefined {
  const cat = itemByName(name);
  if (cat?.kg != null) return cat.kg;
  const n = normalize(name).replace(/\(.*?\)/g, '').trim();
  if (TABLE.has(n)) return TABLE.get(n);
  const k = KEYS.find((key) => key.length > 2 && n.includes(key));
  return k ? TABLE.get(k) : undefined;
}

/** 50 mincí váží 0,5 kg. */
export const COIN_KG = 0.01;

export function fmtKg(kg: number): string {
  return `${kg.toLocaleString('cs', { maximumFractionDigits: 2 })} kg`;
}
