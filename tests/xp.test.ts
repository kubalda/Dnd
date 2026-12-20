import { describe, expect, test } from 'vitest';
import { canLevelUp, levelForXp, nextLevelXp, parseXp, splitXp, xpProgress } from '../src/lib/character/xp';

describe('zkušenosti', () => {
  test('hranice úrovní podle Příručky hráče', () => {
    expect(levelForXp(0)).toBe(1);
    expect(levelForXp(299)).toBe(1);
    expect(levelForXp(300)).toBe(2);
    expect(levelForXp(6500)).toBe(5);
    expect(levelForXp(355000)).toBe(20);
    expect(nextLevelXp(3)).toBe(2700);
    expect(nextLevelXp(20)).toBeUndefined();
  });
  test('postup jen se zkušenostmi', () => {
    expect(canLevelUp(1, 299)).toBe(false);
    expect(canLevelUp(1, 300)).toBe(true);
    expect(canLevelUp(3, 1200)).toBe(false);
    expect(canLevelUp(20, 999999)).toBe(false);
  });
  test('dělení odměny a čtení starého pole', () => {
    expect(splitXp(1000, 3)).toBe(333);
    expect(splitXp(100, 0)).toBe(0);
    expect(parseXp('1 200 ZK')).toBe(1200);
    expect(parseXp('')).toBe(0);
    expect(xpProgress(3, 1800)).toBeCloseTo(0.5);
  });
});
