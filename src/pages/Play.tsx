import { useEffect, useMemo, useState } from 'react';
import { derive, fmtSpeed, type Character } from '../lib/character/calc';
import { ABILITIES, ABILITY_INFO, CLASS_BY_ID, RACE_BY_ID } from '../lib/character/data';
import {
  addItem, applyDamage, applyHealing, COIN_LABEL, COIN_VALUE, COINS, currentHp, getPlay, longRest, setTemp, shortRest, spendHitDie, totalCopper,
  type PlayState,
} from '../lib/character/play';
import { spellRuleId } from '../lib/character/spells';
import { href } from '../lib/router';
import { getRule } from '../lib/rules';
import { fmtMod, normalize } from '../lib/text';
import { RuleMarkdown } from '../components/Links';
import { useStore } from '../store';
import { features } from './Sheet';

function Pips({ n, used, onSet, label }: { n: number; used: number; onSet: (used: number) => void; label: string }) {
  return (
    <span className="pips" role="group" aria-label={label}>
      {Array.from({ length: n }, (_, i) => (
        <button
          key={i}
          type="button"
          className={`pip ${i < used ? 'used' : ''}`}
          aria-pressed={i < used}
          aria-label={`${label}: ${i + 1}`}
          onClick={() => onSet(i < used ? i : i + 1)}
        />
      ))}
    </span>
  );
}

function Stepper({ value, onChange, min = 0, label }: { value: number; onChange: (n: number) => void; min?: number; label: string }) {
  return (
    <span className="stepper" aria-label={label}>
      <button type="button" onClick={() => onChange(Math.max(min, value - 1))} aria-label={`${label} −1`}>−</button>
      <input
        type="number"
        inputMode="numeric"
        value={value}
        min={min}
        aria-label={label}
        onChange={(e) => onChange(Math.max(min, Math.floor(Number(e.target.value) || 0)))}
      />
      <button type="button" onClick={() => onChange(value + 1)} aria-label={`${label} +1`}>+</button>
    </span>
  );
}

function HpCard({ c, p, set }: { c: Character; p: PlayState; set: (p: PlayState) => void }) {
  const d = derive(c);
  const [amt, setAmt] = useState('');
  const n = Math.floor(Number(amt)) || 0;
  const cur = currentHp(c, p);
  const pct = Math.round((cur / d.hp) * 100);
  const act = (f: (p: PlayState) => PlayState) => {
    if (!n) return;
    set(f(p));
    setAmt('');
  };
  return (
    <section className="panel play-card play-hp">
      <h2 className="panel-title">Životy</h2>
      <div className={`hp-bar ${cur === 0 ? 'down' : pct <= 50 ? 'low' : ''}`}>
        <div className="hp-fill" style={{ width: `${pct}%` }} />
        <div className="hp-text"><b>{cur}</b> / {d.hp}{p.temp > 0 && <em> +{p.temp}</em>}</div>
      </div>
      <div className="hp-input">
        <input type="number" inputMode="numeric" min={0} placeholder="počet" value={amt} onChange={(e) => setAmt(e.target.value)} aria-label="Počet životů" />
        <button type="button" className="btn btn-red" disabled={!n} onClick={() => act((q) => applyDamage(c, q, n))}>Zranění</button>
        <button type="button" className="btn btn-green" disabled={!n} onClick={() => act((q) => applyHealing(c, q, n))}>Léčení</button>
        <button type="button" className="btn" disabled={!n} onClick={() => act((q) => setTemp(q, Math.max(q.temp, n)))}>Dočasné</button>
      </div>
      <p className="play-hint">Zranění ubere nejdřív dočasné životy; dočasné se nesčítají.{p.temp > 0 && <> <button type="button" className="linkish" onClick={() => set(setTemp(p, 0))}>Zrušit dočasné</button></>}</p>
      {cur === 0 && (
        <div className="death">
          <strong>Hody proti smrti</strong>
          <div><span>Úspěchy</span><Pips n={3} used={p.deathOk} label="Úspěchy" onSet={(v) => set({ ...p, deathOk: v })} /></div>
          <div><span>Neúspěchy</span><Pips n={3} used={p.deathFail} label="Neúspěchy" onSet={(v) => set({ ...p, deathFail: v })} /></div>
          <p className="muted small">
            {p.deathFail >= 3 ? 'Postava zemřela.' : p.deathOk >= 3 ? 'Postava je stabilizovaná (zůstává v bezvědomí s 0 životy).' : 'Na začátku tahu hoď k20: 10+ úspěch, 1 = dva neúspěchy, 20 = probereš se s 1 životem. Zranění = neúspěch.'}{' '}
            <a href={href.rule('hody-proti-smrti')}>Pravidla</a>
          </p>
        </div>
      )}
    </section>
  );
}

