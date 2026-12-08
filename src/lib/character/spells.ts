import type { ClassId } from './data';
import { getRule, RULES } from '../rules';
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

/** Kouzla z balíčku rozšíření (hesla kategorie Kouzla se zdrojem): stupeň z úvodu, povolání z řádku „Mají:“. */
export const PACK_SPELLS: SpellEntry[] = RULES.filter((r) => r.c === 'Kouzla' && r.z && r.id.startsWith('kouzlo-')).flatMap((r) => {
  const m = /^\*(?:Trik|(\d)\. stupeň)/.exec(r.b);
  const has = /\*\*Mají:\*\*(.*)$/m.exec(r.b);
  if (!m || !has) return [];
  const classes = [...has[1].matchAll(/\[\[povolani-([a-z]+)\|/g)].map((x) => x[1] as ClassId);
  return [{ name: r.t, en: r.en, level: m[1] ? Number(m[1]) : 0, classes }];
});

/** Kouzla, ze kterých povolání vybírá (SRD a případně knihy z rozšíření), seřazená podle názvu. */
export function classSpellList(classId: ClassId): SpellEntry[] {
  if (classId === 'divutepec') return listFromRule('divutepec-kouzla', classId);
  const srd = new Set(SRD_SPELLS.map((s) => s.name));
  return [...SRD_SPELLS, ...PACK_SPELLS.filter((s) => !srd.has(s.name))]
    .filter((s) => s.classes.includes(classId))
    .sort((a, b) => a.name.localeCompare(b.name, 'cs'));
}
