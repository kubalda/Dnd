import { Fragment, useMemo, type ReactNode } from 'react';
import { parseBlocks, type Block, type Inline } from '../lib/markdown';

export interface MarkdownProps {
  src: string;
  renderLink: (target: string, label: string | null, key: string) => ReactNode;
  /** volitelné zpracování prostého textu (automatické prolinkování) */
  renderText?: (text: string, key: string) => ReactNode;
  className?: string;
}

export function Markdown({ src, renderLink, renderText, className }: MarkdownProps) {
  const blocks = useMemo(() => parseBlocks(src), [src]);
  const inl = (nodes: Inline[], key: string): ReactNode[] =>
    nodes.map((n, i) => {
      const k = `${key}.${i}`;
      switch (n.type) {
        case 'text':
          return renderText ? <Fragment key={k}>{renderText(n.value, k)}</Fragment> : <Fragment key={k}>{n.value}</Fragment>;
        case 'bold':
          return <strong key={k}>{inl(n.children, k)}</strong>;
        case 'italic':
          return <em key={k}>{inl(n.children, k)}</em>;
        case 'link':
          return <Fragment key={k}>{renderLink(n.target, n.label, k)}</Fragment>;
      }
    });
  const block = (b: Block, i: number): ReactNode => {
    const k = String(i);
    switch (b.type) {
      case 'heading':
        return b.level === 2 ? <h2 key={k}>{inl(b.children, k)}</h2> : <h3 key={k}>{inl(b.children, k)}</h3>;
      case 'paragraph':
        return <p key={k}>{inl(b.children, k)}</p>;
      case 'ul':
        return (
          <ul key={k}>
            {b.items.map((it, j) => (
              <li key={j}>{inl(it, `${k}.${j}`)}{b.subs?.[j] && block(b.subs[j]!, j)}</li>
            ))}
          </ul>
        );
      case 'ol':
        return (
          <ol key={k} start={b.start}>
            {b.items.map((it, j) => (
              <li key={j}>{inl(it, `${k}.${j}`)}{b.subs?.[j] && block(b.subs[j]!, j)}</li>
            ))}
          </ol>
        );
      case 'table': {
        // řádek, kde jsou všechny buňky kromě první prázdné, je mezititulek
        const isGroup = (row: Inline[][]) => row.length > 1 && row.slice(1).every((c) => c.length === 0);
        return (
          <div className="table-wrap" key={k}>
            <table>
              <thead>
                <tr>
                  {b.head.map((c, j) => (
                    <th key={j}>{inl(c, `${k}.h${j}`)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {b.rows.map((row, r) =>
                  isGroup(row) ? (
                    <tr key={r} className="row-group">
                      <td colSpan={row.length}>{inl(row[0], `${k}.${r}.0`)}</td>
                    </tr>
                  ) : (
                    <tr key={r}>
                      {row.map((c, j) => (
                        <td key={j}>{inl(c, `${k}.${r}.${j}`)}</td>
                      ))}
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>
        );
      }
    }
  };
  return <div className={`prose ${className ?? ''}`}>{blocks.map(block)}</div>;
}
