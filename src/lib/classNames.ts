/** Povolání se v kodexu jmenují anglicky (český název zůstává jako klíčové slovo pro hledání). */
export const CLASS_EN: Record<string, string> = {
  Barbar: 'Barbarian',
  Bard: 'Bard',
  Bojovník: 'Fighter',
  Čaroděj: 'Sorcerer',
  Černokněžník: 'Warlock',
  Druid: 'Druid',
  Hraničář: 'Ranger',
  Klerik: 'Cleric',
  Kouzelník: 'Wizard',
  Mnich: 'Monk',
  Paladin: 'Paladin',
  Tulák: 'Rogue',
  Divutepec: 'Artificer',
};

/** Přejmenuje povolání v nadpisu a kategorii hesla („Tulák: postup…“ → „Rogue: postup…“). */
export function englishClassRule<T extends { t: string; c: string; k: string }>(r: T): T {
  const cz = r.c === 'Povolání' ? r.t : CLASS_EN[r.c] ? r.c : '';
  const en = CLASS_EN[cz];
  if (!en || en === cz) return r;
  const t = r.t === cz ? en : r.t.startsWith(cz + ':') ? en + r.t.slice(cz.length) : r.t;
  return { ...r, t, c: r.c === cz ? en : r.c, k: r.k ? `${r.k}, ${cz.toLowerCase()}` : cz.toLowerCase() };
}
