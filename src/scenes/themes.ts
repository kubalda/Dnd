/**
 * TABULKA TÉMA → POZADÍ
 *
 * Pozadí se vybírá podle toho, co je otevřené. Tabulka se prochází shora
 * dolů a vyhrává PRVNÍ řádek, který odpovídá. Rozšíření = přidat řádek.
 *
 *   kind: 'rule'      – konkrétní heslo pravidel (id)
 *   kind: 'class'     – povolání v tvorbě postavy (id povolání)
 *   kind: 'race'      – rasa (id), použije se, když není zvolené povolání
 *   kind: 'keyword'   – regulární výraz nad normalizovaným textem
 *                       (bez diakritiky, malá písmena): název, přezdívky,
 *                       klíčová slova; u záznamů světa pak i text
 *   kind: 'worldType' – typ záznamu světa
 *   kind: 'category'  – kategorie pravidel
 *   kind: 'page'      – stránka aplikace (domov, pravidla, svet, hledat, postavy, bestiar, zaloha)
 */
import { normalize } from '../lib/text';
import type { SceneId } from './scenes';

export type ThemeRow =
  | { kind: 'rule'; ids: string[]; scene: SceneId }
  | { kind: 'class'; ids: string[]; scene: SceneId }
  | { kind: 'race'; ids: string[]; scene: SceneId }
  | { kind: 'keyword'; re: RegExp; scene: SceneId }
  | { kind: 'worldType'; ids: string[]; scene: SceneId }
  | { kind: 'category'; ids: string[]; scene: SceneId }
  | { kind: 'page'; ids: string[]; scene: SceneId };

