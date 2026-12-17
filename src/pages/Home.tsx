import { Hero } from '../components/Hero';
import { AccountBanner } from '../components/Campaign';
import { SearchBox } from '../components/SearchBox';
import { RULES, CATEGORIES, RULES_BY_CATEGORY } from '../lib/rules';
import { href } from '../lib/router';
import { WORLD_TYPE_LABEL } from '../lib/world';
import { useStore } from '../store';
import { CLASS_BY_ID, RACE_BY_ID } from '../lib/character/data';
import { plural } from '../lib/text';

const QUICK = ['Ohnivá koule', 'Fireball', 'výhoda', 'uchopení', 'hody proti smrti', 'pasivní vnímání'];

export function Home() {
  const { world, characters: own, loadSampleWorld, mode, me, players } = useStore();
  const dm = mode === 'cloud' && !!me?.isOwner;
  const characters = dm ? players.flatMap((p) => p.characters) : own;
  const ownerNick = (id: string) => players.find((p) => p.characters.some((c) => c.id === id))?.nick;
  const customCount = world.filter((e) => e.type === 'bytost' && e.bytost).length;
  const recent = [...world].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 5);
  return (
    <>
      <Hero scene="castle-dusk" tall kicker="Český průvodce pro Dungeons & Dragons 5e" title="Kodex" subtitle="Pravidla, svět vaší kampaně a tvorba postavy na jednom místě.">
        <div className="hero-search">
          <SearchBox big />
          <div className="quick">
            <span>Zkuste:</span>
            {QUICK.map((q) => (
              <a key={q} href={href.search(q)} className="chip chip-light">{q}</a>
            ))}
          </div>
        </div>
      </Hero>
      <main className="content">
        <AccountBanner />
        <div className="cards4">
          <a className="panel card-link" href={href.rules()}>
            <div className="card-kicker">1 · Pravidla</div>
            <h2>Provázaná pravidla</h2>
            <p>{RULES.length} hesel v {CATEGORIES.length} kategoriích. Odkazy s náhledem, zpětné odkazy a vlastní adresa každého hesla.</p>
            <span className="more">Otevřít rejstřík →</span>
          </a>
          <a className="panel card-link card-world" href={href.world()}>
            <div className="card-kicker">2 · Svět</div>
            <h2>Svět kampaně</h2>
            <p>
              {world.length ? plural(world.length, 'záznam', 'záznamy', 'záznamů') : 'Zatím žádné záznamy'} – místa, postavy, frakce a zápisy ze sezení. Jména se prolinkují sama, i ve všech pádech.
            </p>
            <span className="more">Otevřít svět →</span>
          </a>
          {dm ? (
          <a className="panel card-link" href={href.characters()}>
            <div className="card-kicker">3 · Postavy hráčů</div>
            <h2>Soupis postav hráčů</h2>
            <p>Postavy, které si vytvořili tvoji hráči: OČ, životy, vlastnosti a výrazné schopnosti. {characters.length ? `Celkem: ${plural(characters.length, 'postava', 'postavy', 'postav')}.` : 'Zatím žádná.'}</p>
            <span className="more">Otevřít soupis →</span>
          </a>
          ) : (
          <a className="panel card-link" href={characters.length ? href.characters() : href.newCharacter()}>
            <div className="card-kicker">3 · Postavy</div>
            <h2>Tvorba postavy</h2>
            <p>Průvodce v sedmi krocích s průběžným výpočtem a deníkem k tisku na A4. {characters.length ? `Uloženo: ${plural(characters.length, 'postava', 'postavy', 'postav')}.` : ''}</p>
            <span className="more">{characters.length ? 'Moje postavy →' : 'Vytvořit postavu →'}</span>
          </a>
          )}
          <a className="panel card-link card-bestiary" href={href.bestiary()}>
            <div className="card-kicker">4 · Bestiář</div>
            <h2>Bestiář bytostí</h2>
            <p>
              {(RULES_BY_CATEGORY['Bestiář']?.length ?? 0) + customCount} bytostí se statbloky a ilustracemi, filtry podle typu, nebezpečnosti a knihy. Vlastní bytosti si vytvoříte s výpočtem podle pravidel.
            </p>
            <span className="more">Otevřít bestiář →</span>
          </a>
        </div>

        <div className="grid2">
          <section className="panel">
            <h2 className="panel-title">Naposledy ve světě</h2>
            {recent.length ? (
              <ul className="list-plain">
                {recent.map((e) => (
                  <li key={e.id}>
                    <a className="link-world" href={href.entry(e.id)}>{e.name}</a> <span className="muted">· {WORLD_TYPE_LABEL[e.type]}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <>
                <p className="muted">Svět je zatím prázdný. Založte první záznam, nebo si načtěte ukázku s městečkem Vranov.</p>
                <div className="row-btns">
                  <a className="btn btn-violet" href={href.newEntry()}>+ Nový záznam</a>
                  <button className="btn" onClick={() => loadSampleWorld()}>Načíst ukázkový svět</button>
                </div>
              </>
            )}
          </section>
          <section className="panel">
            <h2 className="panel-title">{dm ? 'Postavy hráčů' : 'Postavy'}</h2>
            {characters.length ? (
              <ul className="list-plain">
                {characters.slice(0, 5).map((c) => (
                  <li key={c.id}>
                    <a href={dm ? href.sheet(c.id) : href.play(c.id)}><strong>{c.name || 'Bezejmenný hrdina'}</strong></a>{' '}
                    <span className="muted">· {RACE_BY_ID[c.race]?.name}, {CLASS_BY_ID[c.classId]?.name} {c.level}. úrovně{dm && ownerNick(c.id) ? ` · hráč ${ownerNick(c.id)}` : ''}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">{dm ? 'Hráči zatím nemají žádnou postavu.' : 'Zatím žádná postava. Průvodce vás provede rasou, zázemím, povoláním, vlastnostmi, výbavou i popisem.'}</p>
            )}
            {dm ? <a className="btn btn-red" href={href.newCreature()}>+ Nová bytost</a> : <a className="btn btn-red" href={href.newCharacter()}>+ Nová postava</a>}
          </section>
        </div>
      </main>
    </>
  );
}
