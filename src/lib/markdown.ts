/**
 * Parser jednoduchého markdownu používaného v heslech pravidel a v textech světa.
 *
 * Bloky: odstavce, "## " podnadpisy, "- " odrážky, "1. " číslované seznamy,
 * tabulky po řádcích "| a | b |" (první řádek je hlavička).
 * Řádkové prvky: **tučně**, *kurzíva*, odkazy [[cíl]] a [[cíl|text]].
 */

export type Inline =
  | { type: 'text'; value: string }
  | { type: 'bold'; children: Inline[] }
  | { type: 'italic'; children: Inline[] }
  | { type: 'link'; target: string; label: string | null };

export type Block =
  | { type: 'heading'; level: 2 | 3; children: Inline[] }
  | { type: 'paragraph'; children: Inline[] }
  | { type: 'ul'; items: Inline[][]; subs?: (Block | undefined)[] }
  | { type: 'ol'; start: number; items: Inline[][]; subs?: (Block | undefined)[] }
  | { type: 'table'; head: Inline[][]; rows: Inline[][][] };

/** Rozdělí řádek tabulky na buňky – svislítka uvnitř [[…|…]] ignoruje. */
export function splitTableRow(line: string): string[] {
  let s = line.trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|')) s = s.slice(0, -1);
  const cells: string[] = [];
  let cur = '';
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    if (s.startsWith('[[', i)) {
      depth++;
      cur += '[[';
      i++;
      continue;
    }
    if (s.startsWith(']]', i) && depth > 0) {
      depth--;
      cur += ']]';
      i++;
      continue;
    }
    const ch = s[i];
    if (ch === '|' && depth === 0) {
      cells.push(cur.trim());
      cur = '';
    } else cur += ch;
  }
  cells.push(cur.trim());
  return cells;
}

const isTableLine = (l: string) => /^\s*\|.*\|\s*$/.test(l);
const isSeparatorRow = (l: string) => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(l);
const UL_RE = /^\s*[-*]\s+(.*)$/;
const OL_RE = /^\s*(\d+)\.\s+(.*)$/;
const H_RE = /^(#{2,3})\s+(.*)$/;
const indentOf = (l: string) => l.length - l.trimStart().length;

export function parseBlocks(src: string): Block[] {
  const lines = src.replace(/\r\n?/g, '\n').split('\n');
  const blocks: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.trim() === '') {
      i++;
      continue;
    }
    const h = H_RE.exec(line);
    if (h) {
      blocks.push({ type: 'heading', level: h[1].length === 2 ? 2 : 3, children: parseInline(h[2].trim()) });
      i++;
      continue;
    }
    if (isTableLine(line)) {
      const rowsRaw: string[] = [];
      while (i < lines.length && isTableLine(lines[i])) {
        if (!isSeparatorRow(lines[i])) rowsRaw.push(lines[i]);
        i++;
      }
      const cells = rowsRaw.map((r) => splitTableRow(r).map((c) => parseInline(c)));
      const width = Math.max(...cells.map((r) => r.length));
      const pad = (r: Inline[][]) => {
        while (r.length < width) r.push([]);
        return r;
      };
      blocks.push({ type: 'table', head: pad(cells[0] ?? []), rows: cells.slice(1).map(pad) });
      continue;
    }
    if (UL_RE.test(line) || OL_RE.test(line)) {
      // seznam; odsazené položky pod položkou tvoří vnořený seznam
      const ordered = !UL_RE.test(line);
      const re = ordered ? OL_RE : UL_RE;
      const base = indentOf(line);
      const items: Inline[][] = [];
      const subs: (Block | undefined)[] = [];
      while (i < lines.length && lines[i].trim() !== '') {
        const l = lines[i];
        const ind = indentOf(l);
        if (ind > base && items.length > 0 && (UL_RE.test(l) || OL_RE.test(l))) {
          const nested: string[] = [];
          while (i < lines.length && lines[i].trim() !== '' && indentOf(lines[i]) > base) nested.push(lines[i++]);
          const cut = Math.min(...nested.map(indentOf));
          subs[items.length - 1] = parseBlocks(nested.map((n) => n.slice(cut)).join('\n'))[0];
          continue;
        }
        if (ind !== base || !re.test(l)) break;
        const m = re.exec(l)!;
        items.push(parseInline(ordered ? m[2] : m[1]));
        i++;
      }
      const start = ordered ? parseInt(OL_RE.exec(line)![1], 10) : 0;
      const extra = subs.length ? { subs } : {};
      blocks.push(ordered ? { type: 'ol', start, items, ...extra } : { type: 'ul', items, ...extra });
      continue;
    }
    // odstavec: spojí po sobě jdoucí „obyčejné“ řádky
    const para: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !H_RE.test(lines[i]) &&
      !isTableLine(lines[i]) &&
      !UL_RE.test(lines[i]) &&
      !OL_RE.test(lines[i])
    ) {
      para.push(lines[i].trim());
      i++;
    }
    blocks.push({ type: 'paragraph', children: parseInline(para.join(' ')) });
  }
  return blocks;
}

