/**
 * Stavební kameny ilustrovaných pozadí (SVG, viewBox 1600 × 600).
 * Vše je deterministické (seedovaný generátor), aby se scéna při
 * překreslení neměnila.
 */
import type { CSSProperties, ReactNode } from 'react';

export const W = 1600;
export const H = 600;

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let gid = 0;
/** Unikátní id pro gradienty v rámci jedné scény. */
export function useIds(prefix: string) {
  gid++;
  return (name: string) => `${prefix}-${name}-${gid}`;
}

const f = (n: number) => Math.round(n * 10) / 10;

/* ------------------------------------------------------------------ */

export function Sky({ id, stops }: { id: string; stops: [number, string][] }) {
  return (
    <>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          {stops.map(([o, c]) => (
            <stop key={o} offset={o} stopColor={c} />
          ))}
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#${id})`} />
    </>
  );
}

export function Glow({ id, cx, cy, r, color, opacity = 1, className }: { id: string; cx: number; cy: number; r: number; color: string; opacity?: number; className?: string }) {
  return (
    <>
      <defs>
        <radialGradient id={id}>
          <stop offset="0" stopColor={color} stopOpacity={opacity} />
          <stop offset="0.35" stopColor={color} stopOpacity={opacity * 0.45} />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle className={className} cx={cx} cy={cy} r={r} fill={`url(#${id})`} />
    </>
  );
}

export function Moon({ cx, cy, r, color = '#f6f1dc', glowId }: { cx: number; cy: number; r: number; color?: string; glowId: string }) {
  return (
    <g>
      <Glow id={glowId} cx={cx} cy={cy} r={r * 4.5} color="#fff6d8" opacity={0.55} className="anim-pulse" />
      <circle cx={cx} cy={cy} r={r} fill={color} />
      <circle cx={cx - r * 0.3} cy={cy - r * 0.2} r={r * 0.18} fill="#000" opacity="0.06" />
      <circle cx={cx + r * 0.25} cy={cy + r * 0.3} r={r * 0.26} fill="#000" opacity="0.05" />
      <circle cx={cx + r * 0.35} cy={cy - r * 0.35} r={r * 0.1} fill="#000" opacity="0.06" />
    </g>
  );
}

export function Stars({ seed, count, maxY = 300, color = '#fff' }: { seed: number; count: number; maxY?: number; color?: string }) {
  const r = rng(seed);
  return (
    <g>
      {Array.from({ length: count }, (_, i) => {
        const big = r() > 0.88;
        return (
          <circle
            key={i}
            className="anim-twinkle"
            style={{ animationDelay: `${f(r() * 6)}s`, animationDuration: `${f(2.5 + r() * 4)}s` }}
            cx={f(r() * W)}
            cy={f(Math.pow(r(), 1.4) * maxY)}
            r={big ? 1.8 : 0.6 + r() * 0.9}
            fill={color}
            opacity={0.4 + r() * 0.6}
          />
        );
      })}
    </g>
  );
}

