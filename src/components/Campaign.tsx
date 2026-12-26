import { useState } from 'react';
import { XpAwardForm } from './Xp';
import { canLevelUp, fmtXp, XP_TABLE, xpProgress } from '../lib/character/xp';
import { useStore } from '../store';
import { ConfirmButton } from './ConfirmButton';
import { campaignCharacters, newCampaign, newPlayers, setMemberChars, toggleMember, type Player } from '../lib/campaign';
import { derive, fmtSpeed, type Character } from '../lib/character/calc';
import { ABILITIES, ABILITY_INFO, CLASS_BY_ID, RACE_BY_ID } from '../lib/character/data';
import { currentHp, getPlay, wornCharacter } from '../lib/character/play';
import { fmtMod, plural } from '../lib/text';
import { features } from '../pages/Sheet';
import { href } from '../lib/router';
import { RULES, RULE_BY_ID } from '../lib/rules';
import { normalize } from '../lib/text';
import type { Unlock } from '../lib/remote';
import { CampaignImport } from './CampaignDm';

/** Jména hráčů: přezdívka, kterou si zadali při registraci. */
function usePlayerNames(players: Player[]): Record<string, string> {
  return Object.fromEntries(players.map((p) => [p.uid, p.nick || 'Hráč bez přezdívky']));
}

/* ------------------------------------------------------------------ */
/* Pruh s účtem: registrace hráče, přenos dat z prohlížeče, chyby      */
/* ------------------------------------------------------------------ */

