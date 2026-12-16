import { useEffect, useState } from 'react';
import { Hero } from '../components/Hero';
import { RuleLink, RuleMarkdown, WorldLink } from '../components/Links';
import { MentionSnippet } from '../components/Snippet';
import { SOURCES, BACKLINKS, CATEGORIES, getRule, neighbours, RULES_BY_CATEGORY, type Rule } from '../lib/rules';
import { groupedItems } from '../lib/items';
import { groupedMonsters } from '../lib/bestiary';
import { MonsterPortrait, StatBlock } from '../components/StatBlock';
import { href } from '../lib/router';
import { pickScene } from '../scenes/themes';
import { useStore } from '../store';

/** Bestiář má vlastní záložku, v rejstříku pravidel je jen odkaz. */
const INDEX_CATS = CATEGORIES.filter((c) => c !== 'Bestiář');

/** Sousední bytosti v abecedním pořadí bestiáře. */
function monsterNeighbours(id: string): { prev?: Rule; next?: Rule } {
  const list = [...(RULES_BY_CATEGORY['Bestiář'] ?? [])].sort((a, b) => a.t.localeCompare(b.t, 'cs'));
  const i = list.findIndex((r) => r.id === id);
  return i < 0 ? {} : { prev: list[i - 1], next: list[i + 1] };
}

function RuleIndex({ current }: { current?: Rule }) {
  const [open, setOpen] = useState<Set<string>>(() => new Set(current ? [current.c] : [CATEGORIES[0]]));
  const [mobileOpen, setMobileOpen] = useState(!current);
  useEffect(() => {
    if (current) setOpen((o) => (o.has(current.c) ? o : new Set([...o, current.c])));
    setMobileOpen(!current);
  }, [current]);
  const toggle = (c: string) =>
    setOpen((o) => {
      const n = new Set(o);
      if (n.has(c)) n.delete(c);
      else n.add(c);
      return n;
    });
  return (
    <aside className={`panel rule-index ${mobileOpen ? 'is-open' : ''}`} aria-label="Rejstřík pravidel">
      <button className="index-toggle" onClick={() => setMobileOpen((m) => !m)} aria-expanded={mobileOpen}>
        Rejstřík pravidel <span aria-hidden="true">{mobileOpen ? '▴' : '▾'}</span>
      </button>
      <div className="index-body">
        <div className="index-actions">
          <button className="linkish" onClick={() => setOpen(new Set(CATEGORIES))}>rozbalit vše</button>
          <button className="linkish" onClick={() => setOpen(new Set())}>sbalit vše</button>
        </div>
        {INDEX_CATS.map((c) => {
          const isOpen = open.has(c);
          return (
            <div key={c} className="index-cat">
              <button className="index-cat-btn" aria-expanded={isOpen} onClick={() => toggle(c)}>
                <span className="caret" aria-hidden="true">{isOpen ? '▾' : '▸'}</span> {c}
                <span className="count">{RULES_BY_CATEGORY[c].length}</span>
              </button>
              {isOpen && (
                <ul>
                  {(c === 'Předměty' ? groupedItems(RULES_BY_CATEGORY[c]) : c === 'Bestiář' ? groupedMonsters(RULES_BY_CATEGORY[c]) : [['', RULES_BY_CATEGORY[c]] as [string, Rule[]]]).map(([g, list]) => [
                    g ? <li key={`g-${g}`} className="index-sub">{g}</li> : null,
                    ...list.map((r) => (
                      <li key={r.id}>
                        <a href={href.rule(r.id)} className={current?.id === r.id ? 'current' : ''} aria-current={current?.id === r.id ? 'page' : undefined}>
                          {r.t}
                          {r.mon && <span className="index-cr" title="Nebezpečnost">{r.mon.cr}</span>}
                        </a>
                      </li>
                    )),
                  ])}
                </ul>
              )}
            </div>
          );
        })}
        {RULES_BY_CATEGORY['Bestiář'] && (
          <div className="index-cat">
            <a className="index-cat-btn index-cat-link" href={href.bestiary()}>
              <span className="caret" aria-hidden="true">→</span> Bestiář
              <span className="count">{RULES_BY_CATEGORY['Bestiář'].length}</span>
            </a>
          </div>
        )}
      </div>
    </aside>
  );
}

