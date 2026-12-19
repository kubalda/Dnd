import { describe, expect, test } from 'vitest';
import { SAMPLE_CHARACTER } from '../src/lib/sampleCharacter';
import { spellCard } from '../src/lib/character/spellCard';

describe('kartičky kouzel', () => {
  const c = SAMPLE_CHARACTER();
  test('magická střela ukazuje silové zranění', () => {
    const i = spellCard(c, { name: 'Magická střela', level: 1 });
    expect(i.hex.value).toBe('1k4+1');
    expect(i.art).toBe('s:bolt:force');
    expect(i.kind).toBe('sk-zak');
    expect(i.right?.text).toBe('36 m');
  });
  test('trik bez kostek ukazuje trik', () => {
    const i = spellCard(c, { name: 'Světlo', level: 0 });
    expect(i.cost).toBe('T');
    expect(i.left?.text).toBe('akce');
  });
  test('neznámé kouzlo nespadne', () => {
    expect(spellCard(c, { name: 'Neexistující', level: 3 }).text).toMatch(/není/);
  });
});
