import { useState } from 'react';
import { StatBlock } from './StatBlock';
import { SKILLS } from '../lib/character/data';
import {
  ABILITY_NAMES, ALIGNMENTS, attackBonus, attackLine, averageHp, CONDITIONS, CR_TABLE, CREATURE_KINDS, creatureToMonster, crInfo,
  DAMAGE_TYPES, hitDie, mod, saveDc, skillBonus, SIZES, type AttackDraft, type CreatureDraft,
} from '../lib/creature';

const sign = (n: number) => (n >= 0 ? `+${n}` : `−${-n}`);

function Num({ label, value, onChange, min = 0, max = 999, step = 1, suffix, wide }: { label: string; value: number; onChange: (n: number) => void; min?: number; max?: number; step?: number; suffix?: string; wide?: boolean }) {
  return (
    <label className={`cf-field${wide ? ' cf-wide' : ''}`}>
      <span>{label}</span>
      <span className="cf-num">
        <input
          className="input"
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          step={step}
          value={Number.isFinite(value) ? value : 0}
          onChange={(e) => {
            const n = Number(e.target.value);
            onChange(Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min);
          }}
        />
        {suffix && <small>{suffix}</small>}
      </span>
    </label>
  );
}

const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

export function CreatureForm({ value: d, onChange, name, onInsert }: { value: CreatureDraft; onChange: (d: CreatureDraft) => void; name: string; onInsert: (text: string) => void }) {
  const set = <K extends keyof CreatureDraft>(k: K, v: CreatureDraft[K]) => onChange({ ...d, [k]: v });
  const c = crInfo(d.cr);
  const [atk, setAtk] = useState<AttackDraft>({ name: '', ranged: false, ability: d.vl[1] > d.vl[0] ? 1 : 0, reach: 1, range: 16, longRange: 64, dice: 1, die: 6, dmg: 'sečné' });
  const setA = <K extends keyof AttackDraft>(k: K, v: AttackDraft[K]) => setAtk((a) => ({ ...a, [k]: v }));

  return (
    <div className="cf">
      <div className="cf-form">
        <fieldset className="cf-set">
          <legend>Základ</legend>
          <div className="cf-grid">
            <label className="cf-field">
              <span>Velikost</span>
              <select className="input" value={d.size} onChange={(e) => set('size', Number(e.target.value))}>
                {SIZES.map((s, i) => <option key={s.name} value={i}>{s.name} (k{s.die})</option>)}
              </select>
            </label>
            <label className="cf-field">
              <span>Typ</span>
              <select className="input" value={d.kind} onChange={(e) => set('kind', e.target.value)}>
                {CREATURE_KINDS.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
              </select>
            </label>
            <label className="cf-field">
              <span>Upřesnění <small className="muted">(nepovinné)</small></span>
              <input className="input" value={d.tag} placeholder="např. goblinoid" onChange={(e) => set('tag', e.target.value)} />
            </label>
            <label className="cf-field">
              <span>Přesvědčení</span>
              <select className="input" value={d.align} onChange={(e) => set('align', e.target.value)}>
                {ALIGNMENTS.map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
            </label>
            <label className="cf-field">
              <span>Nebezpečnost</span>
              <select className="input" value={d.cr} onChange={(e) => set('cr', e.target.value)}>
                {CR_TABLE.map((r) => <option key={r.cr} value={r.cr}>{r.cr} ({r.xp.toLocaleString('cs-CZ')} ZK)</option>)}
              </select>
            </label>
          </div>
          <p className="cf-note">Zdatnostní bonus <strong>+{c.pb}</strong> a odměna <strong>{c.xp.toLocaleString('cs-CZ')} ZK</strong> plynou z nebezpečnosti.</p>
        </fieldset>

        <fieldset className="cf-set">
          <legend>Vlastnosti</legend>
          <div className="cf-abilities">
            {ABILITY_NAMES.map((n, i) => (
              <label key={n} className="cf-ab">
                <span>{n}</span>
                <input className="input" type="number" min={1} max={30} value={d.vl[i]} onChange={(e) => set('vl', d.vl.map((v, j) => (j === i ? Math.min(30, Math.max(1, Number(e.target.value) || 1)) : v)))} />
                <small>{sign(mod(d.vl[i]))}</small>
              </label>
            ))}
          </div>
          <div className="cf-checks">
            <span className="cf-label">Zdatnost v záchranách:</span>
            {ABILITY_NAMES.map((n, i) => (
              <label key={n} className="cf-check">
                <input type="checkbox" checked={d.saves.includes(i)} onChange={() => set('saves', toggle(d.saves, i))} /> {n}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="cf-set">
          <legend>Obrana a pohyb</legend>
          <div className="cf-grid">
            <Num label="Obranné číslo" value={d.ac} min={1} max={30} onChange={(n) => set('ac', n)} />
            <label className="cf-field cf-wide">
              <span>Zdroj OČ <small className="muted">(nepovinné)</small></span>
              <input className="input" value={d.acSrc} placeholder="např. přirozená zbroj" onChange={(e) => set('acSrc', e.target.value)} />
            </label>
            <Num label={`Kostky životů (k${hitDie(d)})`} value={d.hd} min={1} max={99} onChange={(n) => set('hd', n)} suffix={`= ${averageHp(d)} životů`} wide />
            <Num label="Chůze" value={d.walk} max={60} onChange={(n) => set('walk', n)} suffix="sáhů" />
            <Num label="Létání" value={d.fly} max={60} onChange={(n) => set('fly', n)} suffix="sáhů" />
            <Num label="Plavání" value={d.swim} max={60} onChange={(n) => set('swim', n)} suffix="sáhů" />
            <Num label="Šplhání" value={d.climb} max={60} onChange={(n) => set('climb', n)} suffix="sáhů" />
            <Num label="Hrabání" value={d.burrow} max={60} onChange={(n) => set('burrow', n)} suffix="sáhů" />
          </div>
          {d.fly > 0 && (
            <label className="cf-check">
              <input type="checkbox" checked={d.hover} onChange={(e) => set('hover', e.target.checked)} /> Vznáší se
            </label>
          )}
          <p className="cf-note">Kostka životů se řídí velikostí, ke každé kostce se přičte oprava Odolnosti.</p>
        </fieldset>

        <fieldset className="cf-set">
          <legend>Dovednosti</legend>
          <div className="cf-skills">
            {SKILLS.map((s) => {
              const state = d.expert.includes(s.id) ? 2 : d.skills.includes(s.id) ? 1 : 0;
              const cycle = () => {
                const skills = d.skills.filter((x) => x !== s.id);
                const expert = d.expert.filter((x) => x !== s.id);
                if (state === 0) skills.push(s.id);
                if (state === 1) expert.push(s.id);
                onChange({ ...d, skills, expert });
              };
              const bonus = skillBonus(d, s.id);
              return (
                <button key={s.id} type="button" className={`cf-skill s${state}`} onClick={cycle} title="Klikáním: bez zdatnosti → zdatnost → dvojnásobná zdatnost">
                  {s.name} <strong>{state ? sign(bonus) : ''}</strong>{state === 2 && <small> ×2</small>}
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="cf-set">
          <legend>Odolnosti a smysly</legend>
          <div className="cf-grid">
            <label className="cf-field cf-wide">
              <span>Zranitelnost</span>
              <input className="input" value={d.vuln} placeholder="např. ohnivé" onChange={(e) => set('vuln', e.target.value)} list="cf-dmg" />
            </label>
            <label className="cf-field cf-wide">
              <span>Odolnost</span>
              <input className="input" value={d.res} placeholder="např. chladné; bodné, sečné a drtivé z nemagických útoků" onChange={(e) => set('res', e.target.value)} list="cf-dmg" />
            </label>
            <label className="cf-field cf-wide">
              <span>Imunita vůči zranění</span>
              <input className="input" value={d.imm} placeholder="např. jedové" onChange={(e) => set('imm', e.target.value)} list="cf-dmg" />
            </label>
            <datalist id="cf-dmg">{DAMAGE_TYPES.map((t) => <option key={t} value={t} />)}</datalist>
          </div>
          <div className="cf-checks">
            <span className="cf-label">Imunita vůči stavům:</span>
            {CONDITIONS.map((n) => (
              <label key={n} className="cf-check">
                <input type="checkbox" checked={d.condImm.includes(n)} onChange={() => set('condImm', toggle(d.condImm, n))} /> {n}
              </label>
            ))}
          </div>
          <div className="cf-grid">
            <Num label="Vidění ve tmě" value={d.darkvision} max={100} onChange={(n) => set('darkvision', n)} suffix="sáhů" />
            <Num label="Slepecký zrak" value={d.blindsight} max={100} onChange={(n) => set('blindsight', n)} suffix="sáhů" />
            <Num label="Citlivost na otřesy" value={d.tremorsense} max={100} onChange={(n) => set('tremorsense', n)} suffix="sáhů" />
            <Num label="Pravdivé vidění" value={d.truesight} max={100} onChange={(n) => set('truesight', n)} suffix="sáhů" />
            <label className="cf-field cf-wide">
              <span>Jazyky</span>
              <input className="input" value={d.languages} placeholder="např. obecná řeč, goblinština" onChange={(e) => set('languages', e.target.value)} />
            </label>
            <Num label="Telepatie" value={d.telepathy} max={100} onChange={(n) => set('telepathy', n)} suffix="sáhů" />
          </div>
          <p className="cf-note">Pasivní Vnímání = 10 + bonus Vnímání, dopočítá se samo.</p>
        </fieldset>

        <fieldset className="cf-set">
          <legend>Pomocník útoku</legend>
          <p className="cf-note">
            Útočný bonus: Síla <strong>{sign(attackBonus(d, 0))}</strong>, Obratnost <strong>{sign(attackBonus(d, 1))}</strong> (zdatnostní bonus + oprava).
            {' '}SO schopností (8 + ZB + oprava): {ABILITY_NAMES.map((n, i) => `${n} ${saveDc(d, i)}`).join(', ')}.
          </p>
          <div className="cf-grid">
            <label className="cf-field">
              <span>Název útoku</span>
              <input className="input" value={atk.name} placeholder="např. Šavle" onChange={(e) => setA('name', e.target.value)} />
            </label>
            <label className="cf-field">
              <span>Druh</span>
              <select className="input" value={atk.ranged ? 'd' : 'b'} onChange={(e) => setA('ranged', e.target.value === 'd')}>
                <option value="b">na blízko</option>
                <option value="d">na dálku</option>
              </select>
            </label>
            <label className="cf-field">
              <span>Vlastnost</span>
              <select className="input" value={atk.ability} onChange={(e) => setA('ability', Number(e.target.value))}>
                <option value={0}>Síla</option>
                <option value={1}>Obratnost</option>
              </select>
            </label>
            {atk.ranged ? (
              <>
                <Num label="Dostřel" value={atk.range} min={1} onChange={(n) => setA('range', n)} suffix="sáhů" />
                <Num label="Dlouhý dostřel" value={atk.longRange} min={1} onChange={(n) => setA('longRange', n)} suffix="sáhů" />
              </>
            ) : (
              <Num label="Dosah" value={atk.reach} min={1} max={10} onChange={(n) => setA('reach', n)} suffix="sáhů" />
            )}
            <Num label="Počet kostek" value={atk.dice} min={1} max={40} onChange={(n) => setA('dice', n)} />
            <label className="cf-field">
              <span>Kostka</span>
              <select className="input" value={atk.die} onChange={(e) => setA('die', Number(e.target.value))}>
                {[4, 6, 8, 10, 12, 20].map((n) => <option key={n} value={n}>k{n}</option>)}
              </select>
            </label>
            <label className="cf-field">
              <span>Typ zranění</span>
              <select className="input" value={atk.dmg} onChange={(e) => setA('dmg', e.target.value)}>
                {DAMAGE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </label>
          </div>
          <p className="cf-attack">{attackLine(d, atk).replace(/\*+/g, '')}</p>
          <button type="button" className="btn" onClick={() => onInsert(attackLine(d, atk))}>Vložit útok do textu</button>
        </fieldset>
      </div>
      <aside className="cf-preview" aria-label="Náhled statbloku">
        <StatBlock m={creatureToMonster(d)} name={name || 'Nová bytost'} />
      </aside>
    </div>
  );
}
