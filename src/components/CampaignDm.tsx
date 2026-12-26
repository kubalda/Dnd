import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../store';
import { isGuideUrl } from '../lib/campaign';
import { ConfirmButton } from './ConfirmButton';
import { WorldMarkdown } from './Links';
import { EmblemSvg } from './StatBlock';
import { aideddImage, type MonsterInfo } from '../lib/bestiary';
import { campaignCreatures, campaignPanels, campaignStats, chapterList, filterCreatures, mapImageSrc, parseCampaignFile, type CampaignFile, type ImportMode } from '../lib/campaignFile';
import { findRule } from '../lib/rules';
import { href } from '../lib/router';
import { plural } from '../lib/text';
import type { Encounter, WorldEntry, WorldMap } from '../lib/world';

/* ------------------------------------------------------------------ */
/* Odkazy z map a setkání                                              */
/* ------------------------------------------------------------------ */

export interface Target {
  href: string;
  name: string;
}

/** Kam vede id z mapy nebo setkání: záznam světa, nebo heslo bestiáře či pravidel. */
export function resolveTarget(id: string | undefined, world: WorldEntry[]): Target | null {
  if (!id) return null;
  const w = world.find((e) => e.id === id);
  if (w) return { href: href.entry(w.id), name: w.name };
  const r = findRule(id);
  if (r) return { href: href.rule(r.id), name: r.t };
  return null;
}

/* ------------------------------------------------------------------ */
/* Nahrání kampaně ze souboru (DM)                                     */
/* ------------------------------------------------------------------ */

