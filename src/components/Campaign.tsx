import { useEffect, useState } from 'react';
import { useStore } from '../store';
import { ConfirmButton } from './ConfirmButton';
import { campaignCharacters, newCampaign, setMemberChars, toggleMember, type Player } from '../lib/campaign';
import { derive, fmtSpeed, type Character } from '../lib/character/calc';
import { ABILITIES, ABILITY_INFO, CLASS_BY_ID, RACE_BY_ID } from '../lib/character/data';
import { currentHp, getPlay, wornCharacter } from '../lib/character/play';
import { fmtMod, plural } from '../lib/text';
import { features } from '../pages/Sheet';
import { href } from '../lib/router';

/** Jména hráčů z účtů (ukládáme jen id, jméno se dohledává při každém vykreslení). */
function usePlayerNames(players: Player[]): Record<string, string> {
  const { userApi } = useStore();
  const [names, setNames] = useState<Record<string, string>>({});
  const ids = players.map((p) => p.uid).join(' ');
  useEffect(() => {
    if (!userApi || !ids) return;
    let live = true;
    void userApi.profiles(ids.split(' ')).then((ps) => {
      if (live) setNames(Object.fromEntries(Object.entries(ps).map(([id, p]) => [id, p.name])));
    });
    return () => {
      live = false;
    };
  }, [userApi, ids]);
  return Object.fromEntries(players.map((p) => [p.uid, names[p.uid] || p.nick || 'Hráč bez jména']));
}

/* ------------------------------------------------------------------ */
/* Pruh s účtem: registrace hráče, přenos dat z prohlížeče, chyby      */
/* ------------------------------------------------------------------ */

