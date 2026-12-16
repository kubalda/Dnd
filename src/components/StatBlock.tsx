import { useState, type ReactElement } from 'react';
import { RuleLink } from './Links';
import { ABILITY_SHORT, abilityMod, aideddImage, aideddUrl, type MonsterInfo } from '../lib/bestiary';

/** Text hodnoty s případnými odkazy [[id|text]]. */
function Val({ s }: { s: string }) {
  const parts = s.split(/\[\[([^|\]]+)\|([^\]]+)\]\]/);
  if (parts.length === 1) return <>{s}</>;
  return <>{parts.map((p, i) => (i % 3 === 1 ? <RuleLink key={i} id={p}>{parts[i + 1]}</RuleLink> : i % 3 === 2 ? null : p))}</>;
}

/** Moderní statblok bytosti; texty schopností se vykreslí pod ním z markdownu hesla. */
export function StatBlock({ m, name }: { m: MonsterInfo; name: string }) {
  return (
    <section className="statblock" aria-label={`Statistiky: ${name}`}>
      <div className="sb-top">
        <p className="sb-type">{m.typ}</p>
        <div className="sb-cr" title={m.pb ? `Zdatnostní bonus +${m.pb}` : 'Vyvolaný tvor: zdatnostní bonus vyvolávajícího'}>
          <span className="sb-cr-label">Nebezpečnost</span>
          <strong>{m.cr}</strong>
          {m.pb > 0 && <span className="sb-cr-xp">{m.xp.toLocaleString('cs-CZ')} ZK</span>}
        </div>
      </div>
      <div className="sb-vitals">
        <div className="sb-vital">
          <span className="sb-vital-label">Obranné číslo</span>
          <strong><Val s={m.oc} /></strong>
        </div>
        <div className="sb-vital">
          <span className="sb-vital-label">Životy</span>
          <strong>{m.zv}</strong>
        </div>
        <div className="sb-vital">
          <span className="sb-vital-label">Rychlost</span>
          <strong>{m.rych}</strong>
        </div>
      </div>
      <div className="sb-abilities">
        {m.vl.map((v, i) => (
          <div key={i} className="sb-ab">
            <span className="sb-ab-name">{ABILITY_SHORT[i]}</span>
            <strong className="sb-ab-mod">{abilityMod(v)}</strong>
            <span className="sb-ab-score">{v}</span>
          </div>
        ))}
      </div>
      <dl className="sb-rows">
        {m.r.map(([k, v]) => (
          <div key={k} className="sb-row">
            <dt>{k}</dt>
            <dd><Val s={v} /></dd>
          </div>
        ))}
        <div className="sb-row">
          <dt>Zdatnostní bonus</dt>
          <dd>{m.pb ? `+${m.pb}` : 'stejný jako u vyvolávajícího (ZB)'}</dd>
        </div>
      </dl>
      {m.vo && (
        <a className="sb-orig" href={aideddUrl(m.vo)} target="_blank" rel="noopener noreferrer">
          Původní statblok a ilustrace na aidedd.org <span aria-hidden="true">↗</span>
        </a>
      )}
    </section>
  );
}

