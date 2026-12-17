import { useEffect, useState, type ReactNode } from 'react';
import { Logo } from './Logo';
import { SearchBox } from './SearchBox';
import { href, type Route } from '../lib/router';
import { EXTENDED } from '../lib/rules';
import { useStore } from '../store';

const NAV = [
  { to: href.rules(), label: 'Pravidla', key: 'pravidla' },
  { to: href.world(), label: 'Svět', key: 'svet' },
  { to: href.characters(), label: 'Postavy', key: 'postavy' },
  { to: href.bestiary(), label: 'Bestiář', key: 'bestiar' },
];

export function Layout({ route, children }: { route: Route; children: ReactNode }) {
  const [menu, setMenu] = useState(false);
  const { world, mode, me } = useStore();
  const notes = mode === 'cloud' && !me?.isOwner;
  const dm = mode === 'cloud' && !!me?.isOwner;
  const [p0, p1] = route.path;
  const isCreature =
    (p0 === 'pravidla' && p1?.startsWith('bytost-')) ||
    (p0 === 'svet' && (p1 === 'novy' ? route.query.get('typ') === 'bytost' : !!p1 && world.some((e) => e.id === p1 && e.type === 'bytost')));
  const section = isCreature ? 'bestiar' : p0 ?? '';
  const q = section === 'hledat' ? route.query.get('q') ?? '' : '';
  useEffect(() => setMenu(false), [route.raw]);
  return (
    <div className="app">
      <a className="skip" href="#obsah" onClick={(e) => { e.preventDefault(); document.getElementById('obsah')?.focus(); }}>
        Přeskočit na obsah
      </a>
      <div className="topbar no-print">
        <div className="topbar-inner">
          <Logo />
          <nav className={`nav ${menu ? 'nav-open' : ''}`} aria-label="Hlavní navigace">
            {NAV.map((n) => (
              <a key={n.key} href={n.to} className={section === n.key ? 'active' : ''} aria-current={section === n.key ? 'page' : undefined}>
                {n.key === 'svet' && notes ? 'Poznámky' : n.key === 'postavy' && dm ? 'Postavy hráčů' : n.label}
              </a>
            ))}
            {dm ? (
              <a href={href.newCreature()} className="nav-cta">+ Nová bytost</a>
            ) : (
              <a href={href.newCharacter()} className="nav-cta">+ Nová postava</a>
            )}
          </nav>
          {section !== '' && (
            <div className="topbar-search">
              <SearchBox initial={q} />
            </div>
          )}
          <button className="menu-btn" aria-label="Menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
            <span />
            <span />
            <span />
          </button>
        </div>
      </div>
      <div id="obsah" tabIndex={-1} className="page">
        {children}
      </div>
      <footer className="footer no-print">
        <div className="footer-inner">
          <p>
            Pravidla vycházejí z System Reference Document 5.1 od Wizards of the Coast LLC, licence{' '}
            <a href="https://creativecommons.org/licenses/by/4.0/deed.cs" target="_blank" rel="noreferrer">CC BY 4.0</a>; český převod je volný a zkrácený.
            {EXTENDED && ' Hesla se štítkem knihy jsou ze soukromého rozšíření mimo SRD a slouží jen pro osobní potřebu.'}
          </p>
          <p className="footer-links">
            <a href={href.backup()}>Záloha a obnova dat</a> · Data se ukládají jen ve vašem prohlížeči.
          </p>
        </div>
      </footer>
    </div>
  );
}