export function CampaignImport() {
  const { campaigns, planCampaignImport, importCampaign } = useStore();
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<CampaignFile | null>(null);
  const [mode, setMode] = useState<ImportMode>('doplnit');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const exists = pending ? campaigns.find((k) => k.id === pending.kampan.id) : undefined;
  const stats = pending ? campaignStats(pending) : null;

  const onFile = async (f: File | undefined) => {
    if (input.current) input.current.value = '';
    if (!f) return;
    setMsg(null);
    try {
      setPending(parseCampaignFile(await f.text()));
      setMode('doplnit');
    } catch (e) {
      setPending(null);
      setMsg({ ok: false, text: e instanceof Error ? e.message : String(e) });
    }
  };
  const run = async () => {
    if (!pending) return;
    setBusy(true);
    setMsg(null);
    try {
      const plan = await planCampaignImport(pending, mode);
      await importCampaign(plan);
      setMsg({
        ok: true,
        text: `Kampaň „${plan.campaign.name}“ je nahraná: zapsáno ${plural(plan.write.length, 'záznam', 'záznamy', 'záznamů')}${plan.skipped ? `, ${plural(plan.skipped, 'záznam už v ní byl', 'záznamy už v ní byly', 'záznamů už v ní bylo')} a ${plan.skipped === 1 ? 'zůstal' : 'zůstaly'} beze změny` : ''}.`,
      });
      setPending(null);
    } catch (e) {
      setMsg({ ok: false, text: `Nahrání se nepodařilo (${e instanceof Error ? e.message : String(e)}). Můžeš ho bezpečně spustit znovu, nic se nezdvojí.` });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="campaign-import">
      <input ref={input} type="file" accept=".json,application/json" hidden onChange={(e) => void onFile(e.target.files?.[0])} aria-label="Soubor s kampaní" />
      {!pending && <button type="button" className="btn" onClick={() => input.current?.click()} disabled={busy}>Nahrát kampaň ze souboru</button>}
      {pending && stats && (
        <div className="import-confirm" role="group" aria-label="Potvrzení nahrání kampaně">
          <p>
            <strong>{pending.kampan.name}</strong>: {plural(stats.zaznamy, 'záznam', 'záznamy', 'záznamů')}, {plural(stats.mista, 'místo', 'místa', 'míst')}, {plural(stats.bytosti, 'bytost', 'bytosti', 'bytostí')}, {plural(stats.mapy, 'mapa', 'mapy', 'map')}.
          </p>
          {exists ? (
            <>
              <p className="muted small">Tahle kampaň už je nahraná jako „{exists.name}“. Hráči v ní zůstanou a záznamy, které sis přidal sám, se nesmažou.</p>
              <div className="import-modes">
                <label><input type="radio" name="import-mode" checked={mode === 'doplnit'} onChange={() => setMode('doplnit')} /> Doplnit jen chybějící</label>
                <label><input type="radio" name="import-mode" checked={mode === 'prepsat'} onChange={() => setMode('prepsat')} /> Přepsat záznamy ze souboru</label>
              </div>
            </>
          ) : (
            <p className="muted small">Založí se nová kampaň. Hráče do ní pak přidáš v panelu Hráči. Hráči z ní nic neuvidí.</p>
          )}
          <div className="row-btns">
            {mode === 'prepsat' && exists ? (
              <ConfirmButton className="btn btn-red" confirmLabel="Ano, přepsat záznamy ze souboru" onConfirm={() => void run()}>Nahrát</ConfirmButton>
            ) : (
              <button type="button" className="btn btn-red" disabled={busy} onClick={() => void run()}>{busy ? 'Nahrávám…' : 'Nahrát'}</button>
            )}
            <button type="button" className="btn" disabled={busy} onClick={() => setPending(null)}>Zrušit</button>
          </div>
        </div>
      )}
      {msg && <p className={msg.ok ? 'note' : 'play-warn pre'} role={msg.ok ? 'status' : 'alert'}>{msg.text}</p>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Bytosti v kampani                                                   */
/* ------------------------------------------------------------------ */

function MonsterThumb({ m }: { m?: MonsterInfo }) {
  const [failed, setFailed] = useState(false);
  if (!m) return <span className="bx-thumb bx-emblem" aria-hidden="true">?</span>;
  if (!m.obr || failed) {
    return (
      <span className="bx-thumb bx-emblem">
        <EmblemSvg group={m.sk} />
      </span>
    );
  }
  return (
    <span className="bx-thumb">
      <img src={aideddImage(m.obr)} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)} />
    </span>
  );
}

const firstNumber = (s: string) => s.match(/\d+/)?.[0] ?? s;

export function CampaignCreatures() {
  const { world } = useStore();
  const [open, setOpen] = useState(false);
  const [kap, setKap] = useState('');
  const [q, setQ] = useState('');
  const rows = useMemo(() => campaignCreatures(world, findRule), [world]);
  const chapters = useMemo(() => chapterList(world), [world]);
  if (!rows.length) return null;
  const list = filterCreatures(rows, kap, q);
  return (
    <section className="panel campaign-creatures">
      <h2 className="panel-title">
        <button type="button" className="play-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
          Bytosti v kampani ({rows.length}) <span>{open ? '▴' : '▾'}</span>
        </button>
      </h2>
      {open && (
        <>
          <div className="list-toolbar">
            <input className="input" placeholder="Hledat česky nebo anglicky…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Hledat bytost" />
            {chapters.length > 0 && (
              <select className="input input-inline" value={kap} onChange={(e) => setKap(e.target.value)} aria-label="Kapitola">
                <option value="">Všechny kapitoly</option>
                {chapters.map((k) => <option key={k} value={k}>{k}</option>)}
              </select>
            )}
          </div>
          <p className="muted small">{list.length === rows.length ? plural(rows.length, 'bytost', 'bytosti', 'bytostí') : `${list.length} z ${rows.length}`}</p>
          <ul className="cc-list">
            {list.map((r) => {
              const to = r.link ? (r.link.kind === 'rule' ? href.rule(r.link.id) : href.entry(r.link.id)) : null;
              return (
                <li key={r.id} className={`cc-row${r.missing ? ' is-missing' : ''}`}>
                  <MonsterThumb m={r.mon} />
                  <div className="cc-main">
                    <div className="cc-name">
                      {to ? <a href={to}>{r.name}</a> : <span>{r.name}</span>}
                      {r.en && r.en !== r.name && <small className="muted"> {r.en}</small>}
                    </div>
                    {r.mon ? (
                      <div className="cc-stats">
                        <span>neb. <b>{r.mon.cr}</b></span>
                        <span>OČ <b>{firstNumber(r.mon.oc)}</b></span>
                        <span>životy <b>{firstNumber(r.mon.zv)}</b></span>
                        <span><b>{r.mon.xp}</b> ZK</span>
                        {r.base && <span className="muted">hraje se jako <a href={href.rule(r.base.id)}>{r.base.name}</a></span>}
                      </div>
                    ) : (
                      <p className="warn small">⚠ V bestiáři chybí ({r.id}). Zkontroluj id v souboru kampaně.</p>
                    )}
                    {r.mista.length > 0 && (
                      <ul className="cc-places">
                        {r.mista.map((p, i) => (
                          <li key={i}>
                            <a href={href.entry(p.entryId)}>{p.entryName}</a> <b>×{p.pocet}</b>
                            {p.pozn && <span className="muted"> · {p.pozn}</span>}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
          {!list.length && <p className="muted">Žádná bytost neodpovídá filtru.</p>}
        </>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Mapy                                                                */
/* ------------------------------------------------------------------ */

/** Tlačítko na soukromého průvodce pro DM. Odkaz přichází jen se souborem kampaně, v aplikaci není. */
export function CampaignGuide() {
  const { campaign, mode, me } = useStore();
  if (mode !== 'cloud' || !me?.isOwner || !campaign?.guide || !isGuideUrl(campaign.guide)) return null;
  return (
    <section className="panel campaign-guide">
      <a className="btn btn-red" href={campaign.guide} target="_blank" rel="noopener noreferrer">Průvodce DM ↗</a>
      <span className="muted">Jak kampaň vést, sezení po sezení. Otevře se jen tobě.</span>
    </section>
  );
}

export function CampaignStory() {
  const { world } = useStore();
  const [open, setOpen] = useState(false);
  const stories = useMemo(() => world.filter((e) => e.vypraveni && e.text.trim()), [world]);
  if (!stories.length) return null;
  return (
    <section className="panel campaign-story">
      <h2 className="panel-title">
        <button type="button" className="play-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
          {stories.length === 1 ? stories[0].name : `Vyprávění (${stories.length})`} <span>{open ? '▴' : '▾'}</span>
        </button>
      </h2>
      {!open && <p className="muted small">O čem je tohle dobrodružství. Rozklikni a přečti si celý příběh.</p>}
      {open && stories.map((e) => (
        <article key={e.id} className="story-text article">
          {stories.length > 1 && <h3>{e.name}</h3>}
          <WorldMarkdown src={e.text} selfId={e.id} />
          <p className="small"><a href={href.entry(e.id)}>Otevřít jako záznam</a></p>
        </article>
      ))}
    </section>
  );
}

/** Další rozklikávací panely pro DM (život ve městě, postavy, setkání, úkoly…). Každý záznam se rozbalí zvlášť. */
export function CampaignPanels() {
  const { world } = useStore();
  const panels = useMemo(() => campaignPanels(world), [world]);
  return (
    <>
      {panels.map((p) => <CampaignPanelBox key={p.title} title={p.title} entries={p.entries} />)}
    </>
  );
}

function CampaignPanelBox({ title, entries }: { title: string; entries: WorldEntry[] }) {
  const [open, setOpen] = useState(false);
  return (
    <section className="panel campaign-story campaign-panel">
      <h2 className="panel-title">
        <button type="button" className="play-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
          {title} ({entries.length}) <span>{open ? '▴' : '▾'}</span>
        </button>
      </h2>
      {!open && <p className="muted small">{entries.map((e) => e.name).join(' · ')}</p>}
      {open && entries.map((e) => (
        <details key={e.id} className="panel-item">
          <summary>{e.name}</summary>
          <article className="story-text article">
            <WorldMarkdown src={e.text} selfId={e.id} />
            <p className="small"><a href={href.entry(e.id)}>Otevřít jako záznam</a></p>
          </article>
        </details>
      ))}
    </section>
  );
}

export function CampaignMaps() {
  const { world } = useStore();
  const [open, setOpen] = useState(false);
  const withMaps = useMemo(() => world.filter((e) => e.mapa && typeof e.mapa.svg === 'string'), [world]);
  const groups = useMemo(() => {
    const m = new Map<string, WorldEntry[]>();
    for (const e of withMaps) {
      const k = e.kapitola ?? 'Bez kapitoly';
      if (!m.has(k)) m.set(k, []);
      m.get(k)!.push(e);
    }
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0], 'cs', { numeric: true }));
  }, [withMaps]);
  if (!withMaps.length) return null;
  return (
    <section className="panel campaign-maps">
      <h2 className="panel-title">
        <button type="button" className="play-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
          Mapy ({withMaps.length}) <span>{open ? '▴' : '▾'}</span>
        </button>
      </h2>
      {open && groups.map(([k, list]) => (
        <div key={k} className="map-group">
          <h3 className="map-group-h">{k}</h3>
          <ul className="map-thumbs">
            {list.map((e) => (
              <li key={e.id}>
                <a href={href.entry(e.id)} className="map-thumb">
                  <img src={mapImageSrc(e.mapa!.svg)} alt="" loading="lazy" />
                  <span>{e.name}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

const ZOOMS = [1, 1.5, 2, 3, 4];

/** Mapa s očíslovanými body: SVG jako obrázek, body jako odkazy nad ním, pod tím legenda. */
export function MapView({ mapa, title }: { mapa: WorldMap; title: string }) {
  const { world } = useStore();
  const [zi, setZi] = useState(0);
  const [full, setFull] = useState(false);
  const zoom = ZOOMS[zi];
  useEffect(() => {
    if (!full) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setFull(false);
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [full]);
  const body = Array.isArray(mapa.body) ? mapa.body : [];
  const pin = (b: (typeof body)[number]) => {
    const t = resolveTarget(b.cil, world);
    const label = `${b.n}. ${b.nazev}`;
    const inner = (
      <>
        <span className="map-pin-n">{b.n}</span>
        <span className="map-pin-l">{b.nazev}</span>
      </>
    );
    const style = { left: `${b.x}%`, top: `${b.y}%` };
    return t ? (
      <a key={b.n + b.nazev} className="map-pin" style={style} href={t.href} aria-label={`${label} – ${t.name}`} title={label} onClick={() => setFull(false)}>{inner}</a>
    ) : (
      <span key={b.n + b.nazev} className="map-pin map-pin-text" style={style} title={label} aria-label={label}>{inner}</span>
    );
  };
  return (
    <figure className={`map-view${full ? ' is-full' : ''}${zoom > 1 || full ? ' show-labels' : ''}`} aria-label={`Mapa: ${title}`}>
      <div className="map-tools">
        <button type="button" className="btn" onClick={() => setZi(Math.max(0, zi - 1))} disabled={zi === 0} aria-label="Oddálit">−</button>
        <span className="map-zoom">{Math.round(zoom * 100)} %</span>
        <button type="button" className="btn" onClick={() => setZi(Math.min(ZOOMS.length - 1, zi + 1))} disabled={zi === ZOOMS.length - 1} aria-label="Přiblížit">+</button>
        <button type="button" className="btn" onClick={() => setFull(!full)}>{full ? 'Zavřít' : 'Celá obrazovka'}</button>
      </div>
      <div className="map-scroll">
        <div className="map-canvas" style={{ width: `${zoom * 100}%` }}>
          <img src={mapImageSrc(mapa.svg)} alt={`Plánek: ${title}`} draggable={false} />
          {body.map(pin)}
        </div>
      </div>
      {mapa.popis && <figcaption className="muted small">{mapa.popis}</figcaption>}
      {body.length > 0 && (
        <ol className="map-legend">
          {body.map((b) => {
            const t = resolveTarget(b.cil, world);
            return (
              <li key={b.n + b.nazev}>
                <b>{b.n}</b> {t ? <a href={t.href} onClick={() => setFull(false)}>{b.nazev}</a> : <span>{b.nazev}</span>}
              </li>
            );
          })}
        </ol>
      )}
    </figure>
  );
}

/* ------------------------------------------------------------------ */
/* Setkání v detailu místa                                             */
/* ------------------------------------------------------------------ */

export function EncounterList({ list }: { list: Encounter[] }) {
  const { world } = useStore();
  const items = Array.isArray(list) ? list.filter((s) => s && typeof s.bytost === 'string') : [];
  if (!items.length) return null;
  return (
    <section className="encounters">
      <h2>Koho tu potkají</h2>
      <ul>
        {items.map((s, i) => {
          const t = resolveTarget(s.bytost, world);
          return (
            <li key={i}>
              <b className="enc-count">{s.pocet}×</b>{' '}
              {t ? <a href={t.href}>{t.name}</a> : <span className="warn">{s.bytost} (v bestiáři chybí)</span>}
              {s.pozn && <span className="muted"> – {s.pozn}</span>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
