import { describe, expect, it } from 'vitest';
import { nickToLogin } from '../src/web/login';

describe('přihlášení přezdívkou', () => {
  it('z přezdívky udělá přihlašovací adresu bez diakritiky', () => {
    expect(nickToLogin('Kuba')).toBe('kuba@hraci.kodex.invalid');
    expect(nickToLogin('  Šedý Vlk ')).toBe('sedy-vlk@hraci.kodex.invalid');
    expect(nickToLogin('Kúba')).toBe(nickToLogin('kuba'));
  });
  it('přezdívka bez písmen a číslic neprojde', () => {
    expect(nickToLogin('🐉 !!')).toBe('');
  });
});
