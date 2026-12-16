import { RuleLink } from './Links';
import { ABILITY_SHORT, abilityMod, aideddUrl, type MonsterInfo } from '../lib/bestiary';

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
        <div className="sb-cr" title={`Zdatnostní bonus +${m.pb}`}>
          <span className="sb-cr-label">Nebezpečnost</span>
          <strong>{m.cr}</strong>
          <span className="sb-cr-xp">{m.xp.toLocaleString('cs-CZ')} ZK</span>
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
          <dd>+{m.pb}</dd>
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