export const THEME_TABLE: ThemeRow[] = [
  // --- konkrétní hesla ---
  { kind: 'rule', ids: ['kouzlo-ohniva-koule', 'kouzlo-ohnivy-sip'], scene: 'fire' },
  { kind: 'rule', ids: ['rasa-drakorozeny'], scene: 'dragon' },
  { kind: 'rule', ids: ['kouzlo-svetlo', 'kouzlo-leceni-zraneni'], scene: 'temple' },
  { kind: 'rule', ids: ['kouzlo-uspani', 'stav-bezvedomi'], scene: 'campfire' },
  { kind: 'rule', ids: ['kouzlo-magicka-strela', 'kouzlo-stit', 'seznam-kouzel'], scene: 'arcane' },
  { kind: 'rule', ids: ['rasa-elf', 'rasa-elf-lesni', 'rasa-pulelf', 'rasa-gnom-lesni', 'rasa-pulcik-duchomudr'], scene: 'forest' },
  { kind: 'rule', ids: ['rasa-elf-drow', 'rasa-trpaslik-duergar', 'rasa-gnom-svirfneblin'], scene: 'mountains' },
  { kind: 'rule', ids: ['rasa-trpaslik', 'rasa-trpaslik-horsky', 'videni-a-svetlo'], scene: 'mountains' },
  { kind: 'rule', ids: ['rasa-pulcik', 'rasa-pulcik-statny', 'rasa-gnom'], scene: 'valley' },
  { kind: 'rule', ids: ['rasa-tiefling'], scene: 'portal' },
  { kind: 'rule', ids: ['rasa-pulork'], scene: 'battle' },
  { kind: 'rule', ids: ['rasa-clovek', 'rasy', 'presvedceni'], scene: 'castle-dawn' },
  { kind: 'rule', ids: ['skakani', 'pady'], scene: 'snow-mountains' },
  { kind: 'rule', ids: ['skryvani', 'stav-neviditelny'], scene: 'night-roofs' },
  { kind: 'rule', ids: ['zazemi', 'inspirace'], scene: 'tavern' },
  { kind: 'rule', ids: ['povolani-barbar'], scene: 'snow-mountains' },
  { kind: 'rule', ids: ['povolani-bard'], scene: 'tavern' },
  { kind: 'rule', ids: ['povolani-bojovnik', 'povolani'], scene: 'battle' },
  { kind: 'rule', ids: ['povolani-carodej'], scene: 'storm' },
  { kind: 'rule', ids: ['povolani-cernokneznik'], scene: 'portal' },
  { kind: 'rule', ids: ['povolani-druid'], scene: 'forest' },
  { kind: 'rule', ids: ['povolani-hranicar'], scene: 'river' },
  { kind: 'rule', ids: ['povolani-klerik'], scene: 'temple' },
  { kind: 'rule', ids: ['povolani-kouzelnik'], scene: 'wizard-tower' },
  { kind: 'rule', ids: ['povolani-mnich'], scene: 'monastery' },
  { kind: 'rule', ids: ['povolani-paladin'], scene: 'castle-dawn' },
  { kind: 'rule', ids: ['povolani-tulak'], scene: 'night-roofs' },

  // --- povolání v tvorbě postavy ---
  { kind: 'class', ids: ['tulak'], scene: 'night-roofs' },
  { kind: 'class', ids: ['kouzelnik'], scene: 'wizard-tower' },
  { kind: 'class', ids: ['barbar'], scene: 'snow-mountains' },
  { kind: 'class', ids: ['bard'], scene: 'tavern' },
  { kind: 'class', ids: ['bojovnik'], scene: 'battle' },
  { kind: 'class', ids: ['carodej'], scene: 'storm' },
  { kind: 'class', ids: ['cernokneznik'], scene: 'portal' },
  { kind: 'class', ids: ['druid'], scene: 'forest' },
  { kind: 'class', ids: ['hranicar'], scene: 'river' },
  { kind: 'class', ids: ['klerik'], scene: 'temple' },
  { kind: 'class', ids: ['mnich'], scene: 'monastery' },
  { kind: 'class', ids: ['paladin'], scene: 'castle-dawn' },

  // --- rasa (v tvorbě postavy, dokud není zvolené povolání) ---
  { kind: 'race', ids: ['drakorozeny'], scene: 'dragon' },
  { kind: 'race', ids: ['elf', 'elf-lesni', 'pulelf', 'gnom-lesni', 'pulcik-duchomudr'], scene: 'forest' },
  { kind: 'race', ids: ['trpaslik', 'trpaslik-horsky', 'trpaslik-duergar', 'elf-drow', 'gnom-svirfneblin'], scene: 'mountains' },
  { kind: 'race', ids: ['tiefling'], scene: 'portal' },

  // --- klíčová slova (název, přezdívky, klíčová slova, text) ---
  { kind: 'keyword', re: /\b(ohn|ohen|plamen|zhar|vyhen|spal)/, scene: 'fire' },
  { kind: 'keyword', re: /\b(drak|drac|wyrm)/, scene: 'dragon' },
  { kind: 'keyword', re: /\b(rek[aouy]|rece|rekou|potok|brod|jezer|vodopad)/, scene: 'river' },
  { kind: 'keyword', re: /\b(les|lesa|lese|lesu|lesem|lesy|hvozd|hajem|haj|bor|seroles)\b/, scene: 'forest' },
  { kind: 'keyword', re: /\b(hrad|tvrz|pevnost|zamek|citadel)/, scene: 'castle-dusk' },
  { kind: 'keyword', re: /\b(mest|mesto|vesnic|ves\b|trh|ulic)/, scene: 'city' },
  { kind: 'keyword', re: /\b(chram|kapl|klaster|svaty|svatyn|bozstv|buh|bohyn)/, scene: 'temple' },
  { kind: 'keyword', re: /\b(hor[ayu]?\b|hory|hore|horach|prusmyk|jeskyn|udoli|podzem)/, scene: 'mountains' },
  { kind: 'keyword', re: /\b(snih|snez|led\b|ledu|ledov|mraz|zim[aeiyu]\b|zimou)/, scene: 'snow-mountains' },
  { kind: 'keyword', re: /\b(mlh|bazin|mocal|kostliv|nemrtv|hrbitov)/, scene: 'swamp' },
  { kind: 'keyword', re: /\b(hostin|krcm|taverna|hospod)/, scene: 'tavern' },
  { kind: 'keyword', re: /\b(bitv|valk|boj|vojsk|armad)/, scene: 'battle' },
  { kind: 'keyword', re: /\b(kouzl|magi|ritual|cari)/, scene: 'arcane' },
  { kind: 'keyword', re: /\b(bour|blesk|hrom)/, scene: 'storm' },
  { kind: 'keyword', re: /\b(zlodej|lupic|noc|stin)/, scene: 'night-roofs' },

  // --- typ záznamu světa ---
  { kind: 'worldType', ids: ['misto'], scene: 'valley' },
  { kind: 'worldType', ids: ['postava'], scene: 'tavern' },
  { kind: 'worldType', ids: ['frakce'], scene: 'city' },
  { kind: 'worldType', ids: ['predmet'], scene: 'forge' },
  { kind: 'worldType', ids: ['udalost'], scene: 'battle' },
  { kind: 'worldType', ids: ['pribeh'], scene: 'campfire' },
  { kind: 'worldType', ids: ['bytost'], scene: 'swamp' },
  { kind: 'worldType', ids: ['jine'], scene: 'swamp' },

  // --- kategorie pravidel ---
  { kind: 'category', ids: ['Základy'], scene: 'library' },
  { kind: 'category', ids: ['Tvorba postavy'], scene: 'tavern' },
  { kind: 'category', ids: ['Boj'], scene: 'battle' },
  { kind: 'category', ids: ['Odpočinek a zdraví'], scene: 'campfire' },
  { kind: 'category', ids: ['Stavy'], scene: 'swamp' },
  { kind: 'category', ids: ['Prostředí'], scene: 'mountains' },
  { kind: 'category', ids: ['Rasy'], scene: 'castle-dawn' },
  { kind: 'category', ids: ['Povolání'], scene: 'battle' },
  { kind: 'category', ids: ['Zázemí'], scene: 'tavern' },
  { kind: 'category', ids: ['Kouzla'], scene: 'arcane' },
  { kind: 'category', ids: ['Vybavení'], scene: 'forge' },

  // --- stránky ---
  { kind: 'page', ids: ['domov'], scene: 'castle-dusk' },
  { kind: 'page', ids: ['pravidla', 'zaloha'], scene: 'library' },
  { kind: 'page', ids: ['svet'], scene: 'valley' },
  { kind: 'page', ids: ['hledat'], scene: 'library' },
  { kind: 'page', ids: ['postavy'], scene: 'tavern' },
  { kind: 'page', ids: ['bestiar'], scene: 'swamp' },
];

