import { describe, expect, it } from 'vitest';
import { brokenRuleLinks, RULES } from '../src/lib/rules';
import { parseBlocks, parseInline, splitTableRow } from '../src/lib/markdown';

describe('pravidla', () => {
  it('obsahují 113 hesel s unikátními id (105 původních + 8 poddruhů ras)', () => {
    expect(RULES.length).toBe(113);
    expect(new Set(RULES.map((r) => r.id)).size).toBe(113);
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
    for (const r of RACES) expect(RULE_BY_ID.has(r.ruleId)).toBe(true);
    for (const c of CLASSES) {
      expect(RULE_BY_ID.has(c.ruleId)).toBe(true);
      expect(RULE_BY_ID.get(c.ruleId)!.b).toContain(c.defaults.gear);
    }
  });
  it('bonusy, rychlost a velikost ras odpovídají heslům', async () => {
    const { RACES, ABILITY_INFO } = await import('../src/lib/character/data');
    const { RULE_BY_ID } = await import('../src/lib/rules');
    for (const r of RACES) {
      const b = RULE_BY_ID.get(r.ruleId)!.b;
      const head = /\*\*Vlastnosti:\*\*\s*([^.]+)\./.exec(b)![1];
      if (r.id === 'clovek') expect(head).toContain('+1 ke všem');
      else for (const [a, v] of Object.entries(r.bonuses)) expect(head, r.id).toContain(`${ABILITY_INFO[a as keyof typeof ABILITY_INFO].short} +${v}`);
      expect(b, r.id).toContain(`**Rychlost:** ${String(r.speed).replace('.', ',')} m`);
      expect(b, r.id).toContain(`**Velikost:** ${r.size}`);
      if (r.source) expect(b, r.id).toContain('mimo SRD 5.1');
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
