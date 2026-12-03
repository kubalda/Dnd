import type { ReactNode } from 'react';
import { SceneSvg, SCENE_LABELS, type SceneId } from '../scenes/scenes';

export function Hero({ scene, title, kicker, subtitle, children, tall }: { scene: SceneId; title: ReactNode; kicker?: ReactNode; subtitle?: ReactNode; children?: ReactNode; tall?: boolean }) {
  return (
    <header className={`hero${tall ? ' hero-tall' : ''}`} data-scene={scene}>
      <div className="hero-scene" key={scene}>
        <SceneSvg scene={scene} />
      </div>
      <div className="hero-shade" />
      <div className="hero-inner">
        {kicker && <div className="hero-kicker">{kicker}</div>}
        <h1 className="hero-title">{title}</h1>
        {subtitle && <p className="hero-sub">{subtitle}</p>}
        {children}
      </div>
      <span className="sr-only">Pozadí: {SCENE_LABELS[scene]}</span>
    </header>
  );
}
