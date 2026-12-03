import { useEffect, useState } from 'react';
import { href, navigate } from '../lib/router';

export function SearchBox({ big, initial = '', autoFocus, placeholder }: { big?: boolean; initial?: string; autoFocus?: boolean; placeholder?: string }) {
  const [q, setQ] = useState(initial);
  useEffect(() => setQ(initial), [initial]);
  return (
    <form
      role="search"
      className={big ? 'search search-big' : 'search'}
      onSubmit={(e) => {
        e.preventDefault();
        if (q.trim()) navigate(href.search(q.trim()));
      }}
    >
      <svg className="search-icon" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.2" />
        <path d="M15.5 15.5 L21 21" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={placeholder ?? (big ? 'Co víme o… (Vranov, ohnivá koule, Fireball, uchopení)' : 'Co víme o…')}
        aria-label="Hledat v pravidlech i ve světě"
        autoFocus={autoFocus}
        enterKeyHint="search"
      />
      {big && <button type="submit" className="btn btn-red">Hledat</button>}
    </form>
  );
}
