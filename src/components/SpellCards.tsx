import { useState } from 'react';
import { derive, type Character } from '../lib/character/calc';
import type { PlayState } from '../lib/character/play';
import { spellCard } from '../lib/character/spellCard';
import { href } from '../lib/router';
import { CardDialog, ItemCard } from './ItemCards';
import { RuleMarkdown } from './Links';

/** Kouzla postavy jako balíček karet po stupních. Karta se otevře ve velkém; z detailu jde kouzlo seslat z volné pozice. */
export function SpellDeck({ c, p, set }: { c: Character; p: PlayState; set: (p: PlayState) => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const [last, setLast] = useState('');
  const slots = derive(c).spell?.slots ?? [];
  const free = (lvl: number) => (slots[lvl - 1] ?? 0) - (p.slotsUsed[lvl - 1] ?? 0);
  const levels = [...new Set(c.spells.map((s) => s.level))].sort((a, b) => a - b);
  const sp = open ? c.spells.find((s) => s.name === open) : undefined;
  const info = sp ? spellCard(c, sp) : undefined;
  const cast = (lvl: number) => {
    const u = [...p.slotsUsed];
    u[lvl - 1] = (u[lvl - 1] ?? 0) + 1;
    set({ ...p, slotsUsed: u });
    setLast(`${sp?.name} sesláno z pozice ${lvl}. stupně.`);
    setOpen(null);
  };
  const noSlots = (lvl: number) => lvl > 0 && !slots.slice(lvl - 1).some((n, i) => n - (p.slotsUsed[lvl - 1 + i] ?? 0) > 0);
  return (
    <>
      {last && <p className="muted small" role="status">{last}</p>}
      {levels.map((l) => (
        <div key={l}>
          <h3 className="inv-head">{l === 0 ? 'Triky' : `${l}. stupeň`}{l > 0 && slots[l - 1] ? <span className="muted small"> · volné pozice {free(l)}/{slots[l - 1]}</span> : null}</h3>
          <div className="icard-row">
            {c.spells.filter((s) => s.level === l).map((s) => {
              const i = spellCard(c, s);
              return <ItemCard key={s.name} info={i} badge={i.concentration ? 'Soustředění' : undefined} dim={noSlots(l)} onOpen={() => { setLast(''); setOpen(s.name); }} />;
            })}
          </div>
        </div>
      ))}
      <CardDialog open={!!info} onClose={() => setOpen(null)}>
        {info && sp && (
          <div className="icard-det">
            <ItemCard info={info} big badge={info.concentration ? 'Soustředění' : undefined} />
            <div>
              <button type="button" className="icard-x" onClick={() => setOpen(null)} aria-label="Zavřít">×</button>
              <h3>{info.name}</h3>
              <p className="muted">{info.type}{info.ritual ? ' · rituál' : ''}{info.concentration ? ' · soustředění' : ''}</p>
              {info.calc.length > 0 && <dl className="icard-calc">{info.calc.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
              {info.rule && <div className="icard-rule"><RuleMarkdown src={info.rule.b} /><a className="small" href={href.rule(info.rule.id)}>Heslo v kodexu →</a></div>}
              <div className="icard-acts">
                {sp.level === 0
                  ? <span className="muted small">Trik se sesílá bez pozice, kolikrát chceš.</span>
                  : slots.map((n, i) => i + 1 >= sp.level && n > 0 && (
                    <button key={i} type="button" className="btn btn-violet" disabled={free(i + 1) <= 0} onClick={() => cast(i + 1)}>
                      Seslat z {i + 1}. st. ({free(i + 1)}/{n})
                    </button>
                  ))}
                {sp.level > 0 && !slots.some(Boolean) && <span className="muted small">Postava nemá pozice kouzel.</span>}
                <button type="button" className="btn" onClick={() => setOpen(null)}>Zavřít</button>
              </div>
            </div>
          </div>
        )}
      </CardDialog>
    </>
  );
}
