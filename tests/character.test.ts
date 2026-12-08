import { describe, expect, it } from 'vitest';
import {
  abilityMod, armorClass, asiPoints, equipmentList, expertiseCount, fightingStyleOptions, finalAbilities, languageChoiceCount, derive, extraSkillCount, fixedSkills, maxHitPoints, newCharacter, pactSlots, pointBuyCost,
  proficiencyBonus, roll4d6, spellAttackBonus, spellSaveDC, spellSlots, weaponAttack, type Character,
} from '../src/lib/character/calc';
import { WEAPON_BY_ID } from '../src/lib/character/data';

function char(patch: Partial<Character>): Character {
  return { ...newCharacter('t'), ...patch };
}

describe('oprava vlastnosti', () => {
  it('odpovídá tabulce', () => {
    const table: [number, number][] = [[1, -5], [2, -4], [3, -4], [8, -1], [9, -1], [10, 0], [11, 0], [12, 1], [15, 2], [18, 4], [20, 5], [30, 10]];
    for (const [score, mod] of table) expect(abilityMod(score)).toBe(mod);
  });
});

describe('zdatnostní bonus', () => {
  it('roste po 4 úrovních', () => {
    expect([1, 4, 5, 8, 9, 12, 13, 16, 17, 20].map(proficiencyBonus)).toEqual([2, 2, 3, 3, 4, 4, 5, 5, 6, 6]);
  });
  it('omezí úroveň na 1–20', () => {
    expect(proficiencyBonus(0)).toBe(2);
    expect(proficiencyBonus(25)).toBe(6);
  });
});

describe('životy', () => {
  it('1. úroveň = maximum kostky + ODL', () => {
    expect(maxHitPoints({ hitDie: 10, level: 1, conMod: 2 })).toBe(12);
    expect(maxHitPoints({ hitDie: 6, level: 1, conMod: -1 })).toBe(5);
  });
  it('další úrovně = průměr zaokrouhlený nahoru + ODL', () => {
    // bojovník k10, ODL +2: 12 + 4 × (6 + 2) = 44
    expect(maxHitPoints({ hitDie: 10, level: 5, conMod: 2 })).toBe(44);
    // barbar k12, ODL +3: 15 + 2 × (7 + 3) = 35
    expect(maxHitPoints({ hitDie: 12, level: 3, conMod: 3 })).toBe(35);
  });
  it('trpaslík a dračí čaroděj +1 za úroveň', () => {
    expect(maxHitPoints({ hitDie: 6, level: 4, conMod: 1, perLevelBonus: 1 })).toBe(7 + 3 * 5 + 4);
    const dwarfSorc = derive(char({ race: 'trpaslik', classId: 'carodej', level: 2, abilityMethod: 'pointbuy', pointBuy: { sil: 8, obr: 8, odl: 14, int: 8, mdr: 8, cha: 8 } }));
    // ODL 14 + 2 = 16 → +3; k6: 9 + (4 + 3) = 16, +2 za úroveň (rasa i linie) × 2 = 20
    expect(dwarfSorc.hp).toBe(20);
  });
  it('alespoň 1 život za úroveň', () => {
    expect(maxHitPoints({ hitDie: 6, level: 3, conMod: -5 })).toBe(3);
  });
});

describe('obranné číslo', () => {
  const base = { armorId: '', shield: false, classId: 'bojovnik' as const, dexMod: 3, conMod: 2, wisMod: 1 };
  it('bez zbroje 10 + OBR', () => expect(armorClass(base).ac).toBe(13));
  it('lehká zbroj + plná OBR', () => expect(armorClass({ ...base, armorId: 'kozena' }).ac).toBe(14));
  it('střední zbroj max +2 OBR', () => expect(armorClass({ ...base, armorId: 'supinova' }).ac).toBe(16));
  it('těžká zbroj bez OBR', () => expect(armorClass({ ...base, armorId: 'platova' }).ac).toBe(18));
  it('štít +2 a bojový styl Obrana +1', () => {
    expect(armorClass({ ...base, armorId: 'dratena', shield: true }).ac).toBe(18);
    expect(armorClass({ ...base, armorId: 'dratena', shield: true, fightingStyle: 'obrana' }).ac).toBe(19);
  });
  it('Obrana se bez zbroje nepočítá', () => expect(armorClass({ ...base, fightingStyle: 'obrana' }).ac).toBe(13));
  it('barbar 10 + OBR + ODL (se štítem)', () => {
    expect(armorClass({ ...base, classId: 'barbar' }).ac).toBe(15);
    expect(armorClass({ ...base, classId: 'barbar', shield: true }).ac).toBe(17);
  });
  it('mnich 10 + OBR + MDR, štít ruší', () => {
    expect(armorClass({ ...base, classId: 'mnich', wisMod: 3 }).ac).toBe(16);
    expect(armorClass({ ...base, classId: 'mnich', wisMod: 3, shield: true }).ac).toBe(15);
  });
  it('dračí čaroděj 13 + OBR', () => expect(armorClass({ ...base, classId: 'carodej' }).ac).toBe(16));
});

