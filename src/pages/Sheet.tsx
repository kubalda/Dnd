import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { LevelUpLink } from '../components/Xp';
import { fmtXp } from '../lib/character/xp';
import { classArmor, scaledFeatureText, srdSubclassFeatureHidden, activeFightingStyle, asiSpent, derive, equipmentList, expertiseCount, fixedLanguages, fmtSpeed, type Character } from '../lib/character/calc';
import {
  ABILITIES, ABILITY_INFO, BACKGROUND_BY_ID, CLASS_BY_ID, DRAGON_ANCESTRIES, FIGHTING_STYLES, RACE_BY_ID, SKILL_BY_ID, WEAPON_BY_ID,
  type Ability,
} from '../lib/character/data';
import { href } from '../lib/router';
import { getRule } from '../lib/rules';
import { featureDetails, SUBCLASS_LEVEL } from '../lib/character/progression';
import { fmtMod } from '../lib/text';
import { useStore } from '../store';

const SKILL_GROUPS: Ability[] = ['sil', 'obr', 'int', 'mdr', 'cha'];

function Box({ label, children, className = '' }: { label: string; children?: ReactNode; className?: string }) {
  return (
    <div className={`sb ${className}`}>
      <div className="sb-body">{children}</div>
      <div className="sb-label">{label}</div>
    </div>
  );
}

function Field({ label, value }: { label: string; value?: ReactNode }) {
  return (
    <div className="sf">
      <div className="sf-value">{value || ' '}</div>
      <div className="sf-label">{label}</div>
    </div>
  );
}

function Lines({ n }: { n: number }) {
  return (
    <div className="lines" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => <div key={i} />)}
    </div>
  );
}

export function features(c: Character): { name: string; text: string }[] {
  const out: { name: string; text: string }[] = [];
  const race = RACE_BY_ID[c.race];
  const cls = CLASS_BY_ID[c.classId];
  const bg = BACKGROUND_BY_ID[c.background];
  for (const t of race.traits) {
    const [name, ...rest] = t.split(':');
    out.push({ name: name.trim(), text: rest.join(':').trim() });
  }
  if (c.race === 'drakorozeny') {
    const d = derive(c);
    const anc = DRAGON_ANCESTRIES.find((x) => x.id === c.dragonAncestry) ?? DRAGON_ANCESTRIES[0];
    out.splice(0, out.length, ...out.filter((f) => !['Dračí předek', 'Dechová zbraň', 'Odolnost vůči typu zranění předka'].includes(f.name)));
    out.push({ name: `Dračí předek: ${anc.name.toLowerCase()}`, text: `odolnost vůči zranění typu ${anc.damage}` });
    out.push({ name: 'Dechová zbraň', text: `${d.breath!.dice} ${d.breath!.damage}, ${d.breath!.area}, záchrana ${ABILITY_INFO[d.breath!.save].short} SO ${d.breath!.dc}; obnova po krátkém odpočinku` });
  }
  const style = activeFightingStyle(c);
  for (const f of cls.features) {
    if (f.name === 'Bojový styl' && style) continue;
    if (srdSubclassFeatureHidden(c, f.name)) continue;
    out.push({ name: f.name, text: scaledFeatureText(c, f.name, f.text) });
  }
  if (style) {
    const fs = FIGHTING_STYLES.find((x) => x.id === style);
    if (fs) out.push({ name: `Bojový styl: ${fs.name}`, text: fs.text });
  }
  if (expertiseCount(c) && c.expertise.length) {
    out.push({ name: 'Odbornost', text: c.expertise.slice(0, expertiseCount(c)).map((e) => (e === 'naradi' ? 'zlodějské náčiní' : SKILL_BY_ID[e].name)).join(', ') });
  }
  if (asiSpent(c)) out.push({ name: 'Zvýšení vlastností', text: ABILITIES.filter((a) => c.asi?.[a]).map((a) => `${ABILITY_INFO[a].short} +${c.asi![a]}`).join(', ') });
  const sub = c.subclass ? getRule(c.subclass) : undefined;
  if (sub && c.level >= SUBCLASS_LEVEL[c.classId]) out.push({ name: `Podtřída: ${sub.t}`, text: '' });
  for (const f of featureDetails(c.classId, c.subclass, c.level)) {
    if (/^zvýšení hodnot vlastností$/i.test(f.name)) continue; // souhrnně výše
    out.push({ name: `${f.level}. úr. – ${f.name.replace(/\[\[[^|\]]*\|?|\]\]/g, '')}`, text: f.text });
  }
  out.push({ name: `Zázemí – ${bg.feature}`, text: '' });
  return out;
}

