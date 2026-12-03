/**
 * Práce s českým textem: normalizace (bez diakritiky, malá písmena),
 * tokenizace a jednoduchý stemming (odříznutí pádové koncovky).
 */

/** Odstraní diakritiku a převede na malá písmena. „Vranově“ → „vranove“. */
export function normalize(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

/** Slovo = posloupnost písmen a číslic (Unicode). */
const WORD_RE = /[\p{L}\p{N}]+/gu;

export interface Token {
  /** původní podoba slova v textu */
  raw: string;
  /** normalizovaná podoba */
  norm: string;
  start: number;
  end: number;
}

export function tokenize(text: string): Token[] {
  const out: Token[] = [];
  for (const m of text.matchAll(WORD_RE)) {
    const start = m.index ?? 0;
    out.push({ raw: m[0], norm: normalize(m[0]), start, end: start + m[0].length });
  }
  return out;
}

/** Slova (normalizovaná) bez pozic. */
export function words(text: string): string[] {
  return tokenize(text).map((t) => t.norm);
}

/**
 * Běžné české koncovky (bez diakritiky), od nejdelších.
 * Stemmer odřízne nejdelší z nich, pokud zůstane aspoň MIN_STEM znaků.
 */
const SUFFIXES = [
  'atech', 'etech', 'itech',
  'ovych', 'ovymi', 'ovou', 'ovem', 'ove', 'ovi', 'ovy', 'ova', 'ovu', 'ovo',
  'ami', 'emi', 'ach', 'ech', 'ich', 'ych', 'ymi', 'imi', 'eho', 'emu', 'ymu', 'imu', 'ata', 'aty', 'ete', 'eti',
  'ou', 'em', 'om', 'um', 'am', 'im', 'ym', 'ho', 'mu',
  'a', 'e', 'i', 'o', 'u', 'y',
];
const MIN_STEM = 3;

/**
 * Kmen slova: normalizované slovo bez pádové koncovky.
 * „lucerna“, „lucerny“, „lucerně“, „lucernou“ → „lucern“.
 */
export function stem(word: string): string {
  const w = normalize(word);
  if (w.length <= MIN_STEM) return w;
  for (const suf of SUFFIXES) {
    if (w.endsWith(suf) && w.length - suf.length >= MIN_STEM) {
      return w.slice(0, -suf.length);
    }
  }
  return w;
}

/**
 * Varianty kmene pro vlastní jména – řeší pohyblivé „e“
 * („Kamenec“ → „Kamence“, „Marek“ → „Markem“, „Pavel“ → „Pavla“).
 */
export function stemVariants(word: string): string[] {
  const s = stem(word);
  const out = [s];
  const m = /^(.*[^aeiouy])e([klcnrz])$/.exec(s);
  if (m && m[1].length >= 2) out.push(m[1] + m[2]);
  return out;
}

/**
 * Shoda slova textu s hledaným slovem.
 * Hledaný výraz se ostemuje a porovnává se začátek slova – najde tak
 * i jiné pády („lucerna“ → „lucerny“, „lucerně“) i rozepsaná slova („ohn“ → „ohnivá“).
 */
export function wordMatchesQuery(tokenNorm: string, queryStems: string[]): boolean {
  for (const q of queryStems) {
    if (q.length === 0) continue;
    if (tokenNorm.startsWith(q)) return true;
    // „lucernami“ hledané jako „lucern“ (kmen) – obráceně: kmen tokenu je prefix dotazu
    const ts = stem(tokenNorm);
    if (q.length >= 4 && ts.length >= 4 && q.startsWith(ts)) return true;
  }
  return false;
}

/** Připraví hledaná slova: normalizace + kmen (+ varianty). */
export function queryStems(query: string): string[][] {
  return words(query)
    .filter((w) => w.length > 0)
    .map((w) => {
      const v = stemVariants(w);
      // krátké dotazy (1–2 znaky) nechme beze změny
      return w.length <= 2 ? [w] : Array.from(new Set(v));
    });
}

/** Je „tail“ přijatelná pádová koncovka? Pro automatické prolinkování jmen. */
export function isInflectionTail(tail: string): boolean {
  if (tail.length === 0) return true;
  if (tail.length > 4) return false;
  return /^[aeiouy]/.test(tail) || tail === 'ch' || tail === 'm' || tail === 'mi';
}

/**
 * Shoda slova textu s jedním slovem jména (přísnější než u hledání):
 * slovo musí začínat kmenem jména a zbytek musí vypadat jako koncovka.
 * Vrací délku „zbytku“ (menší = přesnější), nebo -1.
 */
export function nameWordMatch(tokenNorm: string, nameWord: string): number {
  const nw = normalize(nameWord);
  if (tokenNorm === nw) return 0;
  let best = -1;
  for (const s of stemVariants(nameWord)) {
    if (s.length < 3) continue;
    if (!tokenNorm.startsWith(s)) continue;
    const tail = tokenNorm.slice(s.length);
    if (!isInflectionTail(tail)) continue;
    const score = tail.length + (s.length < nw.length ? 0.5 : 0);
    if (best < 0 || score < best) best = score;
  }
  return best;
}

export function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** České skloňování počtu: 1 záznam, 2 záznamy, 5 záznamů. */
export function plural(n: number, one: string, few: string, many: string): string {
  if (n === 1) return `${n} ${one}`;
  if (n >= 2 && n <= 4) return `${n} ${few}`;
  return `${n} ${many}`;
}

/** Bezpečné ID ze jména. */
export function slugify(s: string): string {
  return (
    normalize(s)
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'zaznam'
  );
}

/** Formát opravy: +2, −1, +0 (s typografickým minusem). */
export function fmtMod(n: number): string {
  return n >= 0 ? `+${n}` : `−${Math.abs(n)}`;
}
