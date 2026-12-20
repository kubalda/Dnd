import { useEffect, useMemo, useState } from 'react';
import { canLevelUp, fmtXp, XP_TABLE } from '../lib/character/xp';
import { Hero } from '../components/Hero';
import { RuleLink, RuleMarkdown } from '../components/Links';
import {
  abilityMod, activeFightingStyle, allSkillProficiencies, asiPoints, asiSpent, derive, expertiseCount, fightingStyleOptions,
  finalAbilities, spellLimits, type Character,
} from '../lib/character/calc';
import { ABILITIES, ABILITY_INFO, CLASS_BY_ID, FIGHTING_STYLES, SKILL_BY_ID } from '../lib/character/data';
import { featureDetails, subclassOptions, SUBCLASS_LEVEL } from '../lib/character/progression';
import { getRule, SOURCES } from '../lib/rules';
import { href, navigate } from '../lib/router';
import { fmtMod } from '../lib/text';
import { pickScene } from '../scenes/themes';
import { useStore } from '../store';
import { checklist, Choice, SpellPicker, toggleIn, type Upd } from './Builder';

/** Kolik kouzel (ne triků) smí postava při postupu vyměnit: známá kouzla 1, připravovaná libovolně. */
function swapLimit(c: Character): number {
  const lim = spellLimits(c);
  return lim?.prepared ? Infinity : 1;
}

