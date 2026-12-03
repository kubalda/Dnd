import { useEffect, useMemo } from 'react';
import { Hero } from '../components/Hero';
import { SearchBox } from '../components/SearchBox';
import { HighlightSnippet } from '../components/Snippet';
import { href } from '../lib/router';
import { getRule } from '../lib/rules';
import { ruleDocs, search, worldDocs, type SearchHit } from '../lib/search';
import { pickScene } from '../scenes/themes';
import { useStore } from '../store';
import { sceneForEntry } from './World';

const RULE_DOCS = ruleDocs();

type Filter = 'vse' | 'svet' | 'pravidla';

function HitItem({ hit }: { hit: SearchHit }) {
  const d = hit.doc;
  const isWorld = d.kind === 'world';
  return (
    <li className={`hit ${isWorld ? 'hit-world' : 'hit-rule'}`}>
      <div className="hit-head">
        <a className={isWorld ? 'link-world hit-title' : 'link-rule hit-title'} href={isWorld ? href.entry(d.id) : href.rule(d.id)}>
          {d.title}
        </a>
        <span className={`badge ${isWorld ? 'badge-world' : 'badge-rule'}`}>{isWorld ? `Svět · ${d.subtitle}` : `Pravidla · ${d.subtitle}`}</span>
        {hit.matchedOn && <span className="muted small">shoda: {hit.matchedOn}</span>}
        {hit.count > 0 && <span className="muted small">· {hit.count}× v textu</span>}
      </div>
      {hit.snippets.map((s, i) => <HighlightSnippet key={i} parts={s} />)}
    </li>
  );
}

export function SearchPage({ q, filter }: { q: string; filter: Filter }) {
  const { world, worldIndex } = useStore();
  const docs = useMemo(() => [...worldDocs(world, worldIndex), ...RULE_DOCS], [world, worldIndex]);
  const res = useMemo(() => search(q, docs), [q, docs]);

  useEffect(() => {
    document.title = q ? `Co víme o „${q}“ – Kodex` : 'Hledat – Kodex';
  }, [q]);

  const show = (k: 'world' | 'rule') => filter === 'vse' || (filter === 'svet' ? k === 'world' : k === 'rule');
  const direct = res.direct.filter((h) => show(h.doc.kind));

  // pozadí podle nejlepšího výsledku
  const top = res.direct[0] ?? res.world[0] ?? res.rules[0];
  let scene = pickScene({ page: 'hledat', title: q });
  if (top) {
    if (top.doc.kind === 'world') {
      const e = world.find((x) => x.id === top.doc.id);
      if (e) scene = sceneForEntry(e);
    } else {
      const r = getRule(top.doc.id)!;
      scene = pickScene({ ruleId: r.id, title: r.t, category: r.c });
    }
  }

  const filters: { id: Filter; label: string; n: number }[] = [
    { id: 'vse', label: 'Vše', n: res.counts.all },
    { id: 'svet', label: 'Svět', n: res.counts.world },
    { id: 'pravidla', label: 'Pravidla', n: res.counts.rules },
  ];

  return (
    <>
      <Hero scene={scene} kicker="Hledání v pravidlech i ve světě" title={q ? <>Co víme o „{q}“</> : 'Co víme o…'}>
        <div className="hero-search">
          <SearchBox big initial={q} autoFocus={!q} />
        </div>
      </Hero>
      <main className="content search-layout">
        <aside className="panel filter-panel" aria-label="Filtr výsledků">
          <h2 className="panel-title">Zobrazit</h2>
          <ul className="filter-list">
            {filters.map((f) => (
              <li key={f.id}>
                <a href={href.search(q, f.id)} className={filter === f.id ? 'active' : ''} aria-current={filter === f.id ? 'true' : undefined}>
                  {f.label} <span className="count">{f.n}</span>
                </a>
              </li>
            ))}
          </ul>
          <p className="muted small">Hledá bez ohledu na diakritiku a velikost písmen, zvládá pády („lucerna“ najde i „lucerně“) a anglické názvy pravidel.</p>
        </aside>
        <div className="search-results">
          {!q && (
            <section className="panel">
              <p>Napište, co hledáte – jméno ze světa kampaně, pravidlo, stav nebo kouzlo.</p>
            </section>
          )}
          {q && res.counts.all === 0 && (
            <section className="panel">
              <p>Pro „{q}“ jsme nic nenašli.</p>
              <p className="muted">
                Zkuste jiný tvar slova nebo kratší výraz. Pokud jde o něco z vašeho světa, můžete <a href={href.newEntry(q)}>založit záznam „{q}“</a>.
              </p>
            </section>
          )}
          {direct.length > 0 && (
            <section className="panel">
              <h2 className="panel-title">Přímé shody</h2>
              <ul className="hits">{direct.map((h) => <HitItem key={h.doc.kind + h.doc.id} hit={h} />)}</ul>
            </section>
          )}
          {show('world') && res.world.length > 0 && (
            <section className="panel">
              <h2 className="panel-title panel-title-world">Zmínky ve světě <span className="count">{res.world.length}</span></h2>
              <ul className="hits">{res.world.map((h) => <HitItem key={h.doc.id} hit={h} />)}</ul>
            </section>
          )}
          {show('rule') && res.rules.length > 0 && (
            <section className="panel">
              <h2 className="panel-title">V pravidlech <span className="count">{res.rules.length}</span></h2>
              <ul className="hits">{res.rules.map((h) => <HitItem key={h.doc.id} hit={h} />)}</ul>
            </section>
          )}
        </div>
      </main>
    </>
  );
}
