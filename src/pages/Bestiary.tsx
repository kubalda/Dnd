import { useEffect, useMemo, useState } from 'react';
import { Hero } from '../components/Hero';
import { EmblemSvg } from '../components/StatBlock';
import { aideddImage, groupedMonsters } from '../lib/bestiary';
import { RULES_BY_CATEGORY, SOURCES, type Rule } from '../lib/rules';
import { href } from '../lib/router';
import { normalize } from '../lib/text';
import { pickScene } from '../scenes/themes';
import { creatureToMonster } from '../lib/creature';
import { inBestiary } from '../lib/world';
import { useStore } from '../store';

const MONSTERS: Rule[] = (RULES_BY_CATEGORY['Bestiář'] ?? []).filter((r) => r.mon);
const GROUPS = groupedMonsters(MONSTERS).map(([g, l]) => [g, l.length] as const);
const SOURCE_KEYS = Array.from(new Set(MONSTERS.map((r) => r.z ?? 'SRD'))).sort((a, b) =>
  a === 'SRD' ? -1 : b === 'SRD' ? 1 : (SOURCES[a] ?? a).localeCompare(SOURCES[b] ?? b, 'cs'),
);
const SOURCE_LABEL = (k: string) => (k === 'SRD' ? 'Základní pravidla (SRD)' : k === VLASTNI ? 'Vlastní bytosti' : SOURCES[k] ?? k);
/** zdroj vlastních bytostí ze záznamů světa */
const VLASTNI = 'VL';
const CR_STEPS: [number, string][] = (() => {
  const m = new Map<number, string>();
  for (const r of MONSTERS) if (r.mon!.pb > 0) m.set(r.mon!.crn, r.mon!.cr);
  return [...m.entries()].sort((a, b) => a[0] - b[0]);
})();
const SEARCH_TEXT = new Map(MONSTERS.map((r) => [r.id, normalize(`${r.t} ${r.en} ${r.mon!.typ}`)]));
const PAGE = 48;

interface Filters {
  q: string;
  group: string;
  source: string;
  crMin: string;
  crMax: string;
  sort: 'name' | 'cr' | 'cr-desc';
}
const EMPTY: Filters = { q: '', group: '', source: '', crMin: '', crMax: '', sort: 'name' };
/** Filtry vydrží návrat z detailu bytosti zpět na seznam. */
let remembered: Filters = EMPTY;
let rememberedShown = PAGE;

function Thumb({ r }: { r: Rule }) {
  const m = r.mon!;
  const [failed, setFailed] = useState(false);
  if (!m.obr || failed) {
    return (
      <span className="bx-thumb bx-emblem">
        <EmblemSvg group={m.sk} />
      </span>
    );
  }
  return (
    <span className="bx-thumb">
      <img src={aideddImage(m.obr)} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)} />
    </span>
  );
}

