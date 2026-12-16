import { useEffect } from 'react';
import { Layout } from './components/Layout';
import { useRoute } from './lib/router';
import { Home } from './pages/Home';
import { RulesPage } from './pages/Rules';
import { WorldEditor, WorldEntryView, WorldList } from './pages/World';
import { SearchPage } from './pages/Search';
import { CharactersPage } from './pages/Characters';
import { Builder } from './pages/Builder';
import { LevelUpPage } from './pages/LevelUp';
import { SheetPage } from './pages/Sheet';
import { PlayPage } from './pages/Play';
import { BackupPage } from './pages/Backup';
import { BestiaryPage } from './pages/Bestiary';
import { useStore } from './store';

export function App() {
  const route = useRoute();
  const { ready } = useStore();
  const [a, b, c] = route.path;

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [a, b, c]);

  let page;
  if (!a) page = <Home />;
  else if (a === 'pravidla') page = <RulesPage id={b} />;
  else if (a === 'bestiar') page = b ? <RulesPage id={b} /> : <BestiaryPage />;
  else if (a === 'svet') {
    if (!b) page = <WorldList typeFilter={route.query.get('typ')} />;
    else if (b === 'novy') page = <WorldEditor key={'new-' + route.raw} presetName={route.query.get('nazev') ?? ''} presetType={route.query.get('typ') ?? undefined} />;
    else if (c === 'upravit') page = ready ? <WorldEditor key={'edit-' + b} id={b} /> : null;
    else page = <WorldEntryView id={b} />;
  } else if (a === 'hledat') {
    const f = route.query.get('f');
    page = <SearchPage q={route.query.get('q') ?? ''} filter={f === 'svet' || f === 'pravidla' ? f : 'vse'} />;
  } else if (a === 'postavy') {
    if (!b) page = <CharactersPage />;
    else if (b === 'nova') page = <Builder key="new" />;
    else if (c === 'upravit') page = ready ? <Builder key={'edit-' + b} id={b} step={Number(route.query.get('krok')) || undefined} /> : null;
    else if (c === 'denik') page = <SheetPage id={b} />;
    else if (c === 'uroven') page = <LevelUpPage key={'lu-' + b} id={b} />;
    else if (c === 'hra') page = <PlayPage id={b} />;
    else page = <PlayPage id={b} />;
  } else if (a === 'zaloha') page = <BackupPage />;
  else
    page = (
      <main className="content content-plain">
        <div className="panel">
          Stránka nenalezena. <a href="#/">Domů</a>
        </div>
      </main>
    );

  return <Layout route={route}>{page}</Layout>;
}
