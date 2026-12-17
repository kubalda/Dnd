import { describe, expect, it } from 'vitest';
import { derive, newCharacter } from '../src/lib/character/calc';
import { type PlayState, addItem, applyDamage, applyHealing, currentHp, initialPlay, longRest, setTemp, shortRest, spendHitDie, totalCopper } from '../src/lib/character/play';

const mk = (patch = {}) => ({ ...newCharacter('p'), level: 4, ...patch });

describe('herní deník', () => {
  it('výchozí stav: plné životy, výbava v inventáři, zlaťáky ze zázemí', () => {
    const c = mk();
    const p = initialPlay(c);
    expect(currentHp(c, p)).toBe(derive(c).hp);
    expect(p.items.length).toBeGreaterThan(0);
    expect(p.coins.zl).toBeGreaterThan(0);
  });
  it('zranění bere nejdřív dočasné životy, nejníž na 0', () => {
    const c = mk();
    const max = derive(c).hp;
    let p = setTemp(initialPlay(c), 5);
    p = applyDamage(c, p, 7);
    expect(p.temp).toBe(0);
    expect(currentHp(c, p)).toBe(max - 2);
    p = applyDamage(c, p, 999);
    expect(currentHp(c, p)).toBe(0);
  });
  it('léčení nepřesáhne maximum a nuluje hody proti smrti', () => {
    const c = mk();
    let p = { ...applyDamage(c, initialPlay(c), 999), deathFail: 2 };
    p = applyHealing(c, p, 3);
    expect(currentHp(c, p)).toBe(3);
    expect(p.deathFail).toBe(0);
    expect(currentHp(c, applyHealing(c, p, 999))).toBe(derive(c).hp);
  });
  it('kostky životů a dlouhý odpočinek', () => {
    const c = mk({ level: 5 });
    let p = applyDamage(c, initialPlay(c), 20);
    p = spendHitDie(c, p, 4);
    p = spendHitDie(c, p, 4);
    p = spendHitDie(c, p, 4);
    expect(p.hdUsed).toBe(3);
    p = { ...p, slotsUsed: [2, 1] };
    p = longRest(c, p);
    expect(currentHp(c, p)).toBe(derive(c).hp);
    expect(p.slotsUsed).toEqual([]);
    expect(p.hdUsed).toBe(1); // vrací se polovina (2)
  });
  it('krátký odpočinek obnoví jen paktové pozice', () => {
    const p0 = { ...initialPlay(mk()), slotsUsed: [1] };
    expect(shortRest(mk({ classId: 'cernokneznik' }), p0).slotsUsed).toEqual([]);
    expect(shortRest(mk({ classId: 'kouzelnik' }), p0).slotsUsed).toEqual([1]);
  });
  it('předměty ze světa se slučují podle záznamu', () => {
    let p: PlayState = { ...initialPlay(mk()), items: [] };
    p = addItem(p, 'Meč osudu', 1, { worldId: 'w1' });
    p = addItem(p, 'Meč osudu', 1, { worldId: 'w1' });
    p = addItem(p, 'lano', 2);
    expect(p.items).toHaveLength(2);
    expect(p.items[0].qty).toBe(2);
    expect(totalCopper({ md: 5, st: 1, el: 1, zl: 2, pl: 1 })).toBe(1265);
  });
});

describe('ukázková postava', () => {
  it('splňuje všechna pravidla tvorby', async () => {
    const { SAMPLE_CHARACTER } = await import('../src/lib/sampleCharacter');
    const { checklist } = await import('../src/pages/Builder');
    const c = SAMPLE_CHARACTER();
    expect(checklist(c)).toEqual([]);
    expect(derive(c).hp).toBeGreaterThan(10);
  });
});

describe('nosnost a výstroj', () => {
  it('nosnost = Síla × 7,5 kg a výbava má hmotnost', async () => {
    const { load, wornCharacter } = await import('../src/lib/character/play');
    const { finalAbilities } = await import('../src/lib/character/calc');
    const c = mk({ classId: 'bojovnik', armor: 'dratena', shield: true });
    const p = initialPlay(c);
    const l = load(c, p);
    expect(l.capacity).toBe(finalAbilities(c).sil * 7.5);
    expect(l.carried).toBeGreaterThan(27.5 + 3); // drátěná + štít
    const ac = derive(c).ac;
    expect(derive(wornCharacter(c, { ...p, shieldOff: true })).ac).toBe(ac - 2);
  });
  it('odhad hmotnosti podle názvu', async () => {
    const { guessWeight } = await import('../src/lib/character/weights');
    expect(guessWeight('Kožená zbroj')).toBe(5);
    expect(guessWeight('lano (15 m)')).toBe(5);
    expect(guessWeight('výbava průzkumníka')).toBe(29.5);
    expect(guessWeight('Meč osudu')).toBeUndefined();
  });
});

describe('inventář: výbava na postavě a ostatní věci', () => {
  it('nahoru dá nošenou zbroj, štít a zbraně, zbytek pod čáru', async () => {
    const { splitInventory, getPlay } = await import('../src/lib/character/play');
    const { SAMPLE_CHARACTER } = await import('../src/lib/sampleCharacter');
    const c = { ...SAMPLE_CHARACTER(), armor: 'kozena', shield: true, weapons: ['dlouhy-mec'] };
    const p = { ...getPlay(c), items: [
      { id: 'a', name: 'mapa', qty: 1 }, { id: 'b', name: 'kožená zbroj', qty: 1 }, { id: 'c', name: 'ochočená myš', qty: 1 },
      { id: 'd', name: 'Dlouhý meč', qty: 1 }, { id: 'e', name: 'štít', qty: 1 },
    ] };
    const { gear, rest } = splitInventory(c, p);
    expect(gear.map((i) => i.id)).toEqual(['b', 'd', 'e']);
    expect(rest.map((i) => i.id)).toEqual(['a', 'c']);
    expect(splitInventory(c, { ...p, armorOff: true, shieldOff: true }).gear.map((i) => i.id)).toEqual(['d']);
  });

  it('obléct jde jen zbroj a štít z inventáře', async () => {
    const { getPlay, wornCharacter, ownedArmors, ownsShield } = await import('../src/lib/character/play');
    const { SAMPLE_CHARACTER } = await import('../src/lib/sampleCharacter');
    const { derive } = await import('../src/lib/character/calc');
    const c = { ...SAMPLE_CHARACTER(), armor: 'kozena', shield: true };
    const full = { ...getPlay(c), armorOff: false, shieldOff: false, items: [{ id: 'm', name: 'mapa', qty: 1 }, { id: 'k', name: 'kožená zbroj', qty: 1 }, { id: 's', name: 'štít', qty: 1 }] };
    expect(wornCharacter(c, full)).toMatchObject({ armor: 'kozena', shield: true });
    const empty = { ...full, items: full.items.filter((i) => !/zbroj|štít/i.test(i.name)) };
    expect(ownedArmors(empty)).toEqual([]);
    expect(ownsShield(empty)).toBe(false);
    expect(wornCharacter(c, empty)).toMatchObject({ armor: '', shield: false });
    expect(derive(wornCharacter(c, empty)).ac).toBeLessThan(derive(wornCharacter(c, full)).ac);
    // jiná zbroj z inventáře se dá obléct
    const plate = { ...empty, items: [...empty.items, { id: 'x', name: 'Plátová zbroj', qty: 1 }], armorId: 'platova' };
    expect(ownedArmors(plate)).toEqual(['platova']);
    expect(wornCharacter(c, plate).armor).toBe('platova');
    expect(wornCharacter(c, { ...plate, armorOff: true }).armor).toBe('');
  });
});