export function BestiaryPage() {
  const { world, mode, me } = useStore();
  const locked = mode === 'cloud' && !me?.isOwner;
  const custom = useMemo<Rule[]>(
    () =>
      world
        .filter(inBestiary)
        .map((e) => ({ id: e.id, t: e.name, en: e.aliases.join(', '), c: 'Bestiář', k: '', b: '', z: VLASTNI, mon: creatureToMonster(e.bytost!) }) as unknown as Rule),
    [world],
  );
  const all = useMemo(() => [...custom, ...MONSTERS], [custom]);
  const sources = custom.length ? [VLASTNI, ...SOURCE_KEYS] : SOURCE_KEYS;
  const [f, setF] = useState<Filters>(remembered);
  const [shown, setShown] = useState(rememberedShown);
  useEffect(() => {
    document.title = 'Bestiář – Kodex';
  }, []);
  useEffect(() => {
    remembered = f;
    rememberedShown = shown;
  }, [f, shown]);

  const set = <K extends keyof Filters>(k: K, v: Filters[K]) => {
    setF((o) => ({ ...o, [k]: v }));
    setShown(PAGE);
  };

  const list = useMemo(() => {
    const q = normalize(f.q.trim());
    const lo = f.crMin === '' ? -1 : Number(f.crMin);
    const hi = f.crMax === '' ? Infinity : Number(f.crMax);
    const crFilter = f.crMin !== '' || f.crMax !== '';
    const out = all.filter((r) => {
      const m = r.mon!;
      if (f.group && m.sk !== f.group) return false;
      if (f.source && (r.z ?? 'SRD') !== f.source) return false;
      if (crFilter && (m.pb === 0 || m.crn < lo || m.crn > hi)) return false;
      if (q && !(SEARCH_TEXT.get(r.id) ?? normalize(`${r.t} ${r.en} ${m.typ}`)).includes(q)) return false;
      return true;
    });
    const byName = (a: Rule, b: Rule) => a.t.localeCompare(b.t, 'cs');
    // vyvolaní tvorové (bez vlastní nebezpečnosti) jdou na konec
    const crOf = (r: Rule) => (r.mon!.pb === 0 ? 999 : r.mon!.crn);
    if (f.sort === 'name') out.sort(byName);
    else if (f.sort === 'cr') out.sort((a, b) => crOf(a) - crOf(b) || byName(a, b));
    else out.sort((a, b) => (b.mon!.pb === 0 ? -1 : b.mon!.crn) - (a.mon!.pb === 0 ? -1 : a.mon!.crn) || byName(a, b));
    return out;
  }, [f, all]);

  const active = JSON.stringify(f) !== JSON.stringify({ ...EMPTY, sort: f.sort });

  return (
    <>
      <Hero
        scene={pickScene({ page: 'bestiar' })}
        kicker="Bytosti D&D 5e"
        title="Bestiář"
        subtitle={`${all.length} bytostí: statbloky, ilustrace a odkazy na původní stránky.`}
      >
        <div className="row-btns">
          <a className="btn btn-red" href={href.newCreature()}>+ Vytvořit bytost</a>
        </div>
      </Hero>
      <main className="content content-plain bestiary">
        {locked && <p className="panel account-bar">Tvůj bestiář obsahuje jen bytosti, které tvoje postavy potkaly a porazily. Nové ti odemkne DM.</p>}
        <section className="panel bx-filters" aria-label="Filtry bestiáře">
          <label className="bx-field bx-q">
            <span>Hledat</span>
            <input className="input" type="search" value={f.q} placeholder="Jméno česky nebo anglicky…" onChange={(e) => set('q', e.target.value)} />
          </label>
          <label className="bx-field">
            <span>Typ</span>
            <select className="input" value={f.group} onChange={(e) => set('group', e.target.value)}>
              <option value="">Všechny typy</option>
              {GROUPS.map(([g, n]) => (
                <option key={g} value={g}>{g} ({n})</option>
              ))}
            </select>
          </label>
          <label className="bx-field">
            <span>Nebezpečnost od</span>
            <select className="input" value={f.crMin} onChange={(e) => set('crMin', e.target.value)}>
              <option value="">—</option>
              {CR_STEPS.map(([n, t]) => <option key={n} value={n}>{t}</option>)}
            </select>
          </label>
          <label className="bx-field">
            <span>do</span>
            <select className="input" value={f.crMax} onChange={(e) => set('crMax', e.target.value)}>
              <option value="">—</option>
              {CR_STEPS.map(([n, t]) => <option key={n} value={n}>{t}</option>)}
            </select>
          </label>
          {sources.length > 1 && (
            <label className="bx-field">
              <span>Kniha</span>
              <select className="input" value={f.source} onChange={(e) => set('source', e.target.value)}>
                <option value="">Všechny knihy</option>
                {sources.map((k) => <option key={k} value={k}>{SOURCE_LABEL(k)}</option>)}
              </select>
            </label>
          )}
          <label className="bx-field">
            <span>Řazení</span>
            <select className="input" value={f.sort} onChange={(e) => set('sort', e.target.value as Filters['sort'])}>
              <option value="name">Podle jména</option>
              <option value="cr">Od nejslabších</option>
              <option value="cr-desc">Od nejsilnějších</option>
            </select>
          </label>
        </section>

        <div className="bx-summary">
          <span>
            {list.length === all.length ? `Všech ${list.length} bytostí` : `Nalezeno ${list.length} z ${all.length}`}
          </span>
          {active && (
            <button className="linkish" onClick={() => { setF({ ...EMPTY, sort: f.sort }); setShown(PAGE); }}>
              zrušit filtry
            </button>
          )}
        </div>

        {list.length ? (
          <ul className="bx-grid">
            {list.slice(0, shown).map((r) => {
              const m = r.mon!;
              return (
                <li key={r.id}>
                  <a className={`bx-card${r.z === VLASTNI ? ' bx-custom' : ''}`} href={r.z === VLASTNI ? href.entry(r.id) : href.rule(r.id)}>
                    <Thumb r={r} />
                    <span className="bx-body">
                      <span className="bx-name">{r.t}</span>
                      <span className="bx-en" lang="en">{r.en}</span>
                      <span className="bx-typ">{m.typ}</span>
                      <span className="bx-meta">
                        <span className="bx-cr" title={m.pb === 0 ? 'Vyvolaný tvor' : `Nebezpečnost ${m.cr}`}>
                          {m.pb === 0 ? 'vyvolaný' : `Neb. ${m.cr}`}
                        </span>
                        {m.pb > 0 && <span className="bx-xp">{m.xp.toLocaleString('cs-CZ')} ZK</span>}
                        {r.z === VLASTNI ? <span className="bx-src bx-own">vlastní</span> : r.z && <span className="bx-src" title={SOURCES[r.z] ?? r.z}>{r.z}</span>}
                      </span>
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="panel muted">Žádná bytost neodpovídá filtrům.</div>
        )}

        {list.length > shown && (
          <div className="bx-more">
            <button className="btn" onClick={() => setShown((s) => s + PAGE * 2)}>
              Zobrazit další ({list.length - shown})
            </button>
          </div>
        )}
      </main>
    </>
  );
}
