/**
 * Přihlašuje se přezdívkou. Služba účtů ale chce e-mail, takže ho z přezdívky
 * odvodíme na vyhrazené doméně .invalid, kam nikdy nic nedojde.
 */
export function nickToLogin(nick: string): string {
  const slug = nick
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return slug ? `${slug}@hraci.kodex.invalid` : '';
}
