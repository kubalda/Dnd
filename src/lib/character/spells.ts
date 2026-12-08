import type { ClassId } from './data';
import { getRule } from '../rules';

/** Kouzlo ze seznamu SRD 5.1: český název, anglický název, stupeň (0 = trik), povolání. */
export interface SpellEntry {
  name: string;
  en: string;
  level: number;
  classes: ClassId[];
}

const CODE: Record<string, ClassId> = { b: 'bard', k: 'klerik', d: 'druid', p: 'paladin', h: 'hranicar', c: 'carodej', e: 'cernokneznik', w: 'kouzelnik' };

// český název | anglický název | stupeň | povolání (b bard, k klerik, d druid, p paladin, h hraničář, c čaroděj, e černokněžník, w kouzelník)
const TABLE = `
Kyselinová stříkanka|Acid Splash|0|cw
Mrazivý dotek|Chill Touch|0|cew
Tančící světla|Dancing Lights|0|bcw
Druidské řemeslo|Druidcraft|0|d
Tajemný výboj|Eldritch Blast|0|e
Ohnivý šíp|Fire Bolt|0|cw
Vedení|Guidance|0|kd
Světlo|Light|0|bkcw
Mágova ruka|Mage Hand|0|bcew
Spravení|Mending|0|bkdcw
Zpráva|Message|0|bcw
Menší iluze|Minor Illusion|0|bcew
Jedovatý sprej|Poison Spray|0|dcew
Kejklířství|Prestidigitation|0|bcew
Vyvolání plamene|Produce Flame|0|d
Mrazivý paprsek|Ray of Frost|0|cw
Odolání|Resistance|0|kd
Posvátný plamen|Sacred Flame|0|k
Kouzelná hůl|Shillelagh|0|d
Šokující stisk|Shocking Grasp|0|cw
Ušetření umírajícího|Spare the Dying|0|k
Taumaturgie|Thaumaturgy|0|k
Jistý zásah|True Strike|0|bcew
Zlomyslný výsměch|Vicious Mockery|0|b
Poplach|Alarm|1|hw
Přátelství se zvířaty|Animal Friendship|1|bdh
Zhouba|Bane|1|bk
Požehnání|Bless|1|kp
Hořící ruce|Burning Hands|1|cw
Okouzlení osoby|Charm Person|1|bdcew
Barevná sprška|Color Spray|1|cw
Rozkaz|Command|1|kp
Porozumění jazykům|Comprehend Languages|1|bcew
Vytvoření či zničení vody|Create or Destroy Water|1|kd
Léčení zranění|Cure Wounds|1|bkdph
Odhalení zla a dobra|Detect Evil and Good|1|kp
Odhalení magie|Detect Magic|1|bkdphcw
Odhalení jedu a nemoci|Detect Poison and Disease|1|kdph
Převlek|Disguise Self|1|bcw
Božská přízeň|Divine Favor|1|p
Zapletení|Entangle|1|d
Rychlý ústup|Expeditious Retreat|1|cew
Vílí oheň|Faerie Fire|1|bd
Falešný život|False Life|1|cw
Pírkový pád|Feather Fall|1|bcw
Přivolání chowance|Find Familiar|1|w
Plovoucí disk|Floating Disk|1|w
Mlžný oblak|Fog Cloud|1|dhcw
Dobrobobule|Goodberry|1|dh
Mazivo|Grease|1|w
Naváděný blesk|Guiding Bolt|1|k
Léčivé slovo|Healing Word|1|bkd
Pekelné pokárání|Hellish Rebuke|1|e
Hrdinství|Heroism|1|bp
Strašlivý smích|Hideous Laughter|1|bw
Lovcovo znamení|Hunter's Mark|1|h
Identifikace|Identify|1|bw
Iluzorní písmo|Illusory Script|1|bew
Způsobení zranění|Inflict Wounds|1|k
Skok|Jump|1|dhcw
Dlouhý krok|Longstrider|1|bdhw
Mágova zbroj|Mage Armor|1|cw
Magická střela|Magic Missile|1|cw
Ochrana před zlem a dobrem|Protection from Evil and Good|1|kpew
Očištění jídla a pití|Purify Food and Drink|1|kdp
Útočiště|Sanctuary|1|k
Štít|Shield|1|cw
Štít víry|Shield of Faith|1|kp
Tichý obraz|Silent Image|1|bcw
Uspání|Sleep|1|bcw
Mluvení se zvířaty|Speak with Animals|1|bdh
Hromová vlna|Thunderwave|1|bdcw
Neviditelný sluha|Unseen Servant|1|bew
Kyselinový šíp|Acid Arrow|2|w
Pomoc|Aid|2|kp
Změna podoby|Alter Self|2|cw
Zvířecí posel|Animal Messenger|2|bdh
Tajemný zámek|Arcane Lock|2|w
Magická aura|Arcanist's Magic Aura|2|w
Věštba|Augury|2|k
Kůra|Barkskin|2|dh
Oslepení/ohlušení|Blindness/Deafness|2|bkcw
Rozmazání|Blur|2|cw
Uklidnění emocí|Calm Emotions|2|bk
Věčný plamen|Continual Flame|2|kw
Tma|Darkness|2|cew
Vidění ve tmě|Darkvision|2|dhcw
Odhalení myšlenek|Detect Thoughts|2|bcw
Posílení vlastnosti|Enhance Ability|2|bkdc
Zvětšení/zmenšení|Enlarge/Reduce|2|cw
Uchvácení|Enthrall|2|be
Nalezení oře|Find Steed|2|p
Nalezení pastí|Find Traps|2|kdh
Plamenná čepel|Flame Blade|2|d
Planoucí koule|Flaming Sphere|2|dw
Pokojný odpočinek|Gentle Repose|2|kw
Poryv větru|Gust of Wind|2|dcw
Rozžhavení kovu|Heat Metal|2|bd
Znehybnění osoby|Hold Person|2|bkdcew
Neviditelnost|Invisibility|2|bcew
Otevření|Knock|2|bcw
Menší navrácení|Lesser Restoration|2|bkdph
Levitace|Levitate|2|cw
Nalezení zvířat či rostlin|Locate Animals or Plants|2|bdh
Nalezení předmětu|Locate Object|2|bkdphw
Magická ústa|Magic Mouth|2|bw
Magická zbraň|Magic Weapon|2|pw
Zrcadlový obraz|Mirror Image|2|cew
Mlžný krok|Misty Step|2|cew
Měsíční paprsek|Moonbeam|2|d
Bez stopy|Pass without Trace|2|dh
Modlitba léčení|Prayer of Healing|2|k
Ochrana před jedem|Protection from Poison|2|kdph
Paprsek oslabení|Ray of Enfeeblement|2|ew
Provazový trik|Rope Trick|2|w
Spalující paprsek|Scorching Ray|2|cw
Spatření neviditelného|See Invisibility|2|bcw
Roztříštění|Shatter|2|bcew
Ticho|Silence|2|bkh
Pavoučí šplh|Spider Climb|2|cew
Ostnatý porost|Spike Growth|2|dh
Duchovní zbraň|Spiritual Weapon|2|k
Sugesce|Suggestion|2|bcew
Ochranné pouto|Warding Bond|2|k
Pavučina|Web|2|cw
Zóna pravdy|Zone of Truth|2|bkp
Oživení mrtvých|Animate Dead|3|kw
Maják naděje|Beacon of Hope|3|k
Uvalení kletby|Bestow Curse|3|bkw
Mžik|Blink|3|cw
Přivolání blesku|Call Lightning|3|d
Jasnozřivost|Clairvoyance|3|bkcw
Vyvolání zvířat|Conjure Animals|3|dh
Protikouzlo|Counterspell|3|cew
Vytvoření jídla a vody|Create Food and Water|3|kp
Denní světlo|Daylight|3|kdphc
Rozptýlení magie|Dispel Magic|3|bkdpcew
Strach|Fear|3|bcew
Ohnivá koule|Fireball|3|cw
Let|Fly|3|cew
Plynná podoba|Gaseous Form|3|cew
Ochranný glyf|Glyph of Warding|3|bkw
Zrychlení|Haste|3|cw
Hypnotický vzorec|Hypnotic Pattern|3|bcew
Blesk|Lightning Bolt|3|cw
Magický kruh|Magic Circle|3|kpew
Větší obraz|Major Image|3|bcew
Hromadné léčivé slovo|Mass Healing Word|3|k
Splynutí s kamenem|Meld into Stone|3|kd
Neodhalitelnost|Nondetection|3|bhw
Přízračný oř|Phantom Steed|3|w
Růst rostlin|Plant Growth|3|bdh
Ochrana před energií|Protection from Energy|3|kdhcw
Sejmutí kletby|Remove Curse|3|kpew
Oživení|Revivify|3|kp
Poselství|Sending|3|bkw
Plískanice|Sleet Storm|3|dcw
Zpomalení|Slow|3|cw
Mluvení s mrtvými|Speak with Dead|3|bk
Mluvení s rostlinami|Speak with Plants|3|bdh
Duchovní strážci|Spirit Guardians|3|k
Páchnoucí oblak|Stinking Cloud|3|bcw
Malá chýše|Tiny Hut|3|bw
Jazyky|Tongues|3|bkcew
Upíří dotek|Vampiric Touch|3|ew
Dýchání pod vodou|Water Breathing|3|dhcw
Chůze po vodě|Water Walk|3|kdhc
Větrná stěna|Wind Wall|3|dh
Tajemné oko|Arcane Eye|4|w
Vypuzení|Banishment|4|kpcew
Černá chapadla|Black Tentacles|4|w
Uvadnutí|Blight|4|dcew
Nutkání|Compulsion|4|b
Zmatení|Confusion|4|bdcw
Vyvolání menších elementálů|Conjure Minor Elementals|4|dw
Vyvolání lesních bytostí|Conjure Woodland Beings|4|dh
Ovládání vody|Control Water|4|kdw
Ochrana před smrtí|Death Ward|4|kp
Dimenzionální dveře|Dimension Door|4|bcew
Věštění|Divination|4|k
Ovládnutí zvířete|Dominate Beast|4|dc
Výroba|Fabricate|4|w
Věrný pes|Faithful Hound|4|w
Ohnivý štít|Fire Shield|4|w
Volnost pohybu|Freedom of Movement|4|bkdh
Obří hmyz|Giant Insect|4|d
Větší neviditelnost|Greater Invisibility|4|bcw
Strážce víry|Guardian of Faith|4|k
Halucinační terén|Hallucinatory Terrain|4|bdew
Ledová bouře|Ice Storm|4|dcw
Nalezení tvora|Locate Creature|4|bkdphw
Přízračný zabiják|Phantasmal Killer|4|w
Proměna|Polymorph|4|bdcw
Soukromá svatyně|Private Sanctum|4|w
Odolná koule|Resilient Sphere|4|w
Tajná truhla|Secret Chest|4|w
Tvarování kamene|Stone Shape|4|kdw
Kamenná kůže|Stoneskin|4|dhcw
Ohnivá stěna|Wall of Fire|4|dcw
Oživení předmětů|Animate Objects|5|bcw
Štít proti životu|Antilife Shell|5|d
Tajemná ruka|Arcane Hand|5|w
Probuzení|Awaken|5|bd
Smrtící oblak|Cloudkill|5|cw
Rozmluva s božstvem|Commune|5|k
Rozmluva s přírodou|Commune with Nature|5|dh
Mrazivý kužel|Cone of Cold|5|cw
Vyvolání elementála|Conjure Elemental|5|dw
Spojení s jinou sférou|Contact Other Plane|5|ew
Nákaza|Contagion|5|kd
Stvoření|Creation|5|cw
Zahnání zla a dobra|Dispel Evil and Good|5|kp
Ovládnutí osoby|Dominate Person|5|bcw
Sen|Dream|5|bew
Plamenný úder|Flame Strike|5|k
Úkol|Geas|5|bkdpw
Větší navrácení|Greater Restoration|5|bkd
Posvěcení|Hallow|5|k
Znehybnění nestvůry|Hold Monster|5|bcew
Hmyzí mor|Insect Plague|5|kdc
Vědění legend|Legend Lore|5|bkw
Hromadné léčení zranění|Mass Cure Wounds|5|bkd
Oklamání|Mislead|5|bw
Úprava paměti|Modify Memory|5|bw
Průchod zdí|Passwall|5|w
Sférické spoutání|Planar Binding|5|bkdew
Vzkříšení mrtvého|Raise Dead|5|bkp
Převtělení|Reincarnate|5|d
Sledování|Scrying|5|bkdew
Zdání|Seeming|5|bcw
Telekineze|Telekinesis|5|cw
Telepatické pouto|Telepathic Bond|5|w
Teleportační kruh|Teleportation Circle|5|bcw
Chůze stromy|Tree Stride|5|dh
Silová stěna|Wall of Force|5|w
Kamenná stěna|Wall of Stone|5|dcw
Bariéra čepelí|Blade Barrier|6|k
Řetězový blesk|Chain Lightning|6|cw
Kruh smrti|Circle of Death|6|cew
Vyvolání víl|Conjure Fey|6|de
Pojistka|Contingency|6|w
Vytvoření nemrtvého|Create Undead|6|kew
Rozpad|Disintegrate|6|cw
Zlý pohled|Eyebite|6|bcew
Nalezení cesty|Find the Path|6|bkd
Zkamenění|Flesh to Stone|6|ew
Zákaz|Forbiddance|6|k
Mrazivá koule|Freezing Sphere|6|w
Sféra nezranitelnosti|Globe of Invulnerability|6|cw
Stráže a ochrany|Guards and Wards|6|bw
Ublížení|Harm|6|k
Uzdravení|Heal|6|kd
Hostina hrdinů|Heroes' Feast|6|kd
Okamžité přivolání|Instant Summons|6|w
Neodolatelný tanec|Irresistible Dance|6|bw
Magická nádoba|Magic Jar|6|w
Hromadná sugesce|Mass Suggestion|6|bcew
Pohyb země|Move Earth|6|dcw
Sférický spojenec|Planar Ally|6|k
Naprogramovaná iluze|Programmed Illusion|6|bw
Sluneční paprsek|Sunbeam|6|dcw
Přesun rostlinami|Transport via Plants|6|d
Pravé vidění|True Seeing|6|bkcew
Ledová stěna|Wall of Ice|6|w
Trnitá stěna|Wall of Thorns|6|d
Chůze větrem|Wind Walk|6|d
Slovo návratu|Word of Recall|6|k
Tajemný meč|Arcane Sword|7|bw
Vyvolání nebešťana|Conjure Celestial|7|k
Opožděná ohnivá koule|Delayed Blast Fireball|7|cw
Božské slovo|Divine Word|7|k
Éteričnost|Etherealness|7|bkcew
Prst smrti|Finger of Death|7|cew
Ohnivá bouře|Fire Storm|7|kdc
Silová klec|Forcecage|7|bew
Velkolepé sídlo|Magnificent Mansion|7|bw
Tajemná fata morgána|Mirage Arcane|7|bdw
Přesun sférou|Plane Shift|7|kdcew
Duhová sprška|Prismatic Spray|7|cw
Promítnutý obraz|Project Image|7|bw
Regenerace|Regenerate|7|bkd
Zmrtvýchvstání|Resurrection|7|bk
Obrácení gravitace|Reverse Gravity|7|dcw
Ukrytí|Sequester|7|w
Simulakrum|Simulacrum|7|w
Symbol|Symbol|7|bkdw
Teleport|Teleport|7|bcw
Zvířecí podoby|Animal Shapes|8|d
Antimagické pole|Antimagic Field|8|kw
Antipatie/sympatie|Antipathy/Sympathy|8|dw
Klon|Clone|8|w
Ovládání počasí|Control Weather|8|kdw
Polosféra|Demiplane|8|ew
Ovládnutí nestvůry|Dominate Monster|8|bcew
Zemětřesení|Earthquake|8|kdc
Pomatení mysli|Feeblemind|8|bdew
Výmluvnost|Glibness|8|be
Svatá aura|Holy Aura|8|k
Žhavý oblak|Incendiary Cloud|8|cw
Bludiště|Maze|8|w
Prázdná mysl|Mind Blank|8|bw
Mocné slovo omráčení|Power Word Stun|8|bcew
Sluneční výbuch|Sunburst|8|dcw
Astrální projekce|Astral Projection|9|kew
Předvídavost|Foresight|9|bdew
Brána|Gate|9|kcw
Uvěznění|Imprisonment|9|ew
Hromadné uzdravení|Mass Heal|9|k
Meteorický roj|Meteor Swarm|9|cw
Mocné slovo smrti|Power Word Kill|9|bcew
Duhová stěna|Prismatic Wall|9|w
Změna tvaru|Shapechange|9|dw
Bouře pomsty|Storm of Vengeance|9|d
Zastavení času|Time Stop|9|cw
Pravá proměna|True Polymorph|9|bew
Pravé zmrtvýchvstání|True Resurrection|9|kd
Přízračný děs|Weird|9|w
Přání|Wish|9|cw
`;

