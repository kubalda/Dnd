import { getRule, type Rule } from '../rules';
import type { ClassId } from './data';

/** Úroveň, na které si povolání volí podtřídu (pravidla 5e). */
export const SUBCLASS_LEVEL: Record<ClassId, number> = {
  barbar: 3, bard: 3, bojovnik: 3, carodej: 1, cernokneznik: 1, druid: 2,
  hranicar: 3, klerik: 1, kouzelnik: 2, mnich: 3, paladin: 3, tulak: 3, divutepec: 3,
};

export interface SubclassOption { id: string; name: string; source: string }
export interface LevelFeature { level: number; text: string }

/** Heslo s postupem 1.–20. úrovně; existuje jen se soukromým rozšířením. */
export function progressionRule(classId: ClassId): Rule | undefined {
  return getRule(`${classId}-postup`);
}

const cells = (line: string) => line.trim().replace(/^\||\|$/g, '').split('|').map((s) => s.trim());

/** Schopnosti z tabulky postupu pro úrovně 2…level (1. úroveň popisuje heslo povolání). */
export function levelFeatures(classId: ClassId, level: number): LevelFeature[] {
  const r = progressionRule(classId);
  if (!r) return [];
  const lines = r.b.split('\n');
  const head = lines.findIndex((l) => l.startsWith('|') && /Úroveň/.test(l) && /Schopnosti/.test(l));
  if (head < 0) return [];
  const col = cells(lines[head]).indexOf('Schopnosti');
  const out: LevelFeature[] = [];
  for (let i = head + 1; i < lines.length && lines[i].startsWith('|'); i++) {
    const row = cells(lines[i]);
    const lv = parseInt(row[0], 10);
    const text = row[col] ?? '';
    if (lv >= 2 && lv <= level && text && text !== '—' && text !== '–') out.push({ level: lv, text });
  }
  return out;
}

/** Podtřídy z přehledové tabulky v hesle postupu: řádky „| [[id|Název]] | zdroj | … |“. */
export function subclassOptions(classId: ClassId): SubclassOption[] {
  const r = progressionRule(classId);
  if (!r) return [];
  const out: SubclassOption[] = [];
  for (const line of r.b.split('\n')) {
    const m = /^\|\s*\[\[([^|\]]+)\|([^\]]+)\]\]\s*\|\s*([^|]*)\|/.exec(line);
    if (m && getRule(m[1])) out.push({ id: m[1], name: m[2].trim(), source: m[3].trim() });
  }
  return out;
}

export interface FeatureDetail { level: number; name: string; text: string; sub?: boolean }

/** Odrážky „- **N. Název:** popis“ z hesla postupu nebo podtřídy. */
function bullets(r: Rule | undefined, sub = false): FeatureDetail[] {
  if (!r) return [];
  const out: FeatureDetail[] = [];
  for (const line of r.b.split('\n')) {
    const m = /^- \*\*(\d+)\.\s*([^:*]+?):\*\*\s*(.*)$/.exec(line.trim());
    if (m) out.push({ level: +m[1], name: m[2].trim(), text: m[3].trim(), sub });
  }
  return out;
}

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

/**
 * Schopnosti 2.–level. úrovně s popisem: z tabulky postupu, doplněné o text z odrážek
 * a o konkrétní schopnosti zvolené podtřídy (místo obecného „Schopnost tradice“ apod.).
 */
export function featureDetails(classId: ClassId, subclass: string | undefined, level: number): FeatureDetail[] {
  const table = levelFeatures(classId, level);
  const cls = bullets(progressionRule(classId));
  const sub = subclass && level >= SUBCLASS_LEVEL[classId] ? bullets(getRule(subclass), true) : [];
  const out: FeatureDetail[] = [];
  out.push(...sub.filter((b) => b.level === 1));
  for (let L = 2; L <= level; L++) {
    const subHere = sub.filter((b) => b.level === L);
    for (const f of table.filter((t) => t.level === L)) {
      for (const raw of f.text.split(/,\s*(?![^()]*\))/)) {
        const name = raw.trim();
        if (!name) continue;
        if (subHere.length && /^schopnost\b/i.test(name)) continue;
        const det = cls.find((b) => b.level === L && norm(b.name) === norm(name.replace(/\[\[[^|\]]*\|?|\]\]/g, '')));
        out.push({ level: L, name, text: det?.text ?? '' });
      }
    }
    out.push(...subHere);
  }
  return out;
}