/** Pohoří: vrcholy + zubatý hřeben, volitelně se sněhem. */
export function Mountains({
  seed, baseY, height, color, count = 7, snow, jag = 0.35, opacity = 1, snowColor = '#f4f6fb',
}: { seed: number; baseY: number; height: number; color: string; count?: number; snow?: boolean; jag?: number; opacity?: number; snowColor?: string }) {
  const r = rng(seed);
  const peaks: { x: number; y: number }[] = [];
  const step = W / (count - 1);
  for (let i = -1; i <= count; i++) {
    peaks.push({ x: i * step + (r() - 0.5) * step * 0.6, y: baseY - height * (0.45 + r() * 0.55) });
  }
  let d = `M -50 ${H} L ${f(peaks[0].x)} ${f(peaks[0].y)}`;
  const caps: string[] = [];
  for (let i = 1; i < peaks.length; i++) {
    const a = peaks[i - 1];
    const b = peaks[i];
    // sedlo mezi vrcholy
    const vx = (a.x + b.x) / 2 + (r() - 0.5) * step * 0.2;
    const vy = Math.max(a.y, b.y) + (baseY - Math.max(a.y, b.y)) * (0.3 + r() * 0.4);
    const segs = 4;
    for (let k = 1; k <= segs; k++) {
      const t = k / segs;
      d += ` L ${f(a.x + (vx - a.x) * t + (r() - 0.5) * 14)} ${f(a.y + (vy - a.y) * t + (r() - 0.5) * height * jag * 0.15)}`;
    }
    for (let k = 1; k <= segs; k++) {
      const t = k / segs;
      const x = vx + (b.x - vx) * t + (k < segs ? (r() - 0.5) * 14 : 0);
      const y = vy + (b.y - vy) * t + (k < segs ? (r() - 0.5) * height * jag * 0.15 : 0);
      d += ` L ${f(x)} ${f(y)}`;
    }
    if (snow) {
      const s = (baseY - b.y) * 0.28;
      caps.push(
        `M ${f(b.x)} ${f(b.y)} L ${f(b.x + s * 0.75)} ${f(b.y + s)} L ${f(b.x + s * 0.35)} ${f(b.y + s * 0.8)} L ${f(b.x + s * 0.1)} ${f(b.y + s * 1.1)} L ${f(b.x - s * 0.25)} ${f(b.y + s * 0.75)} L ${f(b.x - s * 0.7)} ${f(b.y + s * 0.95)} Z`,
      );
    }
  }
  d += ` L ${W + 50} ${H} Z`;
  return (
    <g opacity={opacity}>
      <path d={d} fill={color} />
      {snow && <path d={caps.join(' ')} fill={snowColor} opacity="0.85" />}
    </g>
  );
}

/** Mírné kopce (hladké křivky). */
export function Hills({ seed, baseY, amp, color, waves = 4, opacity = 1 }: { seed: number; baseY: number; amp: number; color: string; waves?: number; opacity?: number }) {
  const r = rng(seed);
  const n = waves * 2;
  const step = (W + 200) / n;
  let d = `M -100 ${f(baseY)}`;
  for (let i = 0; i < n; i++) {
    const x1 = -100 + step * (i + 0.5);
    const y1 = baseY - (i % 2 === 0 ? amp * (0.5 + r()) : -amp * 0.3 * r());
    const x2 = -100 + step * (i + 1);
    const y2 = baseY - amp * 0.3 * (r() - 0.5);
    d += ` Q ${f(x1)} ${f(y1)} ${f(x2)} ${f(y2)}`;
  }
  d += ` L ${W + 100} ${H} L -100 ${H} Z`;
  return <path d={d} fill={color} opacity={opacity} />;
}

/** Mlha: rozmazané elipsy pomalu plující do stran. */
export function Mist({ y, color = '#fff', opacity = 0.35, seed = 1, count = 5, height = 60, blurId }: { y: number; color?: string; opacity?: number; seed?: number; count?: number; height?: number; blurId: string }) {
  const r = rng(seed);
  return (
    <g opacity={opacity}>
      <defs>
        <filter id={blurId} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="22" />
        </filter>
      </defs>
      <g filter={`url(#${blurId})`}>
        {Array.from({ length: count }, (_, i) => (
          <ellipse
            key={i}
            className={i % 2 ? 'anim-drift' : 'anim-drift-rev'}
            style={{ animationDuration: `${f(40 + r() * 40)}s`, animationDelay: `${f(-r() * 40)}s` }}
            cx={f((i / count) * W * 1.1 + r() * 200 - 100)}
            cy={f(y + (r() - 0.5) * height * 0.6)}
            rx={f(260 + r() * 220)}
            ry={f(height * (0.5 + r() * 0.5))}
            fill={color}
          />
        ))}
      </g>
    </g>
  );
}