/** Najde uzavírací „*“ kurzívy, která není součástí „**“. */
function findItalicClose(s: string, from: number): number {
  for (let j = from; j < s.length; j++) {
    if (s.startsWith('[[', j)) {
      const close = s.indexOf(']]', j + 2);
      if (close >= 0) {
        j = close + 1;
        continue;
      }
    }
    if (s[j] === '*') {
      if (s[j + 1] === '*') {
        // přeskoč celé tučné **…**
        const close = s.indexOf('**', j + 2);
        if (close < 0) return -1;
        j = close + 1;
        continue;
      }
      return j;
    }
  }
  return -1;
}

/** Najde uzavírací „**“, přeskočí odkazy. */
function findBoldClose(s: string, from: number): number {
  for (let j = from; j < s.length - 1; j++) {
    if (s.startsWith('[[', j)) {
      const close = s.indexOf(']]', j + 2);
      if (close >= 0) {
        j = close + 1;
        continue;
      }
    }
    if (s.startsWith('**', j)) return j;
  }
  return -1;
}

export function parseInline(s: string): Inline[] {
  const out: Inline[] = [];
  let buf = '';
  const flush = () => {
    if (buf) out.push({ type: 'text', value: buf });
    buf = '';
  };
  let i = 0;
  while (i < s.length) {
    if (s.startsWith('[[', i)) {
      const close = s.indexOf(']]', i + 2);
      if (close > i + 2) {
        const inner = s.slice(i + 2, close);
        const bar = inner.indexOf('|');
        const target = (bar >= 0 ? inner.slice(0, bar) : inner).trim();
        const label = bar >= 0 ? inner.slice(bar + 1).trim() : null;
        if (target) {
          flush();
          out.push({ type: 'link', target, label: label || null });
          i = close + 2;
          continue;
        }
      }
    }
    if (s.startsWith('**', i)) {
      const close = findBoldClose(s, i + 2);
      if (close > i + 2) {
        flush();
        out.push({ type: 'bold', children: parseInline(s.slice(i + 2, close)) });
        i = close + 2;
        continue;
      }
    } else if (s[i] === '*' && s[i + 1] !== ' ' && s[i + 1] !== undefined) {
      const close = findItalicClose(s, i + 1);
      if (close > i + 1) {
        flush();
        out.push({ type: 'italic', children: parseInline(s.slice(i + 1, close)) });
        i = close + 1;
        continue;
      }
    }
    buf += s[i];
    i++;
  }
  flush();
  return out;
}

/** Všechny cíle odkazů [[…]] v textu (v pořadí výskytu). */
export function extractLinks(src: string): { target: string; label: string | null }[] {
  const out: { target: string; label: string | null }[] = [];
  for (const m of src.matchAll(/\[\[([^\]]+?)\]\]/g)) {
    const inner = m[1];
    const bar = inner.indexOf('|');
    const target = (bar >= 0 ? inner.slice(0, bar) : inner).trim();
    const label = bar >= 0 ? inner.slice(bar + 1).trim() : null;
    if (target) out.push({ target, label: label || null });
  }
  return out;
}

/**
 * Převede markdown na prostý text (pro úryvky a vyhledávání).
 * `linkText` určí, co se zobrazí místo [[cíl]] bez popisku.
 */
export function toPlainText(src: string, linkText: (target: string) => string = (t) => t): string {
  return src
    .replace(/\[\[([^\]]+?)\]\]/g, (_, inner: string) => {
      const bar = inner.indexOf('|');
      return bar >= 0 ? inner.slice(bar + 1).trim() : linkText(inner.trim());
    })
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*\s][^*]*)\*/g, '$1')
    .replace(/^#{1,3}\s+/gm, '')
    .replace(/^\s*[-*]\s+/gm, '• ')
    .split('\n')
    .map((l) => (isTableLine(l) ? splitTableRow(l).filter(Boolean).join(' · ') : l))
    .join('\n');
}
