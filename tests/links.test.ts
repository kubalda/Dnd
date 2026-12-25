import { describe, expect, it } from 'vitest';
import { BASE_RULES, brokenRuleLinks, mergeRules, RULES } from '../src/lib/rules';
import { SPELL_RULES } from '../src/lib/spellRules';
import { MONSTER_RULES } from '../src/lib/bestiary';
import { SRD_SPELLS, spellRuleId } from '../src/lib/character/spellTable';
import { parseBlocks, parseInline, splitTableRow } from '../src/lib/markdown';

describe('pravidla', () => {
  it('SRD obsahuje 106 hesel (5.1) + Aasimar (5.2) a hesla všech kouzel s unikátními id', () => {
    expect(BASE_RULES.filter((r) => !SPELL_RULES.includes(r) && !MONSTER_RULES.includes(r)).length).toBe(107);
    expect(new Set(BASE_RULES.map((r) => r.id)).size).toBe(BASE_RULES.length);
  });
  it('každé kouzlo SRD má heslo', () => {
    const ids = new Set(BASE_RULES.map((r) => r.id));
    expect(SRD_SPELLS.filter((s) => !ids.has(spellRuleId(s.name))).map((s) => s.name)).toEqual([]);
  });
  it('rozšíření nemá duplicitní id', () => {
    expect(new Set(RULES.map((r) => r.id)).size).toBe(RULES.length);
  });
  it('rozšíření nahradí heslo se stejným id a nové zařadí za „po“', () => {
    const base = [{ id: 'a', t: 'A', c: 'X', en: '', k: '', b: '' }, { id: 'b', t: 'B', c: 'X', en: '', k: '', b: '' }];
    const m = mergeRules(base, [{ id: 'b', t: 'B2', c: 'X', en: '', k: '', b: '' }, { id: 'a2', t: 'A2', c: 'X', en: '', k: '', b: '', po: 'a' }, { id: 'z', t: 'Z', c: 'Y', en: '', k: '', b: '' }]);
    expect(m.map((r) => r.id)).toEqual(['a', 'a2', 'b', 'z']);
    expect(m[2].t).toBe('B2');
  });
  it('všechny odkazy [[…]] vedou na existující hesla', () => {
    expect(brokenRuleLinks()).toEqual([]);
  });
});

describe('markdown', () => {
  it('rozdělí řádek tabulky i s odkazem obsahujícím svislítko', () => {
    expect(splitTableRow('| a | [[x|y]] b | c |')).toEqual(['a', '[[x|y]] b', 'c']);
  });
  it('vnořené tučné s odkazem', () => {
    const n = parseInline('**[[videni-a-svetlo|Vidění ve tmě]]** do 18 m');
    expect(n[0].type).toBe('bold');
    expect(n[1]).toEqual({ type: 'text', value: ' do 18 m' });
  });
  it('bloky', () => {
    const b = parseBlocks('## Nadpis\nOdstavec\npokračuje.\n\n- a\n- b\n\n1. jedna\n2. dvě\n\n| H | I |\n| 1 | 2 |');
    expect(b.map((x) => x.type)).toEqual(['heading', 'paragraph', 'ul', 'ol', 'table']);
  });
  it('každé heslo se rozparsuje', () => {
    for (const r of RULES) expect(parseBlocks(r.b).length).toBeGreaterThan(0);
  });
});

describe('návaznost dat průvodce na pravidla', () => {
  it('každá rasa a povolání má heslo a výchozí výbava je z hesla', async () => {
    const { CLASSES, RACES } = await import('../src/lib/character/data');
    const { RULE_BY_ID } = await import('../src/lib/rules');
    // poddruhy mimo SRD mají heslo jen s balíčkem rozšíření
    for (const r of RACES) if (!r.source) expect(RULE_BY_ID.has(r.ruleId)).toBe(true);
    for (const c of CLASSES) {
      expect(RULE_BY_ID.has(c.ruleId)).toBe(true);
      expect(RULE_BY_ID.get(c.ruleId)!.b).toContain(c.defaults.gear);
    }
  });
  it('bonusy, rychlost a velikost ras odpovídají heslům', async () => {
    const { RACES, ABILITY_INFO } = await import('../src/lib/character/data');
    const { RULE_BY_ID } = await import('../src/lib/rules');
    for (const r of RACES) {
      if (!RULE_BY_ID.has(r.ruleId)) continue;
      const b = RULE_BY_ID.get(r.ruleId)!.b;
      const head = /\*\*Vlastnosti:\*\*\s*([^.]+)\./.exec(b)![1];
      if (r.id === 'clovek') expect(head).toContain('+1 ke všem');
      else for (const [a, v] of Object.entries(r.bonuses)) expect(head, r.id).toContain(`${ABILITY_INFO[a as keyof typeof ABILITY_INFO].short} +${v}`);
      expect(b, r.id).toContain(`**Rychlost:** ${String(r.speed).replace('.', ',')} m`);
      expect(b, r.id).toContain(`**Velikost:** ${r.size}`);
      if (r.source) expect(b, r.id).toContain(r.source.startsWith('SRD 5.2') ? 'SRD 5.2' : 'mimo SRD 5.1');
    }
  });
  it('každá základní rasa s poddruhy má všechny poddruhy v pravidlech i v průvodci', async () => {
    const { RACES } = await import('../src/lib/character/data');
    const count = (base: string) => RACES.filter((r) => r.base === base).length;
    expect(count('Elf')).toBe(3);
    expect(count('Trpaslík')).toBe(3);
    expect(count('Půlčík')).toBe(3);
    expect(count('Gnóm')).toBe(3);
  });
});

describe('vnořené seznamy', () => {
  it('odsazené položky patří pod předchozí položku', () => {
    const b = parseBlocks('- a\n - b\n - c\n- d\n 1. x\n 2. y\n\ntext');
    expect(b[0].type).toBe('ul');
    if (b[0].type !== 'ul') return;
    expect(b[0].items.length).toBe(2);
    expect(b[0].subs?.[0]?.type).toBe('ul');
    expect(b[0].subs?.[1]?.type).toBe('ol');
    expect(b[1].type).toBe('paragraph');
  });
});