export function AccountBanner() {
  const { mode, me, profile, signOut, players, campaigns, myCampaignNames, localData, importLocal, dismissLocal, writeError } = useStore();
  if (mode !== 'cloud' || !me) return null;
  const fresh = newPlayers(players, campaigns);
  return (
    <div className="account-stack">
      {writeError && <p className="play-warn" role="alert">{writeError}</p>}
      {me.isOwner ? (
        <div className="panel account-bar">
          <span><strong>Jsi DM.</strong> {players.length ? `Zaregistrovaní hráči: ${players.length}.` : 'Zatím se nezaregistroval žádný hráč.'}
            {fresh.length > 0 && <> <strong className="new-player">{fresh.length === 1 ? 'Nový hráč' : 'Noví hráči'}: {fresh.map((p) => p.nick || 'bez přezdívky').join(', ')}</strong> – přiřaď {fresh.length === 1 ? 'ho' : 'je'} do kampaně.</>}
          </span>
          <a className="btn btn-violet" href={href.world()}>Kampaně a družina</a>
          <button className="btn" onClick={signOut}>Odhlásit</button>
        </div>
      ) : (
        <div className="panel account-bar">
          <span>Přihlášen jako <strong>{profile?.nick || 'hráč'}</strong>. Postavy a poznámky vidíš jen ty, postavy vidí i DM.
            {myCampaignNames.length > 0 && <> <span className="my-campaign">{myCampaignNames.length === 1 ? 'Hraješ kampaň' : 'Hraješ kampaně'} <strong>{myCampaignNames.join(', ')}</strong>.</span></>}
          </span>
          <button className="btn" onClick={signOut}>Odhlásit</button>
        </div>
      )}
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
      <CampaignImport />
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
  const { players, campaigns, campaign, saveCampaign, setApproved, refreshPlayers } = useStore();
  const names = usePlayerNames(players);
  const fresh = newPlayers(players, campaigns);
  const [open, setOpen] = useState(fresh.length > 0);
  if (!campaign) return null;
  const inCampaign = campaign.members.length;
  return (
    <section className="panel">
      <h2 className="panel-title">
        <button type="button" className="play-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
          Hráči ({inCampaign} v kampani z {players.length} zaregistrovaných{fresh.length ? `, nových: ${fresh.length}` : ''}) <span>{open ? '▴' : '▾'}</span>
        </button>
      </h2>
      {open && (players.length ? (
        <ul className="player-list">
          {players.map((p) => {
            const m = campaign.members.find((x) => x.uid === p.uid);
            return (
              <li key={p.uid}>
                <div className="player-row">
                  <label className="player-row">
                    <input type="checkbox" checked={!!m} disabled={!p.approved} onChange={() => saveCampaign(toggleMember(campaign, p.uid))} aria-label={`Hraje v kampani ${campaign.name}`} />
                    <strong>{names[p.uid]}</strong>
                  </label>
                  {fresh.includes(p) && <span className="chip new-player">nový – přiřaď do kampaně</span>}
                  {!p.approved && <span className="chip">zablokovaný</span>}
                  <small className="muted">zaregistrován {new Date(p.since).toLocaleDateString('cs')} · {plural(p.characters.length, 'postava', 'postavy', 'postav')}</small>
                  {p.approved ? (
                    <ConfirmButton confirmLabel="Ano, zablokovat" onConfirm={() => setApproved(p.uid, false)}>Zablokovat</ConfirmButton>
                  ) : (
                    <button className="btn" type="button" onClick={() => setApproved(p.uid, true)}>Odblokovat</button>
                  )}
                </div>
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
        <p className="muted">Zatím se nikdo nezaregistroval. Pošli hráčům odkaz na Kodex; jakmile se zaregistrují, objeví se tady a ty je přiřadíš do kampaně.</p>
      ))}
      {open && <button className="btn" type="button" onClick={refreshPlayers}>Obnovit seznam</button>}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* DM: přehled družiny                                                 */
/* ------------------------------------------------------------------ */

function PartyCard({ c, player, owner }: { c: Character; player: string; owner: string }) {
  const { unlocks, relockCreature, xpOf } = useStore();
  const xp = xpOf(c, owner);
  const ready = canLevelUp(c.level, xp);
  const mine = unlocks.filter((u) => u.owner === owner && u.characterId === c.id);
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
      <div className="party-xp small">
        <b>{fmtXp(xp)} ZK</b>{c.level < 20 && <span className="muted"> / {fmtXp(XP_TABLE[c.level])} na {c.level + 1}. úr.</span>}
        {ready && <> <span className="chip chip-ready">může postoupit na {c.level + 1}. úroveň</span></>}
        {c.level < 20 && <div className="xp-track"><span style={{ width: `${Math.round(xpProgress(c.level, xp) * 100)}%` }} /></div>}
      </div>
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
        <summary>Přidělit zkušenosti</summary>
        <XpAwardForm targets={[{ owner, character: c }]} compact />
      </details>
      <details className="party-feats">
        <summary>Výrazné schopnosti ({feats.length})</summary>
        <div className="chips">{feats.map((f, i) => <span key={i} className="chip">{f}</span>)}</div>
      </details>
      <details className="party-feats">
        <summary>Poražené bytosti v bestiáři ({mine.length})</summary>
        {mine.length ? (
          <div className="chips">
            {mine.map((u) => (
              <span key={u.creatureId} className="chip">
                {RULE_BY_ID.get(u.creatureId)?.t ?? u.creatureId}
                <button type="button" className="chip-x" aria-label="Odebrat z bestiáře" title="Odebrat z bestiáře" onClick={() => relockCreature(u)}>×</button>
              </span>
            ))}
          </div>
        ) : <p className="muted small">Zatím žádná – hráč v bestiáři nic nevidí.</p>}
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
        <ul className="party-cards">{party.map(({ player, character }) => <PartyCard key={player.uid + character.id} c={character} player={names[player.uid]} owner={player.uid} />)}</ul>
      ) : (
        <p className="muted">V kampani zatím nikdo nehraje. Přidej hráče v sekci „Hráči v kampani“ níže.</p>
      )}
      {party.length > 0 && <XpAwardForm key={party.map((x) => x.character.id).join()} targets={party.map(({ player, character }) => ({ owner: player.uid, character }))} />}
      {party.length > 0 && <DefeatForm party={party.map(({ player, character }) => ({ owner: player.uid, character }))} campaignId={campaign.id} />}
      <p className="play-hint">Hodnoty se obnovují každou půlminutu podle deníků hráčů: OČ podle toho, co mají právě na sobě, životy podle herního deníku.</p>
    </section>
  );
}

const CREATURES = RULES.filter((r) => r.mon);

/** DM zapíše, že družina porazila bytost: vybraným postavám se odemkne v bestiáři. */
function DefeatForm({ party, campaignId }: { party: { owner: string; character: Character }[]; campaignId: string }) {
  const { unlockCreatures } = useStore();
  const [q, setQ] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [who, setWho] = useState<string[]>(() => party.map((x) => x.owner + '|' + x.character.id));
  const [done, setDone] = useState('');
  const hits = q.trim().length >= 2
    ? CREATURES.filter((r) => !picked.includes(r.id) && [r.t, r.en ?? ''].some((n) => normalize(n).includes(normalize(q.trim())))).slice(0, 8)
    : [];
  const submit = () => {
    const list: Unlock[] = [];
    for (const w of who) {
      const [owner, characterId] = w.split('|');
      for (const creatureId of picked) list.push({ owner, characterId, creatureId, campaignId });
    }
    unlockCreatures(list);
    setDone(`Zapsáno: ${picked.map((id) => RULE_BY_ID.get(id)?.t).join(', ')}.`);
    setPicked([]);
    setQ('');
  };
  return (
    <div className="defeat">
      <h3 className="inv-head">Družina porazila bytost</h3>
      <input className="input" placeholder="Hledat bytost (česky nebo anglicky)…" value={q} onChange={(e) => { setQ(e.target.value); setDone(''); }} aria-label="Hledat bytost" />
      {hits.length > 0 && (
        <div className="chips">{hits.map((r) => <button key={r.id} type="button" className="chip chip-btn" onClick={() => { setPicked([...picked, r.id]); setQ(''); }}>+ {r.t}</button>)}</div>
      )}
      {picked.length > 0 && (
        <>
          <div className="chips">
            {picked.map((id) => (
              <span key={id} className="chip chip-on">{RULE_BY_ID.get(id)?.t}<button type="button" className="chip-x" aria-label="Odebrat" onClick={() => setPicked(picked.filter((x) => x !== id))}>×</button></span>
            ))}
          </div>
          <div className="chips">
            <span className="muted small">Byli u toho:</span>
            {party.map(({ owner, character }) => {
              const k = owner + '|' + character.id;
              const on = who.includes(k);
              return <button key={k} type="button" aria-pressed={on} className={`chip chip-btn ${on ? 'chip-on' : ''}`} onClick={() => setWho(on ? who.filter((x) => x !== k) : [...who, k])}>{character.name || 'Bezejmenný hrdina'}</button>;
            })}
          </div>
          <button className="btn btn-red" type="button" disabled={!who.length} onClick={submit}>Odemknout v bestiáři</button>
        </>
      )}
      {done && <p className="note" role="status">{done} Hráči ji uvidí po příštím otevření Kodexu.</p>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* DM: soupis postav všech hráčů (místo vlastních postav)              */
/* ------------------------------------------------------------------ */

export function PlayersCharacters() {
  const { players, campaigns, refreshPlayers } = useStore();
  const names = usePlayerNames(players);
  const withChars = players.filter((p) => p.characters.length);
  const without = players.filter((p) => !p.characters.length);
  const campaignsOf = (uid: string) => campaigns.filter((c) => c.members.some((m) => m.uid === uid)).map((c) => c.name);
  return (
    <>
      {withChars.length ? withChars.map((p) => {
        const camps = campaignsOf(p.uid);
        return (
          <section key={p.uid} className="panel">
            <h2 className="panel-title">
              {names[p.uid]}{' '}
              <small className="muted">· {plural(p.characters.length, 'postava', 'postavy', 'postav')} · {camps.length ? `hraje v: ${camps.join(', ')}` : 'zatím v žádné kampani'}</small>
            </h2>
            <ul className="party-cards">
              {[...p.characters].sort((a, b) => b.updatedAt - a.updatedAt).map((c) => (
                <PartyCard key={c.id} c={c} player={names[p.uid]} owner={p.uid} />
              ))}
            </ul>
            <div className="row-btns">
              {p.characters.map((c) => <a key={c.id} className="btn" href={href.play(c.id)}>Deník: {c.name || 'Bezejmenný hrdina'}</a>)}
            </div>
          </section>
        );
      }) : (
        <div className="panel empty">
          <p>Hráči zatím nemají žádnou postavu.</p>
          <p className="muted">Jakmile si některý hráč postavu vytvoří, objeví se tady s OČ, životy, vlastnostmi a výraznými schopnostmi.</p>
        </div>
      )}
      {without.length > 0 && (
        <p className="muted">Bez postavy: {without.map((p) => names[p.uid]).join(', ')}.</p>
      )}
      <button className="btn" type="button" onClick={refreshPlayers}>Obnovit</button>
    </>
  );
}