export function AccountBanner() {
  const { mode, me, profile, register, players, localData, importLocal, dismissLocal, writeError, ready } = useStore();
  const [nick, setNick] = useState('');
  if (mode !== 'cloud' || !me) return null;
  return (
    <div className="account-stack">
      {writeError && <p className="play-warn" role="alert">{writeError}</p>}
      {me.isOwner ? (
        <div className="panel account-bar">
          <span><strong>Jsi DM tohoto Kodexu.</strong> {players.length ? `Zaregistrovaní hráči: ${players.length}.` : 'Zatím se nezaregistroval žádný hráč.'} Hráče přiřadíš do kampaně ve Světě.</span>
          <a className="btn btn-violet" href={href.world()}>Kampaně a družina</a>
        </div>
      ) : ready && !profile ? (
        <form className="panel account-bar" onSubmit={(e) => { e.preventDefault(); register(nick); }}>
          <span><strong>Zaregistruj se</strong>, ať tě DM uvidí a může tě přidat do dobrodružství. Tvoje postavy a poznámky vidíš jen ty; postavy uvidí i DM.</span>
          <input className="input" placeholder="Přezdívka (nepovinné)" value={nick} maxLength={60} onChange={(e) => setNick(e.target.value)} aria-label="Přezdívka" />
          <button className="btn btn-red" type="submit">Zaregistrovat se</button>
        </form>
      ) : profile ? (
        <div className="panel account-bar">
          <span>Jsi zaregistrovaný hráč{profile.nick ? <> <strong>{profile.nick}</strong></> : ''}. Postavy a poznámky vidíš jen ty, postavy vidí i DM.</span>
        </div>
      ) : null}
      {localData && (
        <div className="panel account-bar">
          <span>V tomto prohlížeči máš data z doby před přihlášením: {plural(localData.characters.length, 'postava', 'postavy', 'postav')}, {plural(localData.world.length, 'záznam', 'záznamy', 'záznamů')}.</span>
          <button className="btn btn-red" onClick={importLocal}>Přenést do účtu</button>
          <button className="btn" onClick={dismissLocal}>Nepřenášet</button>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* DM: výběr kampaně                                                   */
/* ------------------------------------------------------------------ */

export function CampaignBar() {
  const { campaigns, campaign, selectCampaign, saveCampaign, deleteCampaign } = useStore();
  const [name, setName] = useState('');
  const [rename, setRename] = useState(false);
  const create = () => {
    const k = newCampaign(name || `Kampaň ${campaigns.length + 1}`);
    saveCampaign(k);
    selectCampaign(k.id);
    setName('');
  };
  return (
    <section className="panel campaign-bar">
      <h2 className="panel-title">Kampaně</h2>
      {campaigns.length > 0 && (
        <div className="chips" role="tablist" aria-label="Kampaně">
          {campaigns.map((k) => (
            <button key={k.id} type="button" role="tab" aria-selected={campaign?.id === k.id} className={`chip chip-btn ${campaign?.id === k.id ? 'chip-on' : ''}`} onClick={() => selectCampaign(k.id)}>
              {k.name}
            </button>
          ))}
        </div>
      )}
      <form className="campaign-new" onSubmit={(e) => { e.preventDefault(); create(); }}>
        <input className="input" placeholder="Název nové kampaně" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} aria-label="Název nové kampaně" />
        <button className="btn btn-red" type="submit">+ Založit kampaň</button>
      </form>
      {campaign && (
        <div className="row-btns">
          {rename ? (
            <form className="campaign-new" onSubmit={(e) => { e.preventDefault(); setRename(false); }}>
              <input className="input" autoFocus value={campaign.name} maxLength={80} onChange={(e) => saveCampaign({ ...campaign, name: e.target.value })} aria-label="Název kampaně" />
              <button className="btn" type="submit">Hotovo</button>
            </form>
          ) : (
            <button className="btn" onClick={() => setRename(true)}>Přejmenovat</button>
          )}
          <ConfirmButton confirmLabel="Ano, smazat kampaň i její svět" onConfirm={() => deleteCampaign(campaign.id)}>Smazat kampaň</ConfirmButton>
        </div>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* DM: hráči v kampani                                                 */
/* ------------------------------------------------------------------ */

export function PlayersPanel() {
  const { players, campaign, saveCampaign } = useStore();
  const names = usePlayerNames(players);
  const [open, setOpen] = useState(false);
  if (!campaign) return null;
  const inCampaign = campaign.members.length;
  return (
    <section className="panel">
      <h2 className="panel-title">
        <button type="button" className="play-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
          Hráči v kampani ({inCampaign} z {players.length} zaregistrovaných) <span>{open ? '▴' : '▾'}</span>
        </button>
      </h2>
      {open && (players.length ? (
        <ul className="player-list">
          {players.map((p) => {
            const m = campaign.members.find((x) => x.uid === p.uid);
            return (
              <li key={p.uid}>
                <label className="player-row">
                  <input type="checkbox" checked={!!m} onChange={() => saveCampaign(toggleMember(campaign, p.uid))} />
                  <strong>{names[p.uid]}</strong>
                  <small className="muted">zaregistrován {new Date(p.since).toLocaleDateString('cs')} · {plural(p.characters.length, 'postava', 'postavy', 'postav')}</small>
                </label>
                {m && p.characters.length > 1 && (
                  <div className="chips player-chars">
                    <span className="muted small">Hraje za:</span>
                    {p.characters.map((c) => {
                      const on = !m.charIds.length || m.charIds.includes(c.id);
                      const next = on ? (m.charIds.length ? m.charIds : p.characters.map((x) => x.id)).filter((x) => x !== c.id) : [...m.charIds, c.id];
                      return (
                        <button key={c.id} type="button" aria-pressed={on} className={`chip chip-btn ${on ? 'chip-on' : ''}`} onClick={() => saveCampaign(setMemberChars(campaign, p.uid, next.length === p.characters.length ? [] : next))}>
                          {c.name || 'Bezejmenný hrdina'}
                        </button>
                      );
                    })}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="muted">Zatím se nikdo nezaregistroval. Nasdílej hráčům Kodex (s možností upravovat); jakmile se zaregistrují nebo uloží postavu, objeví se tady.</p>
      ))}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* DM: přehled družiny                                                 */
/* ------------------------------------------------------------------ */

function PartyCard({ c, player }: { c: Character; player: string }) {
  const p = getPlay(c);
  const worn = wornCharacter(c, p);
  const d = derive(worn);
  const max = derive(c).hp;
  const hp = currentHp(c, p);
  const feats = features(c).map((f) => f.name).filter((n) => !/^Zázemí – /.test(n));
  const skills = d.skills.filter((s) => s.proficient);
  return (
    <li className="party-card">
      <header>
        <h3>{c.name || 'Bezejmenný hrdina'}</h3>
        <p className="muted small">{RACE_BY_ID[c.race]?.name}, {CLASS_BY_ID[c.classId]?.name} {d.level}. úr. · hráč: {player}</p>
      </header>
      <div className="party-stats">
        <span className="party-ac"><small>OČ</small><strong>{d.ac}</strong></span>
        <span className={hp === 0 ? 'party-down' : hp < max / 2 ? 'party-hurt' : ''}><small>Životy</small><strong>{hp}/{max}</strong>{p.temp > 0 && <small> +{p.temp}</small>}</span>
        <span><small>Iniciativa</small><strong>{fmtMod(d.initiative)}</strong></span>
        <span><small>Rychlost</small><strong>{fmtSpeed(d.speed)}</strong></span>
        <span><small>Pas. vnímání</small><strong>{d.passivePerception}</strong></span>
        {d.spell && <span><small>SO kouzel</small><strong>{d.spell.dc}</strong></span>}
      </div>
      <div className="party-abil">
        {ABILITIES.map((a) => (
          <span key={a} className={d.saves[a].proficient ? 'save-prof' : ''} title={`Záchranný hod ${fmtMod(d.saves[a].total)}${d.saves[a].proficient ? ' (zdatnost)' : ''}`}>
            <small>{ABILITY_INFO[a].short}</small>
            <strong>{d.abilities[a]}</strong>
            <em>{fmtMod(d.mods[a])}</em>
          </span>
        ))}
      </div>
      <p className="small party-line"><b>Záchrany se zdatností:</b> {ABILITIES.filter((a) => d.saves[a].proficient).map((a) => `${ABILITY_INFO[a].short} ${fmtMod(d.saves[a].total)}`).join(', ')}</p>
      {skills.length > 0 && <p className="small party-line"><b>Dovednosti:</b> {skills.map((s) => `${s.name} ${fmtMod(s.total)}`).join(', ')}</p>}
      {(p.inspiration || worn.armor !== c.armor || worn.shield !== c.shield || p.hp === 0) && (
        <p className="small party-line">
          {p.inspiration && <span className="chip">Inspirace</span>}
          {p.hp === 0 && <span className="chip chip-warn">0 životů – hody proti smrti {p.deathOk}✓ {p.deathFail}✗</span>}
          {worn.armor !== c.armor && <span className="chip">bez své zbroje</span>}
          {worn.shield !== c.shield && <span className="chip">bez štítu</span>}
        </p>
      )}
      <details className="party-feats">
        <summary>Výrazné schopnosti ({feats.length})</summary>
        <div className="chips">{feats.map((f, i) => <span key={i} className="chip">{f}</span>)}</div>
      </details>
    </li>
  );
}

export function PartyPanel() {
  const { players, campaign } = useStore();
  const names = usePlayerNames(players);
  if (!campaign) return null;
  const party = campaignCharacters(campaign, players);
  return (
    <section className="panel">
      <h2 className="panel-title">Družina – {campaign.name}</h2>
      {party.length ? (
        <ul className="party-cards">{party.map(({ player, character }) => <PartyCard key={player.uid + character.id} c={character} player={names[player.uid]} />)}</ul>
      ) : (
        <p className="muted">V kampani zatím nikdo nehraje. Přidej hráče v sekci „Hráči v kampani“ níže.</p>
      )}
      <p className="play-hint">Hodnoty se mění živě podle deníků hráčů: OČ podle toho, co mají právě na sobě, životy podle herního deníku.</p>
    </section>
  );
}