export function Clouds({ seed, y, color, count = 5, opacity = 0.8, spread = 80 }: { seed: number; y: number; color: string; count?: number; opacity?: number; spread?: number }) {
  const r = rng(seed);
  return (
    <g opacity={opacity}>
      {Array.from({ length: count }, (_, i) => {
        const cx = (i + r() * 0.8) * (W / count);
        const cy = y + (r() - 0.5) * spread;
        const s = 0.7 + r() * 0.8;
        return (
          <g key={i} className="anim-drift" style={{ animationDuration: `${f(60 + r() * 60)}s`, animationDelay: `${f(-r() * 60)}s` }}>
            <ellipse cx={f(cx)} cy={f(cy)} rx={f(110 * s)} ry={f(18 * s)} fill={color} />
            <ellipse cx={f(cx - 40 * s)} cy={f(cy - 10 * s)} rx={f(55 * s)} ry={f(20 * s)} fill={color} />
            <ellipse cx={f(cx + 30 * s)} cy={f(cy - 14 * s)} rx={f(60 * s)} ry={f(24 * s)} fill={color} />
          </g>
        );
      })}
    </g>
  );
}

/** Jehličnany nebo listnáče podél linie. */
export function Trees({
  seed, baseY, color, count = 40, minH = 40, maxH = 110, kind = 'pine', x0 = -40, x1 = W + 40, jitterY = 10,
}: { seed: number; baseY: number; color: string; count?: number; minH?: number; maxH?: number; kind?: 'pine' | 'round' | 'dead'; x0?: number; x1?: number; jitterY?: number }) {
  const r = rng(seed);
  const shapes: string[] = [];
  for (let i = 0; i < count; i++) {
    const x = x0 + ((x1 - x0) * (i + r() * 0.9)) / count;
    const h = minH + r() * (maxH - minH);
    const by = baseY + (r() - 0.5) * jitterY;
    const w = h * (kind === 'pine' ? 0.32 : 0.5);
    if (kind === 'pine') {
      let d = `M ${f(x)} ${f(by - h)}`;
      const tiers = 4;
      for (let t = 1; t <= tiers; t++) {
        const ty = by - h + (h * 0.9 * t) / tiers;
        const tw = (w * t) / tiers;
        d += ` L ${f(x + tw)} ${f(ty)} L ${f(x + tw * 0.45)} ${f(ty - h * 0.06)}`;
      }
      d += ` L ${f(x + w * 0.1)} ${f(by - h * 0.06)} L ${f(x + w * 0.1)} ${f(by + 4)} L ${f(x - w * 0.1)} ${f(by + 4)} L ${f(x - w * 0.1)} ${f(by - h * 0.06)}`;
      for (let t = tiers; t >= 1; t--) {
        const ty = by - h + (h * 0.9 * t) / tiers;
        const tw = (w * t) / tiers;
        d += ` L ${f(x - tw * 0.45)} ${f(ty - h * 0.06)} L ${f(x - tw)} ${f(ty)}`;
      }
      shapes.push(d + ' Z');
    } else if (kind === 'round') {
      const cr = w * 0.55;
      shapes.push(
        `M ${f(x - 3)} ${f(by + 4)} L ${f(x - 3)} ${f(by - h * 0.45)} L ${f(x + 3)} ${f(by - h * 0.45)} L ${f(x + 3)} ${f(by + 4)} Z ` +
          circlePath(x, by - h + cr, cr) + ' ' + circlePath(x - cr * 0.6, by - h + cr * 1.6, cr * 0.75) + ' ' + circlePath(x + cr * 0.6, by - h + cr * 1.5, cr * 0.8),
      );
    } else {
      // suchý strom
      let d = `M ${f(x - 4)} ${f(by + 4)} L ${f(x - 2)} ${f(by - h)} L ${f(x + 2)} ${f(by - h)} L ${f(x + 4)} ${f(by + 4)} Z`;
      for (let b = 0; b < 4; b++) {
        const yy = by - h * (0.35 + b * 0.15);
        const dir = b % 2 ? 1 : -1;
        const len = h * (0.25 + r() * 0.2);
        d += ` M ${f(x)} ${f(yy)} L ${f(x + dir * len)} ${f(yy - len * 0.6)} L ${f(x + dir * len * 1.04)} ${f(yy - len * 0.55)} L ${f(x)} ${f(yy + 5)} Z`;
      }
      shapes.push(d);
    }
  }
  return <path d={shapes.join(' ')} fill={color} />;
}