describe('útoky', () => {
  const p = { strMod: 1, dexMod: 3, prof: 2, proficient: true };
  it('finesa použije vyšší ze SIL/OBR', () => {
    const a = weaponAttack({ ...p, weapon: WEAPON_BY_ID['rapir'] });
    expect(a.ability).toBe('obr');
    expect(a.toHit).toBe(5);
    expect(a.damage).toBe('1k8+3 bodné');
    const b = weaponAttack({ ...p, strMod: 4, weapon: WEAPON_BY_ID['dyka'] });
    expect(b.ability).toBe('sil');
    expect(b.toHit).toBe(6);
  });
  it('na blízko bez finesy = SIL', () => {
    const a = weaponAttack({ ...p, weapon: WEAPON_BY_ID['dlouhy-mec'] });
    expect(a.toHit).toBe(3);
    expect(a.damage).toBe('1k8+1 sečné');
  });
  it('dálková = OBR, Lukostřelba +2', () => {
    expect(weaponAttack({ ...p, strMod: 4, weapon: WEAPON_BY_ID['dlouhy-luk'] }).toHit).toBe(5);
    expect(weaponAttack({ ...p, weapon: WEAPON_BY_ID['dlouhy-luk'], fightingStyle: 'lukostrelba' }).toHit).toBe(7);
  });
  it('bez zdatnosti se ZB nepřičítá', () => {
    expect(weaponAttack({ ...p, proficient: false, weapon: WEAPON_BY_ID['obourucni-mec'] }).toHit).toBe(1);
  });
  it('Souboj +2 ke zranění jednoruční zbraní', () => {
    expect(weaponAttack({ ...p, strMod: 3, weapon: WEAPON_BY_ID['dlouhy-mec'], fightingStyle: 'souboj' }).damage).toBe('1k8+5 sečné');
  });
  it('mnich smí u mnišských zbraní použít OBR', () => {
    expect(weaponAttack({ ...p, weapon: WEAPON_BY_ID['hul'], classId: 'mnich' }).ability).toBe('obr');
  });
});

describe('kouzla', () => {
  it('SO a útočná oprava', () => {
    expect(spellSaveDC(2, 3)).toBe(13);
    expect(spellAttackBonus(2, 3)).toBe(5);
    expect(spellSaveDC(6, 5)).toBe(19);
  });
  it('pozice plného sesilatele', () => {
    expect(spellSlots('full', 1)).toEqual([2]);
    expect(spellSlots('full', 3)).toEqual([4, 2]);
    expect(spellSlots('full', 5)).toEqual([4, 3, 2]);
    expect(spellSlots('full', 20)).toEqual([4, 3, 3, 3, 3, 2, 2, 1, 1]);
  });
  it('poloviční sesilatel od 2. úrovně', () => {
    expect(spellSlots('half', 1)).toEqual([]);
    expect(spellSlots('half', 2)).toEqual([2]);
    expect(spellSlots('half', 5)).toEqual([4, 2]);
    expect(spellSlots('half', 9)).toEqual([4, 3, 2]);
    expect(spellSlots('half', 20)).toEqual([4, 3, 3, 3, 2]);
  });
  it('paktová magie', () => {
    expect(pactSlots(1)).toEqual({ count: 1, slotLevel: 1 });
    expect(pactSlots(2)).toEqual({ count: 2, slotLevel: 1 });
    expect(pactSlots(5)).toEqual({ count: 2, slotLevel: 3 });
    expect(pactSlots(11)).toEqual({ count: 3, slotLevel: 5 });
    expect(pactSlots(17)).toEqual({ count: 4, slotLevel: 5 });
    expect(spellSlots('pact', 3)).toEqual([0, 2]);
  });
  it('kouzelník 1. úrovně: SO 8 + ZB + INT', () => {
    const d = derive(char({ classId: 'kouzelnik', race: 'gnom', abilityMethod: 'standard', stdAssign: { int: 0, odl: 1, obr: 2, mdr: 3, cha: 4, sil: 5 } }));
    // INT 15 + 2 = 17 → +3; SO = 8 + 2 + 3
    expect(d.spell?.dc).toBe(13);
    expect(d.spell?.attack).toBe(5);
    expect(d.spell?.slots).toEqual([2]);
  });
  it('paladin 1. úrovně ještě nesesílá', () => {
    expect(derive(char({ classId: 'paladin' })).spell).toBeUndefined();
    expect(derive(char({ classId: 'paladin', level: 2 })).spell?.slots).toEqual([2]);
  });
});