/** Jednoduché znaky typů bytostí (vlastní kresba) pro bytosti bez ilustrace. */
const EMBLEM: Record<string, ReactElement> = {
  Zvířata: <><ellipse cx="32" cy="42" rx="11" ry="9" /><ellipse cx="17" cy="27" rx="5" ry="6.5" /><ellipse cx="27" cy="18" rx="5" ry="6.5" /><ellipse cx="38" cy="18" rx="5" ry="6.5" /><ellipse cx="47" cy="27" rx="5" ry="6.5" /></>,
  Humanoidi: <><circle cx="32" cy="20" r="9" /><path d="M14 54c0-11 8-18 18-18s18 7 18 18z" /></>,
  Draci: <path d="M8 46c10-2 16-8 20-18 2 6 6 9 12 9-3-6-2-13 4-19 1 9 6 15 12 17-6 1-9 5-10 10-4-3-9-3-13 0-6 5-15 6-25 1z" />,
  Zrůdy: <><path d="M18 10c4 14 3 30-4 44l4 1c7-15 8-31 4-45z" /><path d="M30 8c3 15 2 31-3 47l4 1c5-17 6-33 3-48z" /><path d="M42 10c3 14 3 30-2 44l4 1c5-15 5-31 2-45z" /></>,
  Nemrtví: <><path d="M32 8c-12 0-20 8-20 19 0 7 3 11 7 14v7h26v-7c4-3 7-7 7-14 0-11-8-19-20-19z" /><circle cx="24" cy="28" r="5" fill="var(--paper)" /><circle cx="40" cy="28" r="5" fill="var(--paper)" /><path d="M29 38l3-5 3 5z" fill="var(--paper)" /><path d="M24 48v8M32 48v8M40 48v8" stroke="var(--paper)" strokeWidth="2" /></>,
  Běsi: <><path d="M14 8c0 12 4 20 12 22-6-6-7-13-12-22zM50 8c0 12-4 20-12 22 6-6 7-13 12-22z" /><path d="M32 22c-10 0-16 7-16 16 0 10 8 18 16 18s16-8 16-18c0-9-6-16-16-16z" /><path d="M24 36l6 3M40 36l-6 3" stroke="var(--paper)" strokeWidth="2.5" /></>,
  Elementálové: <path d="M32 6c3 10 14 16 14 30 0 11-7 20-14 20s-14-9-14-20c0-8 4-12 7-16 0 6 2 9 5 10-1-9 0-17 2-24z" />,
  Obři: <path d="M4 56l16-30 8 10 10-24 22 44z" />,
  Výtvory: <><path d="M28 6h8l1 7 6 3 6-4 5 5-4 6 3 6 7 1v8l-7 1-3 6 4 6-5 5-6-4-6 3-1 7h-8l-1-7-6-3-6 4-5-5 4-6-3-6-7-1v-8l7-1 3-6-4-6 5-5 6 4 6-3z" /><circle cx="32" cy="32" r="8" fill="var(--paper)" /></>,
  Rostliny: <><path d="M12 52C12 26 28 10 54 10c0 26-16 42-42 42z" /><path d="M14 50L44 20" stroke="var(--paper)" strokeWidth="2.5" /></>,
  Víly: <><path d="M32 30C22 12 6 12 8 26c1 9 12 10 24 4zM32 30c10-18 26-18 24-4-1 9-12 10-24 4z" /><path d="M32 32c-8 4-16 14-10 20 5 4 9-6 10-20zM32 32c8 4 16 14 10 20-5 4-9-6-10-20z" /></>,
  Nebešťané: <><ellipse cx="32" cy="12" rx="12" ry="4" fill="none" stroke="currentColor" strokeWidth="3" /><path d="M32 20c-6 8-6 22 0 36 6-14 6-28 0-36z" /><path d="M28 30C18 22 8 24 4 34c8-2 14 0 22 6zM36 30c10-8 20-6 24 4-8-2-14 0-22 6z" /></>,
  Aberace: <><path d="M4 30c8-12 18-18 28-18s20 6 28 18c-8 12-18 18-28 18S12 42 4 30z" /><circle cx="32" cy="30" r="10" fill="var(--paper)" /><circle cx="32" cy="30" r="5" /><path d="M20 46c-2 6 0 10 4 12M32 48v12M44 46c2 6 0 10-4 12" fill="none" stroke="currentColor" strokeWidth="3" /></>,
  Slizy: <path d="M32 6c8 14 20 24 20 36 0 9-9 16-20 16S12 51 12 42c0-12 12-22 20-36z" />,
};

/** Samotný znak typu bytosti (SVG), např. pro náhledy v bestiáři. */
export function EmblemSvg({ group }: { group: string }) {
  return <svg viewBox="0 0 64 64" aria-hidden="true">{EMBLEM[group] ?? EMBLEM.Zrůdy}</svg>;
}

function TypeEmblem({ m, blocked }: { m: MonsterInfo; blocked?: boolean }) {
  return (
    <figure className="sb-portrait sb-emblem" aria-label={`Znak typu: ${m.sk}`}>
      <svg viewBox="0 0 64 64" aria-hidden="true">{EMBLEM[m.sk] ?? EMBLEM.Zrůdy}</svg>
      <strong>{m.sk}</strong>
      <figcaption>
        {blocked && m.vo && m.obr ? (
          <a href={aideddUrl(m.vo)} target="_blank" rel="noopener noreferrer">
            Ilustraci tu nejde načíst, zobrazit na aidedd.org ↗
          </a>
        ) : (
          'aidedd.org pro tuto bytost ilustraci nemá'
        )}
      </figcaption>
    </figure>
  );
}

/** Ilustrace bytosti: obrázek se načítá přímo z aidedd.org (nekopíruje se), proklik vede na původní stránku.
 *  Bez ilustrace (nebo když se nenačte) se ukáže znak typu bytosti. */
export function MonsterPortrait({ m, name }: { m: MonsterInfo; name: string }) {
  const [failed, setFailed] = useState(false);
  if (!m.vo || !m.obr || failed) return <TypeEmblem m={m} blocked={failed} />;
  return (
    <figure className="sb-portrait">
      <a href={aideddUrl(m.vo)} target="_blank" rel="noopener noreferrer" title="Otevřít původní statblok na aidedd.org">
        <img src={aideddImage(m.obr)} alt={`Ilustrace: ${name}`} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} />
      </a>
      <figcaption>Ilustrace © Wizards of the Coast, zdroj aidedd.org</figcaption>
    </figure>
  );
}