function circlePath(cx: number, cy: number, r: number) {
  return `M ${f(cx - r)} ${f(cy)} a ${f(r)} ${f(r)} 0 1 0 ${f(r * 2)} 0 a ${f(r)} ${f(r)} 0 1 0 ${f(-r * 2)} 0 Z`;
}

/** Hrad: věže se zuby, okna svítí. */
export function Castle({ x, baseY, scale = 1, color, windowColor = '#ffcf6b' }: { x: number; baseY: number; scale?: number; color: string; windowColor?: string }) {
  const s = scale;
  const tower = (tx: number, w: number, h: number, roof = false) => {
    const top = baseY - h * s;
    const l = x + tx * s;
    const ww = w * s;
    let d = `M ${f(l)} ${f(baseY)} L ${f(l)} ${f(top)}`;
    if (roof) {
      d += ` L ${f(l - 4 * s)} ${f(top)} L ${f(l + ww / 2)} ${f(top - w * 1.1 * s)} L ${f(l + ww + 4 * s)} ${f(top)} L ${f(l + ww)} ${f(top)}`;
    } else {
      const n = Math.max(3, Math.round(w / 9));
      const cw = ww / (n * 2 - 1);
      for (let i = 0; i < n * 2 - 1; i++) {
        const cx = l + cw * i;
        if (i % 2 === 0) d += ` L ${f(cx)} ${f(top - 8 * s)} L ${f(cx + cw)} ${f(top - 8 * s)} L ${f(cx + cw)} ${f(top)}`;
        else d += ` L ${f(cx + cw)} ${f(top)}`;
      }
    }
    d += ` L ${f(l + ww)} ${f(baseY)} Z`;
    return d;
  };
  const parts = [
    tower(-150, 210, 70), // hradby
    tower(-175, 40, 130, true),
    tower(-60, 60, 190),
    tower(10, 34, 250, true),
    tower(50, 70, 150),
    tower(110, 40, 115, true),
  ];
  const win = (wx: number, wy: number) => (
    <rect key={`${wx}-${wy}`} className="anim-flicker" style={{ animationDelay: `${(wx * 7 + wy) % 5}s` }} x={f(x + wx * s)} y={f(baseY - wy * s)} width={f(5 * s)} height={f(10 * s)} rx={f(2.5 * s)} fill={windowColor} />
  );
  return (
    <g>
      <path d={parts.join(' ')} fill={color} />
      {[
        [-40, 150], [-24, 120], [22, 215], [22, 180], [72, 120], [-160, 100], [120, 90], [-110, 50], [-80, 45],
      ].map(([a, b]) => win(a, b))}
      {/* praporec */}
      <path className="anim-wave" d={`M ${f(x + 27 * s)} ${f(baseY - 290 * s)} l 0 ${f(-36 * s)} l ${f(26 * s)} ${f(8 * s)} l ${f(-26 * s)} ${f(8 * s)} Z`} fill="#9a1222" />
    </g>
  );
}

