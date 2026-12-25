import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Hero } from '../components/Hero';
import { RuleLink, RuleMarkdown } from '../components/Links';
import {
  capstoneBonus, classArmor, abilityMod, activeFightingStyle, equipmentList, allSkillProficiencies, asiPoints, asiSpent, expertiseCount, fightingStyleOptions, fixedLanguages, languageChoiceCount, defaultAssign, derive, emptyAssign, finalAbilities, spellLimits, extraSkillCount, fixedSkills, fmtSpeed, isWeaponProficient, newCharacter,
  pointBuyCost, POINT_BUDGET, POINT_COST, racialBonuses, roll4d6, STANDARD_ARRAY, baseAbilities, clampLevel, type AbilityMethod, type Character,
} from '../lib/character/calc';
import {
  ABILITIES, ABILITY_INFO, ALIGNMENTS, ARMOR_TYPE_LABEL, ARMORS, BACKGROUND_BY_ID, BACKGROUNDS, CLASS_BY_ID, CLASSES, DRAGON_ANCESTRIES,
  FIGHTING_STYLES, RACE_BY_ID, RACES, SKILL_BY_ID, SKILLS, STARTING_WEALTH, LANGUAGES, WEAPONS, type Ability, type ArmorType, type ClassId, type RaceId, type SkillId,
} from '../lib/character/data';
import { getRule, SOURCES } from '../lib/rules';
import { classSpellList, spellRuleId } from '../lib/character/spells';
import { levelFeatures, subclassOptions, SUBCLASS_LEVEL } from '../lib/character/progression';
import { href, navigate } from '../lib/router';
import { fmtMod, normalize } from '../lib/text';
import { pickScene } from '../scenes/themes';
import { useStore } from '../store';
import type { SceneId } from '../scenes/scenes';

const STEPS = ['Rasa', 'Zázemí', 'Povolání', 'Vlastnosti', 'Kouzla', 'Výbava', 'Popis', 'Hotovo'];

export function newId() {
  return 'p-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
}

/* ------------------------------------------------------------------ */
/* Pomocné komponenty                                                  */
/* ------------------------------------------------------------------ */

function RuleBox({ id, title, linkOnly }: { id: string; title?: string; linkOnly?: boolean }) {
  const r = getRule(id);
  const [open, setOpen] = useState(false);
  if (!r) return null;
  if (linkOnly) {
    return (
      <aside className="rule-box rule-box-link">
        <div className="rule-box-head">
          <span className="pv-kicker">Z pravidel</span>
          <strong>{title ?? r.t}</strong>
          <a className="small" href={href.rule(r.id)} target="_blank" rel="noreferrer">Celé heslo →</a>
        </div>
      </aside>
    );
  }
  return (
    <aside className={`rule-box ${open ? 'open' : ''}`}>
      <div className="rule-box-head">
        <span className="pv-kicker">Z pravidel</span>
        <strong>{title ?? r.t}</strong>
        <a className="small" href={href.rule(r.id)} target="_blank" rel="noreferrer">Celé heslo →</a>
      </div>
      <div className="rule-box-body">
        <RuleMarkdown src={r.b} />
      </div>
      <button type="button" className="linkish small" onClick={() => setOpen((o) => !o)}>{open ? 'Méně' : 'Zobrazit celé zde'}</button>
    </aside>
  );
}

export function Choice({ selected, onClick, title, sub, children }: { selected: boolean; onClick: () => void; title: ReactNode; sub?: ReactNode; children?: ReactNode }) {
  return (
    <button type="button" className={`choice ${selected ? 'selected' : ''}`} aria-pressed={selected} onClick={onClick}>
      <strong>{title}</strong>
      {sub && <span className="choice-sub">{sub}</span>}
      {children}
    </button>
  );
}

function bonusText(b: Partial<Record<Ability, number>>) {
  const entries = ABILITIES.filter((a) => b[a]).map((a) => `${ABILITY_INFO[a].short} ${fmtMod(b[a]!)}`);
  return entries.length === 6 ? '+1 ke všem' : entries.join(', ');
}

export function toggleIn<T>(arr: T[], v: T, max: number): T[] {
  if (arr.includes(v)) return arr.filter((x) => x !== v);
  if (arr.length >= max) return arr;
  return [...arr, v];
}

/* ------------------------------------------------------------------ */
/* Kroky                                                               */
/* ------------------------------------------------------------------ */

export type Upd = (patch: Partial<Character>) => void;

const RACE_BASES = [...new Set(RACES.map((r) => r.base))];
const HANKE_KEY = 'kodex:rasy-hanke';

