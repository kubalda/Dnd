import { useEffect } from 'react';
import { LevelUpLink } from '../components/Xp';
import { Hero } from '../components/Hero';
import { ConfirmButton } from '../components/ConfirmButton';
import { derive, type Character } from '../lib/character/calc';
import { CLASS_BY_ID, RACE_BY_ID, BACKGROUND_BY_ID } from '../lib/character/data';
import { href, navigate } from '../lib/router';
import { fmtMod } from '../lib/text';
import { pickScene } from '../scenes/themes';
import { SceneSvg } from '../scenes/scenes';
import { useStore } from '../store';
import { newId } from './Builder';
import { AccountBanner, PlayersCharacters } from '../components/Campaign';

function CharacterCard({ c }: { c: Character }) {
  const { saveCharacter, deleteCharacter } = useStore();
  const d = derive(c);
  return (
    <li className="char-card">
      <div className="char-art" aria-hidden="true">
        <SceneSvg scene={pickScene({ classId: c.classId }, 'battle')} />
      </div>
      <div className="char-body">
        <h3><a href={href.play(c.id)}>{c.name || 'Bezejmenný hrdina'}</a></h3>
        <p className="muted">
          {RACE_BY_ID[c.race]?.name}, {CLASS_BY_ID[c.classId]?.name} {d.level}. úrovně · {BACKGROUND_BY_ID[c.background]?.name}
        </p>
        <div className="char-stats">
          <span><small>Životy</small><strong>{d.hp}</strong></span>
          <span><small>OČ</small><strong>{d.ac}</strong></span>
          <span><small>Iniciativa</small><strong>{fmtMod(d.initiative)}</strong></span>
          <span><small>ZB</small><strong>{fmtMod(d.prof)}</strong></span>
        </div>
        <div className="row-btns">
          <a className="btn btn-red" href={href.play(c.id)}>Deník</a>
          <a className="btn" href={href.sheet(c.id)}>Tisk / PDF</a>
          <a className="btn" href={href.editCharacter(c.id)}>Upravit</a>
          <LevelUpLink c={c} className="btn btn-red">▲ Postup na {c.level + 1}. úr.</LevelUpLink>
          <button
            className="btn"
            onClick={() => {
              const copy: Character = { ...structuredClone(c), id: newId(), name: c.name ? `${c.name} (kopie)` : '', createdAt: Date.now() };
              saveCharacter(copy);
            }}
          >
            Duplikovat
          </button>
          <ConfirmButton confirmLabel="Ano, smazat" onConfirm={() => deleteCharacter(c.id)}>
            Smazat
          </ConfirmButton>
        </div>
      </div>
    </li>
  );
}

export function CharactersPage() {
  const { characters, loadSampleCharacter, mode, me } = useStore();
  const dm = mode === 'cloud' && !!me?.isOwner;
  useEffect(() => {
    document.title = dm ? 'Postavy hráčů – Kodex' : 'Postavy – Kodex';
  }, [dm]);
  if (dm) {
    return (
      <>
        <Hero scene={pickScene({ page: 'postavy' })} kicker="Pro DM" title="Postavy hráčů" subtitle="Soupis postav, které si vytvořili tvoji hráči – OČ, životy, vlastnosti a výrazné schopnosti." />
        <main className="content">
          <AccountBanner />
          <PlayersCharacters />
        </main>
      </>
    );
  }
  const list = [...characters].sort((a, b) => b.updatedAt - a.updatedAt);
  return (
    <>
      <Hero scene={pickScene({ page: 'postavy' })} kicker="Tvorba postavy a deníky" title="Postavy" subtitle="Uložené postavy. Deník lze vytisknout na A4." />
      <main className="content">
        <AccountBanner />
        <div className="list-toolbar">
          <button className="btn btn-red" onClick={() => navigate(href.newCharacter())}>+ Nová postava</button>
          <button className="btn" onClick={() => navigate(href.play(loadSampleCharacter()))}>Ukázková postava</button>
        </div>
        {list.length ? (
          <ul className="char-cards">{list.map((c) => <CharacterCard key={c.id} c={c} />)}</ul>
        ) : (
          <div className="panel empty">
            <p>Zatím tu není žádná postava.</p>
            <p className="muted">Průvodce vás provede sedmi kroky: rasa, zázemí, povolání, vlastnosti, výbava, popis a hotovo.</p>
            <a className="btn btn-red" href={href.newCharacter()}>Vytvořit první postavu</a>
          </div>
        )}
      </main>
    </>
  );
}