/** Kouzelnická věž s knihovnou a levitujícími knihami. */
export function WizardTower({ x, baseY, scale = 1, color, glow = '#9fd6ff' }: { x: number; baseY: number; scale?: number; color: string; glow?: string }) {
  const s = scale;
  const X = (n: number) => f(x + n * s);
  const Y = (n: number) => f(baseY - n * s);
  const d = `M ${X(-55)} ${Y(0)} L ${X(-42)} ${Y(300)} L ${X(-58)} ${Y(305)} L ${X(-58)} ${Y(320)} L ${X(58)} ${Y(320)} L ${X(58)} ${Y(305)} L ${X(42)} ${Y(300)} L ${X(55)} ${Y(0)} Z
    M ${X(-66)} ${Y(320)} L ${X(0)} ${Y(440)} L ${X(66)} ${Y(320)} Z
    M ${X(30)} ${Y(180)} L ${X(95)} ${Y(190)} L ${X(95)} ${Y(140)} L ${X(40)} ${Y(130)} Z
    M ${X(85)} ${Y(190)} L ${X(118)} ${Y(240)} L ${X(105)} ${Y(190)} Z`;
  return (
    <g>
      <path d={d} fill={color} />
      {/* okna knihovny – police s knihami */}
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={X(-16)} y={Y(270 - i * 80)} width={f(32 * s)} height={f(46 * s)} rx={f(16 * s)} fill="#ffd77a" className="anim-flicker" style={{ animationDelay: `${i}s` }} />
          {[0, 1, 2, 3, 4, 5].map((b) => (
            <rect key={b} x={f(x + (-12 + b * 4.2) * s)} y={Y(242 - i * 80)} width={f(3 * s)} height={f((10 + ((b * 7) % 5)) * s)} fill="#5a2a14" opacity="0.8" />
          ))}
        </g>
      ))}
      <rect x={X(55)} y={Y(178)} width={f(14 * s)} height={f(22 * s)} rx={f(7 * s)} fill="#ffd77a" />
      {/* koule na špici */}
      <Glow id={`orb-${x}`} cx={x} cy={baseY - 455 * s} r={60 * s} color={glow} opacity={0.9} className="anim-pulse" />
      <circle cx={x} cy={baseY - 455 * s} r={7 * s} fill="#eaf7ff" />
      {/* levitující knihy */}
      {[
        [-140, 330, 0], [120, 360, 1.5], [-95, 420, 3], [160, 260, 2.2],
      ].map(([bx, by, delay], i) => (
        <g key={i} className="anim-float" style={{ animationDelay: `${delay}s` }}>
          <path d={`M ${X(bx)} ${Y(by)} l ${f(16 * s)} ${f(-5 * s)} l ${f(16 * s)} ${f(5 * s)} l 0 ${f(14 * s)} l ${f(-16 * s)} ${f(-5 * s)} l ${f(-16 * s)} ${f(5 * s)} Z`} fill="#f3e6c4" opacity="0.9" />
          <path d={`M ${X(bx + 16)} ${Y(by + 5)} l 0 ${f(14 * s)}`} stroke="#7a4a20" strokeWidth={f(1.5 * s)} />
        </g>
      ))}
    </g>
  );
}

/** Řada střech se štíty a komíny (noční město). */
export function Roofs({ seed, baseY, color, count = 12, minH = 60, maxH = 150, litColor = '#ffcf6b', litChance = 0.4, x0 = -20, x1 = W + 20 }: { seed: number; baseY: number; color: string; count?: number; minH?: number; maxH?: number; litColor?: string; litChance?: number; x0?: number; x1?: number }) {
  const r = rng(seed);
  const step = (x1 - x0) / count;
  let d = `M ${x0} ${H}`;
  const windows: { x: number; y: number; d: number }[] = [];
  for (let i = 0; i < count; i++) {
    const l = x0 + i * step;
    const wallH = minH + r() * (maxH - minH);
    const top = baseY - wallH;
    const roofH = 30 + r() * 50;
    d += ` L ${f(l)} ${f(top)} L ${f(l + step / 2)} ${f(top - roofH)} L ${f(l + step)} ${f(top)}`;
    if (r() > 0.4) {
      const cx = l + step * (0.6 + r() * 0.2);
      const cy = top - roofH * 0.55;
      d += ` M ${f(cx)} ${f(cy + 10)} L ${f(cx)} ${f(cy - 24)} L ${f(cx + 10)} ${f(cy - 24)} L ${f(cx + 10)} ${f(cy + 10)} Z M ${f(l + step)} ${f(top)}`;
    }
    for (let k = 0; k < 3; k++) if (r() < litChance) windows.push({ x: l + step * (0.2 + k * 0.25), y: top + 18 + r() * (wallH - 40), d: r() * 5 });
  }
  d += ` L ${x1} ${H} Z`;
  return (
    <g>
      <path d={d} fill={color} />
      {windows.map((w, i) => (
        <rect key={i} className="anim-flicker" style={{ animationDelay: `${f(w.d)}s` }} x={f(w.x)} y={f(w.y)} width="9" height="13" fill={litColor} opacity="0.9" />
      ))}
    </g>
  );
}