export function LevelUpPage({ id }: { id: string }) {
  const { characters, saveCharacter, ready, xpOf } = useStore();
  const orig = characters.find((x) => x.id === id);
  const [draft, setDraft] = useState<Character | undefined>();
  const [hpMode, setHpMode] = useState<'avg' | 'roll'>('avg');
  const [hpRoll, setHpRoll] = useState(0);

  useEffect(() => {
    if (orig && !draft) setDraft({ ...orig, level: Math.min(20, orig.level + 1) });
  }, [orig, draft]);
  useEffect(() => {
    document.title = 'Postup na úroveň – Kodex';
  }, []);

  const scene = useMemo(() => pickScene({ classId: orig?.classId ?? 'bojovnik' }, 'battle'), [orig?.classId]);

  if (!orig) {
    return ready ? <main className="content"><div className="panel">Postava neexistuje. <a href={href.characters()}>Zpět na postavy</a></div></main> : null;
  }
  if (orig.level >= 20) {
    return (
      <main className="content">
        <div className="panel">{orig.name || 'Postava'} už má 20. úroveň – víc pravidla nedovolují. <a href={href.play(orig.id)}>Zpět na deník</a></div>
      </main>
    );
  }
  const xpHave = xpOf(orig);
  if (!canLevelUp(orig.level, xpHave)) {
    return (
      <main className="content">
        <div className="panel">
          <h2 className="panel-title">Na postup zatím nemáš zkušenosti</h2>
          <p>Na {orig.level + 1}. úroveň je podle pravidel potřeba <strong>{fmtXp(XP_TABLE[orig.level])} ZK</strong>, {orig.name || 'postava'} má {fmtXp(xpHave)} ZK. Zkušenosti přiděluje DM.</p>
          <a className="btn" href={href.play(orig.id)}>Zpět na deník</a>
        </div>
      </main>
    );
  }
  if (!draft) return null;

  const c = draft;
  const L = c.level;
  const cls = CLASS_BY_ID[c.classId];
  const upd: Upd = (patch) => setDraft((p) => ({ ...p!, ...patch }));
  const before = derive(orig);

  // životy
  const conMod = abilityMod(finalAbilities(c).odl);
  const avg = cls.hitDie / 2 + 1;
  const hpRolls = { ...(orig.hpRolls ?? {}), ...(hpMode === 'roll' && hpRoll ? { [L]: hpRoll } : {}) };
  const next = { ...c, hpRolls };
  const after = derive(next);

  // co se na této úrovni mění
  const feats = featureDetails(c.classId, c.subclass, L).filter((f) => f.level === L);
  const subs = subclassOptions(c.classId);
  const needSub = subs.length > 0 && L >= SUBCLASS_LEVEL[c.classId] && !orig.subclass;
  const newAsi = asiPoints(next) - asiPoints(orig);
  const styleOpts = fightingStyleOptions(next);
  const needStyle = styleOpts.length > 0 && !activeFightingStyle(orig);
  const expN = expertiseCount(next);
  const needExp = expN > orig.expertise.length;
  const limBefore = spellLimits(orig);
  const limAfter = spellLimits(next);
  const spellChange = !!limAfter && (limAfter.cantrips > (limBefore?.cantrips ?? 0) || limAfter.spells !== (limBefore?.spells ?? 0) || limAfter.maxLevel > (limBefore?.maxLevel ?? 0) || !limAfter.prepared);

  // kontrola
  const issues: string[] = [];
  if (hpMode === 'roll' && !hpRoll) issues.push(`Hoď si na životy (k${cls.hitDie}), nebo zvol průměr.`);
  if (needSub && !c.subclass) issues.push('Vyber podtřídu.');
  if (newAsi > 0 && asiSpent(next) < asiPoints(next)) issues.push(`Rozděl body zvýšení vlastností: ${asiSpent(next) - asiSpent(orig)}/${newAsi}.`);
  const removed = orig.spells.filter((s) => !c.spells.some((x) => x.name === s.name));
  if (removed.some((s) => s.level === 0)) issues.push('Triky se při postupu měnit nesmí – vrať odebraný trik.');
  const removedSpells = removed.filter((s) => s.level > 0).length;
  if (removedSpells > swapLimit(c)) issues.push('Při postupu smíš vyměnit jen jedno známé kouzlo.');
  for (const x of checklist(next)) {
    if (/\(krok [345]\)\.$/.test(x)) issues.push(x.replace(/ \(krok \d\)\./, '.'));
  }
  if (limAfter) {
    const nCan = c.spells.filter((s) => s.level === 0).length;
    const nSp = c.spells.filter((s) => s.level > 0).length;
    if (nCan < limAfter.cantrips) issues.push(`Vyber triky: ${nCan}/${limAfter.cantrips}.`);
    if (!limAfter.prepared && nSp < limAfter.spells) issues.push(`Vyber kouzla: ${nSp}/${limAfter.spells}.`);
  }
  const uniq = [...new Set(issues)];

  const confirm = () => {
    if (uniq.length) return;
    // aktuální životy se zvednou o stejný přírůstek jako maximum
    const gain = derive(next).hp - derive(orig).hp;
    const play = next.play && next.play.hp != null ? { ...next.play, hp: next.play.hp + gain } : next.play;
    saveCharacter({ ...next, play, updatedAt: Date.now() });
    navigate(href.play(c.id));
  };

  const rollHp = () => setHpRoll(1 + Math.floor(Math.random() * cls.hitDie));
  const slotText = (slots: number[]) => slots.map((n, i) => (n ? `${i + 1}.×${n}` : null)).filter(Boolean).join(' ') || '—';

  return (
    <>
      <Hero scene={scene} kicker={<><a href={href.play(c.id)}>{orig.name || 'Postava'}</a> · postup na úroveň</>} title={`${cls.name}: ${orig.level}. → ${L}. úroveň`} subtitle="Projdi, co postava na nové úrovni získává, a rozhodni volby, které pravidla nabízejí." />
      <main className="content">
        <div className="levelup">
          <section className="panel">
            <h2 className="step-title">Co získáváš</h2>
            <dl className="lu-dl">
              <dt>Životy</dt><dd>{before.hp} → <strong>{after.hp}</strong></dd>
              {after.prof !== before.prof && (<><dt>Zdatnostní bonus</dt><dd>{fmtMod(before.prof)} → <strong>{fmtMod(after.prof)}</strong></dd></>)}
              <dt>Kostky životů</dt><dd>{after.hitDice}</dd>
              {after.spell && slotText(after.spell.slots) !== slotText(before.spell?.slots ?? []) && (<><dt>Pozice kouzel</dt><dd>{slotText(before.spell?.slots ?? [])} → <strong>{slotText(after.spell.slots)}</strong></dd></>)}
              {limAfter && limAfter.cantrips > (limBefore?.cantrips ?? 0) && (<><dt>Triky</dt><dd>{limBefore?.cantrips ?? 0} → <strong>{limAfter.cantrips}</strong></dd></>)}
              {limAfter && limAfter.spells !== (limBefore?.spells ?? 0) && (<><dt>{limAfter.prepared ? 'Připravená kouzla' : 'Známá kouzla'}</dt><dd>{limBefore?.spells ?? 0} → <strong>{limAfter.spells}</strong></dd></>)}
              {c.classId === 'tulak' && L % 2 === 1 && (<><dt>Zákeřný útok</dt><dd><strong>{Math.ceil(L / 2)}k6</strong></dd></>)}
            </dl>
            {feats.length > 0 ? (
              <>
                <h4>Schopnosti {L}. úrovně</h4>
                <ul className="traits">{feats.map((f) => <li key={f.name}><RuleMarkdown src={`**${f.name}**${f.sub ? ' *(podtřída)*' : ''}${f.text ? ': ' + f.text : ''}`} /></li>)}</ul>
                <p className="muted small">
                  Podrobnosti: <RuleLink id={`${c.classId}-postup`}>postup povolání</RuleLink>
                  {c.subclass && getRule(c.subclass) && <> · <RuleLink id={c.subclass} /></>}
                  . Schopnosti, které nabízejí vlastní výběr (např. invokace, manévry, metamagie), si zapiš do poznámek deníku.
                </p>
              </>
            ) : (
              <p className="muted small">Seznam schopností podle úrovní je v hesle povolání: <RuleLink id={cls.ruleId} />.</p>
            )}
          </section>

          <section className="panel">
            <h2 className="step-title">Životy</h2>
            <p>Podle pravidel si na nové úrovni buď hodíš k{cls.hitDie}, nebo vezmeš pevnou hodnotu {avg}. K výsledku přičteš opravu Odolnosti ({fmtMod(conMod)}), vždy ale získáš aspoň 1 život.</p>
            <div className="radios">
              <label className={`radio ${hpMode === 'avg' ? 'on' : ''}`}>
                <input type="radio" name="hp" checked={hpMode === 'avg'} onChange={() => setHpMode('avg')} />
                <strong>Průměr</strong> <span className="muted small">+{Math.max(1, avg + conMod)} životů</span>
              </label>
              <label className={`radio ${hpMode === 'roll' ? 'on' : ''}`}>
                <input type="radio" name="hp" checked={hpMode === 'roll'} onChange={() => setHpMode('roll')} />
                <strong>Hodit k{cls.hitDie}</strong>{' '}
                {hpMode === 'roll' && (hpRoll
                  ? <span className="small">padlo {hpRoll} → +{Math.max(1, hpRoll + conMod)} životů</span>
                  : <button type="button" className="btn" onClick={rollHp}>Hodit</button>)}
              </label>
            </div>
          </section>

          {needSub && (
            <section className="panel">
              <h2 className="step-title">Podtřída</h2>
              <p>Na {SUBCLASS_LEVEL[c.classId]}. úrovni si {cls.name} volí podtřídu.</p>
              <div className="choices choices-sub">
                {subs.map((o) => (
                  <Choice key={o.id} selected={c.subclass === o.id} onClick={() => upd({ subclass: c.subclass === o.id ? '' : o.id })} title={o.name}
                    sub={o.source === 'SRD' ? 'SRD 5.1' : <span className="choice-source">{SOURCES[o.source] ?? o.source}</span>} />
                ))}
              </div>
              {c.subclass && <p className="small">Podrobnosti: <RuleLink id={c.subclass} /></p>}
            </section>
          )}

          {newAsi > 0 && (
            <section className="panel">
              <h2 className="step-title">Zvýšení vlastností</h2>
              <p>Zvyš jednu vlastnost o 2, nebo dvě vlastnosti o 1. Žádná vlastnost nesmí přesáhnout 20. <span className="muted small">(Odbornosti místo zvýšení přibudou do kodexu později.)</span></p>
              <div className="lu-asi">
                {ABILITIES.map((a) => {
                  const base = orig.asi?.[a] ?? 0;
                  const inc = c.asi?.[a] ?? 0;
                  const score = finalAbilities(c)[a];
                  const left = asiPoints(next) - asiSpent(next);
                  return (
                    <div key={a} className="lu-asi-row">
                      <span>{ABILITY_INFO[a].name}</span>
                      <div className="stepper">
                        <button type="button" aria-label={`Ubrat ${ABILITY_INFO[a].name}`} disabled={inc <= base} onClick={() => upd({ asi: { ...c.asi, [a]: inc - 1 } })}>−</button>
                        <span>{score}</span>
                        <button type="button" aria-label={`Zvýšit ${ABILITY_INFO[a].name}`} disabled={left <= 0 || score >= 20} onClick={() => upd({ asi: { ...c.asi, [a]: inc + 1 } })}>+</button>
                      </div>
                      <span className="mod-pill">{fmtMod(abilityMod(score))}</span>
                      {inc > base && <span className="tag">+{inc - base}</span>}
                    </div>
                  );
                })}
              </div>
              <p className="muted small">Rozděleno {asiSpent(next) - asiSpent(orig)}/{newAsi}.</p>
            </section>
          )}

          {needStyle && (
            <section className="panel">
              <h2 className="step-title">Bojový styl</h2>
              <div className="radios">
                {FIGHTING_STYLES.filter((f) => styleOpts.includes(f.id)).map((f) => (
                  <label key={f.id} className={`radio ${c.fightingStyle === f.id ? 'on' : ''}`}>
                    <input type="radio" name="fs" checked={c.fightingStyle === f.id} onChange={() => upd({ fightingStyle: f.id })} />
                    <strong>{f.name}</strong> <span className="muted small">{f.text}</span>
                  </label>
                ))}
              </div>
            </section>
          )}

          {needExp && (
            <section className="panel">
              <h2 className="step-title">Odbornost</h2>
              <p>Vyber {expN - orig.expertise.length} další zdatné dovednosti{c.classId === 'tulak' ? ' (nebo zlodějské náčiní)' : ''}, ve kterých zdvojnásobíš zdatnostní bonus. <span className="muted small">{c.expertise.length}/{expN}</span></p>
              <div className="checks">
                {[...allSkillProficiencies(c).keys()].map((s) => {
                  const had = orig.expertise.includes(s);
                  return (
                    <label key={s} className={`check ${c.expertise.includes(s) ? 'on' : ''}`}>
                      <input type="checkbox" checked={c.expertise.includes(s)} disabled={had || (!c.expertise.includes(s) && c.expertise.length >= expN)} onChange={() => upd({ expertise: toggleIn(c.expertise, s, expN) })} />
                      {SKILL_BY_ID[s].name}
                    </label>
                  );
                })}
                {c.classId === 'tulak' && (
                  <label className={`check ${c.expertise.includes('naradi') ? 'on' : ''}`}>
                    <input type="checkbox" checked={c.expertise.includes('naradi')} disabled={orig.expertise.includes('naradi') || (!c.expertise.includes('naradi') && c.expertise.length >= expN)} onChange={() => upd({ expertise: toggleIn(c.expertise, 'naradi' as const, expN) })} />
                    zlodějské náčiní
                  </label>
                )}
              </div>
            </section>
          )}

          {spellChange && (
            <section className="panel">
              <h2 className="step-title">Kouzla</h2>
              <p>
                {limAfter!.prepared
                  ? 'Připravená kouzla můžeš měnit po každém dlouhém odpočinku, takže je tu můžeš libovolně upravit.'
                  : 'Doplň nová známá kouzla. Podle pravidel smíš při postupu jedno dřívější kouzlo vyměnit za jiné ze seznamu (triky měnit nelze).'}
              </p>
              <SpellPicker c={c} upd={upd} />
            </section>
          )}

          <section className="panel lu-confirm">
            {uniq.length > 0 ? (
              <div className="step-block" role="alert">
                <strong>Než postup potvrdíš, doplň:</strong>
                <ul>{uniq.map((x) => <li key={x}>{x}</li>)}</ul>
              </div>
            ) : (
              <p>Vše je vybráno. Postava bude mít {L}. úroveň a {after.hp} životů.</p>
            )}
            <div className="row-btns">
              <a className="btn" href={href.play(c.id)}>Zrušit</a>
              <button type="button" className="btn btn-red" disabled={uniq.length > 0} onClick={confirm}>Potvrdit postup na {L}. úroveň</button>
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
