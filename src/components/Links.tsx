import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { getRule, rulePreview } from '../lib/rules';
import { href } from '../lib/router';
import { autolink, resolveLink, WORLD_TYPE_LABEL, type WorldEntry } from '../lib/world';
import { useStore } from '../store';
import { Markdown } from './Markdown';

/* ------------------------------------------------------------------ */
/* Odkaz s náhledem po najetí myší                                     */
/* ------------------------------------------------------------------ */

function PreviewLink({ to, className, children, preview, title }: { to: string; className: string; children: ReactNode; preview: () => ReactNode; title?: string }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number; above: boolean } | null>(null);
  const anchor = useRef<HTMLAnchorElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);

  const schedule = (fn: () => void, ms: number) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(fn, ms);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);

  useLayoutEffect(() => {
    if (!open || !anchor.current) return;
    const r = anchor.current.getBoundingClientRect();
    const pw = Math.min(340, window.innerWidth - 24);
    const ph = pop.current?.offsetHeight ?? 160;
    const above = r.bottom + ph + 12 > window.innerHeight && r.top > ph + 12;
    const left = Math.max(12, Math.min(r.left, window.innerWidth - pw - 12));
    setPos({ top: above ? r.top - ph - 8 : r.bottom + 8, left, above });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('scroll', close, { passive: true });
    window.addEventListener('keydown', onKey);
    window.addEventListener('hashchange', close);
    return () => {
      window.removeEventListener('scroll', close);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('hashchange', close);
    };
  }, [open]);

  return (
    <>
      <a
        ref={anchor}
        href={to}
        className={className}
        title={title}
        onPointerEnter={(e) => e.pointerType === 'mouse' && schedule(() => setOpen(true), 280)}
        onPointerLeave={() => schedule(() => setOpen(false), 220)}
        onFocus={() => schedule(() => setOpen(true), 400)}
        onBlur={() => schedule(() => setOpen(false), 220)}
        onClick={() => setOpen(false)}
      >
        {children}
      </a>
      {open &&
        createPortal(
          <div
            ref={pop}
            className="preview-pop"
            role="tooltip"
            style={{ top: pos?.top ?? -9999, left: pos?.left ?? -9999 }}
            onPointerEnter={() => window.clearTimeout(timer.current)}
            onPointerLeave={() => schedule(() => setOpen(false), 220)}
          >
            {preview()}
          </div>,
          document.body,
        )}
    </>
  );
}

/* ------------------------------------------------------------------ */

export function RuleLink({ id, children }: { id: string; children?: ReactNode }) {
  const rule = getRule(id);
  if (!rule) return <span className="link-broken" title={`Neexistující heslo: ${id}`}>{children ?? id}</span>;
  return (
    <PreviewLink
      to={href.rule(id)}
      className="link-rule"
      preview={() => (
        <>
          <div className="pv-kicker">Pravidla · {rule.c}</div>
          <div className="pv-title">{rule.t}</div>
          <p className="pv-text">{rulePreview(rule)}</p>
          <a className="pv-more" href={href.rule(id)}>
            Otevřít celé heslo →
          </a>
        </>
      )}
    >
      {children ?? rule.t}
    </PreviewLink>
  );
}

function worldPreviewText(e: WorldEntry, plain?: string) {
  const t = (plain ?? e.text).replace(/\s+/g, ' ').trim();
  return t.length > 220 ? t.slice(0, t.lastIndexOf(' ', 220)) + '…' : t;
}

export function WorldLink({ entry, children }: { entry: WorldEntry; children?: ReactNode }) {
  const { worldIndex } = useStore();
  return (
    <PreviewLink
      to={href.entry(entry.id)}
      className="link-world"
      preview={() => (
        <>
          <div className="pv-kicker pv-world">Svět · {WORLD_TYPE_LABEL[entry.type]}</div>
          <div className="pv-title">{entry.name}</div>
          {entry.aliases.length > 0 && <div className="pv-aliases">též {entry.aliases.join(', ')}</div>}
          <p className="pv-text">{worldPreviewText(entry, worldIndex.analyzed.get(entry.id)?.plain) || <em>Bez textu.</em>}</p>
          <a className="pv-more pv-world" href={href.entry(entry.id)}>
            Otevřít záznam →
          </a>
        </>
      )}
    >
      {children ?? entry.name}
    </PreviewLink>
  );
}

export function MissingLink({ name, children }: { name: string; children?: ReactNode }) {
  return (
    <a href={href.newEntry(name)} className="link-missing" title={`Záznam „${name}“ zatím neexistuje – kliknutím ho založíte`}>
      {children ?? name}
    </a>
  );
}

/* ------------------------------------------------------------------ */
/* Markdown pro pravidla a pro svět                                    */
/* ------------------------------------------------------------------ */

export function RuleMarkdown({ src }: { src: string }) {
  return <Markdown src={src} renderLink={(t, label, key) => <RuleLink key={key} id={t}>{label ?? undefined}</RuleLink>} />;
}

export function WorldMarkdown({ src, selfId }: { src: string; selfId?: string }) {
  const { world, worldIndex } = useStore();
  const byId = new Map(world.map((e) => [e.id, e]));
  return (
    <Markdown
      src={src}
      renderLink={(target, label, key) => {
        const r = resolveLink(target, world);
        if (r.kind === 'world') return <WorldLink key={key} entry={r.entry}>{label ?? undefined}</WorldLink>;
        if (r.kind === 'rule') return <RuleLink key={key} id={r.rule.id}>{label ?? undefined}</RuleLink>;
        return <MissingLink key={key} name={r.name}>{label ?? undefined}</MissingLink>;
      }}
      renderText={(text, key) =>
        autolink(text, worldIndex.matchers, selfId).map((p, i) => {
          if (typeof p === 'string') return <span key={`${key}-${i}`}>{p}</span>;
          const e = byId.get(p.entryId);
          return e ? <WorldLink key={`${key}-${i}`} entry={e}>{p.text}</WorldLink> : <span key={`${key}-${i}`}>{p.text}</span>;
        })
      }
    />
  );
}
