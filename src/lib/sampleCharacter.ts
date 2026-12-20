import { newCharacter, type Character } from './character/calc';
import { getRule } from './rules';
import { initialPlay } from './character/play';

export const SAMPLE_CHARACTER_ID = 'ukazka-mirela';

/** Ukázková hotová postava: vznešená elfka, kouzelnice 3. úrovně. */
export function SAMPLE_CHARACTER(): Character {
  const c: Character = {
    ...newCharacter(SAMPLE_CHARACTER_ID),
    name: 'Mirela Šedotrnová',
    player: '',
    alignment: 'neutrálně dobrá',
    level: 3,
    xp: '1200',
    race: 'elf',
    background: 'mudrc',
    classId: 'kouzelnik',
    classSkills: ['patrani', 'vhled'],
    // škola zaklínání – zobrazí se jen se soukromým rozšířením
    subclass: getRule('kouzelnik-zaklinani') ? 'kouzelnik-zaklinani' : '',
    fightingStyle: '',
    abilityMethod: 'standard',
    // 15, 14, 13, 12, 10, 8
    stdAssign: { int: 0, obr: 1, odl: 2, mdr: 3, cha: 4, sil: 5 },
    armor: '',
    shield: false,
    weapons: ['hul'],
    gear: '',
    money: '',
    spells: [
      { name: 'Mágova ruka', level: 0 },
      { name: 'Ohnivý šíp', level: 0 },
      { name: 'Světlo', level: 0 },
      { name: 'Mágova zbroj', level: 1 },
      { name: 'Magická střela', level: 1 },
      { name: 'Uspání', level: 1 },
      { name: 'Mlžný krok', level: 2 },
      { name: 'Neviditelnost', level: 2 },
      { name: 'Zrcadlový obraz', level: 2 },
    ],
    langChoices: ['trpasličtina', 'drakonština', 'sylvánština'],
    trait: 'Všechno si zapisuje – i to, co by raději zapomněla.',
    ideal: 'Vědění: pravda o světě má být sepsána, ne pohřbena.',
    bond: 'Hledá stránky z dopisu, který jí zanechal zmizelý učitel.',
    flaw: 'Když narazí na záhadu, zapomene na opatrnost.',
    appearance: 'Štíhlá elfka se stříbrnými vlasy staženými do copu, na prstech skvrny od inkoustu, šedý cestovní plášť.',
    backstory: 'Mirela studovala ve věži učitele Albrechta, dokud jedné noci nezmizel v mlze nad Šerolesem. Zůstal po něm jen dopis s nezodpovězenou otázkou. Od té doby putuje krajem a pátrá po tom, co mlha skrývá.',
    notes: '',
  };
  const play = initialPlay(c);
  play.items.push({ id: 'ukazka-lucerna', name: 'Mlžná lucerna', qty: 1, worldId: 'mlzna-lucerna' });
  return { ...c, play };
}
