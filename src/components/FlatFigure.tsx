import { useId, useMemo } from 'react';
import type { Character } from '../lib/character/calc';
import { buildFlatFigure, FLAT_H, FLAT_W } from '../lib/character/flatFigure';

/**
 * Plochá vektorová postavička z deníku. SVG se skládá jen z vlastních tvarů
 * a barev z tabulek, žádný text z deníku do něj nejde.
 */
export function FlatFigure({ c, armorOn, shieldOn, down }: { c: Character; armorOn?: boolean; shieldOn?: boolean; down?: boolean }) {
  const id = 'ff' + useId().replace(/[^a-z0-9]/gi, '');
  const { svg, traits } = useMemo(() => buildFlatFigure(c, { armorOn, shieldOn, id, down }), [c, armorOn, shieldOn, id, down]);
  return (
    <figure className={`flat-figure${down ? ' is-down' : ''}`}>
      <svg viewBox={`0 0 ${FLAT_W} ${FLAT_H}`} role="img" aria-label={`Postava: ${traits.join(', ')}`} dangerouslySetInnerHTML={{ __html: svg }} />
    </figure>
  );
}
