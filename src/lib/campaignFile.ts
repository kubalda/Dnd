import { isGuideUrl, type Campaign } from './campaign';
import type { MonsterInfo } from './bestiary';
import { creatureToMonster, type CreatureDraft } from './creature';
import type { Rule } from './rules';
import { normalize } from './text';
import { WORLD_TYPES, type Encounter, type MapPoint, type WorldEntry, type WorldMap } from './world';

/**
 * Kampaň v souboru: připravený svět (místa, postavy, bytosti, mapy), který si DM
 * nahraje do své kampaně. Obsah kampaně v aplikaci není, přichází jen ze souboru.
 */
export interface CampaignFile {
  format: 'kodex-kampan';
  verze: 1;
  kampan: { id: string; name: string; pruvodce?: string };
  zaznamy: WorldEntry[];
}

export interface CampaignStats {
  zaznamy: number;
  mista: number;
  bytosti: number;
  mapy: number;
}

/** Plánek může nést vložený rastrový obrázek (data:image/…), proto větší limit. */
const MAX_SVG = 2_000_000;
const MAX_ERRORS = 8;

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v: unknown) => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : undefined);

/** Zkontroluje SVG mapy: musí to být samotný obrázek bez skriptů a odkazů ven. */
function svgProblem(svg: string): string | null {
  const t = svg.trim();
  if (!/^(<\?xml[^>]*>\s*)?<svg[\s>]/i.test(t)) return 'mapa.svg nezačíná značkou <svg>';
  if (t.length > MAX_SVG) return `mapa.svg je moc velká (${Math.round(t.length / 1000)} kB, nejvýš ${MAX_SVG / 1000} kB)`;
  if (/<script|<foreignObject|javascript:|\son[a-z]+\s*=/i.test(t)) return 'mapa.svg obsahuje skript nebo obsluhu událostí';
  if (/(href|src)\s*=\s*["']\s*(https?:|\/\/)/i.test(t)) return 'mapa.svg odkazuje ven z obrázku';
  // Odkazy uvnitř smí mířit jen na vlastní prvky (#id) nebo na vložený obrázek PNG, JPEG nebo WebP.
  for (const m of t.matchAll(/(?:href|src)\s*=\s*["']\s*([^"'\s]*)/gi)) {
    const v = m[1];
    if (!v.startsWith('#') && !/^data:image\/(png|jpeg|webp);base64,/i.test(v)) return 'mapa.svg odkazuje ven z obrázku';
  }
  return null;
}

function checkMap(raw: unknown, err: (m: string) => void): WorldMap | undefined {
  if (!isObj(raw)) return err('mapa musí být objekt'), undefined;
  const svg = typeof raw.svg === 'string' ? raw.svg : '';
  const p = svgProblem(svg);
  if (p) return err(p), undefined;
  if (!Array.isArray(raw.body)) return err('mapa.body musí být seznam bodů'), undefined;
  const body: MapPoint[] = [];
  raw.body.forEach((b, i) => {
    const x = isObj(b) ? Number(b.x) : NaN;
    const y = isObj(b) ? Number(b.y) : NaN;
    const n = isObj(b) ? str(b.n) : undefined;
    const nazev = isObj(b) ? str(b.nazev) : undefined;
    if (!(x >= 0 && x <= 100 && y >= 0 && y <= 100)) return err(`bod mapy č. ${i + 1} má x a y mimo 0–100 %`);
    if (!n || !nazev) return err(`bod mapy č. ${i + 1} nemá číslo (n) nebo název`);
    const cil = isObj(b) ? str(b.cil) : undefined;
    body.push({ x, y, n, nazev, ...(cil ? { cil } : {}) });
  });
  return { svg: svg.trim(), ...(typeof raw.popis === 'string' && raw.popis.trim() ? { popis: raw.popis } : {}), body };
}

function checkEncounters(raw: unknown, err: (m: string) => void): Encounter[] | undefined {
  if (!Array.isArray(raw)) return err('setkani musí být seznam'), undefined;
  const out: Encounter[] = [];
  raw.forEach((s, i) => {
    const bytost = isObj(s) ? str(s.bytost) : undefined;
    const pocet = isObj(s) ? str(s.pocet) : undefined;
    if (!bytost || !pocet) return err(`setkání č. ${i + 1} nemá bytost nebo počet`);
    const pozn = isObj(s) ? str(s.pozn) : undefined;
    out.push({ bytost, pocet, ...(pozn ? { pozn } : {}) });
  });
  return out;
}

function checkCreature(raw: unknown): boolean {
  return isObj(raw) && Array.isArray(raw.vl) && raw.vl.length === 6 && raw.vl.every((v) => typeof v === 'number') && typeof raw.hd === 'number' && typeof raw.size === 'number' && typeof raw.cr === 'string';
}

/** Přečte a zkontroluje soubor s kampaní. Při chybě vyhodí výjimku s českým popisem, co je špatně. */
export function parseCampaignFile(text: string, now = Date.now()): CampaignFile {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('Soubor není platný JSON.');
  }
  if (!isObj(data) || data.format !== 'kodex-kampan') throw new Error('Soubor není kampaň Kodexu (chybí "format": "kodex-kampan").');
  if (data.verze !== 1) throw new Error(`Neznámá verze souboru (${String(data.verze)}). Kodex umí jen verzi 1.`);
  const k = data.kampan;
  if (!isObj(k) || typeof k.id !== 'string' || !/^[A-Za-z0-9_-]{1,60}$/.test(k.id)) throw new Error('Kampaň nemá platné id (písmena, číslice, pomlčky).');
  if (typeof k.name !== 'string' || !k.name.trim()) throw new Error('Kampaň nemá název.');
  if (k.pruvodce !== undefined && !isGuideUrl(k.pruvodce)) throw new Error('Odkaz „pruvodce“ musí vést na https://claude.ai/.');
  if (!Array.isArray(data.zaznamy) || !data.zaznamy.length) throw new Error('Soubor neobsahuje žádné záznamy (pole "zaznamy").');

  const errors: string[] = [];
  const seen = new Set<string>();
  const types = new Set<string>(WORLD_TYPES.map((t) => t.id));
  const zaznamy: WorldEntry[] = [];
  data.zaznamy.forEach((raw, i) => {
    const label = `Záznam č. ${i + 1}${isObj(raw) && typeof raw.id === 'string' ? ` (${raw.id})` : ''}`;
    const err = (m: string) => void errors.push(`${label}: ${m}.`);
    if (!isObj(raw)) return err('není objekt');
    const id = typeof raw.id === 'string' ? raw.id.trim() : '';
    if (!id || id.length > 100) return err('nemá id');
    if (seen.has(id)) return err('id se v souboru opakuje');
    seen.add(id);
    if (typeof raw.name !== 'string' || !raw.name.trim()) return err('nemá název');
    if (typeof raw.type !== 'string' || !types.has(raw.type)) return err(`neznámý typ „${String(raw.type)}“`);
    if (raw.text !== undefined && typeof raw.text !== 'string') return err('text musí být řetězec');
    if (raw.aliases !== undefined && !(Array.isArray(raw.aliases) && raw.aliases.every((a) => typeof a === 'string'))) return err('aliases musí být seznam jmen');
    if (raw.kapitola !== undefined && typeof raw.kapitola !== 'string') return err('kapitola musí být text');
    if (raw.vypraveni !== undefined && typeof raw.vypraveni !== 'boolean') return err('vypraveni musí být true, nebo false');
    if (raw.panel !== undefined && (typeof raw.panel !== 'string' || !raw.panel.trim() || raw.panel.length > 80)) return err('panel musí být krátký text');
    if (raw.bytost !== undefined && !checkCreature(raw.bytost)) return err('bytost nemá platné statistiky (vl, hd, size, cr)');
    const before = errors.length;
    const setkani = raw.setkani === undefined ? undefined : checkEncounters(raw.setkani, err);
    const mapa = raw.mapa === undefined ? undefined : checkMap(raw.mapa, err);
    if (errors.length > before) return;
    zaznamy.push({
      id,
      name: raw.name.trim(),
      type: raw.type as WorldEntry['type'],
      aliases: (raw.aliases as string[] | undefined) ?? [],
      text: (raw.text as string | undefined) ?? '',
      ...(raw.kapitola ? { kapitola: raw.kapitola as string } : {}),
      ...(raw.vypraveni === true ? { vypraveni: true } : {}),
      ...(typeof raw.panel === 'string' ? { panel: raw.panel.trim() } : {}),
      ...(raw.bytost ? { bytost: raw.bytost as CreatureDraft } : {}),
      ...(setkani?.length ? { setkani } : {}),
      ...(mapa ? { mapa } : {}),
      createdAt: Number(raw.createdAt) || now,
      updatedAt: Number(raw.updatedAt) || now,
    });
  });
  if (errors.length) {
    const more = errors.length > MAX_ERRORS ? `\n… a další chyby (celkem ${errors.length}).` : '';
    throw new Error(`Soubor má chyby, nic se nenahrálo:\n${errors.slice(0, MAX_ERRORS).join('\n')}${more}`);
  }
  return { format: 'kodex-kampan', verze: 1, kampan: { id: k.id, name: k.name.trim(), ...(isGuideUrl(k.pruvodce) ? { pruvodce: k.pruvodce } : {}) }, zaznamy };
}

export function campaignStats(f: Pick<CampaignFile, 'zaznamy'>): CampaignStats {
  const creatures = new Set<string>();
  for (const e of f.zaznamy) {
    if (e.type === 'bytost') creatures.add(e.id);
    for (const s of e.setkani ?? []) creatures.add(s.bytost);
  }
  return {
    zaznamy: f.zaznamy.length,
    mista: f.zaznamy.filter((e) => e.type === 'misto').length,
    bytosti: creatures.size,
    mapy: f.zaznamy.filter((e) => e.mapa).length,
  };
}

export type ImportMode = 'doplnit' | 'prepsat';

export interface ImportPlan {
  campaign: Campaign;
  /** kampaň zatím neexistuje, založí se */
  isNew: boolean;
  /** u existující kampaně se změnil odkaz na průvodce, kampaň se uloží znovu */
  campaignChanged: boolean;
  /** záznamy k zápisu */
  write: WorldEntry[];
  /** záznamy ze souboru, které už v kampani jsou a nechají se být */
  skipped: number;
}

/**
 * Co se při nahrání zapíše. Existující kampaň si nechá název i hráče;
 * „doplnit“ zapíše jen chybějící záznamy, „přepsat“ přepíše záznamy se stejným id.
 * Záznamy, které v souboru nejsou (DM si je přidal sám), se nikdy nemažou.
 */
export function planImport(f: CampaignFile, existing: Campaign | undefined, current: WorldEntry[], mode: ImportMode, now = Date.now()): ImportPlan {
  const have = new Map(current.map((e) => [e.id, e]));
  const guide = f.kampan.pruvodce;
  const base: Campaign = existing ?? { id: f.kampan.id, name: f.kampan.name, members: [], createdAt: now, updatedAt: now };
  const campaignChanged = !!existing && !!guide && existing.guide !== guide;
  const campaign: Campaign = guide && base.guide !== guide ? { ...base, guide, updatedAt: existing ? now : base.updatedAt } : base;
  const mark = (e: WorldEntry): WorldEntry => (e.type === 'bytost' ? { ...e, jenKampan: true } : e);
  const write =
    mode === 'doplnit'
      ? f.zaznamy.filter((e) => !have.has(e.id)).map(mark)
      : f.zaznamy.map((e) => mark({ ...e, createdAt: have.get(e.id)?.createdAt ?? e.createdAt, updatedAt: now }));
  return { campaign, isNew: !existing, campaignChanged, write, skipped: f.zaznamy.length - write.length };
}

/* ------------------------------------------------------------------ */
/* Bytosti v kampani                                                   */
/* ------------------------------------------------------------------ */

export interface CreaturePlace {
  entryId: string;
  entryName: string;
  kapitola: string;
  pocet: string;
  pozn?: string;
}

export interface CreatureRow {
  id: string;
  name: string;
  en: string;
  /** kam vede jméno: heslo bestiáře, nebo záznam světa */
  link: { kind: 'rule' | 'world'; id: string } | null;
  mon?: MonsterInfo;
  /** postava bez vlastních statistik: podle které bytosti z bestiáře se hraje */
  base?: { id: string; name: string };
  missing: boolean;
  kapitoly: string[];
  mista: CreaturePlace[];
}

const BASE_LINK = /\[\[\s*(bytost-[a-z0-9-]+)\s*(?:\|[^\]]*)?\]\]/;

function safeMonster(d: CreatureDraft): MonsterInfo | undefined {
  try {
    return creatureToMonster(d);
  } catch {
    return undefined;
  }
}

/** Přehled bytostí kampaně: ze setkání všech záznamů a z vlastních bytostí, jedna bytost = jeden řádek. */
export function campaignCreatures(world: WorldEntry[], lookup: (id: string) => Rule | undefined): CreatureRow[] {
  const byId = new Map(world.map((e) => [e.id, e]));
  const rows = new Map<string, CreatureRow>();
  const row = (id: string): CreatureRow => {
    const have = rows.get(id);
    if (have) return have;
    const w = byId.get(id);
    let r: CreatureRow;
    if (w) {
      const baseId = w.bytost ? undefined : w.text.match(BASE_LINK)?.[1];
      const base = baseId ? lookup(baseId) : undefined;
      const mon = w.bytost ? safeMonster(w.bytost) : base?.mon;
      r = { id, name: w.name, en: w.aliases.join(', '), link: { kind: 'world', id }, mon, base: base ? { id: base.id, name: base.t } : undefined, missing: !mon, kapitoly: [], mista: [] };
      if (w.kapitola) r.kapitoly.push(w.kapitola);
    } else {
      const rule = lookup(id);
      r = rule?.mon
        ? { id, name: rule.t, en: rule.en, link: { kind: 'rule', id: rule.id }, mon: rule.mon, missing: false, kapitoly: [], mista: [] }
        : { id, name: id.replace(/^bytost-/, '').replace(/-/g, ' '), en: '', link: null, missing: true, kapitoly: [], mista: [] };
    }
    rows.set(id, r);
    return r;
  };
  for (const e of world) {
    if (e.type === 'bytost') row(e.id);
    for (const s of Array.isArray(e.setkani) ? e.setkani : []) {
      if (!s || typeof s.bytost !== 'string') continue;
      const r = row(s.bytost);
      r.mista.push({ entryId: e.id, entryName: e.name, kapitola: e.kapitola ?? '', pocet: String(s.pocet ?? ''), ...(s.pozn ? { pozn: s.pozn } : {}) });
      if (e.kapitola && !r.kapitoly.includes(e.kapitola)) r.kapitoly.push(e.kapitola);
    }
  }
  return [...rows.values()].sort((a, b) => a.name.localeCompare(b.name, 'cs'));
}

/** Kapitoly kampaně v přirozeném pořadí (1, 2, … 10). */
export function chapterList(world: WorldEntry[]): string[] {
  return [...new Set(world.map((e) => e.kapitola).filter((k): k is string => !!k))].sort((a, b) => a.localeCompare(b, 'cs', { numeric: true }));
}

export interface CampaignPanel {
  /** název k zobrazení, bez řadicího čísla na začátku */
  title: string;
  entries: WorldEntry[];
}

/**
 * Rozklikávací panely pro DM: záznamy se stejným polem `panel` dohromady.
 * Panely i záznamy v nich se řadí podle čísla na začátku („2. Úkoly“, „03 …“), pak abecedně.
 */
export function campaignPanels(world: WorldEntry[]): CampaignPanel[] {
  const cmp = (a: string, b: string) => a.localeCompare(b, 'cs', { numeric: true });
  const m = new Map<string, WorldEntry[]>();
  for (const e of world) {
    if (!e.panel || !e.text.trim()) continue;
    if (!m.has(e.panel)) m.set(e.panel, []);
    m.get(e.panel)!.push(e);
  }
  return [...m.entries()]
    .sort((a, b) => cmp(a[0], b[0]))
    .map(([k, list]) => ({
      title: k.replace(/^\d+\.\s*/, ''),
      entries: [...list].sort((a, b) => cmp(a.id, b.id)),
    }));
}

export function filterCreatures(rows: CreatureRow[], kapitola: string, query: string): CreatureRow[] {
  const q = normalize(query.trim());
  return rows.filter((r) => (!kapitola || r.kapitoly.includes(kapitola)) && (!q || normalize(r.name).includes(q) || normalize(r.en).includes(q)));
}

/** SVG mapy jako adresa pro <img> (obrázek v <img> nespustí žádný skript). */
export function mapImageSrc(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
