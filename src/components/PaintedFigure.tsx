import { useId, useMemo } from 'react';
import type { Character } from '../lib/character/calc';
import { buildPaintedFigure, PAINT_H, PAINT_W, type LayerMap } from '../lib/character/paintedFigure';

declare global {
  interface Window {
    /** hotové malované vrstvy (klíč vrstvy → adresa obrázku), vkládá je sestavení */
    __KODEX_VRSTVY?: LayerMap;
  }
}

/**
 * Skládací malovaná postava. SVG se skládá z vlastních tvarů, barev z tabulek
 * a adres obrázků vrstev (ošetřených), žádný text z deníku do něj nejde.
 */
export function PaintedFigure({ c, armorOn, shieldOn, down }: { c: Character; armorOn?: boolean; shieldOn?: boolean; down?: boolean }) {
  const id = 'pf' + useId().replace(/[^a-z0-9]/gi, '');
  const images = typeof window !== 'undefined' ? window.__KODEX_VRSTVY : undefined;
  const { svg, traits } = useMemo(() => buildPaintedFigure(c, { armorOn, shieldOn, id, down, images }), [c, armorOn, shieldOn, id, down, images]);
  return (
    <figure className={`hero-sprite painted-figure${down ? ' is-down' : ''}`}>
      <div className="hero-sprite-stage painted-stage">
        <svg viewBox={`0 0 ${PAINT_W} ${PAINT_H}`} role="img" aria-label={`Postava: ${traits.join(', ')}`} dangerouslySetInnerHTML={{ __html: svg }} />
      </div>
    </figure>
  );
}