describe('vlastnosti', () => {
  it('nákup bodů', () => {
    expect(pointBuyCost({ sil: 15, obr: 15, odl: 15, int: 8, mdr: 8, cha: 8 })).toBe(27);
    expect(pointBuyCost({ sil: 8, obr: 8, odl: 8, int: 8, mdr: 8, cha: 8 })).toBe(0);
    expect(pointBuyCost({ sil: 14, obr: 14, odl: 13, int: 12, mdr: 10, cha: 10 })).toBe(7 + 7 + 5 + 4 + 2 + 2);
  });
  it('4k6 škrtá nejnižší kostku', () => {
    const seq = [0.0, 0.99, 0.5, 0.2]; // 1, 6, 4, 2
    let i = 0;
    const r = roll4d6(() => seq[i++]);
    expect(r.dice).toEqual([1, 6, 4, 2]);
    expect(r.total).toBe(12);
  });
  it('rasové bonusy (půlelf +1 ke dvěma dle volby)', () => {
    const d = derive(char({ race: 'pulelf', halfElfAbilities: ['obr', 'odl'], abilityMethod: 'pointbuy', pointBuy: { sil: 8, obr: 14, odl: 14, int: 8, mdr: 8, cha: 15 } }));
    expect(d.abilities).toMatchObject({ obr: 15, odl: 15, cha: 17 });
  });
});

describe('dovednosti a souhrn', () => {
  it('překryv rasy a zázemí dává náhradní dovednost', () => {
    const c = char({ race: 'pulork', background: 'vojak' }); // oba dávají Zastrašování
    expect(extraSkillCount(c)).toBe(1);
    expect(fixedSkills(c).get('zastrasovani')).toBe('rasa');
  });
  it('odbornost tuláka a pasivní Vnímání', () => {
    const c = char({
      classId: 'tulak', race: 'elf', background: 'kriminalnik', classSkills: ['akrobacie', 'vhled', 'patrani', 'sikovnost-rukou'],
      expertise: ['vnimani', 'nenapadnost'], abilityMethod: 'standard', stdAssign: { obr: 0, mdr: 1, odl: 2, int: 3, cha: 4, sil: 5 },
    });
    const d = derive(c);
    // MDR 14 → +2, Vnímání z rasy + odbornost: 2 + 2 + 2 = 6 → pasivní 16
    expect(d.skills.find((s) => s.id === 'vnimani')!.total).toBe(6);
    expect(d.passivePerception).toBe(16);
    expect(d.initiative).toBe(3); // OBR 15 + 2 = 17
    expect(d.saves.obr.proficient).toBe(true);
  });
  it('bojovník: drátěná + štít + Obrana, hlavní útok', () => {
    const d = derive(char({ stdAssign: { sil: 0, odl: 1, obr: 2, mdr: 3, cha: 4, int: 5 } }));
    expect(d.ac).toBe(19);
    expect(d.hp).toBe(10 + 2); // ODL 14 + 1 (člověk) = 15 → +2
    expect(d.mainAttack?.name).toBe('Dlouhý meč');
    expect(d.mainAttack?.toHit).toBe(3 + 2); // SIL 16 → +3
  });
  it('drakorozený: dechová zbraň', () => {
    const d = derive(char({ race: 'drakorozeny', dragonAncestry: 'zeleny', level: 6 }));
    expect(d.breath?.dice).toBe('3k6');
    expect(d.breath?.save).toBe('odl');
  });
  it('nesplněný požadavek na SIL zpomalí (kromě trpaslíka)', () => {
    const weak = { stdAssign: { int: 0, odl: 1, obr: 2, mdr: 3, cha: 4, sil: 5 }, armor: 'platova' };
    expect(derive(char(weak)).speed).toBe(6);
    expect(derive(char({ ...weak, race: 'trpaslik' })).speed).toBe(7.5);
  });
});

