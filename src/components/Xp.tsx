import { useState, type ReactNode } from 'react';
import type { Character } from '../lib/character/calc';
import { canLevelUp, fmtXp, nextLevelXp, splitXp, xpProgress } from '../lib/character/xp';
import { href } from '../lib/router';
import { useStore } from '../store';

/** Smí postava postoupit? Rozhodují zkušenosti, které přidělil DM. */
export function useLevelUp(c: Character, owner?: string) {
  const { xpOf } = useStore();
  const xp = xpOf(c, owner);
  return { xp, need: nextLevelXp(c.level), allowed: canLevelUp(c.level, xp) };
}

/** Ukazatel zkušeností v herním deníku: kolik postava má, kolik chybí do další úrovně a poslední odměny. */
export function XpBar({ c, owner, readOnly }: { c: Character; owner?: string; readOnly?: boolean }) {
  const { xpLog, canAwardXp, mode } = useStore();
  const { xp, need, allowed } = useLevelUp(c, owner);
  const log = xpLog(c, owner).slice(0, 3);
  const pct = Math.round(xpProgress(c.level, xp) * 100);
  return (
    <section className={`panel play-card xp-card${allowed ? ' xp-ready' : ''}`} aria-label="Zkušenosti">
      <div className="xp-head">
        <strong className="xp-total">{fmtXp(xp)} <small>ZK</small></strong>
        <span className="muted small">
          {need === undefined ? 'nejvyšší úroveň' : allowed ? `hranice ${c.level + 1}. úrovně (${fmtXp(need)} ZK) dosažena` : `do ${c.level + 1}. úrovně chybí ${fmtXp(need - xp)} ZK`}
        </span>
      </div>
      {need !== undefined && (
        <div className="xp-track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={`Postup k ${c.level + 1}. úrovni`}>
          <span style={{ width: `${pct}%` }} />
        </div>
      )}
      {allowed && !readOnly && (
        <a className="btn btn-red xp-go" href={href.levelUp(c.id)}>▲ Postoupit na {c.level + 1}. úroveň</a>
      )}
      {log.length > 0 && (
        <ul className="xp-log">
          {log.map((a, i) => (
            <li key={i}><b className={a.amount < 0 ? 'neg' : ''}>{a.amount > 0 ? '+' : ''}{fmtXp(a.amount)} ZK</b>{a.reason && <> · {a.reason}</>} <span className="muted">{new Date(a.at).toLocaleDateString('cs-CZ')}</span></li>
          ))}
        </ul>
      )}
      {canAwardXp && mode === 'local' && <XpAwardForm targets={[{ owner: owner ?? '', character: c }]} compact />}
      {mode === 'cloud' && !canAwardXp && !log.length && xp === 0 && <p className="muted small">Zkušenosti ti přiděluje DM za střetnutí a splněné úkoly.</p>}
    </section>
  );
}

/** DM: přidělení zkušeností jedné postavě nebo celé družině (rozdělit rovným dílem nebo každému stejně). */
export function XpAwardForm({ targets, compact }: { targets: { owner: string; character: Character }[]; compact?: boolean }) {
  const { awardXp, xpOf } = useStore();
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [split, setSplit] = useState(true);
  const [who, setWho] = useState<string[]>(() => targets.map((t) => t.owner + '|' + t.character.id));
  const [done, setDone] = useState('');
  const n = Number(amount.replace(/[^\d-]/g, '')) || 0;
  const party = targets.length > 1;
  const chosen = targets.filter((t) => who.includes(t.owner + '|' + t.character.id));
  const each = party && split ? splitXp(n, chosen.length) : n;
  const submit = () => {
    if (!each || !chosen.length) return;
    awardXp(chosen.map((t) => ({ ...t, amount: each, reason })));
    const ready = chosen.filter((t) => canLevelUp(t.character.level, xpOf(t.character, t.owner) + each)).map((t) => t.character.name || 'Bezejmenný hrdina');
    setDone(`Přiděleno ${each > 0 ? '+' : ''}${fmtXp(each)} ZK${party ? ' každé postavě' : ''}.${ready.length ? ` Postoupit teď může: ${ready.join(', ')}.` : ''}`);
    setAmount('');
    setReason('');
  };
  return (
    <form className={`xp-form${compact ? ' compact' : ''}`} onSubmit={(e) => { e.preventDefault(); submit(); }}>
      {!compact && <h3 className="inv-head">{party ? 'Zkušenosti pro družinu' : 'Přidělit zkušenosti'}</h3>}
      <div className="xp-form-row">
        <input className="input xp-amount" inputMode="numeric" placeholder="ZK" aria-label="Počet zkušeností" value={amount} onChange={(e) => { setAmount(e.target.value); setDone(''); }} />
        <input className="input" placeholder="Za co (nepovinné)" aria-label="Za co" value={reason} maxLength={120} onChange={(e) => setReason(e.target.value)} />
        <button type="submit" className="btn btn-violet" disabled={!each || !chosen.length}>{compact ? '+ ZK' : 'Přidělit'}</button>
      </div>
      {party && (
        <>
          <div className="chips">
            {targets.map(({ owner, character }) => {
              const k = owner + '|' + character.id;
              const on = who.includes(k);
              return <button key={k} type="button" aria-pressed={on} className={`chip chip-btn ${on ? 'chip-on' : ''}`} onClick={() => setWho(on ? who.filter((x) => x !== k) : [...who, k])}>{character.name || 'Bezejmenný hrdina'}</button>;
            })}
          </div>
          <label className="small xp-split"><input type="checkbox" checked={split} onChange={(e) => setSplit(e.target.checked)} /> Rozdělit rovným dílem mezi vybrané (podle pravidel)</label>
          {n > 0 && chosen.length > 0 && <p className="muted small">Každá vybraná postava dostane {fmtXp(each)} ZK.</p>}
        </>
      )}
      {done && <p className="note" role="status">{done}</p>}
    </form>
  );
}

/** Odkaz na postup – jen když na něj postava má zkušenosti. */
export function LevelUpLink({ c, className, children }: { c: Character; className?: string; children: ReactNode }) {
  const { allowed } = useLevelUp(c);
  if (!allowed) return null;
  return <a className={className} href={href.levelUp(c.id)}>{children}</a>;
}
