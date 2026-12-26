import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Hero } from '../components/Hero';
import { ConfirmButton } from '../components/ConfirmButton';
import { WorldLink, WorldMarkdown } from '../components/Links';
import { MentionSnippet } from '../components/Snippet';
import { href, navigate } from '../lib/router';
import { escapeRegExp, normalize, plural } from '../lib/text';
import { editedEntry, findWorldEntry, newEntryId, WORLD_TYPE_LABEL, WORLD_TYPES, type WorldEntry, type WorldType } from '../lib/world';
import { findRule } from '../lib/rules';
import { pickScene } from '../scenes/themes';
import { useStore } from '../store';
import { addItem, getPlay } from '../lib/character/play';
import { CreatureForm } from '../components/CreatureForm';
import { EmblemSvg, StatBlock } from '../components/StatBlock';
import { AccountBanner, CampaignBar, PartyPanel, PlayersPanel } from '../components/Campaign';
import { CampaignCreatures, CampaignMaps, CampaignPanels, CampaignGuide, CampaignStory, EncounterList, MapView } from '../components/CampaignDm';
import { creatureToMonster, newCreature, type CreatureDraft } from '../lib/creature';

export function sceneForEntry(e: Pick<WorldEntry, 'name' | 'aliases' | 'type' | 'text'>) {
  // u míst rozhoduje i text (řeka, les, město, hrad…), u ostatních typů jen název a typ
  return pickScene({ title: [e.name, ...e.aliases].join(' '), text: e.type === 'misto' ? e.text.slice(0, 400) : undefined, worldType: e.type }, 'valley');
}

/* ------------------------------------------------------------------ */
/* Seznam                                                              */
/* ------------------------------------------------------------------ */