/** Chrám se sloupovím. */
export function Temple({ x, baseY, scale = 1, color }: { x: number; baseY: number; scale?: number; color: string }) {
  const s = scale;
  const X = (n: number) => f(x + n * s);
  const Y = (n: number) => f(baseY - n * s);
  let d = `M ${X(-170)} ${Y(0)} L ${X(-170)} ${Y(14)} L ${X(-160)} ${Y(14)} L ${X(-160)} ${Y(26)} L ${X(160)} ${Y(26)} L ${X(160)} ${Y(14)} L ${X(170)} ${Y(14)} L ${X(170)} ${Y(0)} Z`;
  for (let i = 0; i < 8; i++) {
    const cx = -140 + i * 40;
    d += ` M ${X(cx)} ${Y(26)} L ${X(cx)} ${Y(150)} L ${X(cx + 16)} ${Y(150)} L ${X(cx + 16)} ${Y(26)} Z`;
  }
  d += ` M ${X(-158)} ${Y(150)} L ${X(158)} ${Y(150)} L ${X(158)} ${Y(168)} L ${X(-158)} ${Y(168)} Z M ${X(-165)} ${Y(168)} L ${X(0)} ${Y(225)} L ${X(165)} ${Y(168)} Z`;
  return <path d={d} fill={color} />;
}

/** Pagoda kláštera na útesu. */
export function Pagoda({ x, baseY, scale = 1, color, lit = '#ffb75e' }: { x: number; baseY: number; scale?: number; color: string; lit?: string }) {
  const s = scale;
  const X = (n: number) => f(x + n * s);
  const Y = (n: number) => f(baseY - n * s);
  let d = '';
  const tiers = 4;
  for (let t = 0; t < tiers; t++) {
    const w = 80 - t * 14;
    const y0 = t * 60;
    d += ` M ${X(-w * 0.6)} ${Y(y0)} L ${X(-w * 0.6)} ${Y(y0 + 38)} L ${X(w * 0.6)} ${Y(y0 + 38)} L ${X(w * 0.6)} ${Y(y0)} Z`;
    d += ` M ${X(-w - 18)} ${Y(y0 + 34)} Q ${X(-w * 0.5)} ${Y(y0 + 44)} ${X(0)} ${Y(y0 + 62)} Q ${X(w * 0.5)} ${Y(y0 + 44)} ${X(w + 18)} ${Y(y0 + 34)} Q ${X(w * 0.5)} ${Y(y0 + 40)} ${X(0)} ${Y(y0 + 46)} Q ${X(-w * 0.5)} ${Y(y0 + 40)} ${X(-w - 18)} ${Y(y0 + 34)} Z`;
  }
  d += ` M ${X(-2)} ${Y(tiers * 60)} L ${X(0)} ${Y(tiers * 60 + 50)} L ${X(2)} ${Y(tiers * 60)} Z`;
  return (
    <g>
      <path d={d} fill={color} />
      {[0, 1, 2].map((t) => (
        <rect key={t} className="anim-flicker" style={{ animationDelay: `${t * 1.3}s` }} x={X(-8)} y={Y(t * 60 + 30)} width={f(16 * s)} height={f(20 * s)} fill={lit} opacity="0.85" />
      ))}
    </g>
  );
}

