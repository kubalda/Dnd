import { useEffect, useMemo, useState } from 'react';
import { derive, finalAbilities, fmtSpeed, type Character } from '../lib/character/calc';
import { ABILITIES, ABILITY_INFO, ARMOR_BY_ID, ARMOR_TYPE_LABEL, CLASS_BY_ID, RACE_BY_ID, type Ability } from '../lib/character/data';
import {
  addItem, applyDamage, applyHealing, COIN_LABEL, COIN_VALUE, COINS, currentHp, getPlay, itemWeight, load, longRest, setTemp, shortRest, spendHitDie, splitInventory, totalCopper, wornCharacter, ownedArmors, ownsShield, figureSnap, figureCharacter, sameFigure,
  type InventoryItem, type PlayState,
} from '../lib/character/play';
import { spellRuleId } from '../lib/character/spells';
import { href } from '../lib/router';
import { getRule } from '../lib/rules';
import { fmtMod, normalize } from '../lib/text';
import { RuleMarkdown } from '../components/Links';
import { useStore } from '../store';
import { PaintedFigure } from '../components/PaintedFigure';
import { FlatFigure } from '../components/FlatFigure';
import { features } from './Sheet';
import { fmtKg, guessWeight } from '../lib/character/weights';
import { ITEMS, itemBody, itemByName, itemFacts, searchItems } from '../lib/items';
import { SpellDeck } from '../components/SpellCards';
import { LevelUpLink, XpBar } from '../components/Xp';
import { ItemDeck } from '../components/ItemCards';

/** Kartičky předmětů v inventáři – návrh, zatím vypnutý, dokud ho DM neschválí. */
const ITEM_CARDS = true;
/** Kouzla jako kartičky – zatím jen ve zkušební verzi. */
const SPELL_CARDS = true;
/** plochá vektorová postavička místo malované (zatím jen na zkoušku) */
const FLAT_FIGURE = false;
const SPELL_VIEW_KEY = 'kodex:kouzla-pohled';
const VIEW_KEY = 'kodex:inventar-pohled';
function readView(): 'karty' | 'seznam' {
  try { return localStorage.getItem(VIEW_KEY) === 'seznam' ? 'seznam' : 'karty'; } catch { return 'karty'; }
}

