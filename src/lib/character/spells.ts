import type { ClassId } from './data';
import { getRule } from '../rules';
import { SRD_SPELLS, type SpellEntry } from './spellTable';

export { SRD_SPELLS, spellRuleId, type SpellEntry } from './spellTable';

/** Seznam kouzel povolání z hesla rozšíření (řádky „| stupeň | název, název |“). */
function listFromRule(ruleId: string, classId: ClassId): SpellEntry[] {
  const rule = getRule(ruleId);
  if (!rule) return [];
  const out: SpellEntry[] = [];
  for (const line of rule.b.split('\n')) {
    const m = line.match(/^\|\s*(\d)\s*\|\s*(.+?)\s*\|\s*$/);
    if (!m) continue;
    for (const raw of m[2].split(',')) {
      const name = raw.replace(/\*/g, '').trim();
      const srd = SRD_SPELLS.find((s) => s.name === name);
      out.push({ name, en: srd?.en ?? '', level: Number(m[1]), classes: [classId] });
    }
  }
  return out;
}

/** Kouzla, ze kterých povolání vybírá. */
export function classSpellList(classId: ClassId): SpellEntry[] {
  if (classId === 'divutepec') return listFromRule('divutepec-kouzla', classId);
  return SRD_SPELLS.filter((s) => s.classes.includes(classId));
}