/** Drak v letu s mávajícími křídly. */
export function Dragon({ x, y, scale = 1, color, flip = false }: { x: number; y: number; scale?: number; color: string; flip?: boolean }) {
  const body =
    'M -200 14 Q -150 -2 -100 6 Q -55 -12 -10 -10 Q 40 -18 78 -26 Q 100 -44 122 -54 Q 138 -60 152 -56 L 180 -50 L 166 -44 L 176 -40 L 150 -38 Q 132 -34 120 -28 Q 100 -10 66 6 Q 30 22 -10 20 Q -60 20 -100 18 Q -150 24 -200 14 Z ' +
    'M 138 -58 L 126 -78 L 146 -58 Z M 130 -56 L 112 -70 L 134 -54 Z ' +
    'M -200 14 L -222 2 L -214 16 L -226 28 Z ' +
    'M -40 16 L -52 44 L -40 42 L -26 18 Z M 34 8 L 42 34 L 50 32 L 48 6 Z';
  const wing =
    'M 0 0 L -30 -60 L -88 -130 Q -84 -98 -104 -82 Q -76 -74 -96 -48 Q -64 -44 -74 -18 Q -40 -22 -36 -6 Q -18 -10 -12 4 Z';
  const bones = 'M 0 0 L -30 -60 L -88 -130 M -30 -60 L -104 -82 M -30 -60 L -96 -48 M -30 -60 L -74 -18';
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale})`}>
      <g className="anim-glide">
        <g transform="translate(10 -14) scale(0.8)" opacity="0.75">
          <g className="anim-flap" style={{ animationDelay: '-0.15s' }}>
            <path d={wing} fill={color} />
          </g>
        </g>
        <path d={body} fill={color} />
        <g transform="translate(22 -12)">
          <g className="anim-flap">
            <path d={wing} fill={color} />
            <path d={bones} stroke="#000" strokeOpacity="0.25" strokeWidth="2" fill="none" />
          </g>
        </g>
      </g>
    </g>
  );
}

/** Ohnivé jazyky u spodního okraje. */
export function Flames({ seed, baseY, count = 22, height = 140, colors = ['#7a0d0d', '#d1360f', '#ff8a1f', '#ffd35a'] }: { seed: number; baseY: number; count?: number; height?: number; colors?: string[] }) {
  const r = rng(seed);
  const flames = Array.from({ length: count }, (_, i) => {
    const x = (i + r() * 0.8) * (W / count);
    const h = height * (0.5 + r() * 0.7);
    const w = 40 + r() * 50;
    return { x, h, w, delay: r() * 2, dur: 0.8 + r() * 0.9 };
  });
  return (
    <g>
      {colors.map((c, li) => (
        <g key={c}>
          {flames.map((fl, i) => {
            const k = 1 - li * 0.22;
            const h = fl.h * k;
            const w = fl.w * k;
            return (
              <path
                key={i}
                className="anim-flame"
                style={{ animationDelay: `${f(fl.delay + li * 0.1)}s`, animationDuration: `${f(fl.dur)}s`, transformOrigin: `${f(fl.x)}px ${baseY}px` }}
                d={`M ${f(fl.x - w / 2)} ${baseY} Q ${f(fl.x - w * 0.5)} ${f(baseY - h * 0.5)} ${f(fl.x + w * 0.1)} ${f(baseY - h)} Q ${f(fl.x + w * 0.05)} ${f(baseY - h * 0.55)} ${f(fl.x + w / 2)} ${baseY} Z`}
                fill={c}
              />
            );
          })}
        </g>
      ))}
    </g>
  );
}

/** Stoupající jiskry / padající sníh / světlušky. */
export function Particles({ seed, count, kind, color, area = [0, 0, W, H] }: { seed: number; count: number; kind: 'sparks' | 'snow' | 'fireflies' | 'dust' | 'rain'; color: string; area?: [number, number, number, number] }) {
  const r = rng(seed);
  const cls = { sparks: 'anim-rise', snow: 'anim-fall', fireflies: 'anim-firefly', dust: 'anim-dust', rain: 'anim-rain' }[kind];
  return (
    <g>
      {Array.from({ length: count }, (_, i) => {
        const x = area[0] + r() * (area[2] - area[0]);
        const y = area[1] + r() * (area[3] - area[1]);
        const style: CSSProperties = { animationDelay: `${f(-r() * 8)}s`, animationDuration: `${f((kind === 'snow' ? 7 : kind === 'rain' ? 0.9 : 3) + r() * 5)}s` };
        if (kind === 'rain') return <line key={i} className={cls} style={style} x1={f(x)} y1={f(y)} x2={f(x - 8)} y2={f(y + 26)} stroke={color} strokeWidth="1.2" opacity="0.5" />;
        const rad = kind === 'sparks' ? 1 + r() * 2.2 : kind === 'snow' ? 1.2 + r() * 2.5 : kind === 'dust' ? 0.8 + r() * 1.6 : 1.6 + r() * 1.6;
        return <circle key={i} className={cls} style={style} cx={f(x)} cy={f(y)} r={f(rad)} fill={color} />;
      })}
    </g>
  );
}

/** Ohnivá koule – vrstvené radiální gradienty. */
export function Fireball({ cx, cy, r, idp }: { cx: number; cy: number; r: number; idp: string }) {
  return (
    <g className="anim-pulse-big" style={{ transformOrigin: `${cx}px ${cy}px` }}>
      <defs>
        <radialGradient id={`${idp}-core`}>
          <stop offset="0" stopColor="#fffbe6" />
          <stop offset="0.25" stopColor="#ffe27a" />
          <stop offset="0.55" stopColor="#ff8a1f" />
          <stop offset="0.85" stopColor="#c62a0c" stopOpacity="0.8" />
          <stop offset="1" stopColor="#7a0d0d" stopOpacity="0" />
        </radialGradient>
      </defs>
      <Glow id={`${idp}-halo`} cx={cx} cy={cy} r={r * 3.2} color="#ff7a1a" opacity={0.7} />
      {/* ohnivý ohon */}
      <path d={`M ${cx - r * 0.7} ${cy - r * 0.6} Q ${cx - r * 3} ${cy - r * 2.2} ${cx - r * 4.6} ${cy - r * 2.2} Q ${cx - r * 2.6} ${cy - r * 1.2} ${cx - r * 0.8} ${cy + r * 0.6} Z`} fill="#ff8a1f" opacity="0.55" />
      <path d={`M ${cx - r * 0.5} ${cy - r * 0.3} Q ${cx - r * 2.2} ${cy - r * 1.4} ${cx - r * 3.4} ${cy - r * 1.6} Q ${cx - r * 2} ${cy - r * 0.6} ${cx - r * 0.6} ${cy + r * 0.4} Z`} fill="#ffd35a" opacity="0.6" />
      <circle cx={cx} cy={cy} r={r * 1.25} fill={`url(#${idp}-core)`} />
      <circle cx={cx} cy={cy} r={r * 0.55} fill="#fff6cf" opacity="0.9" />
    </g>
  );
}