function RestCard({ c, p, set }: { c: Character; p: PlayState; set: (p: PlayState) => void }) {
  const die = CLASS_BY_ID[c.classId].hitDie;
  const [last, setLast] = useState('');
  const left = c.level - p.hdUsed;
  return (
    <section className="panel play-card">
      <h2 className="panel-title">Odpočinek</h2>
      <p>Kostky životů: <strong>{left}</strong> z {c.level} (k{die})</p>
      <div className="row-btns">
        <button
          type="button"
          className="btn"
          disabled={left <= 0}
          onClick={() => {
            const r = 1 + Math.floor(Math.random() * die);
            const mod = derive(c).mods.odl;
            setLast(`Padlo ${r} ${fmtMod(mod)} = ${Math.max(0, r + mod)} životů`);
            set(spendHitDie(c, p, r));
          }}
        >Kostka (k{die})</button>
        <button type="button" className="btn" onClick={() => { set(shortRest(c, p)); setLast('Krátký odpočinek hotov.'); }}>Krátký</button>
        <button type="button" className="btn btn-violet" onClick={() => { set(longRest(c, p)); setLast('Dlouhý odpočinek: plné životy, obnovené pozice kouzel a polovina kostek životů.'); }}>Dlouhý</button>
      </div>
      {last && <p className="muted small" role="status">{last}</p>}
      <p className="play-hint"><a href={href.rule('kratky-odpocinek')}>Pravidla odpočinku</a></p>
    </section>
  );
}

function SpellsCard({ c, p, set }: { c: Character; p: PlayState; set: (p: PlayState) => void }) {
  const d = derive(c);
  const [open, setOpen] = useState('');
  const slots = d.spell?.slots ?? [];
  if (!d.spell && !c.spells.length) return null;
  const levels = [...new Set(c.spells.map((s) => s.level))].sort((a, b) => a - b);
  const rule = open ? getRule(spellRuleId(open)) : undefined;
  return (
    <section className="panel play-card">
      <h2 className="panel-title">Kouzla</h2>
      {d.spell && <p>SO záchrany <strong>{d.spell.dc}</strong> · útok kouzlem <strong>{fmtMod(d.spell.attack)}</strong> · {ABILITY_INFO[d.spell.ability].name}{d.spell.note && <span className="muted small"> · {d.spell.note}</span>}</p>}
      {slots.some(Boolean) && (
        <div className="slot-rows">
          {slots.map((n, i) => n > 0 && (
            <div key={i} className="slot-row">
              <span>{i + 1}. stupeň</span>
              <Pips n={n} used={p.slotsUsed[i] ?? 0} label={`Pozice ${i + 1}. stupně`} onSet={(v) => { const s = [...p.slotsUsed]; s[i] = v; set({ ...p, slotsUsed: s }); }} />
              <span className="muted small">{n - (p.slotsUsed[i] ?? 0)} volných</span>
            </div>
          ))}
        </div>
      )}
      {levels.map((l) => (
        <div key={l} className="spell-level">
          <h3 className="sh-h">{l === 0 ? 'Triky' : `${l}. stupeň`}</h3>
          <div className="chips">
            {c.spells.filter((s) => s.level === l).map((s) => (
              <button key={s.name} type="button" className={`chip chip-btn ${open === s.name ? 'open' : ''}`} onClick={() => setOpen(open === s.name ? '' : s.name)}>{s.name}</button>
            ))}
          </div>
        </div>
      ))}
      {open && (
        <div className="spell-detail">
          <div className="spell-detail-head"><strong>{open}</strong>{rule && <span className="muted small">{rule.en}</span>}<button type="button" className="chip-x" aria-label="Zavřít" onClick={() => setOpen('')}>×</button></div>
          {rule ? <RuleMarkdown src={rule.b} /> : <p className="muted small">Popis tohoto kouzla v kodexu není.</p>}
        </div>
      )}
    </section>
  );
}