const SKILL_GROUPS: Ability[] = ['sil', 'obr', 'int', 'mdr', 'cha'];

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
  const cur = currentHp(c, p);
  const pct = Math.round((cur / d.hp) * 100);
  return (
    <section className="panel play-card play-hp">
      <h2 className="panel-title">Životy</h2>
      <div className="hp-row">
        <button type="button" className="hp-btn hp-minus" aria-label="Zranění 1" disabled={cur === 0 && !p.temp} onClick={() => set(applyDamage(c, p, 1))}>−</button>
        <div className={`hp-bar ${cur === 0 ? 'down' : pct <= 50 ? 'low' : ''}`} role="status" aria-label={`Životy ${cur} z ${d.hp}`}>
          <div className="hp-fill" style={{ width: `${pct}%` }} />
          <div className="hp-text"><b>{cur}</b> / {d.hp}{p.temp > 0 && <em> +{p.temp}</em>}</div>
        </div>
        <button type="button" className="hp-btn hp-plus" aria-label="Léčení 1" disabled={cur >= d.hp} onClick={() => set(applyHealing(c, p, 1))}>+</button>
      </div>
      <div className="hp-tools">
        <button type="button" className="btn btn-green" disabled={cur >= d.hp} onClick={() => set(applyHealing(c, p, d.hp))}>Plně vyléčit</button>
        <span className="hp-temp-ctl">Dočasné <Stepper value={p.temp} label="Dočasné životy" onChange={(n) => set(setTemp(p, n))} /></span>
      </div>
      <p className="play-hint">− ubere život (nejdřív dočasné), + přidá. Dočasné životy se nesčítají – platí vyšší hodnota.</p>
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

function ArmorCard({ c, p, set }: { c: Character; p: PlayState; set: (p: PlayState) => void }) {
  const worn = wornCharacter(c, p);
  const armor = worn.armor ? ARMOR_BY_ID[worn.armor] : undefined;
  const d = derive(worn);
  const str = finalAbilities(c).sil;
  const tooWeak = armor?.strReq && str < armor.strReq;
  const owned = ownedArmors(p).map((id) => ARMOR_BY_ID[id]);
  const hasShield = ownsShield(p);
  const desc = (a: (typeof owned)[number]) => `${ARMOR_TYPE_LABEL[a.type]}, OČ ${a.base}${a.type === 'light' ? ' + OBR' : a.type === 'medium' ? ' + OBR (max 2)' : ''}${a.stealthDis ? ' · nevýhoda na Nenápadnost' : ''}`;
  return (
    <section className="panel play-card">
      <h2 className="panel-title">Zbroj a štít</h2>
      <div className="armor-ac"><b>{d.ac}</b><span>OČ<br /><small>{d.acFormula}</small></span></div>
      <ul className="armor-list">
        {owned.map((a) => {
          const on = worn.armor === a.id;
          return (
            <li key={a.id}>
              <span><strong>{a.name} zbroj</strong><small> · {desc(a)}</small></span>
              <button type="button" className={`toggle ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => set(on ? { ...p, armorOff: true } : { ...p, armorOff: false, armorId: a.id })}>{on ? 'Na sobě' : 'Sundaná'}</button>
            </li>
          );
        })}
        {!owned.length && <li><span><strong>Bez zbroje</strong><small> · v inventáři žádnou zbroj nemáš</small></span></li>}
        {hasShield ? (
          <li>
            <span><strong>Štít</strong><small> · +2 k OČ</small></span>
            <button type="button" className={`toggle ${worn.shield ? 'on' : ''}`} aria-pressed={worn.shield} onClick={() => set({ ...p, shieldOff: worn.shield })}>{worn.shield ? 'V ruce' : 'Odložený'}</button>
          </li>
        ) : <li><span><strong>Bez štítu</strong><small> · v inventáři žádný štít nemáš</small></span></li>}
      </ul>
      {tooWeak && <p className="play-warn">Síla {str} je nižší než {armor!.strReq} – rychlost −3 m.</p>}
      <p className="play-hint">Obléct jde jen zbroj a štít, které máš v inventáři. Obléct zbroj trvá 1–10 minut podle druhu, štít 1 akci. <a href={href.rule('zbroje')}>Zbroje a štíty</a></p>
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
  const [view, setView] = useState<'karty' | 'seznam'>(() => { try { return localStorage.getItem(SPELL_VIEW_KEY) === 'seznam' ? 'seznam' : 'karty'; } catch { return 'karty'; } });
  const pick = (v: 'karty' | 'seznam') => { setView(v); try { localStorage.setItem(SPELL_VIEW_KEY, v); } catch { /* bez úložiště */ } };
  const cards = SPELL_CARDS && view === 'karty';
  const levels = [...new Set(c.spells.map((s) => s.level))].sort((a, b) => a - b);
  const rule = open ? getRule(spellRuleId(open)) : undefined;
  return (
    <section className="panel play-card">
      <h2 className="panel-title inv-title">
        Kouzla
        {SPELL_CARDS && c.spells.length > 0 && <span className="inv-view" role="group" aria-label="Zobrazení kouzel">
          <button type="button" aria-pressed={cards} onClick={() => pick('karty')}>Kartičky</button>
          <button type="button" aria-pressed={!cards} onClick={() => pick('seznam')}>Seznam</button>
        </span>}
      </h2>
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
      {cards && <SpellDeck c={c} p={p} set={set} />}
      {!cards && levels.map((l) => (
        <div key={l} className="spell-level">
          <h3 className="sh-h">{l === 0 ? 'Triky' : `${l}. stupeň`}</h3>
          <div className="chips">
            {c.spells.filter((s) => s.level === l).map((s) => (
              <button key={s.name} type="button" className={`chip chip-btn ${open === s.name ? 'open' : ''}`} onClick={() => setOpen(open === s.name ? '' : s.name)}>{s.name}</button>
            ))}
          </div>
        </div>
      ))}
      {!cards && open && (
        <div className="spell-detail">
          <div className="spell-detail-head"><strong>{open}</strong>{rule && <span className="muted small">{rule.en}</span>}<button type="button" className="chip-x" aria-label="Zavřít" onClick={() => setOpen('')}>×</button></div>
          {rule ? <RuleMarkdown src={rule.b} /> : <p className="muted small">Popis tohoto kouzla v kodexu není.</p>}
        </div>
      )}
    </section>
  );
}

function ItemRow({ it, p, set }: { it: InventoryItem; p: PlayState; set: (p: PlayState) => void }) {
  const { world } = useStore();
  const [open, setOpen] = useState(false);
  const w = it.worldId ? world.find((e) => e.id === it.worldId) : undefined;
  const worldText = w?.text.replace(/\[\[([^\]|]+\|)?([^\]]+)\]\]/g, '$2').trim();
  const rule = w ? undefined : it.ruleId ? getRule(it.ruleId) : itemByName(it.name);
  const hasText = !!(it.note?.trim() || worldText || rule);
  const upd = (patch: Partial<InventoryItem>) => set({ ...p, items: p.items.map((i) => (i.id === it.id ? { ...i, ...patch } : i)) });
  const setQty = (n: number) => (n <= 0 ? set({ ...p, items: p.items.filter((i) => i.id !== it.id) }) : upd({ qty: n }));
  const kg = itemWeight(it);
  return (
    <li className={open ? 'open' : ''}>
      <button type="button" className={`inv-name ${hasText ? 'has-text' : ''}`} aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="inv-caret">{open ? '▾' : '▸'}</span>
        {w?.name ?? it.name}
        {it.worldId && <span className="chip-tag">ze světa</span>}
        {rule?.vz && <span className="chip-tag chip-magic">kouzelný</span>}
        {hasText && !open && <span className="inv-has" title="má popisek">✎</span>}
      </button>
      <span className="inv-kg">{kg ? fmtKg(kg * it.qty) : ''}</span>
      <Stepper value={it.qty} min={0} label={`Počet: ${it.name}`} onChange={setQty} />
      {open && (
        <div className="inv-detail">
          {worldText && <p className="pre small">{worldText}</p>}
          {w && <a className="small" href={href.entry(w.id)}>Celý záznam ve světě →</a>}
          {rule && (
            <div className="inv-rule">
              <p className="inv-rule-facts small">{[rule.druh, itemFacts(rule)].filter(Boolean).join(' · ')}{rule.sl ? ` · sladění${rule.sl === 'ano' ? '' : `: ${rule.sl}`}` : ''}</p>
              <RuleMarkdown src={itemBody(rule)} />
              <a className="small" href={href.rule(rule.id)}>Heslo v kodexu →</a>
            </div>
          )}
          <label className="inv-field">Popisek
            <textarea rows={2} value={it.note ?? ''} placeholder="Např. runy na čepeli, od koho je, kolik nábojů zbývá…" onChange={(e) => upd({ note: e.target.value })} />
          </label>
          <div className="inv-detail-row">
            <label className="inv-field inv-field-s">Hmotnost 1 ks (kg)
              <input type="number" inputMode="decimal" min={0} step={0.1} value={it.weight ?? rule?.kg ?? guessWeight(it.name) ?? 0} onChange={(e) => upd({ weight: Math.max(0, Number(e.target.value) || 0) })} />
            </label>
            <button type="button" className="btn" onClick={() => setQty(0)}>Odebrat věc</button>
          </div>
        </div>
      )}
    </li>
  );
}

function LoadBar({ c, p }: { c: Character; p: PlayState }) {
  const l = load(c, p);
  const pct = Math.min(100, (l.carried / l.capacity) * 100);
  const over = l.carried > l.capacity;
  const state = over ? 'Přetížen – rychlost 1,5 m' : l.carried > l.heavy ? 'Silně zatížený (volitelné pravidlo): −6 m, nevýhoda' : l.carried > l.encumbered ? 'Zatížený (volitelné pravidlo): −3 m' : 'Bez omezení';
  return (
    <div className={`load ${over ? 'over' : l.carried > l.encumbered ? 'warn' : ''}`}>
      <div className="load-head">
        <span>Neseš <b>{fmtKg(l.carried)}</b> z {fmtKg(l.capacity)}</span>
        <span>{over ? <>o <b>{fmtKg(l.carried - l.capacity)}</b> víc</> : <>uneseš ještě <b>{fmtKg(l.capacity - l.carried)}</b></>}</span>
      </div>
      <div className="load-bar">
        <div className="load-fill" style={{ width: `${pct}%` }} />
        <i style={{ left: `${(l.encumbered / l.capacity) * 100}%` }} title="zatížení" />
        <i style={{ left: `${(l.heavy / l.capacity) * 100}%` }} title="silné zatížení" />
      </div>
      <p className="play-hint">{state}. Nosnost = Síla × 7,5 kg{l.coins ? `; mince váží ${fmtKg(l.coins)}` : ''}. <a href={href.rule('nosnost')}>Pravidla nosnosti</a></p>
    </div>
  );
}

function InventoryCard({ c, p, set }: { c: Character; p: PlayState; set: (p: PlayState) => void }) {
  const { world } = useStore();
  const [name, setName] = useState('');
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState('');
  const [kg, setKg] = useState('');
  const [more, setMore] = useState(false);
  const [pick, setPick] = useState('');
  const [q, setQ] = useState('');
  const [view, setViewState] = useState(readView);
  const setView = (v: 'karty' | 'seznam') => { setViewState(v); try { localStorage.setItem(VIEW_KEY, v); } catch { /* jen pohodlí */ } };
  const updItem = (it: InventoryItem, patch: Partial<InventoryItem>) => set({ ...p, items: p.items.map((i) => (i.id === it.id ? { ...i, ...patch } : i)) });
  const worldItems = useMemo(() => world.filter((e) => e.type === 'predmet').sort((a, b) => a.name.localeCompare(b.name, 'cs')), [world]);
  const shown = q ? worldItems.filter((e) => normalize(e.name).includes(normalize(q))) : worldItems;
  const guess = guessWeight(name);
  const hits = useMemo(() => searchItems(name, 6), [name]);
  const addRule = (id: string) => {
    const r = getRule(id);
    if (!r) return;
    const extra: Partial<InventoryItem> = { ruleId: r.id };
    if (note.trim()) extra.note = note.trim();
    if (kg !== '') extra.weight = Math.max(0, Number(kg) || 0);
    set(addItem(p, r.t, qty, extra));
    setName(''); setQty(1); setNote(''); setKg(''); setMore(false);
  };
  return (
    <section className="panel play-card">
      <h2 className="panel-title inv-title">
        Inventář
        {ITEM_CARDS && <span className="inv-view" role="group" aria-label="Zobrazení inventáře">
          <button type="button" aria-pressed={view === 'karty'} onClick={() => setView('karty')}>Kartičky</button>
          <button type="button" aria-pressed={view === 'seznam'} onClick={() => setView('seznam')}>Seznam</button>
        </span>}
      </h2>
      <LoadBar c={c} p={p} />
      {p.items.length ? (() => {
        const { gear, rest } = splitInventory(c, p);
        if (ITEM_CARDS && view === 'karty') return (
          <ItemDeck
            c={c} p={p} set={set} gear={gear} rest={rest}
            qtyControl={(it) => <Stepper value={it.qty} min={0} label={`Počet: ${it.name}`} onChange={(n) => (n <= 0 ? set({ ...p, items: p.items.filter((i) => i.id !== it.id) }) : updItem(it, { qty: n }))} />}
            noteField={(it) => (
              <label className="inv-field">Popisek
                <textarea rows={2} value={it.note ?? ''} placeholder="Např. runy na čepeli, od koho je, kolik nábojů zbývá…" onChange={(e) => updItem(it, { note: e.target.value })} />
              </label>
            )}
          />
        );
        return (
          <>
            {gear.length > 0 && (
              <>
                <h3 className="inv-head">Výbava na postavě</h3>
                <ul className="inv inv-gear">{gear.map((it) => <ItemRow key={it.id} it={it} p={p} set={set} />)}</ul>
              </>
            )}
            {gear.length > 0 && rest.length > 0 && <hr className="inv-sep" />}
            {rest.length > 0 && (
              <>
                {gear.length > 0 && <h3 className="inv-head">Ostatní věci</h3>}
                <ul className="inv">{rest.map((it) => <ItemRow key={it.id} it={it} p={p} set={set} />)}</ul>
              </>
            )}
          </>
        );
      })() : <p className="muted">Inventář je prázdný.</p>}
      <form
        className="inv-add"
        onSubmit={(e) => {
          e.preventDefault();
          const extra: Partial<InventoryItem> = {};
          if (note.trim()) extra.note = note.trim();
          if (kg !== '') extra.weight = Math.max(0, Number(kg) || 0);
          set(addItem(p, name, qty, extra));
          setName(''); setQty(1); setNote(''); setKg(''); setMore(false);
        }}
      >
        <div className="inv-add-row">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder={ITEMS.length ? 'Hledej v kodexu nebo napiš vlastní…' : 'Nový předmět, např. lano (15 m)'} aria-label="Název předmětu" />
          <input type="number" inputMode="numeric" min={1} value={qty} onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))} aria-label="Počet" />
          <button className="btn btn-red" disabled={!name.trim()}>Přidat</button>
        </div>
        {hits.length > 0 && (
          <ul className="inv-suggest" aria-label="Předměty z kodexu">
            {hits.map((r) => (
              <li key={r.id}>
                <button type="button" onClick={() => addRule(r.id)}>
                  <span>{r.t}{r.vz && <span className="chip-tag chip-magic">kouzelný</span>}</span>
                  <small className="muted">{itemFacts(r)}</small>
                </button>
              </li>
            ))}
          </ul>
        )}
        {!more && <button type="button" className="linkish small" onClick={() => setMore(true)}>+ popisek a hmotnost</button>}
        {more && (
          <div className="inv-add-more">
            <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Popisek – co je to zač, odkud to je…" aria-label="Popisek předmětu" />
            <label className="inv-field inv-field-s">kg / ks
              <input type="number" inputMode="decimal" min={0} step={0.1} value={kg} placeholder={guess != null ? String(guess) : '0'} onChange={(e) => setKg(e.target.value)} />
            </label>
          </div>
        )}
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
  const { characters, players, ready, saveCharacter } = useStore();
  // DM vidí deník postavy hráče tak, jak ho vidí hráč, ale jen k nahlédnutí
  const own = characters.some((x) => x.id === id);
  const c = characters.find((x) => x.id === id) ?? players.flatMap((pl) => pl.characters).find((x) => x.id === id);
  const owner = own ? undefined : players.find((pl) => pl.characters.some((x) => x.id === id));
  const readOnly = !own;
  const [notes, setNotes] = useState<string | null>(null);
  const [showFeat, setShowFeat] = useState(false);
  const [showStory, setShowStory] = useState(false);

  useEffect(() => {
    document.title = c ? `${c.name || 'Postava'} – Kodex` : 'Postava – Kodex';
  }, [c]);

  if (!c) {
    return <main className="content content-plain"><div className="panel">{ready ? <>Postava neexistuje. <a href={href.characters()}>Zpět na postavy</a></> : 'Načítám…'}</div></main>;
  }
  const p = getPlay(c);
  const d = derive(wornCharacter(c, p));
  // první změna v deníku zapamatuje, jak postavička vypadá; dál se mění jen tlačítkem Dogenerovat
  const set = (next: PlayState) => !readOnly && saveCharacter({ ...c, play: next.figure || !FLAT_FIGURE ? next : { ...next, figure: figureSnap(c, p) } });
  const figureStale = !!p.figure && !sameFigure(p.figure, figureSnap(c, p));
  const cls = CLASS_BY_ID[c.classId];

  const initials = (c.name || '?').trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();

  return (
    <main className={`content play${readOnly ? ' is-readonly' : ''}`}>
      {readOnly && <p className="panel readonly-note">Náhled deníku hráče {owner?.nick ? <b>{owner.nick}</b> : ''} – takhle ho vidí hráč. Měnit ho může jen on.</p>}
      <header className="play-banner">
        <div className="play-crest" aria-hidden="true"><span>{initials}</span><em>{c.level}</em></div>
        <div className="play-id">
          <a className="play-back" href={href.characters()}>← Postavy</a>
          <h1>{c.name || 'Bezejmenný hrdina'}</h1>
          <p>{RACE_BY_ID[c.race].name} · {cls.name} · {c.level}. úroveň</p>
        </div>
        <nav className="play-actions">
          {!readOnly && <a href={href.editCharacter(c.id)}>Upravit</a>}
          {!readOnly && <LevelUpLink c={c} className="hot">▲ {c.level + 1}. úroveň</LevelUpLink>}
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

      <XpBar c={c} owner={owner?.uid} readOnly={readOnly} />

      <div className="play-grid">
        <div className="play-col">
          <section className={`panel play-card figure-card${p.hideFigure ? ' is-off' : ''}`}>
            <h2 className="panel-title">
              <button type="button" className="play-toggle" aria-expanded={!p.hideFigure} onClick={() => set({ ...p, hideFigure: !p.hideFigure })}>
                Ukázka postavy <span>{p.hideFigure ? 'zapnout ▾' : 'vypnout ▴'}</span>
              </button>
            </h2>
            {!p.hideFigure && !FLAT_FIGURE && <PaintedFigure c={wornCharacter(c, p)} down={p.hp === 0} />}
            {!p.hideFigure && FLAT_FIGURE && (
              <>
                <FlatFigure c={figureCharacter(c, p)} down={p.hp === 0} />
                <div className="figure-regen">
                  {figureStale ? <small>Výbava nebo vzhled se od posledního kreslení změnily.</small> : <small>Postavička odpovídá výbavě a vzhledu.</small>}
                  <button type="button" className="btn btn-red" disabled={!figureStale} onClick={() => set({ ...p, figure: figureSnap(c, p) })}>Dogenerovat</button>
                </div>
              </>
            )}
          </section>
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
            <h2 className="panel-title"><button type="button" className="play-toggle" aria-expanded={showFeat} onClick={() => setShowFeat(!showFeat)}>Schopnosti a rysy <span>{showFeat ? '▴' : '▾'}</span></button></h2>
            {showFeat && (
              <ul className="play-features">
                {features(c).map((f, i) => <li key={i}><strong>{f.name}</strong>{f.text && <>: {f.text}</>}</li>)}
              </ul>
            )}
          </section>
          <section className="panel play-card">
            <h2 className="panel-title"><button type="button" className="play-toggle" aria-expanded={showStory} onClick={() => setShowStory(!showStory)}>Příběh a povaha <span>{showStory ? '▴' : '▾'}</span></button></h2>
            {showStory && (() => {
              const rows: [string, string][] = ([
                ['Vzhled', c.appearance], ['Povahové rysy', c.trait], ['Ideály', c.ideal], ['Pouta', c.bond], ['Slabosti', c.flaw], ['Příběh postavy', c.backstory],
              ] as [string, string | undefined][]).filter((r): r is [string, string] => !!r[1]?.trim());
              return rows.length ? (
                <dl className="play-story">
                  {rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
                </dl>
              ) : (
                <p className="muted small">{readOnly ? 'Hráč zatím příběh ani povahu nevyplnil.' : <>Zatím nevyplněno. Doplníš v <a href={href.editCharacter(c.id)}>Upravit</a> (krok Popis).</>}</p>
              );
            })()}
          </section>
          <section className="panel play-card">
            <h2 className="panel-title">Dovednosti</h2>
            {SKILL_GROUPS.map((a) => (
              <div key={a} className="skill-group">
                <div className="skill-group-h"><span>{ABILITY_INFO[a].name}</span><b>{fmtMod(d.mods[a])}</b></div>
                <ul className="play-skills">
                  {d.skills.filter((s) => s.ability === a).map((s) => <li key={s.id} className={s.proficient ? 'prof' : ''}><span>{s.expertise ? '◆' : s.proficient ? '●' : '○'} {s.name}</span><b>{fmtMod(s.total)}</b></li>)}
                </ul>
              </div>
            ))}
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
          <ArmorCard c={c} p={p} set={set} />
          <RestCard c={c} p={p} set={set} />
          <CoinsCard p={p} set={set} />
        </div>

        <div className="play-col">
          <SpellsCard c={c} p={p} set={set} />
          <InventoryCard c={c} p={p} set={set} />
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
        </div>
      </div>
    </main>
  );
}