/** Velká rudá k20 (projekce dvacetistěnu). */
export function D20({ cx, cy, r, glowId, className }: { cx: number; cy: number; r: number; glowId?: string; className?: string }) {
  const P = (deg: number, rr = r) => [cx + rr * Math.cos((deg * Math.PI) / 180), cy + rr * Math.sin((deg * Math.PI) / 180)] as const;
  const O = [-90, -30, 30, 90, 150, 210].map((d) => P(d));
  const IT = P(-90, r * 0.52);
  const IL = P(150, r * 0.52);
  const IR = P(30, r * 0.52);
  const poly = (pts: (readonly [number, number])[], fill: string, key: string) => (
    <polygon key={key} points={pts.map(([a, b]) => `${f(a)},${f(b)}`).join(' ')} fill={fill} stroke="#ffd9c9" strokeOpacity="0.35" strokeWidth={r * 0.012} strokeLinejoin="round" />
  );
  const facets: [(readonly [number, number])[], string][] = [
    [[IT, O[5], O[0]], '#c8283a'],
    [[IT, O[0], O[1]], '#b51f31'],
    [[IT, O[1], IR], '#9a1222'],
    [[IR, O[1], O[2]], '#7e0d1b'],
    [[IR, O[2], O[3]], '#6a0915'],
    [[IR, O[3], IL], '#7a0c1a'],
    [[IL, O[3], O[4]], '#8a1020'],
    [[IL, O[4], O[5]], '#a8192b'],
    [[IL, O[5], IT], '#c22536'],
    [[IT, IL, IR], '#d8394a'],
  ];
  return (
    <g className={className}>
      {glowId && <Glow id={glowId} cx={cx} cy={cy} r={r * 2.4} color="#ff3b3b" opacity={0.45} className="anim-pulse" />}
      {facets.map(([pts, c], i) => poly(pts, c, String(i)))}
      <text x={cx} y={cy + r * 0.13} textAnchor="middle" fontFamily="Alegreya, serif" fontWeight="800" fontSize={r * 0.34} fill="#fff" opacity="0.95">
        20
      </text>
    </g>
  );
}

export function Group({ children, className, opacity }: { children: ReactNode; className?: string; opacity?: number }) {
  return (
    <g className={className} opacity={opacity}>
      {children}
    </g>
  );
}
