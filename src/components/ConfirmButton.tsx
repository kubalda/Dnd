import { useEffect, useState, type ReactNode } from 'react';

/** Tlačítko s potvrzením ve stránce: první klik se zeptá, druhý provede akci. */
export function ConfirmButton({ children, confirmLabel, onConfirm, className = 'btn btn-danger' }: { children: ReactNode; confirmLabel: string; onConfirm: () => void; className?: string }) {
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    if (!asking) return;
    const t = window.setTimeout(() => setAsking(false), 5000);
    return () => window.clearTimeout(t);
  }, [asking]);
  if (!asking) return <button type="button" className={className} onClick={() => setAsking(true)}>{children}</button>;
  return (
    <span className="confirm-inline" role="group">
      <button type="button" className="btn btn-danger-solid" onClick={onConfirm} autoFocus>{confirmLabel}</button>
      <button type="button" className="btn" onClick={() => setAsking(false)}>Ne</button>
    </span>
  );
}