function InventoryCard({ p, set }: { p: PlayState; set: (p: PlayState) => void }) {
  const { world } = useStore();
  const [name, setName] = useState('');
  const [qty, setQty] = useState(1);
  const [pick, setPick] = useState('');
  const [q, setQ] = useState('');
  const worldItems = useMemo(() => world.filter((e) => e.type === 'predmet').sort((a, b) => a.name.localeCompare(b.name, 'cs')), [world]);
  const shown = q ? worldItems.filter((e) => normalize(e.name).includes(normalize(q))) : worldItems;
  const setItemQty = (id: string, n: number) => set({ ...p, items: n <= 0 ? p.items.filter((i) => i.id !== id) : p.items.map((i) => (i.id === id ? { ...i, qty: n } : i)) });
  return (
    <section className="panel play-card">
      <h2 className="panel-title">Inventář</h2>
      {p.items.length ? (
        <ul className="inv">
          {p.items.map((it) => {
            const w = it.worldId ? world.find((e) => e.id === it.worldId) : undefined;
            return (
              <li key={it.id}>
                <span className="inv-name">
                  {w ? <a className="link-world" href={href.entry(w.id)}>{w.name}</a> : it.name}
                  {it.worldId && <span className="chip-tag">ze světa</span>}
                </span>
                <Stepper value={it.qty} min={0} label={`Počet: ${it.name}`} onChange={(n) => setItemQty(it.id, n)} />
                <button type="button" className="chip-x" aria-label={`Odebrat ${it.name}`} onClick={() => setItemQty(it.id, 0)}>×</button>
              </li>
            );
          })}
        </ul>
      ) : <p className="muted">Inventář je prázdný.</p>}
      <form className="inv-add" onSubmit={(e) => { e.preventDefault(); set(addItem(p, name, qty)); setName(''); setQty(1); }}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nový předmět, např. lano (15 m)" aria-label="Název předmětu" />
        <input type="number" inputMode="numeric" min={1} value={qty} onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))} aria-label="Počet" className="inv-qty" />
        <button className="btn btn-red" disabled={!name.trim()}>Přidat</button>
      </form>
      <div className="inv-world">
        <h3 className="sh-h">Předměty ze světa</h3>
        {worldItems.length ? (
          <>
            {worldItems.length > 8 && <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Hledat předmět…" aria-label="Hledat předmět ze světa" />}
            <div className="chips">
              {shown.map((e) => (
                <button key={e.id} type="button" className={`chip chip-btn ${pick === e.id ? 'open' : ''}`} onClick={() => setPick(pick === e.id ? '' : e.id)}>{e.name}</button>
              ))}
            </div>
            {pick && (() => {
              const e = worldItems.find((x) => x.id === pick);
              if (!e) return null;
              return (
                <div className="spell-detail">
                  <div className="spell-detail-head"><strong>{e.name}</strong><button type="button" className="chip-x" aria-label="Zavřít" onClick={() => setPick('')}>×</button></div>
                  <p className="pre small">{e.text.replace(/\[\[([^\]|]+\|)?([^\]]+)\]\]/g, '$2').slice(0, 400) || 'Bez popisu.'}</p>
                  <div className="row-btns">
                    <button type="button" className="btn btn-red" onClick={() => { set(addItem(p, e.name, 1, { worldId: e.id })); setPick(''); }}>Zapsat do inventáře</button>
                    <a className="small" href={href.entry(e.id)}>Celý záznam →</a>
                  </div>
                </div>
              );
            })()}
          </>
        ) : (
          <p className="muted small">Ve světě zatím není žádný předmět. PJ ho vytvoří v sekci <a href={href.world('predmet')}>Svět → Předměty</a> a hráči si ho tady zapíšou.</p>
        )}
      </div>
    </section>
  );
}

function CoinsCard({ p, set }: { p: PlayState; set: (p: PlayState) => void }) {
  const total = totalCopper(p.coins);
  return (
    <section className="panel play-card">
      <h2 className="panel-title">Mince</h2>
      <div className="coins">
        {[...COINS].reverse().map((k) => (
          <label key={k} className="coin">
            <span><b>{k}</b> <small className="muted">{COIN_LABEL[k]}</small></span>
            <Stepper value={p.coins[k]} label={COIN_LABEL[k]} onChange={(n) => set({ ...p, coins: { ...p.coins, [k]: n } })} />
          </label>
        ))}
      </div>
      <p className="play-hint">Celkem {(total / COIN_VALUE.zl).toLocaleString('cs', { maximumFractionDigits: 2 })} zl. (1 pl = 10 zl = 20 el = 100 st = 1000 md)</p>
    </section>
  );
}