export const SRD_SPELLS: SpellEntry[] = TABLE.trim().split('\n').map((line) => {
  const [name, en, lvl, codes] = line.split('|');
  return { name, en, level: Number(lvl), classes: [...codes].map((ch) => CODE[ch]) };
});

/** Seznam kouzel povolání z hesla rozšíření (řádky „| stupeň | název, název |“). */
function listFromRule(ruleId: string, classId: ClassId): SpellEntry[] {
  const rule = getRule(ruleId);
  if (!rule) return [];
  const out: SpellEntry[] = [];
  for (const line of rule.b.split('\n')) {
    const m = line.match(/^\|\s*(\d)\s*\|\s*(.+?)\s*\|\s*$/);
    if (!m) continue;
    for (const raw of m[2].split(',')) {
      const name = raw.replace(/\*/g, '').trim();
      const srd = SRD_SPELLS.find((s) => s.name === name);
      out.push({ name, en: srd?.en ?? '', level: Number(m[1]), classes: [classId] });
    }
  }
  return out;
}

/** Kouzla, ze kterých povolání vybírá. */
export function classSpellList(classId: ClassId): SpellEntry[] {
  if (classId === 'divutepec') return listFromRule('divutepec-kouzla', classId);
  return SRD_SPELLS.filter((s) => s.classes.includes(classId));
}