export interface SceneContext {
  page?: string;
  ruleId?: string;
  category?: string;
  classId?: string;
  race?: string;
  worldType?: string;
  /** název, přezdívky, klíčová slova – testují se jako první */
  title?: string;
  /** delší text (např. začátek záznamu světa) – testuje se až po názvu */
  text?: string;
}

export function pickScene(ctx: SceneContext, fallback: SceneId = 'castle-dusk'): SceneId {
  const title = ctx.title ? normalize(ctx.title) : '';
  const text = ctx.text ? normalize(ctx.text) : '';
  const passes: ((row: ThemeRow) => boolean)[] = [
    (row) => row.kind === 'rule' && !!ctx.ruleId && row.ids.includes(ctx.ruleId),
    (row) => row.kind === 'class' && !!ctx.classId && row.ids.includes(ctx.classId),
    (row) => row.kind === 'race' && !!ctx.race && row.ids.includes(ctx.race),
    (row) => row.kind === 'keyword' && !!title && row.re.test(title),
    (row) => row.kind === 'keyword' && !!text && row.re.test(text),
    (row) => row.kind === 'worldType' && !!ctx.worldType && row.ids.includes(ctx.worldType),
    (row) => row.kind === 'category' && !!ctx.category && row.ids.includes(ctx.category),
    (row) => row.kind === 'page' && !!ctx.page && row.ids.includes(ctx.page),
  ];
  // u pravidel jsou klíčová slova z textu příliš obecná – text se testuje jen u světa
  for (const test of passes) {
    const hit = THEME_TABLE.find(test);
    if (hit) return hit.scene;
  }
  return fallback;
}
