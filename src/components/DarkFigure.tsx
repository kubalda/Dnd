import { useId, useMemo } from 'react';
import type { Character } from '../lib/character/calc';
import { buildDarkFigure, DARK_H, DARK_W } from '../lib/character/darkFigure';

/**
 * Malovaná postava v temném gotickém stylu, složená z dílů podle deníku.
 * SVG se skládá jen z vlastních tvarů a barev z tabulek (žádný text z deníku),
 * proto ho lze vložit jako hotový řetězec.
 */
export function DarkFigure({ c, armorOn, shieldOn, down }: { c: Character; armorOn?: boolean; shieldOn?: boolean; down?: boolean }) {
  const id = 'dk' + useId().replace(/[^a-z0-9]/gi, '');
  const { svg, traits } = useMemo(() => buildDarkFigure(c, { armorOn, shieldOn, id, down }), [c, armorOn, shieldOn, id, down]);
  return (
    <figure className={`hero-sprite dark-figure${down ? ' is-down' : ''}`}>
      <div className="hero-sprite-stage dark-stage">
        <svg viewBox={`0 0 ${DARK_W} ${DARK_H}`} role="img" aria-label={`Postava: ${traits.join(', ')}`} dangerouslySetInnerHTML={{ __html: svg }} />
      </div>
    </figure>
  );
}
