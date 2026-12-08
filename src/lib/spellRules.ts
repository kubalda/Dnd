import text from '../data/kouzla.txt?raw';
import { SRD_SPELLS, spellRuleId } from './character/spellTable';
import type { ClassId } from './character/data';
import type { Rule } from './rules';

const SCHOOL: Record<string, string> = {
  zak: 'zaklínání', odv: 'odvrhování', oca: 'očarování', ilu: 'iluze',
  nek: 'nekromancie', pri: 'přivolávání', ves: 'věštění', pre: 'přeměna',
};

const CLASS_LINK: Record<ClassId, string> = {
  bard: '[[povolani-bard|bard]]', klerik: '[[povolani-klerik|klerik]]', druid: '[[povolani-druid|druid]]',
  paladin: '[[povolani-paladin|paladin]]', hranicar: '[[povolani-hranicar|hraničář]]', carodej: '[[povolani-carodej|čaroděj]]',
  cernokneznik: '[[povolani-cernokneznik|černokněžník]]', kouzelnik: '[[povolani-kouzelnik|kouzelník]]',
  barbar: 'barbar', bojovnik: 'bojovník', mnich: 'mnich', tulak: 'tulák', divutepec: 'divutepec',
};

/**
 * Hesla kouzel ze souboru src/data/kouzla.txt. Blok začíná řádkem
 * `@ Název | škola | doba seslání [R] | dosah | složky | trvání` (trvání „S …“ = soustředění),
 * následuje text. Stupeň a povolání se doplní ze seznamu SRD.
 */
export function parseSpellRules(src: string): Rule[] {
  const out: Rule[] = [];
  for (const block of src.split(/^@ /m).slice(1)) {
    const [head, ...rest] = block.split('\n');
    const [name, school, time, range, comp, dur] = head.split('|').map((x) => x.trim());
    const meta = SRD_SPELLS.find((s) => s.name === name);
    if (!meta) throw new Error(`Kouzlo „${name}“ není v seznamu SRD.`);
    const ritual = / R$/.test(time);
    const conc = dur.startsWith('S ');
    const lvl = meta.level === 0 ? `Trik ${SCHOOL[school]}` : `${meta.level}. stupeň, ${SCHOOL[school]}`;
    const head2 = `*${lvl}${ritual ? ' (rituál)' : ''}.* **Doba:** ${time.replace(/ R$/, '')}. **Dosah:** ${range}. **Komponenty:** ${comp}. **Trvání:** ${conc ? `[[soustredeni|soustředění]], až ${dur.slice(2)}` : dur}.`;
    const body = rest.join('\n').trim();
    const keys = [meta.level === 0 ? 'trik' : `${meta.level}. stupeň`, SCHOOL[school], ritual ? 'rituál' : '', conc ? 'soustředění' : '', meta.en.toLowerCase()].filter(Boolean).join(', ');
    out.push({
      id: spellRuleId(name), t: name, c: 'Kouzla', en: meta.en, k: keys,
      b: `${head2}\n\n${body}\n\n**Mají:** ${meta.classes.map((c) => CLASS_LINK[c]).join(', ')}.`,
    });
  }
  return out;
}

export const SPELL_RULES: Rule[] = parseSpellRules(text);