export function PlayPage({ id }: { id: string }) {
  const { characters, ready, saveCharacter } = useStore();
  const c = characters.find((x) => x.id === id);
  const [notes, setNotes] = useState<string | null>(null);
  const [showFeat, setShowFeat] = useState(false);

  useEffect(() => {
    document.title = c ? `${c.name || 'Postava'} – Kodex` : 'Postava – Kodex';
  }, [c]);

  if (!c) {
    return <main className="content content-plain"><div className="panel">{ready ? <>Postava neexistuje. <a href={href.characters()}>Zpět na postavy</a></> : 'Načítám…'}</div></main>;
  }
  const d = derive(c);
  const p = getPlay(c);
  const set = (next: PlayState) => saveCharacter({ ...c, play: next });
  const cls = CLASS_BY_ID[c.classId];

  const initials = (c.name || '?').trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();

  return (
    <main className="content play">
      <header className="play-banner">
        <div className="play-crest" aria-hidden="true"><span>{initials}</span><em>{c.level}</em></div>
        <div className="play-id">
          <a className="play-back" href={href.characters()}>← Postavy</a>
          <h1>{c.name || 'Bezejmenný hrdina'}</h1>
          <p>{RACE_BY_ID[c.race].name} · {cls.name} · {c.level}. úroveň</p>
        </div>
        <nav className="play-actions">
          <a href={href.editCharacter(c.id)}>Upravit</a>
          {c.level < 20 && <a className="hot" href={href.levelUp(c.id)}>▲ {c.level + 1}. úroveň</a>}
          <a href={href.sheet(c.id)}>Tisk / PDF</a>
        </nav>
      </header>

      <div className="play-stats">
        <div className="st-shield"><b>{d.ac}</b><span>OČ</span></div>
        <div><b>{fmtMod(d.initiative)}</b><span>Iniciativa</span></div>
        <div><b>{fmtSpeed(d.speed)}</b><span>Rychlost</span></div>
        <div><b>{fmtMod(d.prof)}</b><span>Zdatnost</span></div>
        <div><b>{d.passivePerception}</b><span>Pas. vnímání</span></div>
        <button type="button" className={p.inspiration ? 'on' : ''} aria-pressed={p.inspiration} onClick={() => set({ ...p, inspiration: !p.inspiration })}><b>{p.inspiration ? '★' : '☆'}</b><span>Inspirace</span></button>
      </div>

      <div className="play-grid">
        <div className="play-col">
          <section className="panel play-card">
            <h2 className="panel-title">Vlastnosti</h2>
            <div className="play-abilities">
              {ABILITIES.map((a) => (
                <div key={a} className={d.saves[a].proficient ? 'prof' : ''}>
                  <span>{ABILITY_INFO[a].short}</span>
                  <b>{fmtMod(d.mods[a])}</b>
                  <small>{d.abilities[a]}</small>
                  <i title="záchranný hod">zách. {fmtMod(d.saves[a].total)}</i>
                </div>
              ))}
            </div>
          </section>
          <section className="panel play-card">
            <h2 className="panel-title">Dovednosti</h2>
            <ul className="play-skills">
              {d.skills.map((s) => <li key={s.id} className={s.proficient ? 'prof' : ''}><span>{s.expertise ? '◆' : s.proficient ? '●' : '○'} {s.name}</span><b>{fmtMod(s.total)}</b></li>)}
            </ul>
          </section>
        </div>

        <div className="play-col">
          <HpCard c={c} p={p} set={set} />
          <section className="panel play-card">
            <h2 className="panel-title">Útoky</h2>
            <table className="play-table">
              <tbody>
                {d.attacks.map((a, i) => <tr key={i}><td>{a.name}{a.note && <small> {a.note}</small>}</td><td><b>{fmtMod(a.toHit)}</b></td><td>{a.damage}</td></tr>)}
                {d.breath && <tr><td>Dechová zbraň</td><td>SO {d.breath.dc}</td><td>{d.breath.dice} {d.breath.damage}</td></tr>}
              </tbody>
            </table>
          </section>
          <RestCard c={c} p={p} set={set} />
          <CoinsCard p={p} set={set} />
        </div>

        <div className="play-col">
          <SpellsCard c={c} p={p} set={set} />
          <InventoryCard p={p} set={set} />
          <section className="panel play-card">
            <h2 className="panel-title">Poznámky</h2>
            <textarea
              className="play-notes"
              rows={5}
              value={notes ?? c.notes}
              placeholder="Úkoly, jména, stopy…"
              onChange={(e) => setNotes(e.target.value)}
              onBlur={() => { if (notes != null && notes !== c.notes) saveCharacter({ ...c, notes }); setNotes(null); }}
            />
          </section>
          <section className="panel play-card">
            <h2 className="panel-title"><button type="button" className="play-toggle" aria-expanded={showFeat} onClick={() => setShowFeat(!showFeat)}>Schopnosti a rysy <span>{showFeat ? '▴' : '▾'}</span></button></h2>
            {showFeat && (
              <ul className="play-features">
                {features(c).map((f, i) => <li key={i}><strong>{f.name}</strong>{f.text && <>: {f.text}</>}</li>)}
              </ul>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
