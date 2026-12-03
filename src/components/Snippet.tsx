import type { HSnippet } from '../lib/search';
import type { Snippet as WSnippet } from '../lib/world';

export function HighlightSnippet({ parts }: { parts: HSnippet }) {
  return (
    <p className="snippet">
      {parts.map((p, i) => (p.hit ? <mark key={i}>{p.t}</mark> : <span key={i}>{p.t}</span>))}
    </p>
  );
}

export function MentionSnippet({ s }: { s: WSnippet }) {
  return (
    <p className="snippet">
      {s.before}
      <mark>{s.hit}</mark>
      {s.after}
    </p>
  );
}