describe('poddruhy ras', () => {
  it('lesní elf má rychlost 10,5 m a MDR +1', () => {
    const d = derive(char({ race: 'elf-lesni', armor: '', abilityMethod: 'pointbuy', pointBuy: { sil: 8, obr: 15, odl: 8, int: 8, mdr: 13, cha: 8 } }));
    expect(d.speed).toBe(10.5);
    expect(d.abilities.obr).toBe(17);
    expect(d.abilities.mdr).toBe(14);
  });
  it('horský trpaslík: SIL +2, ODL +2, bez +1 života za úroveň', () => {
    const d = derive(char({ race: 'trpaslik-horsky', classId: 'bojovnik', level: 3, abilityMethod: 'pointbuy', pointBuy: { sil: 15, obr: 8, odl: 14, int: 8, mdr: 8, cha: 8 } }));
    expect(d.abilities.sil).toBe(17);
    expect(d.abilities.odl).toBe(16);
    expect(d.hp).toBe(10 + 3 + 2 * (6 + 3));
  });
  it('drow je zdatný s rapírem a ruční kuší', () => {
    const d = derive(char({ race: 'elf-drow', classId: 'kouzelnik', weapons: ['rapir', 'rucni-kuse'] }));
    expect(d.attacks).toHaveLength(2);
    expect(d.attacks.some((a) => a.note?.includes('bez zdatnosti'))).toBe(false);
  });
  it('rasové triky útočí sesílací vlastností poddruhu', () => {
    const spells = [{ name: 'Ohnivý šíp', level: 0 }];
    const base = { classId: 'bojovnik' as const, abilityMethod: 'pointbuy' as const, pointBuy: { sil: 8, obr: 8, odl: 8, int: 14, mdr: 8, cha: 8 } };
    const high = derive(char({ ...base, race: 'elf', spells }));
    expect(high.attacks.find((a) => a.name === 'Ohnivý šíp')!.ability).toBe('int');
    const drow = derive(char({ ...base, race: 'elf-drow', spells }));
    expect(drow.attacks.find((a) => a.name === 'Ohnivý šíp')!.ability).toBe('cha');
  });
});

describe('výchozí zbraně', () => {
  it('nepřekračují maximum povolání', async () => {
    const { CLASSES } = await import('../src/lib/character/data');
    for (const c of CLASSES) expect(c.defaults.weapons.length, c.id).toBeLessThanOrEqual(c.maxWeapons);
  });
});

describe('počty triků a kouzel', () => {
  it('odpovídají tabulkám povolání', async () => {
    const { spellLimits, newCharacter } = await import('../src/lib/character/calc');
    const mk = (classId: string, level: number) => ({ ...newCharacter('x'), classId, level } as never);
    expect(spellLimits(mk('carodej', 1))).toMatchObject({ cantrips: 4, spells: 2, maxLevel: 1, prepared: false });
    expect(spellLimits(mk('bard', 10))).toMatchObject({ cantrips: 4, spells: 14, maxLevel: 5 });
    expect(spellLimits(mk('cernokneznik', 5))).toMatchObject({ cantrips: 3, spells: 6, maxLevel: 3 });
    expect(spellLimits(mk('hranicar', 1))).toMatchObject({ cantrips: 0, spells: 0, maxLevel: 0 });
    expect(spellLimits(mk('paladin', 1))!.spells).toBe(0);
    expect(spellLimits(mk('klerik', 1))).toMatchObject({ cantrips: 3, prepared: true });
    expect(spellLimits(mk('bojovnik', 5))).toBeUndefined();
  });
});