function StepRace({ c, upd }: { c: Character; upd: Upd }) {
  const race = RACE_BY_ID[c.race];
  const subraces = RACES.filter((r) => r.base === race.base);
  const [hanke, setHanke] = useState(() => !!race.extra || (() => { try { return localStorage.getItem(HANKE_KEY) === '1'; } catch { return false; } })());
  const toggleHanke = (on: boolean) => {
    setHanke(on);
    try { localStorage.setItem(HANKE_KEY, on ? '1' : '0'); } catch { /* bez úložiště */ }
    if (!on && race.extra) upd({ race: 'clovek', halfElfAbilities: [], halfElfSkills: [] });
  };
  const bases = RACE_BASES.filter((b) => hanke || !RACES.find((r) => r.base === b)?.extra);
  return (
    <>
      <h2 className="step-title">1 · Rasa</h2>
      <label className={`check race-extra ${hanke ? 'on' : ''}`}>
        <input type="checkbox" checked={hanke} onChange={(e) => toggleHanke(e.target.checked)} />
        Hanke B/S <span className="muted small">další rasy (Aasimar)</span>
      </label>
      <div className="choices">
        {bases.map((base) => {
          const subs = RACES.filter((r) => r.base === base);
          const pick = (id: RaceId) => upd({ race: id, halfElfAbilities: [], halfElfSkills: [] });
          return (
            <Choice key={base} selected={race.base === base} onClick={() => race.base !== base && pick(subs[0].id)} title={base}
              sub={subs.length > 1
                ? <><span className="choice-subrace">{subs.length} poddruhy</span>{subs.map((r) => r.subrace).join(', ')}</>
                : `${subs[0].flexAsi ? '+2 a +1 dle volby' : bonusText(subs[0].bonuses)}${subs[0].choice ? ' a +1 ke dvěma' : ''} · ${fmtSpeed(subs[0].speed)}`} />
          );
        })}
      </div>
      {subraces.length > 1 && (
        <div className="subrace-pick">
          <h3 className="subrace-title">Poddruh – {race.base.toLowerCase()}</h3>
          <div className="choices choices-sub">
            {subraces.map((r) => (
              <Choice key={r.id} selected={c.race === r.id} onClick={() => upd({ race: r.id, halfElfAbilities: [], halfElfSkills: [] })} title={r.subrace}
                sub={<>{`${bonusText(r.bonuses)} · ${fmtSpeed(r.speed)}`}{r.source && <span className="choice-source">mimo SRD</span>}</>} />
            ))}
          </div>
        </div>
      )}
      <div className="step-detail">
        <div>
          <h3>{race.base}{race.subrace && <span className="muted"> · poddruh {race.subrace}</span>}</h3>
          {!race.subrace && race.source && <p className="muted small">Zdroj: {race.source}.</p>}
          {race.subrace && <p className="muted small">Hodnoty níže jsou rysy rasy i poddruhu dohromady. {race.source ? `Zdroj poddruhu: ${race.source} (mimo SRD 5.1).` : 'Poddruh je ze SRD 5.1.'}</p>}
          <dl className="dl">
            <dt>Vlastnosti</dt><dd>{race.flexAsi ? '+2 k jedné a +1 k jiné vlastnosti dle volby' : bonusText(race.bonuses)}{race.choice ? ' + dvě další dle volby +1' : ''}</dd>
            <dt>Velikost</dt><dd>{race.size}</dd>
            <dt>Rychlost</dt><dd>{fmtSpeed(race.speed)}</dd>
            {race.skills.length > 0 && (<><dt>Dovednosti</dt><dd>{race.skills.map((s) => SKILL_BY_ID[s].name).join(', ')}</dd></>)}
            {race.tools && (<><dt>Nástroje</dt><dd>{race.tools}</dd></>)}
            <dt>Jazyky</dt><dd>{race.languages.join(', ')}</dd>
          </dl>
          {race.traits.length > 0 && <ul className="traits">{race.traits.map((t) => <li key={t}>{t}</li>)}</ul>}

          {race.choice && (
            <div className="subchoice">
              <h4>+1 ke dvěma vlastnostem (kromě Charismy) <span className="muted small">{c.halfElfAbilities.length}/2</span></h4>
              <div className="checks">
                {ABILITIES.filter((a) => a !== 'cha').map((a) => (
                  <label key={a} className={`check ${c.halfElfAbilities.includes(a) ? 'on' : ''}`}>
                    <input type="checkbox" checked={c.halfElfAbilities.includes(a)} disabled={!c.halfElfAbilities.includes(a) && c.halfElfAbilities.length >= 2} onChange={() => upd({ halfElfAbilities: toggleIn(c.halfElfAbilities, a, 2) })} />
                    {ABILITY_INFO[a].name}
                  </label>
                ))}
              </div>
              <h4>Všestrannost: dvě dovednosti <span className="muted small">{c.halfElfSkills.length}/2</span></h4>
              <div className="checks">
                {SKILLS.map((s) => (
                  <label key={s.id} className={`check ${c.halfElfSkills.includes(s.id) ? 'on' : ''}`}>
                    <input type="checkbox" checked={c.halfElfSkills.includes(s.id)} disabled={!c.halfElfSkills.includes(s.id) && c.halfElfSkills.length >= 2} onChange={() => upd({ halfElfSkills: toggleIn(c.halfElfSkills, s.id, 2) })} />
                    {s.name} <span className="muted small">{ABILITY_INFO[s.ability].short}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
          {race.flexAsi && (
            <div className="subchoice">
              <h4>Zvýšení vlastností (pravidla 2024)</h4>
              <div className="flex-asi">
                {(['+2', '+1'] as const).map((lab, i) => (
                  <label key={lab}>{lab}{' '}
                    <select className="input" value={c.halfElfAbilities[i] ?? ''} onChange={(e) => {
                      const next = [...c.halfElfAbilities.slice(0, 2)];
                      next[i] = e.target.value as Ability;
                      upd({ halfElfAbilities: next.filter(Boolean) as Ability[] });
                    }}>
                      <option value="">vyber…</option>
                      {ABILITIES.filter((a) => a !== c.halfElfAbilities[1 - i]).map((a) => <option key={a} value={a}>{ABILITY_INFO[a].name}</option>)}
                    </select>
                  </label>
                ))}
              </div>
            </div>
          )}
          {c.race === 'drakorozeny' && (
            <div className="subchoice">
              <h4>Dračí předek</h4>
              <div className="table-wrap">
                <table className="table-pick">
                  <thead><tr><th></th><th>Drak</th><th>Zranění</th><th>Dechová zbraň</th><th>Záchrana</th></tr></thead>
                  <tbody>
                    {DRAGON_ANCESTRIES.map((d) => (
                      <tr key={d.id} className={c.dragonAncestry === d.id ? 'on' : ''} onClick={() => upd({ dragonAncestry: d.id })}>
                        <td><input type="radio" name="anc" checked={c.dragonAncestry === d.id} onChange={() => upd({ dragonAncestry: d.id })} aria-label={d.name} /></td>
                        <td>{d.name}</td><td>{d.damage}</td><td>{d.area}</td><td>{ABILITY_INFO[d.save].short}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
        <RuleBox id={race.ruleId} linkOnly />
      </div>
    </>
  );
}

function StepBackground({ c, upd }: { c: Character; upd: Upd }) {
  const bg = BACKGROUND_BY_ID[c.background];
  const raceSkills = fixedSkills({ ...c, background: 'vlastni', customBgSkills: [] });
  return (
    <>
      <h2 className="step-title">2 · Zázemí</h2>
      <div className="choices">
        {BACKGROUNDS.map((b) => (
          <Choice key={b.id} selected={c.background === b.id} onClick={() => upd({ background: b.id, ...(b.id === 'vlastni' ? {} : { customBgSkills: [] }), money: '' })} title={b.name} sub={b.skills.length ? b.skills.map((s) => SKILL_BY_ID[s].name).join(', ') : '2 libovolné dovednosti'} />
        ))}
      </div>
      <div className="step-detail">
        <div>
          <h3>{bg.name}</h3>
          <dl className="dl">
            <dt>Dovednosti</dt>
            <dd>
              {bg.skills.length ? bg.skills.map((s) => (
                <span key={s}>{SKILL_BY_ID[s].name}{raceSkills.has(s) && <em className="warn small"> (už máš z rasy – za překryv si v kroku Povolání vybereš jinou)</em>}{' '}</span>
              )) : 'dvě libovolné'}
            </dd>
            <dt>Nástroje a jazyky</dt><dd>{bg.other}</dd>
            <dt>Výbava</dt><dd>{bg.equipment}, {bg.money} zl</dd>
            <dt>Zvláštní výhoda</dt><dd>{bg.feature}</dd>
          </dl>
          {c.background === 'vlastni' && (
            <div className="subchoice">
              <h4>Vyber 2 dovednosti <span className="muted small">{c.customBgSkills.length}/2</span></h4>
              <div className="checks">
                {SKILLS.map((s) => {
                  const fromRace = raceSkills.has(s.id);
                  return (
                    <label key={s.id} className={`check ${c.customBgSkills.includes(s.id) ? 'on' : ''} ${fromRace ? 'dim' : ''}`}>
                      <input type="checkbox" checked={c.customBgSkills.includes(s.id)} disabled={fromRace || (!c.customBgSkills.includes(s.id) && c.customBgSkills.length >= 2)} onChange={() => upd({ customBgSkills: toggleIn(c.customBgSkills, s.id, 2) })} />
                      {s.name} {fromRace && <span className="tag">z rasy</span>}
                    </label>
                  );
                })}
              </div>
            </div>
          )}
        </div>
        <RuleBox id="zazemi" linkOnly />
      </div>
    </>
  );
}

function SpellDetail({ name, selected, canAdd, onToggle, onClose }: { name: string; selected: boolean; canAdd: boolean; onToggle: () => void; onClose: () => void }) {
  const r = getRule(spellRuleId(name));
  return (
    <div className="spell-detail" role="region" aria-label={name}>
      <div className="spell-detail-head">
        <strong>{name}</strong>
        {r && <span className="muted small">{r.en}</span>}
        <button type="button" className="chip-x" aria-label="Zavřít popis" onClick={onClose}>×</button>
      </div>
      {r ? <RuleMarkdown src={r.b} /> : <p className="muted small">Popis tohoto kouzla v kodexu zatím není.</p>}
      <div className="row-btns">
        <button type="button" className={selected ? 'btn' : 'btn btn-red'} disabled={!selected && !canAdd} onClick={onToggle}>{selected ? 'Odebrat kouzlo' : 'Vybrat kouzlo'}</button>
        {r && <a className="small" href={href.rule(r.id)} target="_blank" rel="noreferrer">Celé heslo →</a>}
        {!selected && !canAdd && <span className="muted small">Máš plný počet – nejdřív nějaké odeber.</span>}
      </div>
    </div>
  );
}

export function SpellPicker({ c, upd }: { c: Character; upd: Upd }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState('');
  const lim = spellLimits(c)!;
  const list = classSpellList(c.classId);
  const nCan = c.spells.filter((s) => s.level === 0).length;
  const nSp = c.spells.filter((s) => s.level > 0).length;
  const canAdd = (l: number) => (l === 0 ? nCan < lim.cantrips : l <= lim.maxLevel && nSp < lim.spells);
  const has = (n: string) => c.spells.some((x) => x.name === n);
  const toggle = (n: string, l: number) => {
    if (has(n)) upd({ spells: c.spells.filter((x) => x.name !== n) });
    else if (canAdd(l)) upd({ spells: [...c.spells, { name: n, level: l }].sort((a, b) => a.level - b.level || a.name.localeCompare(b.name, 'cs')) });
  };
  const levels = [...(lim.cantrips > 0 ? [0] : []), ...Array.from({ length: lim.maxLevel }, (_, i) => i + 1)];
  const nq = normalize(q.trim());
  if (lim.cantrips === 0 && lim.spells === 0) {
    return (
      <div className="subchoice">
        <h4>Kouzla</h4>
        <p className="muted small">Na {c.level}. úrovni ještě kouzla nemáš (od 2. úrovně).</p>
      </div>
    );
  }
  return (
    <div className="subchoice">
      <h4>
        Triky a kouzla{' '}
        <span className="muted small">
          {lim.cantrips > 0 && <>triky <span className={nCan > lim.cantrips ? 'warn' : ''}>{nCan}/{lim.cantrips}</span> · </>}
          {lim.prepared ? 'připravená' : 'známá'} kouzla <span className={nSp > lim.spells ? 'warn' : ''}>{nSp}/{lim.spells}</span>
          {lim.maxLevel > 0 && <> · nejvýš {lim.maxLevel}. stupně</>}
        </span>
      </h4>
      {c.spells.length > 0 && (
        <ul className="chips">
          {c.spells.map((s) => (
            <li key={s.name} className={`chip ${list.some((x) => x.name === s.name) ? '' : 'chip-warn'}`}>
              {s.level === 0 ? 'trik' : `${s.level}.`} · {s.name}
              <button type="button" className="chip-x" aria-label={`Odebrat ${s.name}`} onClick={() => upd({ spells: c.spells.filter((x) => x.name !== s.name) })}>×</button>
            </li>
          ))}
        </ul>
      )}
      <input className="input" type="search" placeholder="Hledat v seznamu kouzel…" value={q} onChange={(e) => setQ(e.target.value)} />
      {levels.map((l) => {
        const items = list.filter((s) => s.level === l && (!nq || normalize(s.name).includes(nq) || normalize(s.en).includes(nq)));
        if (!items.length) return null;
        return (
          <div key={l} className="spell-level">
            <h5>{l === 0 ? 'Triky' : `${l}. stupeň`}</h5>
            <div className="sugg">
              {items.map((s) => (
                <button type="button" key={s.name} className={`chip chip-btn ${has(s.name) ? 'on' : ''} ${open === s.name ? 'open' : ''}`} aria-expanded={open === s.name} title={s.en || undefined} onClick={() => setOpen(open === s.name ? '' : s.name)}>
                  {has(s.name) ? '✓ ' : ''}{s.name}
                </button>
              ))}
            </div>
            {items.some((s) => s.name === open) && (
              <SpellDetail name={open} selected={has(open)} canAdd={canAdd(l)} onToggle={() => toggle(open, l)} onClose={() => setOpen('')} />
            )}
          </div>
        );
      })}
      {!list.length && <p className="muted small">Seznam kouzel tohoto povolání je v rozšíření, které tu není načtené.</p>}
      {!canAdd(0) && !canAdd(1) && lim.maxLevel > 0 && <p className="muted small">Máš vybraný plný počet. Chceš-li jiné kouzlo, nejdřív nějaké odeber.</p>}
    </div>
  );
}

function StepClass({ c, upd }: { c: Character; upd: Upd }) {
  const cls = CLASS_BY_ID[c.classId];
  const fixed = fixedSkills(c);
  const list = cls.skillList ?? SKILLS.map((s) => s.id);
  const extraN = extraSkillCount(c);
  const chosen = c.classSkills.filter((s) => list.includes(s) && !fixed.has(s));
  const profs = allSkillProficiencies(c);
  const expN = expertiseCount(c);
  const pickClass = (id: ClassId) => {
    const d = CLASS_BY_ID[id].defaults;
    upd({
      classId: id, subclass: '', classSkills: [], extraSkills: [], expertise: [], spells: [], fightingStyle: '', asi: {},
      armor: d.armor, shield: d.shield, weapons: [...d.weapons], gear: d.gear,
    });
  };
  const sourceLabel = (s: SkillId) => (fixed.get(s) === 'rasa' ? 'z rasy' : 'ze zázemí');
  const subs = subclassOptions(cls.id);
  const lvFeats = levelFeatures(cls.id, c.level);
  return (
    <>
      <h2 className="step-title">3 · Povolání</h2>
      <div className="choices choices-12">
        {CLASSES.map((k) => (
          <Choice key={k.id} selected={c.classId === k.id} onClick={() => pickClass(k.id)} title={k.name} sub={`k${k.hitDie} · ${k.primary}`} />
        ))}
      </div>
      <div className="step-detail">
        <div>
          <h3>{cls.name}</h3>
          <dl className="dl">
            <dt>Kostka životů</dt><dd>k{cls.hitDie}</dd>
            <dt>Záchrany</dt><dd>{cls.saves.map((a) => ABILITY_INFO[a].name).join(', ')}</dd>
            <dt>Zbroje</dt><dd>{cls.armorText}</dd>
            <dt>Zbraně</dt><dd>{cls.weaponsText}</dd>
            {cls.tools && (<><dt>Nástroje</dt><dd>{cls.tools}</dd></>)}
          </dl>
          <h4>Schopnosti 1. úrovně</h4>
          <ul className="traits">{cls.features.map((f) => <li key={f.name}><strong>{f.name}:</strong> {f.text}</li>)}</ul>
          {subs.length > 0 && c.level >= SUBCLASS_LEVEL[cls.id] && (
            <div className="subchoice">
              <h4>
                Podtřída <span className="muted small">od {SUBCLASS_LEVEL[cls.id]}. úrovně</span>
              </h4>
              <div className="choices choices-sub">
                {subs.map((o) => (
                  <Choice key={o.id} selected={c.subclass === o.id} onClick={() => upd({ subclass: c.subclass === o.id ? '' : o.id })} title={o.name}
                    sub={o.source === 'SRD' ? 'SRD 5.1' : <span className="choice-source">{SOURCES[o.source] ?? o.source}</span>} />
                ))}
              </div>
              {c.subclass && getRule(c.subclass) && (
                <p className="small">Podrobnosti: <RuleLink id={c.subclass} /> · <RuleLink id={`${cls.id}-postup`}>postup 1.–20. úrovně</RuleLink></p>
              )}
            </div>
          )}
          {lvFeats.length > 0 && (
            <>
              <h4>Schopnosti do {c.level}. úrovně</h4>
              <ul className="traits">{lvFeats.map((f) => <li key={f.level}><strong>{f.level}.:</strong> {f.text}</li>)}</ul>
            </>
          )}

          <div className="subchoice">
            <h4>
              Dovednosti: vyber {cls.skillCount} {cls.skillList ? 'ze seznamu povolání' : '(libovolné)'} <span className="muted small">{Math.min(chosen.length, cls.skillCount)}/{cls.skillCount}</span>
            </h4>
            <div className="checks">
              {list.map((s) => {
                const owned = fixed.has(s);
                const on = chosen.includes(s);
                return (
                  <label key={s} className={`check ${on ? 'on' : ''} ${owned ? 'dim' : ''}`}>
                    <input type="checkbox" checked={owned || on} disabled={owned || (!on && chosen.length >= cls.skillCount)} onChange={() => upd({ classSkills: toggleIn(chosen, s, cls.skillCount) })} />
                    {SKILL_BY_ID[s].name} <span className="muted small">{ABILITY_INFO[SKILL_BY_ID[s].ability].short}</span>
                    {owned && <span className="tag">{sourceLabel(s)}</span>}
                  </label>
                );
              })}
            </div>
          </div>

          {extraN > 0 && (
            <div className="subchoice subchoice-extra">
              <h4>Náhradní dovednost{extraN > 1 ? 'i' : ''}: vyber {extraN} libovolné <span className="muted small">{c.extraSkills.filter((s) => !fixed.has(s) && !chosen.includes(s)).length}/{extraN}</span></h4>
              <p className="muted small">Za každou dovednost, která se kryje (rasa a zázemí, nebo nedostatek volných v seznamu povolání), smíš vybrat jinou.</p>
              <div className="checks">
                {SKILLS.filter((s) => !fixed.has(s.id) && !chosen.includes(s.id)).map((s) => {
                  const ex = c.extraSkills.filter((x) => !fixed.has(x) && !chosen.includes(x));
                  const on = ex.includes(s.id);
                  return (
                    <label key={s.id} className={`check ${on ? 'on' : ''}`}>
                      <input type="checkbox" checked={on} disabled={!on && ex.length >= extraN} onChange={() => upd({ extraSkills: toggleIn(ex, s.id, extraN) })} />
                      {s.name}
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {fightingStyleOptions(c).length > 0 && (
            <div className="subchoice">
              <h4>Bojový styl {c.classId !== 'bojovnik' && <span className="muted small">od 2. úrovně</span>}</h4>
              <div className="radios">
                {FIGHTING_STYLES.filter((f) => fightingStyleOptions(c).includes(f.id)).map((f) => (
                  <label key={f.id} className={`radio ${c.fightingStyle === f.id ? 'on' : ''}`}>
                    <input type="radio" name="fs" checked={c.fightingStyle === f.id} onChange={() => upd({ fightingStyle: f.id })} />
                    <strong>{f.name}</strong> <span className="muted small">{f.text}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {expN > 0 && (
            <div className="subchoice">
              <h4>Odbornost: {expN} zdatné dovednosti{c.classId === 'tulak' ? ' nebo zlodějské náčiní' : ''} <span className="muted small">{c.expertise.length}/{expN}</span></h4>
              <div className="checks">
                {[...profs.keys()].map((s) => (
                  <label key={s} className={`check ${c.expertise.includes(s) ? 'on' : ''}`}>
                    <input type="checkbox" checked={c.expertise.includes(s)} disabled={!c.expertise.includes(s) && c.expertise.length >= expN} onChange={() => upd({ expertise: toggleIn(c.expertise, s, expN) })} />
                    {SKILL_BY_ID[s].name}
                  </label>
                ))}
                {c.classId === 'tulak' && (
                  <label className={`check ${c.expertise.includes('naradi') ? 'on' : ''}`}>
                    <input type="checkbox" checked={c.expertise.includes('naradi')} disabled={!c.expertise.includes('naradi') && c.expertise.length >= expN} onChange={() => upd({ expertise: toggleIn(c.expertise, 'naradi' as const, expN) })} />
                    zlodějské náčiní
                  </label>
                )}
              </div>
            </div>
          )}

          {cls.spellcasting && <p className="muted small">Triky a kouzla vybereš v kroku 5, až budeš znát své vlastnosti – jejich počet závisí na sesílací vlastnosti ({ABILITY_INFO[cls.spellcasting.ability].name}).</p>}
        </div>
        <RuleBox id={cls.ruleId} linkOnly />
      </div>
    </>
  );
}

function StepAbilities({ c, upd }: { c: Character; upd: Upd }) {
  const asiN = asiPoints(c);
  const asiLeft = asiN - asiSpent(c);
  const base = baseAbilities(c);
  const bon = racialBonuses(c);
  const cls = CLASS_BY_ID[c.classId];
  const spent = pointBuyCost(c.pointBuy);
  const methods: { id: AbilityMethod; label: string }[] = [
    { id: 'standard', label: 'Standardní sada' },
    { id: 'pointbuy', label: 'Nákup bodů' },
    { id: 'roll', label: 'Házení 4k6' },
  ];
  // klikací přiřazení: každá hodnota jen jednou, opětovné kliknutí ji uvolní
  const pick = (key: 'stdAssign' | 'rollAssign', a: Ability, idx: number) => {
    const cur = { ...c[key] };
    if (cur[a] === idx) cur[a] = -1;
    else if (ABILITIES.some((x) => x !== a && cur[x] === idx)) return;
    else cur[a] = idx;
    upd({ [key]: cur } as Partial<Character>);
  };
  const newRolls = () => ({ rolls: Array.from({ length: 6 }, () => roll4d6()).sort((a, b) => b.total - a.total), rollAssign: emptyAssign() });
  const rollAll = () => upd(newRolls());
  const assignKey = c.abilityMethod === 'roll' ? 'rollAssign' : 'stdAssign';
  const values = c.abilityMethod === 'roll' ? c.rolls.map((r) => r.total) : STANDARD_ARRAY;
  const assign = c[assignKey];
  const unassigned = c.abilityMethod !== 'pointbuy' ? ABILITIES.filter((a) => !(assign[a] >= 0 && assign[a] < values.length)) : [];
  const freeIdx = values.map((_, i) => i).filter((i) => !ABILITIES.some((a) => assign[a] === i));
  const owner = (i: number) => ABILITIES.find((a) => assign[a] === i);

  return (
    <>
      <h2 className="step-title">4 · Vlastnosti</h2>
      <div className="seg seg-big" role="tablist">
        {methods.map((m) => (
          <button key={m.id} type="button" role="tab" aria-selected={c.abilityMethod === m.id} className={c.abilityMethod === m.id ? 'on' : ''} onClick={() => upd({ abilityMethod: m.id, ...(m.id === 'roll' && c.rolls.length === 0 ? newRolls() : {}) })}>
            {m.label}
          </button>
        ))}
      </div>
      <div className="step-detail">
        <div>
          {c.abilityMethod === 'standard' && (
            <p className="muted">Rozděl hodnoty {STANDARD_ARRAY.join(', ')} mezi šest vlastností: u každé vlastnosti klikni na jednu hodnotu. Každou hodnotu lze použít jen jednou, dalším kliknutím ji uvolníš.</p>
          )}
          {c.abilityMethod === 'pointbuy' && (
            <p className={spent > POINT_BUDGET ? 'warn' : 'muted'}>
              Utraceno <strong>{spent}</strong> z {POINT_BUDGET} bodů (zbývá {POINT_BUDGET - spent}). Ceny: {Object.entries(POINT_COST).map(([k, v]) => `${k} = ${v}`).join(', ')}.
            </p>
          )}
          {c.abilityMethod === 'roll' && (
            <div className="rolls">
              <div className="roll-list">
                {c.rolls.map((r, i) => {
                  const low = r.dice.indexOf(Math.min(...r.dice));
                  return (
                    <div key={i} className="roll">
                      {r.dice.map((d, j) => <span key={j} className={`die ${j === low ? 'struck' : ''}`}>{d}</span>)}
                      <strong>= {r.total}</strong>
                    </div>
                  );
                })}
              </div>
              <p className="muted small">Podle pravidel hodíš 4k6, nejnižší kostku škrtneš a zbylé tři sečteš – šestkrát. Hodnoty pak rozdělíš kliknutím jako u standardní sady.</p>
              <button type="button" className="btn" onClick={rollAll}>🎲 {c.rolls.length ? 'Hodit znovu' : 'Hodit'} (6 × 4k6)</button>
            </div>
          )}
          {c.abilityMethod !== 'pointbuy' && values.length > 0 && (
            <div className="val-pool">
              <span className="muted small">Volné hodnoty:</span>
              {freeIdx.length ? freeIdx.map((i) => <span key={i} className="val-chip">{values[i]}</span>) : <span className="small">vše rozděleno ✓</span>}
              <span className="val-pool-actions">
                <button type="button" className="linkish small" onClick={() => upd({ [assignKey]: defaultAssign(cls.priority) } as Partial<Character>)}>Doporučit ({cls.name})</button>
                <button type="button" className="linkish small" onClick={() => upd({ [assignKey]: emptyAssign() } as Partial<Character>)}>Vymazat</button>
              </span>
            </div>
          )}
          <div className="table-wrap">
            <table className="ab-table">
              <thead>
                <tr><th>Vlastnost</th><th>Základ</th><th>Rasa</th>{asiN > 0 && <th>Zvýšení</th>}<th>Celkem</th><th>Oprava</th></tr>
              </thead>
              <tbody>
                {ABILITIES.map((a) => {
                  const inc = c.asi?.[a] ?? 0;
                  const total = base[a] + bon[a] + inc;
                  return (
                    <tr key={a}>
                      <th scope="row">{ABILITY_INFO[a].name} <span className="muted small">{ABILITY_INFO[a].short}</span>{cls.saves.includes(a) && <span className="tag" title="záchranný hod povolání">záchrana</span>}</th>
                      <td>
                        {c.abilityMethod !== 'pointbuy' && (
                          <div className="val-pick" role="group" aria-label={ABILITY_INFO[a].name}>
                            {values.map((v, i) => {
                              const o = owner(i);
                              const taken = !!o && o !== a;
                              return (
                                <button key={i} type="button" className={assign[a] === i ? 'on' : ''} aria-pressed={assign[a] === i} disabled={taken}
                                  title={taken ? `Už má ${ABILITY_INFO[o!].name}` : undefined} onClick={() => pick(assignKey, a, i)}>{v}</button>
                              );
                            })}
                          </div>
                        )}
                        {c.abilityMethod === 'pointbuy' && (
                          <div className="stepper">
                            <button type="button" aria-label={`Snížit ${ABILITY_INFO[a].name}`} disabled={c.pointBuy[a] <= 8} onClick={() => upd({ pointBuy: { ...c.pointBuy, [a]: c.pointBuy[a] - 1 } })}>−</button>
                            <span>{c.pointBuy[a]}</span>
                            <button type="button" aria-label={`Zvýšit ${ABILITY_INFO[a].name}`} disabled={c.pointBuy[a] >= 15 || spent - POINT_COST[c.pointBuy[a]] + POINT_COST[c.pointBuy[a] + 1] > POINT_BUDGET} onClick={() => upd({ pointBuy: { ...c.pointBuy, [a]: c.pointBuy[a] + 1 } })}>+</button>
                          </div>
                        )}
                      </td>
                      <td>{bon[a] ? fmtMod(bon[a]) : '–'}</td>
                      {asiN > 0 && (
                        <td>
                          <div className="stepper">
                            <button type="button" aria-label={`Ubrat zvýšení ${ABILITY_INFO[a].name}`} disabled={inc <= 0} onClick={() => upd({ asi: { ...c.asi, [a]: inc - 1 } })}>−</button>
                            <span>{inc ? fmtMod(inc) : '0'}</span>
                            <button type="button" aria-label={`Zvýšit ${ABILITY_INFO[a].name}`} disabled={asiLeft <= 0 || total >= 20} onClick={() => upd({ asi: { ...c.asi, [a]: inc + 1 } })}>+</button>
                          </div>
                        </td>
                      )}
                      <td><strong>{unassigned.includes(a) ? '–' : total}</strong></td>
                      <td>{unassigned.includes(a) ? <span className="muted">–</span> : <span className="mod-pill">{fmtMod(abilityMod(total))}</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {asiN > 0 && (
            <p className={`small ${asiLeft > 0 ? 'warn' : 'muted'}`}>
              Zvýšení vlastností ({asiN / 2}× do {c.level}. úrovně): rozděleno {asiN - asiLeft}/{asiN} bodů. Každé zvýšení dá +2 jedné vlastnosti nebo +1 dvěma, nejvýš do 20.
            </p>
          )}
          {unassigned.length > 0 && values.length > 0 && <p className="warn small">Ještě přiřaď hodnotu: {unassigned.map((x) => ABILITY_INFO[x].name).join(', ')}.</p>}
          {RACE_BY_ID[c.race].choice && c.halfElfAbilities.length < 2 && <p className="warn small">Půlelf: v kroku Rasa ještě vyber dvě vlastnosti pro +1.</p>}
          {RACE_BY_ID[c.race].flexAsi && c.halfElfAbilities.length < 2 && <p className="warn small">{RACE_BY_ID[c.race].name}: v kroku Rasa ještě vyber vlastnosti pro +2 a +1.</p>}
        </div>
        <RuleBox id="urceni-vlastnosti" linkOnly />
      </div>
    </>
  );
}

/** Volí postava v kroku Kouzla něco (triky nebo kouzla)? */
function hasSpellChoices(c: Character): boolean {
  const lim = spellLimits(c);
  return !!lim && (lim.cantrips > 0 || lim.spells > 0);
}

function StepSpells({ c, upd }: { c: Character; upd: Upd }) {
  const cls = CLASS_BY_ID[c.classId];
  const sc = cls.spellcasting;
  const lim = spellLimits(c);
  const score = sc ? finalAbilities(c)[sc.ability] : 0;
  return (
    <>
      <h2 className="step-title">5 · Kouzla</h2>
      <div className="step-detail">
        <div>
          {!sc || !lim || !hasSpellChoices(c) ? (
            <>
              <p className="muted">{cls.name} na {c.level}. úrovni kouzla nevolí.</p>
              {c.spells.length > 0 && (
                <p className="warn small">
                  Postava má vybraná kouzla, která jí nepatří: {c.spells.map((x) => x.name).join(', ')}.{' '}
                  <button type="button" className="linkish small" onClick={() => upd({ spells: [] })}>Odebrat je</button>
                </p>
              )}
            </>
          ) : (
            <>
              <p>
                Sesílací vlastnost: <strong>{ABILITY_INFO[sc.ability].name} {score} ({fmtMod(abilityMod(score))})</strong>.{' '}
                {lim.prepared
                  ? <>Připravit si můžeš <strong>{lim.spells}</strong> {lim.spells === 1 ? 'kouzlo' : lim.spells < 5 ? 'kouzla' : 'kouzel'} (oprava {ABILITY_INFO[sc.ability].short} + {sc.type === 'full' ? 'úroveň' : 'polovina úrovně'}, nejméně 1).</>
                  : <>Počet známých kouzel určuje úroveň: <strong>{lim.spells}</strong>.</>}
                {lim.cantrips > 0 && <> Triků: <strong>{lim.cantrips}</strong>.</>}
              </p>
              <SpellPicker c={c} upd={upd} />
            </>
          )}
        </div>
        <RuleBox id="sesilani-kouzel" linkOnly />
      </div>
    </>
  );
}

function StepEquipment({ c, upd }: { c: Character; upd: Upd }) {
  const cls = CLASS_BY_ID[c.classId];
  const bg = BACKGROUND_BY_ID[c.background];
  const wealth = STARTING_WEALTH[cls.id];
  const d = derive(c);
  const groups: { title: string; filter: (w: (typeof WEAPONS)[number]) => boolean }[] = [
    { title: 'Jednoduché na blízko', filter: (w) => w.cat === 'simple' && !w.ranged },
    { title: 'Jednoduché na dálku', filter: (w) => w.cat === 'simple' && w.ranged },
    { title: 'Válečné na blízko', filter: (w) => w.cat === 'martial' && !w.ranged },
    { title: 'Válečné na dálku', filter: (w) => w.cat === 'martial' && w.ranged },
  ];
  const armor = c.armor ? ARMORS.find((a) => a.id === c.armor) : undefined;
  const canWear = (t: ArmorType) => classArmor(c).includes(t) || !!RACE_BY_ID[c.race].armor?.includes(t);
  const armorProf = !armor || canWear(armor.type);
  return (
    <>
      <h2 className="step-title">6 · Výbava</h2>
      <div className="step-detail">
        <div>
          <div className="form-grid">
            <label className="field">
              <span>Zbroj</span>
              <select className="input" value={c.armor} onChange={(e) => upd({ armor: e.target.value })}>
                <option value="">bez zbroje</option>
                {(['light', 'medium', 'heavy'] as const).map((t) => (
                  <optgroup key={t} label={`${ARMOR_TYPE_LABEL[t]}${canWear(t) ? '' : ' – nedostupné (bez zdatnosti)'}`}>
                    {ARMORS.filter((a) => a.type === t).map((a) => (
                      <option key={a.id} value={a.id} disabled={!canWear(t)}>{a.name} – OČ {a.base}{t === 'light' ? ' + OBR' : t === 'medium' ? ' + OBR (max 2)' : ''}{a.strReq ? `, SIL ${a.strReq}` : ''}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <small className="muted">Dostupné jen zbroje, ve kterých je postava zdatná: {cls.armorText || 'žádné'}{RACE_BY_ID[c.race].armor?.length ? ` + z rasy ${RACE_BY_ID[c.race].armor!.map((t) => ARMOR_TYPE_LABEL[t]).join(', ')}` : ''}.</small>
              {!armorProf && <small className="warn">{cls.name} není zdatný v této zbroji – vyber jinou.</small>}
              {armor?.strReq && !RACE_BY_ID[c.race].ignoresHeavyArmorSpeed && finalAbilities(c).sil < armor.strReq && <small className="warn">Síla {finalAbilities(c).sil} je pod požadavkem {armor.strReq}: rychlost −3 m.</small>}
            </label>
            <label className="field field-check">
              <input type="checkbox" checked={c.shield} disabled={!cls.shields && !c.shield} onChange={(e) => upd({ shield: e.target.checked })} /> <span>Štít (+2 OČ)</span>
              {!cls.shields && <small className="muted">{cls.name} není zdatný se štíty.</small>}
              {c.shield && !cls.shields && <small className="warn">Bez zdatnosti ve štítech – odeber štít.</small>}
            </label>
          </div>
          <p className="calc-line">Obranné číslo: <strong>{d.ac}</strong> <span className="muted">({d.acFormula})</span></p>

          <h4>
            Zbraně: vyber nejvýš {cls.maxWeapons} <span className={`small ${c.weapons.length > cls.maxWeapons ? 'warn' : 'muted'}`}>{c.weapons.length}/{cls.maxWeapons}</span>
          </h4>
          <p className="muted small">Počet odpovídá výchozí výbavě povolání ({cls.name}): tolik různých zbraní z ní můžeš dostat. Útoky se spočítají v panelu a v deníku.</p>
          <div className="weapon-groups">
            {groups.map((g) => (
              <fieldset key={g.title} className="wgroup">
                <legend>{g.title}</legend>
                {WEAPONS.filter(g.filter).map((w) => {
                  const prof = isWeaponProficient(cls, c.race, w);
                  return (
                    <label key={w.id} className={`check ${c.weapons.includes(w.id) ? 'on' : ''} ${prof ? '' : 'dim'}`}>
                      <input type="checkbox" checked={c.weapons.includes(w.id)} disabled={!c.weapons.includes(w.id) && c.weapons.length >= cls.maxWeapons} onChange={() => upd({ weapons: c.weapons.includes(w.id) ? c.weapons.filter((x) => x !== w.id) : [...c.weapons, w.id] })} />
                      {w.name} <span className="muted small">{w.damage}</span>
                      {!prof && <span className="tag tag-warn">bez zdatnosti</span>}
                    </label>
                  );
                })}
              </fieldset>
            ))}
          </div>
          <div className="form-grid">
            <div className="field field-wide">
              <span>Výbava podle pravidel</span>
              <p className="small">{equipmentList(c).join(', ')}.</p>
              <small className="muted">{c.money ? `Hodil sis na zlaťáky, takže výbava z povolání (${cls.pack}) odpadá – dokup si ji.` : `Z povolání: ${cls.pack}. Ze zázemí (${bg.name}): ${bg.equipment}.`} Další věci si zapiš do poznámek, až je postava získá ve hře.</small>
            </div>
            <div className="field">
              <span>Peníze</span>
              <div className="money-box">
                <strong>{c.money || bg.money} zl</strong>
                <span className="muted small">{c.money ? `hozeno ${wealth.dice}k4${wealth.mult > 1 ? ` × ${wealth.mult}` : ''} – místo výbavy z povolání` : `podle zázemí (${bg.name})`}</span>
              </div>
              <div className="row-btns">
                <button type="button" className="btn" onClick={() => {
                  let sum = 0;
                  for (let i = 0; i < wealth.dice; i++) sum += 1 + Math.floor(Math.random() * 4);
                  upd({ money: String(sum * wealth.mult) });
                }}>Hodit {wealth.dice}k4{wealth.mult > 1 ? ` × ${wealth.mult}` : ''} zl</button>
                {c.money && <button type="button" className="linkish small" onClick={() => upd({ money: '' })}>Zpět na {bg.money} zl</button>}
              </div>
              <small className="muted">Podle pravidel dostaneš buď výbavu z povolání a zázemí plus {bg.money} zl ze zázemí, nebo si místo výbavy z povolání hodíš zlaťáky a vybavení si nakoupíš.</small>
            </div>
          </div>
        </div>
        <div className="rule-stack">
          <RuleBox id="zbroje" linkOnly />
          <RuleBox id="zbrane" linkOnly />
        </div>
      </div>
    </>
  );
}

function LanguagePicker({ c, upd }: { c: Character; upd: Upd }) {
  const fixed = fixedLanguages(c);
  const n = languageChoiceCount(c);
  const chosen = (c.langChoices ?? []).filter((l) => !fixed.includes(l));
  const bg = BACKGROUND_BY_ID[c.background];
  const toggle = (l: string) => upd({ langChoices: chosen.includes(l) ? chosen.filter((x) => x !== l) : [...chosen, l] });
  return (
    <div className="field field-wide">
      <span>Jazyky {n > 0 && <span className="muted small">vyber {chosen.length}/{n}</span>}</span>
      <p className="small">Umíš: <strong>{[...fixed, ...chosen].join(', ')}</strong></p>
      {n > 0 && (['bezne', 'exoticke'] as const).map((g) => (
        <div key={g} className="lang-group">
          <span className="muted small">{g === 'bezne' ? 'Běžné' : 'Exotické'}</span>
          <div className="checks">
          {LANGUAGES[g].filter((l) => !fixed.includes(l)).map((l) => (
            <label key={l} className={`check ${chosen.includes(l) ? 'on' : ''}`}>
              <input type="checkbox" checked={chosen.includes(l)} disabled={!chosen.includes(l) && chosen.length >= n} onChange={() => toggle(l)} /> {l}
            </label>
          ))}
          </div>
        </div>
      ))}
      <small className="muted">Počet volitelných jazyků určuje rasa a zázemí. Další zdatnosti ze zázemí: {bg.other}.</small>
    </div>
  );
}

function StepDescription({ c, upd }: { c: Character; upd: Upd }) {
  // po přihlášení víme, kdo postavu hraje – políčko „Hráč“ vyplníme přezdívkou sami
  const { mode, profile } = useStore();
  const nick = mode === 'cloud' ? profile?.nick ?? '' : '';
  useEffect(() => {
    if (nick && c.player !== nick) upd({ player: nick });
  }, [nick, c.player, upd]);
  const field = (key: keyof Character, label: string, rows = 0, placeholder = '') => (
    <label className={`field ${rows ? 'field-wide' : ''}`}>
      <span>{label}</span>
      {rows ? (
        <textarea className="input textarea" rows={rows} value={String(c[key] ?? '')} placeholder={placeholder} onChange={(e) => upd({ [key]: e.target.value } as Partial<Character>)} />
      ) : (
        <input className="input" value={String(c[key] ?? '')} placeholder={placeholder} onChange={(e) => upd({ [key]: e.target.value } as Partial<Character>)} />
      )}
    </label>
  );
  return (
    <>
      <h2 className="step-title">7 · Popis</h2>
      <div className="step-detail">
        <div className="form-grid">
          {field('name', 'Jméno postavy', 0, 'např. Mira z Vranova')}
          {!nick && field('player', 'Hráč')}
          <label className="field">
            <span>Přesvědčení</span>
            <select className="input" value={c.alignment} onChange={(e) => upd({ alignment: e.target.value })}>
              {ALIGNMENTS.map((a) => <option key={a}>{a}</option>)}
            </select>
          </label>
          <LanguagePicker c={c} upd={upd} />
          {field('trait', 'Rys povahy', 2)}
          {field('ideal', 'Ideál', 2)}
          {field('bond', 'Pouto', 2)}
          {field('flaw', 'Vada', 2)}
          {field('appearance', 'Vzhled', 3, 'věk, výška, oči, vlasy, oblečení…')}
          {field('backstory', 'Příběh postavy', 5)}
          {field('notes', 'Poznámky', 3)}
        </div>
        <RuleBox id="presvedceni" linkOnly />
      </div>
    </>
  );
}

export function checklist(c: Character): string[] {
  const out: string[] = [];
  const race = RACE_BY_ID[c.race];
  const cls = CLASS_BY_ID[c.classId];
  if (!c.name.trim()) out.push('Postava nemá jméno (krok 7).');
  if (race.choice && c.halfElfAbilities.length < 2) out.push('Půlelf: vyber dvě vlastnosti pro +1 (krok 1).');
  if (race.choice && c.halfElfSkills.length < 2) out.push('Půlelf: vyber dvě dovednosti (krok 1).');
  if (race.flexAsi && c.halfElfAbilities.length < 2) out.push(`${race.name}: vyber vlastnosti pro +2 a +1 (krok 1).`);
  if (c.background === 'vlastni' && c.customBgSkills.length < 2) out.push('Vlastní zázemí: vyber dvě dovednosti (krok 2).');
  const fixed = fixedSkills(c);
  const list = cls.skillList ?? SKILLS.map((s) => s.id);
  const chosen = c.classSkills.filter((s) => list.includes(s) && !fixed.has(s));
  const avail = list.filter((s) => !fixed.has(s)).length;
  if (chosen.length < Math.min(cls.skillCount, avail)) out.push(`Vyber dovednosti povolání: ${chosen.length}/${cls.skillCount} (krok 3).`);
  const ex = c.extraSkills.filter((x) => !fixed.has(x) && !chosen.includes(x));
  if (ex.length < extraSkillCount(c)) out.push('Vyber náhradní dovednost za překryv (krok 3).');
  const expN = expertiseCount(c);
  if (c.expertise.length < expN) out.push(`${cls.name}: vyber odbornosti ${c.expertise.length}/${expN} (krok 3).`);
  if (c.expertise.length > expN) out.push(`Odborností je víc, než dovoluje úroveň: ${c.expertise.length}/${expN} (krok 3).`);
  if (fightingStyleOptions(c).length && !activeFightingStyle(c)) out.push(`${cls.name}: vyber bojový styl (krok 3).`);
  const asiN = asiPoints(c), asiS = asiSpent(c);
  if (asiS < asiN) out.push(`Rozděl body zvýšení vlastností: ${asiS}/${asiN} (krok 4).`);
  if (asiS > asiN) out.push(`Zvýšení vlastností je víc, než dovoluje úroveň: ${asiS}/${asiN} (krok 4).`);
  if (ABILITIES.some((a) => (c.asi?.[a] ?? 0) > 0 && finalAbilities(c)[a] - (capstoneBonus(c)[a] ?? 0) > 20)) out.push('Zvýšením vlastností nesmíš překročit 20 (krok 4).');
  const langN = languageChoiceCount(c), langs = (c.langChoices ?? []).filter((l) => !fixedLanguages(c).includes(l));
  if (langs.length < langN) out.push(`Vyber jazyky: ${langs.length}/${langN} (krok 7).`);
  if (langs.length > langN) out.push(`Jazyků je víc, než dovolují rasa a zázemí: ${langs.length}/${langN} (krok 7).`);
  if (c.abilityMethod === 'pointbuy' && pointBuyCost(c.pointBuy) > POINT_BUDGET) out.push('Nákup bodů překračuje 27 bodů (krok 4).');
  const lim = spellLimits(c);
  if (lim) {
    const nCan = c.spells.filter((s) => s.level === 0).length;
    const nSp = c.spells.filter((s) => s.level > 0).length;
    if (nCan > lim.cantrips) out.push(`Triků je víc, než pravidla dovolují: ${nCan}/${lim.cantrips} (krok 5).`);
    if (nSp > lim.spells) out.push(`Kouzel je víc, než pravidla dovolují: ${nSp}/${lim.spells} (krok 5).`);
    const list = classSpellList(c.classId);
    const off = c.spells.filter((s) => list.length && !list.some((x) => x.name === s.name));
    if (off.length) out.push(`Není na seznamu kouzel povolání: ${off.map((s) => s.name).join(', ')} (krok 5).`);
    if (c.spells.some((s) => s.level > lim.maxLevel)) out.push(lim.maxLevel ? `Některé kouzlo je vyššího stupně, než na jaký máš pozice (nejvýš ${lim.maxLevel}.) (krok 5).` : 'Na této úrovni ještě nemáš pozice kouzel – odeber kouzla (krok 5).');
  }
  const arm = c.armor ? ARMORS.find((a) => a.id === c.armor) : undefined;
  if (arm && !classArmor(c).includes(arm.type) && !race.armor?.includes(arm.type)) out.push(`${cls.name} není zdatný ve zbroji ${arm.name.toLowerCase()} (krok 6).`);
  if (c.shield && !cls.shields) out.push(`${cls.name} není zdatný se štíty (krok 6).`);
  if (c.weapons.length > cls.maxWeapons) out.push(`Zbraní je víc, než dovoluje výchozí výbava: ${c.weapons.length}/${cls.maxWeapons} (krok 6).`);
  if (c.abilityMethod === 'roll' && c.rolls.length < 6) out.push('Hoď vlastnosti (krok 4).');
  if (c.abilityMethod !== 'pointbuy') {
    const assign = c.abilityMethod === 'roll' ? c.rollAssign : c.stdAssign;
    const n = c.abilityMethod === 'roll' ? c.rolls.length : STANDARD_ARRAY.length;
    const miss = ABILITIES.filter((a) => !(assign[a] >= 0 && assign[a] < n));
    if (n > 0 && miss.length) out.push(`Přiřaď hodnotu: ${miss.map((a) => ABILITY_INFO[a].name).join(', ')} (krok 4).`);
  }
  return out;
}

/** Nesplněné povinné volby v daném kroku (texty bez odkazu na krok). */
function stepIssues(c: Character, step: number): string[] {
  const tag = ` (krok ${step}).`;
  return checklist(c).filter((x) => x.endsWith(tag)).map((x) => x.slice(0, -tag.length) + '.');
}

function StepDone({ c, upd, onSave }: { c: Character; upd: Upd; onSave: (open: boolean) => void }) {
  const d = derive(c);
  const issues = checklist(c);
  const cls = CLASS_BY_ID[c.classId];
  return (
    <>
      <h2 className="step-title">8 · Hotovo</h2>
      <div className="done">
        <p className="done-lead">
          <strong>{c.name || 'Bezejmenný hrdina'}</strong> – {RACE_BY_ID[c.race].name}, {cls.name} {d.level}. úrovně, zázemí {BACKGROUND_BY_ID[c.background].name.toLowerCase()}.
        </p>
        <label className="field field-inline">
          <span>Úroveň</span>
          <input className="input input-inline" type="number" min={1} max={20} value={c.level} onChange={(e) => upd({ level: clampLevel(+e.target.value) })} />
          <input type="range" min={1} max={20} value={c.level} onChange={(e) => upd({ level: +e.target.value })} aria-label="Úroveň" />
        </label>
        <p className="muted small">Se změnou úrovně se přepočítá zdatnostní bonus, životy, kouzelné pozice i dechová zbraň.</p>
        {issues.length > 0 ? (
          <div className="issues">
            <strong>Ještě zbývá:</strong>
            <ul>{issues.map((i) => <li key={i}>{i}</li>)}</ul>
          </div>
        ) : (
          <p className="ok">Vše je vyplněno. ✔</p>
        )}
        <div className="row-btns">
          <button type="button" className="btn btn-red" onClick={() => onSave(true)}>Uložit a otevřít deník</button>
          <button type="button" className="btn" onClick={() => onSave(false)}>Uložit</button>
        </div>
        <div className="summary-grid">
          <div><h4>Dovednosti</h4><p>{d.skills.filter((s) => s.proficient).map((s) => `${s.name} ${fmtMod(s.total)}${s.expertise ? ' ◆' : ''}`).join(', ') || '—'}</p></div>
          <div><h4>Útoky</h4><p>{d.attacks.map((a) => `${a.name} ${fmtMod(a.toHit)} (${a.damage})`).join('; ') || '—'}</p></div>
          {d.spell && <div><h4>Kouzla</h4><p>SO {d.spell.dc}, útok {fmtMod(d.spell.attack)}, pozice {d.spell.slots.map((n, i) => (n ? `${i + 1}. st. ×${n}` : '')).filter(Boolean).join(', ')}</p></div>}
          {d.breath && <div><h4>Dechová zbraň</h4><p>{d.breath.dice} {d.breath.damage}, {d.breath.area}, SO {d.breath.dc} ({ABILITY_INFO[d.breath.save].short})</p></div>}
        </div>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Živý panel                                                          */
/* ------------------------------------------------------------------ */

function LivePanel({ c, upd }: { c: Character; upd: Upd }) {
  const d = derive(c);
  const cls = CLASS_BY_ID[c.classId];
  return (
    <aside className="panel live" aria-label="Průběžný přehled postavy">
      <div className="live-name">{c.name || <span className="muted">Bezejmenný hrdina</span>}</div>
      <div className="live-sub">{RACE_BY_ID[c.race].name} · {cls.name}</div>
      <label className="live-level">
        Úroveň
        <select className="input input-inline" value={c.level} onChange={(e) => upd({ level: +e.target.value })}>
          {Array.from({ length: 20 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}
        </select>
      </label>
      <div className="live-stats">
        <div className="stat"><span>Životy</span><strong>{d.hp}</strong></div>
        <div className="stat"><span>OČ</span><strong>{d.ac}</strong></div>
        <div className="stat"><span>Iniciativa</span><strong>{fmtMod(d.initiative)}</strong></div>
      </div>
      <div className="live-abs">
        {ABILITIES.map((a) => (
          <div key={a} className={`ab ${cls.saves.includes(a) ? 'save' : ''}`} title={cls.saves.includes(a) ? 'zdatnost v záchranách' : undefined}>
            <span className="ab-name">{ABILITY_INFO[a].short}</span>
            <strong className="ab-mod">{fmtMod(d.mods[a])}</strong>
            <span className="ab-score">{d.abilities[a]}</span>
          </div>
        ))}
      </div>
      <dl className="live-dl">
        <dt>Zdatnostní bonus</dt><dd>{fmtMod(d.prof)}</dd>
        <dt>Rychlost</dt><dd>{fmtSpeed(d.speed)}</dd>
        <dt>Pasivní Vnímání</dt><dd>{d.passivePerception}</dd>
        <dt>Kostky životů</dt><dd>{d.hitDice}</dd>
        <dt>Hlavní útok</dt><dd>{d.mainAttack ? `${d.mainAttack.name} ${fmtMod(d.mainAttack.toHit)}, ${d.mainAttack.damage}` : '—'}</dd>
        {d.spell && (<><dt>SO kouzel</dt><dd>{d.spell.dc} · útok {fmtMod(d.spell.attack)}</dd><dt>Pozice</dt><dd>{d.spell.slots.map((n, i) => (n ? `${i + 1}.×${n}` : null)).filter(Boolean).join(' ') || '—'}</dd></>)}
        {cls.spellcasting?.type === 'half' && c.level < 2 && (<><dt>Kouzla</dt><dd className="muted">od 2. úrovně</dd></>)}
      </dl>
    </aside>
  );
}

/* ------------------------------------------------------------------ */
/* Průvodce                                                            */
/* ------------------------------------------------------------------ */

export function Builder({ id, step: stepParam }: { id?: string; step?: number }) {
  const { characters, saveCharacter, ready } = useStore();
  const existing = id ? characters.find((x) => x.id === id) : undefined;
  const [c, setC] = useState<Character>(() => existing ?? newCharacter(newId()));
  const [step, setStep] = useState(stepParam && stepParam >= 1 && stepParam <= 8 ? stepParam : 1);
  const [saved, setSaved] = useState('');

  useEffect(() => {
    if (existing && existing.id !== c.id) setC(existing);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [existing?.id]);
  useEffect(() => {
    document.title = `${existing ? 'Upravit postavu' : 'Nová postava'} – Kodex`;
  }, [existing]);
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [step]);

  const [blockedStep, setBlockedStep] = useState(0);
  const blocked = blockedStep === step ? stepIssues(c, step) : [];
  // vpřed jen přes kroky, ve kterých je vše vybráno; zpět kdykoli
  // krok Kouzla se přeskakuje, když postava žádná kouzla ani triky nevolí
  const skipped = (n: number) => n === 5 && !hasSpellChoices(c) && c.spells.length === 0;
  const nextStep = step + 1 + (skipped(step + 1) ? 1 : 0);
  const prevStep = step - 1 - (skipped(step - 1) ? 1 : 0);
  const goTo = (target: number) => {
    if (skipped(target)) target += target > step ? 1 : -1;
    for (let s = step; s < target; s++) {
      if (stepIssues(c, s).length) {
        setStep(s);
        setBlockedStep(s);
        return;
      }
    }
    setBlockedStep(0);
    setStep(target);
  };

  const upd: Upd = (patch) => {
    setSaved('');
    setC((prev) => ({ ...prev, ...patch }));
  };

  const scene: SceneId = useMemo(() => {
    if (step === 1) return pickScene({ race: c.race, ruleId: RACE_BY_ID[c.race].ruleId }, 'castle-dawn');
    if (step === 2) return 'tavern';
    return pickScene({ classId: c.classId }, 'battle');
  }, [step, c.race, c.classId]);

  if (id && !existing && ready) {
    return (
      <main className="content">
        <div className="panel">Postava neexistuje. <a href={href.characters()}>Zpět na postavy</a></div>
      </main>
    );
  }

  const save = (open: boolean) => {
    saveCharacter(c);
    setSaved('Uloženo.');
    if (open) navigate(href.play(c.id));
    else if (!id) navigate(href.editCharacter(c.id, step));
  };

  return (
    <>
      <Hero scene={scene} kicker={<><a href={href.characters()}>Postavy</a> · krok {step} ze {STEPS.length}</>} title={c.name.trim() || (existing ? 'Úprava postavy' : 'Nová postava')} subtitle={`${RACE_BY_ID[c.race].name} · ${CLASS_BY_ID[c.classId].name} · ${c.level}. úroveň`} />
      <main className="content">
        <nav className="panel stepper-nav" aria-label="Kroky průvodce">
          <ol>
            {STEPS.map((s, i) => (
              <li key={s}>
                <button type="button" className={`${step === i + 1 ? 'on' : step > i + 1 ? 'done' : ''} ${skipped(i + 1) ? 'skipped' : ''}`} aria-current={step === i + 1 ? 'step' : undefined} disabled={skipped(i + 1)} title={skipped(i + 1) ? `${CLASS_BY_ID[c.classId].name} na ${c.level}. úrovni kouzla nevolí – krok se přeskočí.` : undefined} onClick={() => goTo(i + 1)}>
                  <span className="num">{i + 1}</span> <span className="lbl">{s}</span>
                </button>
              </li>
            ))}
          </ol>
        </nav>
        <div className="builder">
          <section className="panel builder-main">
            {step === 1 && <StepRace c={c} upd={upd} />}
            {step === 2 && <StepBackground c={c} upd={upd} />}
            {step === 3 && <StepClass c={c} upd={upd} />}
            {step === 4 && <StepAbilities c={c} upd={upd} />}
            {step === 5 && <StepSpells c={c} upd={upd} />}
            {step === 6 && <StepEquipment c={c} upd={upd} />}
            {step === 7 && <StepDescription c={c} upd={upd} />}
            {step === 8 && <StepDone c={c} upd={upd} onSave={save} />}
            {blocked.length > 0 && (
              <div className="step-block" role="alert">
                <strong>Než budeš pokračovat, doplň:</strong>
                <ul>{blocked.map((x) => <li key={x}>{x}</li>)}</ul>
              </div>
            )}
            <div className="step-nav">
              <button type="button" className="btn" disabled={step === 1} onClick={() => { setBlockedStep(0); setStep(Math.max(1, prevStep)); }}>← Zpět</button>
              <span className="muted small" role="status">{saved}</span>
              {step < STEPS.length ? (
                <button type="button" className="btn btn-red" onClick={() => goTo(nextStep)}>Další: {STEPS[nextStep - 1]} →</button>
              ) : (
                <button type="button" className="btn btn-red" onClick={() => save(true)}>Uložit a otevřít deník</button>
              )}
            </div>
          </section>
          <div className="builder-side">
            <LivePanel c={c} upd={upd} />
            <button type="button" className="btn btn-block" onClick={() => save(false)}>Uložit rozpracovanou postavu</button>
          </div>
        </div>
      </main>
    </>
  );
}
