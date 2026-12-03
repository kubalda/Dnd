export function LogoMark({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <polygon points="32,3 57,17.5 57,46.5 32,61 7,46.5 7,17.5" fill="#9a1222" stroke="#c63a4a" strokeWidth="1.5" />
      <polygon points="32,15 48,43 16,43" fill="#fff" />
    </svg>
  );
}

export function Logo() {
  return (
    <a href="#/" className="logo" aria-label="Kodex – domů">
      <LogoMark />
      <span className="logo-text">Kodex</span>
    </a>
  );
}