export function RulesPage({ id }: { id?: string }) {
  const rule = id ? getRule(id) : undefined;
  const { worldIndex } = useStore();
  const scene = rule ? pickScene({ ruleId: rule.id, title: rule.t, category: rule.c }) : pickScene({ page: 'pravidla' });

  useEffect(() => {
    document.title = rule ? `${rule.t} – Kodex` : 'Pravidla – Kodex';
  }, [rule]);

  if (id && !rule) {
    return (
      <>
        <Hero scene="swamp" title="Heslo nenalezeno" />
        <main className="content">
          <div className="panel">
            <p>Heslo „{id}“ neexistuje. <a href={href.rules()}>Zpět na rejstřík</a></p>
          </div>
        </main>
      </>
    );
  }

  const back = rule ? BACKLINKS.get(rule.id) ?? [] : [];
  const mentions = rule ? worldIndex.ruleMentions.get(rule.id) ?? [] : [];
  const isMonster = !!rule?.mon;
  const { prev, next } = rule ? (isMonster ? monsterNeighbours(rule.id) : neighbours(rule.id)) : {};

  return (
    <>
      <Hero
        scene={scene}
        kicker={rule ? (isMonster ? <><a href={href.bestiary()}>Bestiář</a> · {rule.mon!.sk}</> : <><a href={href.rules()}>Pravidla</a> · {rule.c}</>) : 'Pravidla D&D 5e'}
        title={rule ? rule.t : 'Pravidla'}
        subtitle={rule ? <><span lang="en">{rule.en}</span>{rule.z && <span className="src-badge" title="Mimo SRD 5.1">{SOURCES[rule.z] ?? rule.z}</span>}</> : 'Rejstřík podle kategorií. Odkazy mezi hesly ukazují po najetí myší náhled.'}
      />
      <main className={`content ${isMonster ? 'rules-single' : 'rules-layout'}`}>
        {!isMonster && <RuleIndex current={rule} />}
        <div className="rules-main">
          {rule ? (
            <>
              <article className={`panel article${rule.mon ? ' article-monster' : ''}`}>
                {rule.mon && (
                  <div className="sb-wrap">
                    <StatBlock m={rule.mon} name={rule.t} />
                    <MonsterPortrait m={rule.mon} name={rule.t} />
                  </div>
                )}
                <div className={rule.mon ? 'sb-text' : undefined}>
                  <RuleMarkdown src={rule.b} />
                </div>
                <div className="article-meta">
                  <span>Klíčová slova: {rule.k}</span>
                  <button className="linkish" onClick={() => navigator.clipboard?.writeText(window.location.href)} title="Zkopírovat odkaz na heslo">
                    Kopírovat odkaz
                  </button>
                </div>
              </article>

              <section className="panel">
                <h2 className="panel-title">Odkazuje sem</h2>
                {back.length ? (
                  <ul className="chips">
                    {back.map((r) => (
                      <li key={r.id}><RuleLink id={r.id} /></li>
                    ))}
                  </ul>
                ) : (
                  <p className="muted">Na toto heslo zatím žádné jiné neodkazuje.</p>
                )}
                <h2 className="panel-title panel-title-world">Zmínky ve světě</h2>
                {mentions.length ? (
                  <ul className="mentions">
                    {mentions.map((m) => (
                      <li key={m.from.id}>
                        <WorldLink entry={m.from} />
                        {m.snippets.map((s, i) => <MentionSnippet key={i} s={s} />)}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="muted">
                    Žádný záznam světa na heslo neodkazuje. V textu záznamu stačí napsat <code>[[{rule.t}]]</code>.
                  </p>
                )}
              </section>

              <nav className="prevnext" aria-label="Předchozí a další heslo">
                {prev ? (
                  <a className="panel pn" href={href.rule(prev.id)}>
                    <span className="muted">← {isMonster ? 'Předchozí bytost' : 'Předchozí heslo'}</span>
                    <strong>{prev.t}</strong>
                  </a>
                ) : <span />}
                {next ? (
                  <a className="panel pn pn-next" href={href.rule(next.id)}>
                    <span className="muted">{isMonster ? 'Další bytost' : 'Další heslo'} →</span>
                    <strong>{next.t}</strong>
                  </a>
                ) : <span />}
              </nav>
            </>
          ) : (
            <section className="panel">
              <h2 className="panel-title">Kategorie</h2>
              <div className="cat-grid">
                {INDEX_CATS.map((c) => (
                  <div key={c} className="cat-card">
                    <h3>{c}</h3>
                    <ul>
                      {RULES_BY_CATEGORY[c].slice(0, 6).map((r) => (
                        <li key={r.id}><RuleLink id={r.id} /></li>
                      ))}
                      {RULES_BY_CATEGORY[c].length > 6 && <li className="muted">a další ({RULES_BY_CATEGORY[c].length - 6})…</li>}
                    </ul>
                  </div>
                ))}
                {RULES_BY_CATEGORY['Bestiář'] && (
                  <a className="cat-card cat-card-link" href={href.bestiary()}>
                    <h3>Bestiář →</h3>
                    <p className="muted">{RULES_BY_CATEGORY['Bestiář'].length} bytostí s filtry podle typu, nebezpečnosti a knihy.</p>
                  </a>
                )}
              </div>
            </section>
          )}
        </div>
      </main>
    </>
  );
}