export function WorldList({ typeFilter }: { typeFilter: string | null }) {
  const { world, loadSampleWorld, mode, me, campaign } = useStore();
  const dm = mode === 'cloud' && !!me?.isOwner;
  const player = mode === 'cloud' && !me?.isOwner;
  const [sort, setSort] = useState<'name' | 'recent'>('name');
  const [filterText, setFilterText] = useState('');
  const [msg, setMsg] = useState('');
  const type = WORLD_TYPES.some((t) => t.id === typeFilter) ? (typeFilter as WorldType) : null;

  useEffect(() => {
    document.title = 'Svět – Kodex';
  }, []);

  const counts = useMemo(() => {
    const m: Record<string, number> = {};
    for (const e of world) m[e.type] = (m[e.type] ?? 0) + 1;
    return m;
  }, [world]);

  const list = world
    .filter((e) => !type || e.type === type)
    .filter((e) => !filterText.trim() || [e.name, ...e.aliases].some((n) => normalize(n).includes(normalize(filterText.trim()))))
    .sort((a, b) => (sort === 'name' ? a.name.localeCompare(b.name, 'cs') : b.updatedAt - a.updatedAt));

  const scene = type ? pickScene({ worldType: type }, 'valley') : pickScene({ page: 'svet' });

  return (
    <>
      <Hero scene={scene} kicker={player ? 'Moje poznámky' : dm && campaign ? `Svět kampaně · ${campaign.name}` : 'Svět kampaně'} title={type ? WORLD_TYPES.find((t) => t.id === type)!.plural : player ? 'Poznámky' : 'Svět'} subtitle={player ? 'Tvoje soukromé poznámky: místa, postavy, frakce a zápisy ze sezení. Nevidí je nikdo jiný, ani DM.' : 'Místa, postavy, frakce, předměty, události a zápisy ze sezení. Jména se v textech prolinkují sama.'} />
      {dm && (
        <div className="content dm-top">
          <AccountBanner />
          <CampaignBar />
          <PartyPanel />
          <PlayersPanel />
          {campaign && <CampaignGuide />}
          {campaign && <CampaignStory />}
          {campaign && <CampaignPanels />}
          {campaign && <CampaignMaps />}
          {campaign && <CampaignCreatures />}
          {!campaign && <div className="panel empty"><p>Založ první kampaň. Každá má vlastní svět a vlastní družinu hráčů.</p></div>}
        </div>
      )}
      {(!dm || campaign) && <main className="content world-layout">
        <aside className="panel filter-panel" aria-label="Filtr podle typu">
          <h2 className="panel-title">Typ</h2>
          <ul className="filter-list">
            <li>
              <a href={href.world()} className={!type ? 'active' : ''}>Vše <span className="count">{world.length}</span></a>
            </li>
            {WORLD_TYPES.map((t) => (
              <li key={t.id}>
                <a href={href.world(t.id)} className={type === t.id ? 'active' : ''}>
                  <span aria-hidden="true" className="ticon">{t.icon}</span> {t.plural} <span className="count">{counts[t.id] ?? 0}</span>
                </a>
              </li>
            ))}
          </ul>
          <a className="btn btn-violet btn-block" href={href.newEntry()}>+ Nový záznam</a>
          <button
            className="btn btn-block"
            onClick={() => {
              const n = loadSampleWorld();
              setMsg(`Ukázkový svět načten (${plural(n, 'záznam', 'záznamy', 'záznamů')}).`);
            }}
          >
            Načíst ukázkový svět
          </button>
          {msg && <p className="note" role="status">{msg}</p>}
        </aside>
        <section className="panel">
          <div className="list-toolbar">
            <input className="input" placeholder="Filtrovat podle jména…" value={filterText} onChange={(e) => setFilterText(e.target.value)} aria-label="Filtrovat podle jména" />
            <label className="muted small">
              Řadit:{' '}
              <select className="input input-inline" value={sort} onChange={(e) => setSort(e.target.value as 'name' | 'recent')}>
                <option value="name">podle názvu</option>
                <option value="recent">naposledy upravené</option>
              </select>
            </label>
          </div>
          {list.length === 0 ? (
            <div className="empty">
              <p>{world.length ? 'Žádný záznam neodpovídá filtru.' : 'Svět je zatím prázdný.'}</p>
              {!world.length && <p className="muted">Začněte novým záznamem, nebo si načtěte ukázkový svět s městečkem Vranov, řekou Stříbrnicí a Bratrstvem Šedé lucerny.</p>}
            </div>
          ) : (
            <ul className="entry-cards">
              {list.map((e) => (
                <li key={e.id}>
                  <a className="entry-card" href={href.entry(e.id)}>
                    <span className="entry-type">{WORLD_TYPE_LABEL[e.type]}</span>
                    <strong className="entry-name">{e.name}</strong>
                    {e.aliases.length > 0 && <span className="muted small">též {e.aliases.join(', ')}</span>}
                    <span className="entry-excerpt">{e.text.replace(/\[\[([^\]|]+\|)?([^\]]+)\]\]/g, '$2').replace(/[*#|]/g, '').slice(0, 140)}{e.text.length > 140 ? '…' : ''}</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Detail                                                              */
/* ------------------------------------------------------------------ */

function GiveItem({ entry }: { entry: WorldEntry }) {
  const { characters, saveCharacter } = useStore();
  const [done, setDone] = useState('');
  const holders = characters.filter((c) => c.play?.items.some((i) => i.worldId === entry.id));
  return (
    <section className="panel">
      <h2 className="panel-title">Dát postavě</h2>
      {characters.length ? (
        <div className="chips">
          {characters.map((c) => (
            <button
              key={c.id}
              type="button"
              className="chip chip-btn"
              onClick={() => {
                saveCharacter({ ...c, play: addItem(getPlay(c), entry.name, 1, { worldId: entry.id }) });
                setDone(`Zapsáno do inventáře: ${c.name || "bez jména"}.`);
              }}
            >
              {c.name || 'Bezejmenný hrdina'}
            </button>
          ))}
        </div>
      ) : (
        <p className="muted small">Zatím tu není žádná postava.</p>
      )}
      {done && <p className="small" role="status">{done}</p>}
      {holders.length > 0 && <p className="muted small">Má ho: {holders.map((c) => <a key={c.id} href={href.play(c.id)}>{c.name || 'bez jména'}</a>).reduce<ReactNode[]>((acc, x, i) => (i ? [...acc, ', ', x] : [x]), [])}</p>}
      <p className="muted small">Hráči si předmět mohou zapsat i sami v herním deníku (Inventář → Předměty ze světa).</p>
    </section>
  );
}

export function WorldEntryView({ id }: { id: string }) {
  const { world, worldIndex, deleteEntry } = useStore();
  const entry = world.find((e) => e.id === id);
  useEffect(() => {
    document.title = `${entry?.name ?? 'Záznam'} – Kodex`;
  }, [entry]);
  if (!entry) {
    return (
      <>
        <Hero scene="swamp" title="Záznam nenalezen" />
        <main className="content">
          <div className="panel">
            <p>Záznam neexistuje (možná byl smazán). <a href={href.world()}>Zpět na svět</a></p>
          </div>
        </main>
      </>
    );
  }
  const mentions = worldIndex.worldMentions.get(entry.id) ?? [];
  const outgoing = (worldIndex.analyzed.get(entry.id)?.refs ?? []).filter((r, i, arr) => arr.findIndex((x) => x.kind === r.kind && x.id === r.id) === i);
  return (
    <>
      <Hero
        scene={sceneForEntry(entry)}
        kicker={entry.bytost && !entry.jenKampan ? <><a href={href.bestiary()}>Bestiář</a> · vlastní bytost</> : <><a href={href.world()}>Svět</a> · <a href={href.world(entry.type)}>{WORLD_TYPE_LABEL[entry.type]}</a></>}
        title={entry.name}
        subtitle={entry.aliases.length ? `Též: ${entry.aliases.join(', ')}` : undefined}
      />
      <main className="content entry-layout">
        <article className={`panel article article-world${entry.bytost ? ' article-monster' : ''}`}>
          {entry.bytost && (() => {
            const m = creatureToMonster(entry.bytost);
            return (
              <div className="sb-wrap">
                <StatBlock m={m} name={entry.name} />
                <figure className="sb-portrait sb-emblem" aria-label={`Znak typu: ${m.sk}`}>
                  <EmblemSvg group={m.sk} />
                  <strong>{m.sk}</strong>
                  <figcaption>{entry.jenKampan ? 'Bytost z kampaně' : 'Vlastní bytost'}</figcaption>
                </figure>
              </div>
            );
          })()}
          {entry.mapa && typeof entry.mapa.svg === 'string' && <MapView mapa={entry.mapa} title={entry.name} />}
          {entry.text.trim() ? <WorldMarkdown src={entry.text} selfId={entry.id} /> : <p className="muted">Záznam zatím nemá žádný text.</p>}
          {entry.setkani && <EncounterList list={entry.setkani} />}
          <div className="row-btns">
            <a className="btn btn-violet" href={href.editEntry(entry.id)}>Upravit</a>
            <ConfirmButton
              confirmLabel={`Ano, smazat „${entry.name}“`}
              onConfirm={() => {
                deleteEntry(entry.id);
                navigate(href.world());
              }}
            >
              Smazat
            </ConfirmButton>
          </div>
        </article>
        <aside className="entry-side">
          {entry.type === 'predmet' && <GiveItem entry={entry} />}
          <section className="panel">
            <h2 className="panel-title panel-title-world">Zmíněno v</h2>
            {mentions.length ? (
              <ul className="mentions">
                {mentions.map((m) => (
                  <li key={m.from.id}>
                    <WorldLink entry={m.from} /> <span className="muted small">· {WORLD_TYPE_LABEL[m.from.type]}</span>
                    {m.snippets.map((s, i) => <MentionSnippet key={i} s={s} />)}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">Zatím ho žádný jiný záznam nezmiňuje.</p>
            )}
          </section>
          {outgoing.length > 0 && (
            <section className="panel">
              <h2 className="panel-title">Odkazy z tohoto záznamu</h2>
              <ul className="chips">
                {outgoing.map((r) => {
                  if (r.kind === 'world') {
                    const e = world.find((x) => x.id === r.id);
                    return e ? <li key={'w' + r.id}><WorldLink entry={e} /></li> : null;
                  }
                  const rule = findRule(r.id);
                  return rule ? <li key={'r' + r.id}><a className="link-rule" href={href.rule(rule.id)}>{rule.t}</a></li> : null;
                })}
              </ul>
            </section>
          )}
        </aside>
      </main>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Formulář                                                            */
/* ------------------------------------------------------------------ */

export function WorldEditor({ id, presetName, presetType }: { id?: string; presetName?: string; presetType?: string }) {
  const { world, saveEntry, ready } = useStore();
  const existing = id ? world.find((e) => e.id === id) : undefined;
  const [name, setName] = useState(existing?.name ?? presetName ?? '');
  const [type, setType] = useState<WorldType>(existing?.type ?? (WORLD_TYPES.some((t) => t.id === presetType) ? (presetType as WorldType) : 'misto'));
  const [creature, setCreature] = useState<CreatureDraft>(() => existing?.bytost ?? newCreature());
  const [aliases, setAliases] = useState(existing?.aliases.join(', ') ?? '');
  const [text, setText] = useState(existing?.text ?? '');
  const [preview, setPreview] = useState(false);
  const loadedFor = useRef<string | undefined>(existing?.id);

  // když se data načtou až po otevření formuláře
  useEffect(() => {
    if (existing && loadedFor.current !== existing.id) {
      loadedFor.current = existing.id;
      setName(existing.name);
      setType(existing.type);
      setAliases(existing.aliases.join(', '));
      setText(existing.text);
      setCreature(existing.bytost ?? newCreature());
    }
  }, [existing]);
  useEffect(() => {
    document.title = `${existing ? 'Upravit' : type === 'bytost' ? 'Nová bytost' : 'Nový záznam'}${existing ? ' záznam' : ''} – Kodex`;
  }, [existing, type]);

  if (id && !existing && ready) {
    return (
      <main className="content">
        <div className="panel">Záznam neexistuje. <a href={href.world()}>Zpět</a></div>
      </main>
    );
  }

  const dup = name.trim() ? findWorldEntry(name.trim(), world) : undefined;
  const dupWarn = dup && dup.id !== existing?.id;
  const aliasList = aliases.split(',').map((s) => s.trim()).filter(Boolean);

  const save = () => {
    const n = name.trim();
    if (!n) return;
    const entry = editedEntry(existing, { id: existing?.id ?? newEntryId(n, world), name: n, type, aliases: aliasList, text, ...(type === 'bytost' ? { bytost: creature } : {}) }, Date.now());
    // přejmenování: přepiš explicitní odkazy [[Staré jméno]] v ostatních záznamech
    if (existing && existing.name !== n) {
      const re = new RegExp(`\\[\\[\\s*${escapeRegExp(existing.name)}\\s*(\\|[^\\]]*)?\\]\\]`, 'gi');
      for (const other of world) {
        if (other.id === existing.id || !re.test(other.text)) continue;
        re.lastIndex = 0;
        saveEntry({ ...other, text: other.text.replace(re, (_m, lbl: string | undefined) => `[[${n}${lbl ?? ''}]]`) });
      }
    }
    saveEntry(entry);
    navigate(href.entry(entry.id));
  };

  const draft: WorldEntry = { id: existing?.id ?? '__draft__', name, type, aliases: aliasList, text, createdAt: 0, updatedAt: 0 };

  return (
    <>
      <Hero
        scene={sceneForEntry(draft)}
        kicker={type === 'bytost' ? <><a href={href.bestiary()}>Bestiář</a> · vlastní bytost</> : <a href={href.world()}>Svět</a>}
        title={existing ? `Upravit: ${existing.name}` : type === 'bytost' ? (name.trim() ? `Nová bytost: ${name}` : 'Nová bytost') : name.trim() ? `Nový záznam: ${name}` : 'Nový záznam'}
      />
      <main className="content">
        <form
          className="panel form"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <div className="form-grid">
            <label className="field">
              <span>Název *</span>
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} required autoFocus={!existing} placeholder={type === 'bytost' ? 'např. Bažinný škrkal' : 'např. Vranov'} />
              {dupWarn && <small className="warn">Záznam s tímto jménem už existuje: <a href={href.entry(dup!.id)}>{dup!.name}</a></small>}
            </label>
            <label className="field">
              <span>Typ</span>
              <select className="input" value={type} onChange={(e) => setType(e.target.value as WorldType)}>
                {WORLD_TYPES.map((t) => (
                  <option key={t.id} value={t.id}>{t.label}</option>
                ))}
              </select>
            </label>
            <label className="field field-wide">
              <span>Další jména a přezdívky <small className="muted">(oddělte čárkou)</small></span>
              <input className="input" value={aliases} onChange={(e) => setAliases(e.target.value)} placeholder="např. Vraní město, Hnízdo" />
            </label>
          </div>
          {type === 'bytost' && (
            <CreatureForm
              value={creature}
              onChange={setCreature}
              name={name}
              onInsert={(line) => {
                setPreview(false);
                setText((t) => {
                  const base = t.trimEnd();
                  return base.includes('### Akce') ? `${base}\n\n${line}\n` : `${base ? base + '\n\n' : ''}### Akce\n\n${line}\n`;
                });
              }}
            />
          )}
          <div className="field">
            <div className="field-head">
              <span>{type === 'bytost' ? 'Zvláštní schopnosti, akce a popis' : 'Text'}</span>
              <div className="seg" role="tablist">
                <button type="button" role="tab" aria-selected={!preview} className={!preview ? 'on' : ''} onClick={() => setPreview(false)}>Psát</button>
                <button type="button" role="tab" aria-selected={preview} className={preview ? 'on' : ''} onClick={() => setPreview(true)}>Náhled</button>
              </div>
            </div>
            {preview ? (
              <div className="preview-box">{text.trim() ? <WorldMarkdown src={text} selfId={existing?.id ?? '__draft__'} /> : <p className="muted">Nic k zobrazení.</p>}</div>
            ) : (
              <textarea className="input textarea" rows={14} value={text} onChange={(e) => setText(e.target.value)} placeholder={type === 'bytost' ? '**Ostré smysly.** Bytost má výhodu na ověření Moudrosti (Vnímání) založená na čichu.\n\n### Akce\n\nÚtoky vložíte pomocníkem výše.' : 'Popis, historie, poznámky…\n\nOdkazy: [[Název záznamu]], [[Ohnivá koule]] nebo [[Název|vlastní text]].'} />
            )}
            <details className="help">
              <summary>Jak psát odkazy a formátování</summary>
              <ul>
                <li><code>[[Vranov]]</code> – odkaz na záznam světa (neexistující se zobrazí čárkovaně a kliknutím ho založíte).</li>
                <li><code>[[Ohnivá koule]]</code> nebo <code>[[Fireball]]</code> – odkaz na heslo pravidel (český i anglický název).</li>
                <li><code>[[Vranov|ve Vranově]]</code> – odkaz s vlastním textem.</li>
                <li>Jména a přezdívky ostatních záznamů se prolinkují samy i v jiném pádě (Vranov, Vranově, Vranovem).</li>
                <li><code>**tučně**</code>, <code>*kurzíva*</code>, řádek začínající <code>## </code> je podnadpis, <code>- </code> odrážka, <code>1. </code> číslovaný seznam.</li>
              </ul>
            </details>
          </div>
          <div className="row-btns">
            <button className="btn btn-violet" type="submit" disabled={!name.trim()}>Uložit</button>
            <a className="btn" href={existing ? href.entry(existing.id) : type === 'bytost' ? href.bestiary() : href.world()}>Zrušit</a>
          </div>
        </form>
      </main>
    </>
  );
}
