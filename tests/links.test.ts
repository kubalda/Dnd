import { describe, expect, it } from 'vitest';
import { brokenRuleLinks, RULES } from '../src/lib/rules';
import { parseBlocks, parseInline, splitTableRow } from '../src/lib/markdown';

describe('pravidla', () => {
  it('obsahují 105 hesel s unikátními id', () => {
    expect(RULES.length).toBe(105);
    expect(new Set(RULES.map((r) => r.id)).size).toBe(105);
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