export function SheetPage({ id }: { id: string }) {
  const { characters, players, ready, xpOf } = useStore();
  // DM si může otevřít i deník postavy hráče (jen ke čtení a tisku)
  const own = characters.some((x) => x.id === id);
  const c = characters.find((x) => x.id === id) ?? players.flatMap((p) => p.characters).find((x) => x.id === id);
  const ownerUid = own ? undefined : players.find((p) => p.characters.some((x) => x.id === id))?.uid;
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.title = c ? `${c.name || 'Postava'} – deník – Kodex` : 'Deník – Kodex';
  }, [c]);

  // na úzkých displejích stránku A4 zmenšíme
  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const fit = () => {
      const w = el.clientWidth;
      const pagePx = 794; // 210 mm při 96 dpi
      el.style.setProperty('--sheet-scale', String(Math.min(1, (w - 8) / pagePx)));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [c]);

  if (!c) {
    return (
      <main className="content content-plain">
        <div className="panel">{ready ? <>Postava neexistuje. <a href={href.characters()}>Zpět na postavy</a></> : 'Načítám…'}</div>
      </main>
    );
  }

  const d = derive(c);
  const race = RACE_BY_ID[c.race];
  const cls = CLASS_BY_ID[c.classId];
  const bg = BACKGROUND_BY_ID[c.background];
  const equipment = equipmentList(c).join(', ');
  const languages = [...fixedLanguages(c), ...(c.langChoices ?? []), ...(c.languages.trim() ? [c.languages.trim()] : [])].join(', ');
  const weaponProfs = [cls.weaponsText, ...race.weapons.map((w) => WEAPON_BY_ID[w]?.name.toLowerCase())].filter(Boolean).join(', ');
  const clsArmor = classArmor(c);
  const raceArmor = (race.armor ?? []).filter((t) => !clsArmor.includes(t)).map((t) => ({ light: 'lehké', medium: 'střední', heavy: 'těžké' })[t]);
  const armorProfs = clsArmor.length ? [c.classId === 'klerik' ? (clsArmor.includes('heavy') ? 'lehké, střední, těžké, štíty' : 'lehké, střední, štíty') : cls.armorText, ...raceArmor].join(', ') : raceArmor.length ? raceArmor.join(', ') : cls.armorText;
  const toolProfs = [race.tools, cls.tools, bg.other].filter(Boolean).join('; ');
  const feats = features(c);
  const spellsByLevel = new Map<number, string[]>();
  for (const s of c.spells) {
    if (!spellsByLevel.has(s.level)) spellsByLevel.set(s.level, []);
    spellsByLevel.get(s.level)!.push(s.name);
  }

  return (
    <div className="sheet-screen">
      <div className="sheet-toolbar no-print">
        {own ? (
          <>
            <a className="btn" href={href.play(c.id)}>← Herní deník</a>
            <a className="btn" href={href.editCharacter(c.id)}>Upravit</a>
            <LevelUpLink c={c} className="btn btn-red">Postup na {c.level + 1}. úroveň</LevelUpLink>
          </>
        ) : (
          <a className="btn" href={href.characters()}>← Postavy hráčů</a>
        )}
        <button className="btn btn-red" onClick={() => window.print()}>Tisk</button>
        <span className="muted small">Tip: v dialogu tisku zvolte A4 na výšku a „Uložit jako PDF“, chcete-li soubor.</span>
      </div>
      <div className="sheet-wrap" ref={wrap}>
        {/* ======================= STRANA 1 ======================= */}
        <section className="sheet-page" aria-label="Deník – strana 1">
          <header className="sh-head">
            <div className="sh-name">
              <div className="sh-name-val">{c.name || ' '}</div>
              <div className="sf-label">Jméno postavy</div>
            </div>
            <div className="sh-fields">
              <Field label="Povolání a úroveň" value={`${cls.name} ${d.level}`} />
              <Field label="Zázemí" value={bg.name} />
              <Field label="Hráč" value={c.player} />
              <Field label="Rasa" value={race.name} />
              <Field label="Přesvědčení" value={c.alignment} />
              <Field label="Zkušenosti (ZK)" value={xpOf(c, ownerUid) ? fmtXp(xpOf(c, ownerUid)) : ''} />
            </div>
          </header>

          <div className="sh-cols">
            {/* ---- sloupec 1 ---- */}
            <div className="sh-col">
              <div className="sh-abilities-wrap">
                <div className="sh-abilities">
                  {ABILITIES.map((a) => (
                    <div className="sh-ab" key={a}>
                      <div className="sh-ab-name">{ABILITY_INFO[a].upper}</div>
                      <div className="sh-ab-mod">{fmtMod(d.mods[a])}</div>
                      <div className="sh-ab-score">{d.abilities[a]}</div>
                    </div>
                  ))}
                </div>
                <div className="sh-saveskills">
                  <div className="sh-pill"><span className="sh-pill-val">{fmtMod(d.prof)}</span><span>Zdatnostní bonus</span></div>
                  <div className="sh-pill"><span className="sh-pill-val sh-empty">&nbsp;</span><span>Inspirace</span></div>

                  <div className="sh-block">
                    <h3 className="sh-h">Záchranné hody</h3>
                    <ul className="sh-list">
                      {ABILITIES.map((a) => (
                        <li key={a}>
                          <span className="dot">{d.saves[a].proficient ? '●' : '○'}</span>
                          <span className="val">{fmtMod(d.saves[a].total)}</span>
                          {ABILITY_INFO[a].name}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="sh-block">
                    <h3 className="sh-h">Dovednosti</h3>
                    {SKILL_GROUPS.map((a) => (
                      <div className="sh-skillgroup" key={a}>
                        <div className="sh-group-h">
                          <span>{ABILITY_INFO[a].upper}</span>
                          <span>{fmtMod(d.mods[a])}</span>
                        </div>
                        <ul className="sh-list">
                          {d.skills.filter((s) => s.ability === a).map((s) => (
                            <li key={s.id}>
                              <span className="dot">{s.expertise ? '◆' : s.proficient ? '●' : '○'}</span>
                              <span className="val">{fmtMod(s.total)}</span>
                              {s.name}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                    <p className="sh-legend">● zdatnost · ◆ odbornost</p>
                  </div>
                </div>
              </div>
              <div className="sh-pill sh-pill-wide"><span className="sh-pill-val">{d.passivePerception}</span><span>Pasivní Moudrost (Vnímání)</span></div>
              <Box label="Zdatnosti a jazyky" className="sh-grow">
                <p><strong>Zbroje:</strong> {armorProfs}</p>
                <p><strong>Zbraně:</strong> {weaponProfs}</p>
                {toolProfs && <p><strong>Nástroje:</strong> {toolProfs}</p>}
                <p><strong>Jazyky:</strong> {languages}</p>
              </Box>
            </div>

            {/* ---- sloupec 2 ---- */}
            <div className="sh-col">
              <div className="sh-trio">
                <div className="sh-shield"><div className="big">{d.ac}</div><div className="sf-label">Obranné číslo</div></div>
                <div className="sh-square"><div className="big">{fmtMod(d.initiative)}</div><div className="sf-label">Iniciativa</div></div>
                <div className="sh-square"><div className="big">{fmtSpeed(d.speed)}</div><div className="sf-label">Rychlost</div></div>
              </div>
              <div className="sb sh-hp">
                <div className="sh-hp-max">Maximum životů: <strong>{d.hp}</strong></div>
                <div className="sh-hp-blank" />
                <div className="sb-label">Aktuální životy</div>
              </div>
              <div className="sb sh-hp sh-hp-temp">
                <div className="sh-hp-blank" />
                <div className="sb-label">Dočasné životy</div>
              </div>
              <div className="sh-two">
                <div className="sb">
                  <div className="sh-small">Celkem: <strong>{d.hitDice}</strong></div>
                  <div className="sh-hp-blank sh-hp-blank-s" />
                  <div className="sb-label">Kostky životů</div>
                </div>
                <div className="sb">
                  <div className="sh-death"><span>Úspěchy</span><span className="circles">○○○</span></div>
                  <div className="sh-death"><span>Neúspěchy</span><span className="circles">○○○</span></div>
                  <div className="sb-label">Hody proti smrti</div>
                </div>
              </div>
              <div className="sb">
                <table className="sh-attacks">
                  <thead><tr><th>Zbraň</th><th>Útok</th><th>Zranění / typ</th></tr></thead>
                  <tbody>
                    {d.attacks.map((a, i) => (
                      <tr key={i}><td>{a.name}{a.note && <small> ({a.note})</small>}</td><td>{fmtMod(a.toHit)}</td><td>{a.damage}</td></tr>
                    ))}
                    {d.breath && <tr><td>Dechová zbraň</td><td>SO {d.breath.dc}</td><td>{d.breath.dice} {d.breath.damage}</td></tr>}
                    {Array.from({ length: Math.max(0, 4 - d.attacks.length - (d.breath ? 1 : 0)) }, (_, i) => <tr key={'e' + i}><td>&nbsp;</td><td /><td /></tr>)}
                  </tbody>
                </table>
                <div className="sb-label">Útoky a kouzla</div>
              </div>
              <Box label="Výbava" className="sh-grow">
                <p>{equipment || ' '}</p>
                <div className="sh-money">
                  {['md', 'st', 'el', 'zl', 'pl'].map((m) => <span key={m}><b>{m}</b><i>{m === 'zl' ? (c.money || `${bg.money}`) : ''}</i></span>)}
                </div>
              </Box>
            </div>

            {/* ---- sloupec 3 ---- */}
            <div className="sh-col">
              <div className="sh-personality">
                <Box label="Rys povahy"><p>{c.trait}</p></Box>
                <Box label="Ideál"><p>{c.ideal}</p></Box>
                <Box label="Pouto"><p>{c.bond}</p></Box>
                <Box label="Vada"><p>{c.flaw}</p></Box>
              </div>
              <Box label="Schopnosti a rysy" className="sh-grow">
                <ul className="sh-features">
                  {feats.map((f, i) => (
                    <li key={i}><strong>{f.name}</strong>{f.text && <>: {f.text}</>}</li>
                  ))}
                </ul>
              </Box>
            </div>
          </div>
        </section>

        {/* ======================= STRANA 2 ======================= */}
        <section className="sheet-page" aria-label="Deník – strana 2">
          <header className="sh-head sh-head-2">
            <div className="sh-name">
              <div className="sh-name-val">{c.name || ' '}</div>
              <div className="sf-label">Jméno postavy</div>
            </div>
            <div className="sh-fields sh-fields-3">
              <Field label="Sesílací povolání" value={d.spell ? cls.name : '—'} />
              <Field label="Sesílací vlastnost" value={d.spell ? ABILITY_INFO[d.spell.ability].name : '—'} />
              <Field label="SO záchrany proti kouzlům" value={d.spell ? String(d.spell.dc) : '—'} />
              <Field label="Útočná oprava kouzla" value={d.spell ? fmtMod(d.spell.attack) : '—'} />
              <Field label="Poznámka" value={d.spell?.note ?? (cls.spellcasting?.type === 'half' ? 'kouzla od 2. úrovně' : '')} />
            </div>
          </header>

          <div className="sh-p2">
            <div className="sb sh-spells">
              <h3 className="sh-h">Kouzla</h3>
              <div className="sh-slots">
                {Array.from({ length: 9 }, (_, i) => {
                  const n = d.spell?.slots[i] ?? 0;
                  return (
                    <div key={i} className={`sh-slot ${n ? '' : 'none'}`}>
                      <span className="lvl">{i + 1}.</span>
                      <span className="circles">{n ? '○'.repeat(n) : '–'}</span>
                    </div>
                  );
                })}
              </div>
              <div className="sh-spell-list">
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((l) => spellsByLevel.has(l) || l <= 1).map((l) => (
                  <div key={l} className="sh-spell-level">
                    <div className="sh-group-h"><span>{l === 0 ? 'TRIKY' : `${l}. STUPEŇ`}</span></div>
                    <ul>
                      {(spellsByLevel.get(l) ?? []).map((s) => <li key={s}><span className="dot">○</span> {s}</li>)}
                      {Array.from({ length: Math.max(0, (l === 0 ? 4 : 6) - (spellsByLevel.get(l)?.length ?? 0)) }, (_, i) => <li key={'e' + i} className="blank">&nbsp;</li>)}
                    </ul>
                  </div>
                ))}
              </div>
              {!d.spell && <p className="sh-legend">{cls.spellcasting ? 'Paladin a Ranger sesílají od 2. úrovně.' : 'Toto povolání kouzla nesesílá – sekci lze použít pro kouzla z jiných zdrojů (rasa, předměty).'}</p>}
            </div>
            <div className="sh-col">
              <Box label="Vzhled"><p>{c.appearance}</p>{!c.appearance && <Lines n={4} />}</Box>
              <Box label="Příběh postavy" className="sh-grow"><p className="pre">{c.backstory}</p>{!c.backstory && <Lines n={12} />}</Box>
              <Box label="Poznámky" className="sh-grow"><p className="pre">{c.notes}</p><Lines n={c.notes ? 4 : 10} /></Box>
            </div>
          </div>
          <footer className="sh-foot">Kodex · pravidla dle SRD 5.1 a 5.2 (CC BY 4.0), volný český převod</footer>
        </section>
      </div>
    </div>
  );
}
