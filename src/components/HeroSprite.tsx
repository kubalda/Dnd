import { useMemo } from 'react';
import type { Character } from '../lib/character/calc';
import { buildSprite, SPRITE_H, SPRITE_W } from '../lib/character/sprite';

/** Pixelová postavička vykreslená do SVG (každý pixel jeden čtvereček, ostré hrany). */
export function HeroSprite({ c, armorOn, shieldOn, down }: { c: Character; armorOn?: boolean; shieldOn?: boolean; down?: boolean }) {
  const { grid, traits } = useMemo(() => buildSprite(c, { armorOn, shieldOn }), [c, armorOn, shieldOn]);
  // řádky slijeme do delších obdélníků, ať SVG nemá tisíce prvků
  const rects: { x: number; y: number; w: number; c: string }[] = [];
  grid.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const col = row[x];
      if (!col) { x++; continue; }
      let w = 1;
      while (row[x + w] === col) w++;
      rects.push({ x, y, w, c: col });
      x += w;
    }
  });
  return (
    <figure className={`hero-sprite${down ? ' is-down' : ''}`}>
      <div className="hero-sprite-stage">
        <svg viewBox={`0 0 ${SPRITE_W} ${SPRITE_H}`} shapeRendering="crispEdges" role="img" aria-label={`Postavička: ${traits.join(', ')}`}>
          <ellipse cx={SPRITE_W / 2} cy={SPRITE_H - 3.5} rx={11} ry={1.6} fill="rgba(0,0,0,.35)" />
          {rects.map((r, i) => <rect key={i} x={r.x} y={r.y} width={r.w} height={1} fill={r.c} />)}
        </svg>
      </div>
      <figcaption>
        {traits.map((t) => <span key={t}>{t}</span>)}
      </figcaption>
    </figure>
  );
}