describe('schopnosti podle úrovně', () => {
  it('zvýšení vlastností: běžně 4., 8.…; bojovník navíc 6. a 14., tulák 10.', () => {
    expect(asiPoints({ classId: 'kouzelnik', level: 3 })).toBe(0);
    expect(asiPoints({ classId: 'kouzelnik', level: 4 })).toBe(2);
    expect(asiPoints({ classId: 'bojovnik', level: 6 })).toBe(4);
    expect(asiPoints({ classId: 'tulak', level: 10 })).toBe(6);
    expect(asiPoints({ classId: 'bard', level: 20 })).toBe(10);
  });
  it('zvýšení se přičte k vlastnosti', () => {
    const c = { ...newCharacter('x'), level: 4, asi: { sil: 2 } };
    expect(finalAbilities(c).sil).toBe(finalAbilities({ ...c, asi: {} }).sil + 2);
  });
  it('bojový styl: bojovník od 1., paladin a hraničář od 2. úrovně', () => {
    expect(fightingStyleOptions({ classId: 'bojovnik', level: 1 })).toHaveLength(6);
    expect(fightingStyleOptions({ classId: 'paladin', level: 1 })).toHaveLength(0);
    expect(fightingStyleOptions({ classId: 'paladin', level: 2 })).not.toContain('lukostrelba');
    expect(fightingStyleOptions({ classId: 'hranicar', level: 2 })).toContain('lukostrelba');
  });
  it('odbornost: tulák 2/4, bard od 3. úrovně 2/4', () => {
    expect(expertiseCount({ classId: 'tulak', level: 1 })).toBe(2);
    expect(expertiseCount({ classId: 'tulak', level: 6 })).toBe(4);
    expect(expertiseCount({ classId: 'bard', level: 2 })).toBe(0);
    expect(expertiseCount({ classId: 'bard', level: 3 })).toBe(2);
    expect(expertiseCount({ classId: 'bard', level: 10 })).toBe(4);
  });
  it('jazyky: člověk 1 + akolyta 2', () => {
    expect(languageChoiceCount({ race: 'clovek', background: 'akolyta' })).toBe(3);
    expect(languageChoiceCount({ race: 'trpaslik', background: 'vojak' })).toBe(0);
  });
  it('výbava: při hodu na zlaťáky odpadá balíček povolání', () => {
    const c = newCharacter('x');
    expect(equipmentList(c).join()).toContain('výbava do podzemí');
    expect(equipmentList({ ...c, money: '120' }).join()).not.toContain('výbava do podzemí');
  });
});

describe('seznam kouzel', () => {
  it('každé povolání sesilatele má kouzla ze SRD', async () => {
    const { classSpellList, SRD_SPELLS } = await import('../src/lib/character/spells');
    expect(SRD_SPELLS.length).toBeGreaterThan(300);
    expect(classSpellList('kouzelnik').some((s) => s.en === 'Fireball')).toBe(true);
    expect(classSpellList('klerik').some((s) => s.en === 'Fireball')).toBe(false);
    expect(classSpellList('paladin').every((s) => s.level >= 1 && s.level <= 5)).toBe(true);
    expect(classSpellList('hranicar').some((s) => s.level === 0)).toBe(false);
  });
});

describe('postup na úroveň', () => {
  it('hozené životy nahradí průměr jen na dané úrovni', () => {
    const base = { hitDie: 8, level: 3, conMod: 2 };
    expect(maxHitPoints(base)).toBe(10 + 7 + 7);
    expect(maxHitPoints({ ...base, rolls: { 2: 1 } })).toBe(10 + 3 + 7);
    expect(maxHitPoints({ ...base, conMod: -3, rolls: { 2: 1, 3: 2 } })).toBe(5 + 1 + 1);
  });
});

describe('schopnosti podle úrovně a podtřídy', () => {
  it('barbar na 20. úrovni: SIL a ODL +4 (Prvotní šampion), rychlý pohyb +3 m', async () => {
    const { capstoneBonus } = await import('../src/lib/character/calc');
    const b19 = char({ classId: 'barbar', level: 19 });
    const b20 = { ...b19, level: 20 };
    expect(finalAbilities(b20).sil - finalAbilities(b19).sil).toBe(4);
    expect(capstoneBonus(b20)).toEqual({ sil: 4, odl: 4 });
    expect(derive(b20).speed).toBe(derive({ ...b19, level: 4 }).speed + 3);
  });
  it('mnich: kostka Bojových umění a pohyb bez zbroje rostou s úrovní', () => {
    const m = (level: number) => derive(char({ classId: 'mnich', level, armor: '', shield: false }));
    expect(m(1).attacks.find((a) => a.name === 'Úder beze zbraně')!.damage).toMatch(/^1k4/);
    expect(m(17).attacks.find((a) => a.name === 'Úder beze zbraně')!.damage).toMatch(/^1k10/);
    expect(m(18).speed - m(1).speed).toBe(9);
  });
  it('čaroděj jiné podtřídy nemá bonusy dračí linie; klerik bez těžké domény nemá těžkou zbroj', async () => {
    const { classArmor } = await import('../src/lib/character/calc');
    const dr = char({ classId: 'carodej', level: 5, armor: '', subclass: 'carodej-draci' });
    const wild = { ...dr, subclass: 'carodej-divoka-magie' };
    expect(derive(dr).hp - derive(wild).hp).toBe(5);
    expect(derive(dr).ac - derive(wild).ac).toBe(3);
    expect(classArmor({ classId: 'klerik', subclass: 'klerik-znalost' })).not.toContain('heavy');
    expect(classArmor({ classId: 'klerik', subclass: 'klerik-zivot' })).toContain('heavy');
    expect(classArmor({ classId: 'klerik', subclass: '' })).toContain('heavy');
  });
});
