/* Ilustrace kouzel: motiv (co kouzlo dělá) × živel (jakou barvu má energie). Konstantní SVG, žádná data od uživatele. */

export type Energy = 'fire' | 'cold' | 'lightning' | 'thunder' | 'acid' | 'poison' | 'necrotic' | 'radiant' | 'force' | 'psychic' | 'nature' | 'water' | 'earth' | 'air' | 'shadow' | 'arcane';
interface Pal { a: string; b: string; d: string; g: string }

export const PAL: Record<Energy, Pal> = {
  fire: { a: '#ff6a1e', b: '#ffd34a', d: '#b8231a', g: '#ff8a1e' },
  cold: { a: '#7fd8ff', b: '#e8f8ff', d: '#2a7fc0', g: '#5fd4ff' },
  lightning: { a: '#ffe14a', b: '#fffbd0', d: '#c99325', g: '#ffe36a' },
  thunder: { a: '#6f9cff', b: '#d6e2ff', d: '#2b4fae', g: '#8fb3ff' },
  acid: { a: '#7fd43a', b: '#d8ff9a', d: '#3f7a1a', g: '#8be04a' },
  poison: { a: '#9a5ce0', b: '#e0c8ff', d: '#4b2390', g: '#b07af0' },
  necrotic: { a: '#4fae5a', b: '#b8ffb0', d: '#14301a', g: '#5fbf6a' },
  radiant: { a: '#ffd84a', b: '#fffbe0', d: '#c98a12', g: '#ffe98a' },
  force: { a: '#a77cf2', b: '#ecdfff', d: '#5226a8', g: '#b48af0' },
  psychic: { a: '#ff6fc4', b: '#ffd8f0', d: '#a3206e', g: '#ff8ad1' },
  nature: { a: '#5fb84a', b: '#c8f0a0', d: '#2c6a22', g: '#7dff8a' },
  water: { a: '#3fa3e8', b: '#c9ecff', d: '#1a5a9a', g: '#5fc4ff' },
  earth: { a: '#b07a44', b: '#e8c48a', d: '#5b3a1c', g: '#e0a860' },
  air: { a: '#bfe6f2', b: '#ffffff', d: '#5f9ab0', g: '#d9f4ff' },
  shadow: { a: '#4a3a6e', b: '#a898d0', d: '#160f26', g: '#6a4fa0' },
  arcane: { a: '#9a6cf0', b: '#e6d8ff', d: '#4a1f9a', g: '#b48af0' },
};

const sparks = '<g class="no" fill="#fff"><path d="M18 22 l2 6 6 2 -6 2 -2 6 -2 -6 -6 -2 6 -2z"/><path d="M142 30 l1.5 4 4 1.5 -4 1.5 -1.5 4 -1.5 -4 -4 -1.5 4 -1.5z"/><path d="M136 96 l1.5 4 4 1.5 -4 1.5 -1.5 4 -1.5 -4 -4 -1.5 4 -1.5z"/></g>';
const glow = (c: string) => `<circle class="no" cx="80" cy="62" r="56" fill="${c}" opacity=".25"/><circle class="no" cx="80" cy="62" r="36" fill="${c}" opacity=".3"/>`;
/** silná obrysová čára s barevným jádrem */
const line = (d: string, c: string, w = 6) => `<path d="${d}" fill="none" style="stroke:#120d08;stroke-width:${w + 6}"/><path class="no" d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const star = (x: number, y: number, r: number, c: string) =>
  `<path class="no" d="M${x} ${y - r}L${x + r * 0.28} ${y - r * 0.28}L${x + r} ${y}L${x + r * 0.28} ${y + r * 0.28}L${x} ${y + r}L${x - r * 0.28} ${y + r * 0.28}L${x - r} ${y}L${x - r * 0.28} ${y - r * 0.28}Z" fill="${c}"/>`;
const flameAt = (x: number, y: number, s: number, p: Pal) =>
  `<path d="M${x} ${y - 40 * s}C${x + 14 * s} ${y - 18 * s} ${x + 22 * s} ${y - 8 * s} ${x + 18 * s} ${y + 6 * s}C${x + 14 * s} ${y + 18 * s} ${x - 14 * s} ${y + 18 * s} ${x - 18 * s} ${y + 6 * s}C${x - 22 * s} ${y - 8 * s} ${x - 8 * s} ${y - 14 * s} ${x} ${y - 40 * s}Z" fill="${p.a}"/>` +
  `<path class="no" d="M${x} ${y - 18 * s}C${x + 8 * s} ${y - 6 * s} ${x + 10 * s} ${y} ${x + 8 * s} ${y + 6 * s}C${x + 5 * s} ${y + 12 * s} ${x - 5 * s} ${y + 12 * s} ${x - 8 * s} ${y + 6 * s}C${x - 10 * s} ${y} ${x - 4 * s} ${y - 6 * s} ${x} ${y - 18 * s}Z" fill="${p.b}"/>`;
const handPath = 'M48 122 L48 74 C48 66 58 66 58 74 L58 40 C58 32 68 32 68 40 L68 66 L68 30 C68 22 80 22 80 30 L80 66 L80 34 C80 26 92 26 92 34 L92 70 L92 52 C92 44 104 44 104 52 L104 92 C104 110 92 122 76 122Z';
const person = (x: number, y: number, s: number, fill: string, extra = '') =>
  `<g transform="translate(${x} ${y}) scale(${s})"${extra}><circle cx="0" cy="-34" r="12" fill="${fill}"/><path d="M-20 22 C-20 -6 -12 -18 0 -18 C12 -18 20 -6 20 22Z" fill="${fill}"/></g>`;

type Motif = (p: Pal) => string;
const M_NOTE: Motif = (p) => `<path d="M52 98 L52 30 L118 18 L118 84" fill="none" style="stroke:#120d08;stroke-width:10"/><path class="no" d="M52 98 L52 30 L118 18 L118 84" fill="none" stroke="${p.a}" stroke-width="5"/><ellipse cx="40" cy="100" rx="16" ry="12" fill="${p.a}"/><ellipse cx="106" cy="86" rx="16" ry="12" fill="${p.a}"/>`;

const M: Record<string, Motif> = {
  flame: (p) => flameAt(80, 70, 1.5, p) + `<path class="no" d="M80 76C84 84 86 90 84 96C82 100 78 100 76 96C74 90 78 86 80 76Z" fill="#fff"/>`,
  bolt: (p) => line('M24 108 L118 30', p.d, 10) + line('M24 108 L118 30', p.a, 5) + `<circle cx="120" cy="28" r="16" fill="${p.a}"/><circle class="no" cx="120" cy="28" r="8" fill="${p.b}"/>` +
    line('M40 112 L56 100 M30 96 L46 88', p.b, 3),
  arrow: (p) => line('M26 110 L114 32', '#8a5a2a', 5) + `<path d="M104 26 L132 16 L124 44Z" fill="${p.a}"/><path d="M26 110 L22 96 L34 102Z M26 110 L40 114 L34 102Z" fill="${p.b}"/>` + flameAt(126, 34, 0.55, p),
  ray: (p) => `<path d="M30 100 L140 22 L148 34 L42 112Z" fill="${p.a}"/><path class="no" d="M36 102 L142 28 L144 32 L40 106Z" fill="${p.b}"/>` + `<path d="M${handPath.slice(1)}" fill="#e8c4a0" transform="translate(-24 18) scale(.6) rotate(-35 76 76)"/>` + star(142, 26, 12, '#fff'),
  orb: (p) => `<circle cx="80" cy="62" r="40" fill="${p.a}"/><circle class="no" cx="80" cy="62" r="26" fill="${p.b}" opacity=".7"/><circle class="no" cx="66" cy="48" r="10" fill="#fff" opacity=".8"/>` +
    [0, 1, 2, 3, 4, 5].map((i) => star(80 + 54 * Math.cos(i * 1.05 + 0.3), 62 + 50 * Math.sin(i * 1.05 + 0.3), 7, p.b)).join(''),
  burst: (p) => `<path d="M80 6 L92 40 L128 22 L112 56 L150 66 L112 78 L128 112 L92 92 L80 124 L68 92 L32 112 L48 78 L10 66 L48 56 L32 22 L68 40Z" fill="${p.a}"/><circle class="no" cx="80" cy="64" r="22" fill="${p.b}"/><circle class="no" cx="80" cy="64" r="10" fill="#fff"/>`,
  cone: (p) => `<path d="M58 82 L150 22 L150 120Z" fill="${p.a}" opacity=".9"/><path class="no" d="M60 82 L150 46 L150 100Z" fill="${p.b}" opacity=".8"/>` +
    `<path d="${handPath}" fill="#e8c4a0" transform="translate(70 92) scale(.55) rotate(90) translate(-76 -76)"/>`,
  wall: (p) => [0, 1, 2].map((r) => [0, 1, 2, 3].map((i) => `<rect x="${22 + i * 30 - (r % 2) * 15}" y="${30 + r * 26}" width="28" height="24" rx="3" fill="${r % 2 && i === 0 ? p.d : p.a}"/>`).join('')).join('') +
    `<rect class="no" x="18" y="28" width="124" height="80" fill="none"/>` + [30, 70, 110].map((x) => flameAt(x, 30, 0.45, p)).join(''),
  cloud: (p) => `<path d="M34 92 C14 92 14 64 36 62 C34 40 62 32 72 48 C80 28 112 30 114 54 C136 50 146 76 128 88 C126 98 112 100 104 96 C96 108 70 108 62 98 C54 104 38 102 34 92Z" fill="${p.a}"/>` +
    `<path class="no" d="M44 74 C50 66 60 64 66 70 M88 60 C96 54 106 56 110 64" stroke="${p.b}" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  storm: (p) => M.cloud({ ...p, a: '#5a6274', b: '#8f98aa' }).replace(/translate\(0 0\)/, '') + `<path d="M84 90 L70 112 L82 112 L74 128 L98 100 L86 100 L94 90Z" fill="${p.a}"/>` +
    `<path class="no" d="M44 104 L40 116 M112 102 L108 114" stroke="${p.b}" stroke-width="4" stroke-linecap="round"/>`,
  lightning: (p) => `<path d="M94 4 L44 70 L74 70 L58 124 L120 46 L88 46 L108 4Z" fill="${p.a}"/><path class="no" d="M94 10 L56 64 L80 64 L72 100" fill="none" stroke="#fff" stroke-width="4"/>`,
  chain: (p) => `<path d="M20 20 L52 50 L38 56 L78 82 L64 88 L118 120 L86 84 L100 78 L66 50 L80 44Z" fill="${p.a}"/><path d="M132 14 L118 34 L128 36 L112 60 L142 30 L132 28Z" fill="${p.a}"/><path d="M24 70 L14 84 L22 86 L12 104 L34 80 L26 78Z" fill="${p.a}"/>`,
  snow: (p) => [0, 60, 120].map((r) => `<g transform="rotate(${r} 80 62)"><rect x="75" y="12" width="10" height="100" rx="4" fill="${p.b}"/>${line('M66 26 L80 40 L94 26 M66 98 L80 84 L94 98', p.b, 4)}</g>`).join('') + `<circle cx="80" cy="62" r="12" fill="${p.a}"/>`,
  icicle: (p) => [[46, 20, 70], [80, 14, 100], [114, 20, 76]].map(([x, y, h]) => `<path d="M${x - 16} ${y} L${x + 16} ${y} L${x} ${y + h}Z" fill="${p.a}"/><path class="no" d="M${x - 8} ${y + 4} L${x} ${y + h - 16}" stroke="${p.b}" stroke-width="4"/>`).join(''),
  wave: (p) => `<path d="M10 110 C20 60 60 20 104 26 C132 30 146 52 138 70 C130 84 110 80 110 66 C110 56 122 56 124 62 C120 46 96 44 84 60 C70 80 82 110 100 116Z" fill="${p.a}"/>` +
    `<path class="no" d="M24 100 C36 66 66 40 100 38" stroke="${p.b}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M6 116 C30 108 50 124 80 116 S130 108 154 116 L154 124 L6 124Z" fill="${p.d}"/>`,
  drop: (p) => `<path d="M80 6 C96 34 120 58 120 82 C120 104 102 118 80 118 C58 118 40 104 40 82 C40 58 64 34 80 6Z" fill="${p.a}"/><path class="no" d="M66 70 C60 84 64 96 74 102" stroke="${p.b}" stroke-width="7" fill="none" stroke-linecap="round"/>`,
  blade: (p) => `<g transform="rotate(-40 80 64)"><path d="M72 112 L72 30 L80 4 L88 30 L88 112Z" fill="${p.b}"/><path class="no" d="M80 6 L88 30 L88 108 L80 108Z" fill="${p.a}" opacity=".7"/><rect x="56" y="108" width="48" height="10" rx="3" fill="${p.d}"/><rect x="74" y="118" width="12" height="22" rx="3" fill="#5b3a22"/></g>` +
    [0, 1, 2].map((i) => flameAt(48 + i * 30, 40 + (i % 2) * 22, 0.32, p)).join(''),
  smite: (p) => `<path d="M80 30 L92 58 L124 50 L102 72 L124 96 L92 86 L80 116 L68 86 L36 96 L58 72 L36 50 L68 58Z" fill="${p.a}"/><circle class="no" cx="80" cy="72" r="16" fill="${p.b}"/>` +
    `<g transform="rotate(30 80 30)"><path d="M74 60 L74 -6 L80 -24 L86 -6 L86 60Z" fill="#e9edf2"/><rect x="62" y="-8" width="36" height="8" rx="3" fill="#c99325"/></g>`,
  hand: (p) => `<path d="${handPath}" fill="${p.a}" opacity=".95"/><path class="no" d="M56 106 C66 114 88 114 98 100" stroke="${p.b}" stroke-width="5" fill="none"/>` + star(116, 30, 10, p.b) + star(36, 44, 8, p.b),
  claw: (p) => `<path d="${handPath}" fill="${p.d}"/>` + [58, 68, 80, 92].map((x, i) => `<path d="M${x - 4} ${[40, 30, 34, 52][i] - 2} L${x + 2} ${[40, 30, 34, 52][i] - 22} L${x + 6} ${[40, 30, 34, 52][i]}Z" fill="${p.b}"/>`).join(''),
  skull: (p) => `<path d="M42 58 C42 28 60 14 80 14 C100 14 118 28 118 58 C118 74 110 80 106 86 L106 106 L54 106 L54 86 C50 80 42 74 42 58Z" fill="#e9e4d6"/>` +
    `<path d="M56 56 C56 44 74 44 74 58 C74 66 56 68 56 56Z M86 58 C86 44 104 44 104 56 C104 68 86 66 86 58Z" fill="${p.d}"/><circle class="no" cx="65" cy="57" r="4" fill="${p.b}"/><circle class="no" cx="95" cy="57" r="4" fill="${p.b}"/>` +
    `<path d="M76 78 L80 68 L84 78Z" fill="${p.d}"/><path d="M66 106 L66 94 M76 106 L76 94 M86 106 L86 94 M96 106 L96 94" fill="none" stroke-width="3"/>`,
  heart: () => `<path d="M80 114 C40 86 20 66 20 44 C20 26 34 14 50 14 C64 14 74 22 80 32 C86 22 96 14 110 14 C126 14 140 26 140 44 C140 66 120 86 80 114Z" fill="#e8483f"/>` +
    `<path class="no" d="M70 38 L90 38 L90 52 L104 52 L104 72 L90 72 L90 86 L70 86 L70 72 L56 72 L56 52 L70 52Z" fill="#fff"/><path class="no" d="M36 40 C38 30 46 26 52 28" stroke="#ff9a92" stroke-width="5" fill="none"/>`,
  healword: (p) => `<path d="M14 22 L102 22 C112 22 118 28 118 38 L118 74 C118 84 112 90 102 90 L54 90 L32 110 L36 90 C22 90 14 84 14 74Z" fill="#f4f0e8"/>` +
    `<path d="M66 82 C44 66 34 56 34 44 C34 34 42 28 50 28 C58 28 62 32 66 38 C70 32 74 28 82 28 C90 28 98 34 98 44 C98 56 88 66 66 82Z" fill="#e8483f"/>` + star(132, 28, 10, p.b) + star(140, 70, 8, p.b),
  phoenix: (p) => `<path d="M80 30 C70 50 40 40 20 20 C24 60 50 76 70 78 C52 86 40 100 36 118 C56 104 70 100 80 100 C90 100 104 104 124 118 C120 100 108 86 90 78 C110 76 136 60 140 20 C120 40 90 50 80 30Z" fill="${p.a}"/>` +
    `<circle cx="80" cy="48" r="10" fill="${p.b}"/><path class="no" d="M80 58 L80 92" stroke="${p.b}" stroke-width="6" stroke-linecap="round"/>`,
  ward: (p) => `<path d="M80 8 L128 24 C128 74 108 104 80 120 C52 104 32 74 32 24Z" fill="${p.a}"/><path class="no" d="M80 20 L116 32 C114 72 98 96 80 106Z" fill="#fff3"/>` +
    `<circle class="no" cx="80" cy="62" r="22" fill="none" stroke="${p.b}" stroke-width="4"/>${star(80, 62, 14, p.b)}`,
  armor: (p) => `<path d="M46 20 L64 14 C68 24 92 24 96 14 L114 20 L126 44 L112 52 L112 112 L48 112 L48 52 L34 44Z" fill="${p.a}"/><path class="no" d="M80 22 C92 22 96 14 96 14 L114 20 L126 44 L112 52 L112 112 L80 112Z" fill="#0002"/>` +
    `<path d="M60 52 C70 62 90 62 100 52 M60 76 C70 86 90 86 100 76" fill="none" stroke-width="3"/>` + star(80, 66, 9, p.b) + `<circle class="no" cx="80" cy="66" r="40" fill="none" stroke="${p.b}" stroke-width="2" stroke-dasharray="6 6" opacity=".8"/>`,
  eye: (p) => `<path d="M12 62 C40 20 120 20 148 62 C120 104 40 104 12 62Z" fill="#f4f0e8"/><circle cx="80" cy="62" r="28" fill="${p.a}"/><circle class="no" cx="80" cy="62" r="13" fill="#10101a"/><circle class="no" cx="71" cy="53" r="7" fill="#fff"/>` +
    `<path class="no" d="M20 34 L32 44 M140 34 L128 44 M80 8 L80 22" stroke="${p.b}" stroke-width="4" stroke-linecap="round"/>`,
  mind: (p) => `<path d="M48 96 C30 92 22 76 28 62 C20 50 28 34 42 34 C44 20 62 14 74 22 C84 12 104 16 108 30 C124 28 136 44 130 58 C140 72 128 92 112 92 C108 104 90 108 80 100 C70 108 54 106 48 96Z" fill="${p.a}"/>` +
    `<path class="no" d="M80 26 L80 98 M48 52 C58 48 64 56 60 64 M100 46 C110 46 114 56 106 62 M52 80 C62 76 70 84 66 90 M96 74 C106 74 112 82 106 88" stroke="${p.d}" stroke-width="4" fill="none" stroke-linecap="round"/>` +
    [0, 1, 2].map((i) => line(`M${30 + i * 50} 120 L${36 + i * 50} 108`, p.b, 3)).join(''),
  charm: () => `<path d="M80 108 C46 84 30 66 30 48 C30 32 42 22 56 22 C68 22 76 30 80 38 C84 30 92 22 104 22 C118 22 130 32 130 48 C130 66 114 84 80 108Z" fill="#ff5fae"/>` +
    `<circle class="no" cx="80" cy="60" r="56" fill="none" stroke="#ffd8f0" stroke-width="3" stroke-dasharray="4 10"/><path class="no" d="M50 40 C54 32 62 30 66 34" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>` + star(126, 20, 10, '#fff') + star(32, 100, 8, '#fff'),
  fear: (p) => `<path d="M40 60 C40 28 58 12 80 12 C102 12 120 28 120 60 C120 92 104 116 80 116 C56 116 40 92 40 60Z" fill="${p.d}"/>` +
    `<path class="no" d="M54 48 L72 58 L54 64Z M106 48 L88 58 L106 64Z" fill="${p.b}"/><ellipse class="no" cx="80" cy="92" rx="12" ry="16" fill="#000"/>` +
    line('M24 30 L36 40 M136 30 L124 40 M20 80 L34 80 M140 80 L126 80', p.a, 3),
  sleep: () => `<path d="M92 14 C62 18 44 44 50 72 C56 100 86 114 112 104 C90 100 74 82 74 60 C74 40 82 24 92 14Z" fill="#ffe36a"/>` +
    line('M100 28 L120 28 L100 50 L120 50', '#fff', 4) + line('M118 62 L130 62 L118 76 L130 76', '#fff', 3) + star(36, 40, 8, '#fff'),
  mask: (p) => `<path d="M22 38 C50 26 110 26 138 38 C140 70 118 94 80 102 C42 94 20 70 22 38Z" fill="#f4f0e8"/><path d="M44 54 C50 42 66 42 70 56 C62 62 50 62 44 54Z M90 56 C94 42 110 42 116 54 C110 62 98 62 90 56Z" fill="${p.d}"/>` +
    `<path d="M64 80 C74 88 86 88 96 80" fill="none" stroke-width="4"/><path class="no" d="M80 30 C96 30 120 32 136 40 C136 68 116 92 80 100Z" fill="${p.a}" opacity=".35"/>`,
  invisible: (p) =>
    `<g class="no" fill="none" stroke="${p.b}" stroke-width="4" stroke-dasharray="7 6"><circle cx="80" cy="25" r="18"/><path d="M50 109 C50 67 62 49 80 49 C98 49 110 67 110 109Z"/></g>` + star(116, 30, 9, '#fff') + star(44, 90, 7, '#fff'),
  mirror: (p) => person(40, 82, 1.1, p.a, ' opacity=".55"') + person(120, 82, 1.1, p.a, ' opacity=".55"') + person(80, 78, 1.35, p.d) + `<circle class="no" cx="76" cy="31" r="3" fill="#fff"/><circle class="no" cx="84" cy="31" r="3" fill="#fff"/>`,
  portal: (p) => `<ellipse cx="80" cy="62" rx="40" ry="56" fill="${p.d}"/>` + [46, 34, 22].map((r, i) => `<ellipse class="no" cx="80" cy="62" rx="${r * 0.72}" ry="${r}" fill="none" stroke="${[p.a, p.g, p.b][i]}" stroke-width="5" stroke-dasharray="${18 - i * 4} 8" transform="rotate(${i * 30} 80 62)"/>`).join('') + `<circle class="no" cx="80" cy="62" r="8" fill="#fff"/>`,
  step: (p) => `<path d="M24 96 C14 88 20 64 40 70 C52 74 50 100 38 104 C34 106 28 102 24 96Z" fill="${p.a}" opacity=".5"/>` +
    `<path d="M70 70 C60 62 66 38 86 44 C98 48 96 74 84 78 C80 80 74 76 70 70Z" fill="${p.a}" opacity=".75"/>` +
    `<path d="M116 44 C106 36 112 12 132 18 C144 22 142 48 130 52 C126 54 120 50 116 44Z" fill="${p.a}"/>` + `<path class="no" d="M36 112 C60 100 90 80 120 62" stroke="${p.b}" stroke-width="3" stroke-dasharray="5 7" fill="none"/>`,
  wings: (p) => `<path d="M76 60 C60 30 30 20 8 24 C20 34 22 44 16 52 C28 54 30 62 24 70 C40 70 52 78 54 92 C64 82 72 74 76 60Z" fill="${p.b}"/>` +
    `<path d="M84 60 C100 30 130 20 152 24 C140 34 138 44 144 52 C132 54 130 62 136 70 C120 70 108 78 106 92 C96 82 88 74 84 60Z" fill="${p.b}"/><ellipse cx="80" cy="66" rx="8" ry="22" fill="${p.a}"/>` +
    `<path class="no" d="M70 50 C56 40 40 34 24 34 M90 50 C104 40 120 34 136 34" stroke="${p.a}" stroke-width="3" fill="none"/>`,
  feather: (p) => `<path d="M126 10 C84 22 54 58 46 104 C70 88 100 62 126 10Z" fill="#f4f0e8"/><path class="no" d="M126 10 C104 42 82 68 50 98" stroke="${p.a}" stroke-width="3" fill="none"/>` +
    line('M50 98 L38 120', '#8a5a2a', 3) + `<path class="no" d="M20 40 C30 36 34 46 44 42 M100 108 C110 104 114 114 124 110" stroke="${p.b}" stroke-width="3" fill="none"/>`,
  time: (p) => `<rect x="44" y="10" width="72" height="12" rx="3" fill="${p.d}"/><rect x="44" y="104" width="72" height="12" rx="3" fill="${p.d}"/>` +
    `<path d="M54 22 L106 22 C106 50 86 56 86 63 C86 70 106 76 106 104 L54 104 C54 76 74 70 74 63 C74 56 54 50 54 22Z" fill="#e8f6fa"/>` +
    `<path class="no" d="M62 34 L98 34 C94 46 86 52 80 58 C74 52 66 46 62 34Z M58 102 C62 88 74 82 80 82 C86 82 98 88 102 102Z" fill="${p.a}"/>` +
    `<circle class="no" cx="80" cy="63" r="54" fill="none" stroke="${p.b}" stroke-width="3" stroke-dasharray="3 9"/>`,
  summon: (p) => `<ellipse class="no" cx="80" cy="106" rx="62" ry="16" fill="none" stroke="${p.b}" stroke-width="4"/><ellipse class="no" cx="80" cy="106" rx="44" ry="10" fill="none" stroke="${p.a}" stroke-width="3" stroke-dasharray="6 5"/>` +
    `<path d="M50 106 C40 80 44 48 56 34 C66 20 94 20 104 34 C116 48 120 80 110 106 L98 96 L88 106 L80 96 L72 106 L62 96Z" fill="${p.a}" opacity=".9"/>` +
    `<ellipse class="no" cx="68" cy="56" rx="7" ry="10" fill="${p.d}"/><ellipse class="no" cx="92" cy="56" rx="7" ry="10" fill="${p.d}"/><circle class="no" cx="68" cy="54" r="2.5" fill="#fff"/><circle class="no" cx="92" cy="54" r="2.5" fill="#fff"/>`,
  beast: (p) => `<ellipse cx="80" cy="84" rx="30" ry="26" fill="${p.a}"/>` + [[44, 50], [66, 30], [94, 30], [116, 50]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="13" ry="17" fill="${p.a}" transform="rotate(${(x - 80) / 2} ${x} ${y})"/>`).join('') +
    `<path class="no" d="M66 84 C72 76 88 76 94 84" stroke="${p.b}" stroke-width="5" fill="none"/>`,
  steed: (p) => `<path d="M30 80 C30 58 52 50 78 52 L104 52 L110 26 L122 28 L124 42 L138 54 L134 64 L118 62 L112 76 C112 94 100 98 96 98 L98 118 L88 118 L84 98 L56 98 L54 118 L44 118 L44 96 C34 94 30 88 30 80Z" fill="${p.a}"/>` +
    `<path class="no" d="M108 32 L104 52 L80 52 C70 42 84 32 108 32Z" fill="${p.b}"/><circle class="no" cx="122" cy="44" r="3" fill="#000"/>` + line('M30 78 C20 84 18 98 22 106', p.b, 4),
  plant: (p) => line('M80 120 C80 90 78 60 84 28', p.d, 6) + `<path d="M82 70 C60 70 38 54 36 32 C60 32 78 48 82 70Z" fill="${p.a}"/><path d="M82 50 C102 48 122 32 126 14 C102 14 84 28 82 50Z" fill="${p.b}"/>` +
    `<path d="M80 96 C100 96 120 86 128 68 C104 66 86 76 80 96Z" fill="${p.a}"/>`,
  thorns: () => line('M14 110 C40 60 70 100 90 60 S130 30 148 14', '#4f7a2a', 8) + [[34, 84], [58, 84], [80, 72], [100, 50], [124, 30]].map(([x, y], i) => `<path d="M${x} ${y} L${x + (i % 2 ? 10 : -10)} ${y - 14} L${x + 6} ${y}Z" fill="#e8e0c8"/>`).join('') +
    `<circle cx="132" cy="22" r="8" fill="#e8483f"/>`,
  web: () => `<g class="no" fill="none" stroke="#f4f0e8" stroke-width="3">${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<path d="M80 62 L${80 + 66 * Math.cos(i * Math.PI / 4)} ${62 + 60 * Math.sin(i * Math.PI / 4)}"/>`).join('')}${[18, 34, 50].map((r) => `<path d="${[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => `${i ? 'L' : 'M'}${80 + r * Math.cos(i * Math.PI / 4)} ${62 + r * 0.9 * Math.sin(i * Math.PI / 4)}`).join(' ')}"/>`).join('')}</g>` +
    `<ellipse cx="96" cy="46" rx="10" ry="12" fill="#2a2a2a"/><circle cx="96" cy="32" r="7" fill="#2a2a2a"/>`,
  rock: (p) => `<path d="M20 112 L36 60 L62 44 L84 58 L108 36 L136 56 L144 112Z" fill="${p.a}"/><path class="no" d="M84 58 L108 36 L136 56 L144 112 L96 112Z" fill="#0002"/>` +
    `<path d="M40 112 L56 84 L70 112 M96 112 L112 78 L128 112" fill="none" stroke-width="3"/><path class="no" d="M48 58 L58 50" stroke="${p.b}" stroke-width="4"/>`,
  quake: (p) => `<path d="M10 70 L150 70 L150 124 L10 124Z" fill="${p.a}"/>` + line('M58 70 L70 88 L60 100 L78 124 M110 70 L100 86 L114 98', p.d, 4) +
    `<path d="M30 70 L40 40 L54 70Z M90 70 L104 30 L120 70Z" fill="${p.d}"/>` + line('M24 30 L32 22 M132 28 L140 20 M74 18 L80 10', p.b, 3),
  wind: (p) => [0, 1, 2].map((i) => line(`M${20 + i * 8} ${36 + i * 30} L${96 - i * 10} ${36 + i * 30} C${116 - i * 10} ${36 + i * 30} ${120 - i * 10} ${14 + i * 30} ${104 - i * 10} ${14 + i * 30} C${94 - i * 10} ${14 + i * 30} ${92 - i * 10} ${26 + i * 30} ${100 - i * 10} ${28 + i * 30}`, p.b, 6)).join('') +
    line('M60 112 L138 112', p.b, 4),
  tornado: (p) => [0, 1, 2, 3, 4].map((i) => `<ellipse cx="${80 + (i % 2 ? 6 : -4)}" cy="${20 + i * 20}" rx="${56 - i * 10}" ry="${10 - i}" fill="${i % 2 ? p.b : p.a}"/>`).join('') + `<path d="M72 112 L88 112 L84 122 L76 122Z" fill="${p.a}"/>`,
  sun: (p) => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => `<path d="M80 62 L${80 + 58 * Math.cos(i * Math.PI / 6 - 0.1)} ${62 + 58 * Math.sin(i * Math.PI / 6 - 0.1)} L${80 + 58 * Math.cos(i * Math.PI / 6 + 0.1)} ${62 + 58 * Math.sin(i * Math.PI / 6 + 0.1)}Z" fill="${p.a}"/>`).join('') +
    `<circle cx="80" cy="62" r="28" fill="${p.b}"/><circle class="no" cx="80" cy="62" r="15" fill="#fff"/>`,
  moon: (p) => `<path d="M80 4 L104 124 L56 124Z" fill="${p.b}" opacity=".55"/><path d="M98 8 C76 10 66 28 70 44 C74 60 92 66 106 60 C92 58 84 46 84 34 C84 22 90 14 98 8Z" fill="#f4f0e8"/>` + star(40, 30, 8, '#fff') + star(126, 40, 7, '#fff'),
  light: (p) => `<circle cx="80" cy="56" r="30" fill="${p.b}"/><circle class="no" cx="80" cy="56" r="18" fill="#fff"/>` + [0, 1, 2, 3, 4, 5].map((i) => star(80 + 48 * Math.cos(i * 1.05), 56 + 46 * Math.sin(i * 1.05), 7, p.a)).join('') + `<path d="M70 86 L90 86 L86 102 L74 102Z" fill="#c99325"/>`,
  motes: (p) => [[48, 44, 14], [104, 34, 18], [84, 86, 12], [36, 92, 9], [126, 86, 11]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${p.a}"/><circle class="no" cx="${x}" cy="${y}" r="${r / 2}" fill="#fff"/>`).join(''),
  dark: (p) => `<circle cx="80" cy="62" r="46" fill="#120d18"/><circle class="no" cx="80" cy="62" r="46" fill="none" stroke="${p.a}" stroke-width="4" stroke-dasharray="3 7"/>` +
    `<path class="no" d="M60 50 L72 56 L60 60Z M100 50 L88 56 L100 60Z" fill="${p.b}"/>` + line('M24 30 C36 40 34 50 24 60 M136 30 C124 40 126 50 136 60', p.a, 3),
  shackle: (p) => [0, 1, 2, 3].map((i) => `<ellipse cx="${30 + i * 22}" cy="${30 + i * 15}" rx="${i % 2 ? 8 : 16}" ry="${i % 2 ? 16 : 9}" fill="none" style="stroke:#120d08;stroke-width:11" transform="rotate(35 ${30 + i * 22} ${30 + i * 15})"/><ellipse class="no" cx="${30 + i * 22}" cy="${30 + i * 15}" rx="${i % 2 ? 8 : 16}" ry="${i % 2 ? 16 : 9}" fill="none" stroke="${p.b}" stroke-width="5" transform="rotate(35 ${30 + i * 22} ${30 + i * 15})"/>`).join('') +
    `<path d="M96 80 C96 62 132 62 132 80 L132 100 C132 116 96 116 96 100Z" fill="none" style="stroke:#120d08;stroke-width:14"/><path class="no" d="M96 80 C96 62 132 62 132 80 L132 100 C132 116 96 116 96 100Z" fill="none" stroke="${p.a}" stroke-width="7"/>`,
  key: (p) => `<circle cx="56" cy="44" r="24" fill="${p.a}"/><circle cx="56" cy="44" r="10" fill="${p.d}"/>` + line('M72 60 L124 112', p.a, 8) + line('M104 92 L94 102 M116 104 L106 114', p.a, 5) + star(120, 30, 12, p.b),
  lock: (p) => line('M56 54 L56 38 C56 14 104 14 104 38 L104 54', p.b, 9) + `<rect x="42" y="52" width="76" height="60" rx="8" fill="${p.a}"/><circle class="no" cx="80" cy="76" r="7" fill="#1d1d1d"/><path class="no" d="M80 80 L80 96" stroke="#1d1d1d" stroke-width="5"/>` +
    `<circle class="no" cx="80" cy="82" r="50" fill="none" stroke="${p.g}" stroke-width="3" stroke-dasharray="4 8"/>`,
  book: (p) => `<path d="M80 30 C64 20 36 20 20 26 L20 108 C36 102 64 102 80 112 C96 102 124 102 140 108 L140 26 C124 20 96 20 80 30Z" fill="#f4ecdc"/><path d="M80 30 L80 112" fill="none" stroke-width="3"/>` +
    `<path class="no" d="M32 44 h36 M32 58 h30 M32 72 h36 M92 44 h36 M92 58 h30 M92 72 h36" stroke="#b9a88d" stroke-width="3"/>` + star(50, 90, 9, p.a) + star(110, 90, 9, p.a) + `<circle class="no" cx="80" cy="16" r="8" fill="${p.a}"/>`,
  rune: (p) => `<circle cx="80" cy="62" r="50" fill="${p.d}"/><circle class="no" cx="80" cy="62" r="42" fill="none" stroke="${p.b}" stroke-width="3"/>` +
    `<path class="no" d="M80 26 L80 98 M54 44 L106 80 M106 44 L54 80 M62 30 L98 30" stroke="${p.a}" stroke-width="5" stroke-linecap="round"/>`,
  speech: (p) => `<path d="M18 26 L110 26 C120 26 126 32 126 42 L126 76 C126 86 120 92 110 92 L60 92 L38 112 L42 92 C26 92 18 86 18 76Z" fill="#f4f0e8"/>` +
    `<circle class="no" cx="50" cy="59" r="7" fill="${p.d}"/><circle class="no" cx="72" cy="59" r="7" fill="${p.d}"/><circle class="no" cx="94" cy="59" r="7" fill="${p.d}"/>` + line('M134 40 C142 48 142 70 134 78', p.a, 3) + line('M146 30 C158 44 158 74 146 88', p.a, 3),
  mouth: (p) => `<path d="M20 62 C40 30 120 30 140 62 C120 96 40 96 20 62Z" fill="#c0303a"/><path class="no" d="M30 62 C50 50 110 50 130 62 C110 74 50 74 30 62Z" fill="#3a0a10"/>` +
    `<path class="no" d="M44 58 h72" stroke="#fff" stroke-width="5" stroke-dasharray="8 4"/>` + line('M8 34 L20 42 M152 34 L140 42', p.a, 3),
  note: M_NOTE,
  bell: (p) => `<path d="M80 12 C56 12 50 40 48 74 C46 90 38 96 34 100 L126 100 C122 96 114 90 112 74 C110 40 104 12 80 12Z" fill="${p.a}"/><path class="no" d="M80 12 C104 12 110 40 112 74 C114 90 122 96 126 100 L80 100Z" fill="#0002"/>` +
    `<circle cx="80" cy="108" r="9" fill="${p.d}"/>` + line('M22 50 C16 62 16 74 22 86 M138 50 C144 62 144 74 138 86', p.b, 3),
  holy: (p) => `<circle cx="80" cy="64" r="40" fill="${p.a}"/><circle class="no" cx="80" cy="64" r="30" fill="none" stroke="${p.d}" stroke-width="4"/><path d="M80 32 L88 56 L112 64 L88 72 L80 96 L72 72 L48 64 L72 56Z" fill="${p.b}"/>` +
    `<ellipse class="no" cx="80" cy="14" rx="26" ry="7" fill="none" stroke="${p.b}" stroke-width="5"/>`,
  pray: (p) => `<ellipse class="no" cx="80" cy="16" rx="30" ry="8" fill="none" stroke="${p.b}" stroke-width="5"/>` +
    `<path d="M80 30 C70 40 60 70 56 110 L80 102 Z" fill="#e8c4a0"/><path d="M80 30 C90 40 100 70 104 110 L80 102Z" fill="#d9b08a"/>` + star(36, 50, 10, p.b) + star(124, 50, 10, p.b) + star(80, 60, 7, '#fff'),
  curse: (p) => `<circle cx="80" cy="62" r="46" fill="${p.d}"/><path class="no" d="M80 22 L104 98 L40 50 L120 50 L56 98Z" fill="none" stroke="${p.a}" stroke-width="4"/>` +
    `<path d="M56 62 C64 50 96 50 104 62 C96 74 64 74 56 62Z" fill="#f4f0e8"/><circle class="no" cx="80" cy="62" r="7" fill="${p.d}"/>`,
  sickness: (p) => `<circle cx="80" cy="62" r="30" fill="${p.a}"/>` + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<circle cx="${80 + 42 * Math.cos(i * Math.PI / 4)}" cy="${62 + 42 * Math.sin(i * Math.PI / 4)}" r="9" fill="${p.a}"/>` + line(`M${80 + 28 * Math.cos(i * Math.PI / 4)} ${62 + 28 * Math.sin(i * Math.PI / 4)} L${80 + 36 * Math.cos(i * Math.PI / 4)} ${62 + 36 * Math.sin(i * Math.PI / 4)}`, p.a, 4)).join('') +
    `<circle class="no" cx="70" cy="56" r="6" fill="${p.d}"/><circle class="no" cx="92" cy="70" r="5" fill="${p.d}"/>`,
  insect: (p) => [[48, 40], [104, 32], [116, 92], [44, 96], [80, 64]].map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="${i === 4 ? 14 : 9}" ry="${i === 4 ? 20 : 12}" fill="${p.d}"/><ellipse class="no" cx="${x - 8}" cy="${y - 6}" rx="${i === 4 ? 10 : 6}" ry="${i === 4 ? 6 : 4}" fill="${p.b}" opacity=".8"/><ellipse class="no" cx="${x + 8}" cy="${y - 6}" rx="${i === 4 ? 10 : 6}" ry="${i === 4 ? 6 : 4}" fill="${p.b}" opacity=".8"/>`).join(''),
  feast: (p) => `<path d="M46 26 L114 26 C114 62 98 78 80 78 C62 78 46 62 46 26Z" fill="${p.a}"/><rect x="74" y="78" width="12" height="26" fill="${p.a}"/><ellipse cx="80" cy="108" rx="30" ry="8" fill="${p.a}"/>` +
    `<path class="no" d="M52 34 L108 34 C106 52 96 66 80 66 C64 66 54 52 52 34Z" fill="${p.b}"/>` + star(124, 30, 9, '#fff'),
  dispel: (p) => `<circle cx="80" cy="62" r="46" fill="none" style="stroke:#120d08;stroke-width:14"/><circle class="no" cx="80" cy="62" r="46" fill="none" stroke="${p.a}" stroke-width="7" stroke-dasharray="40 14"/>` +
    line('M42 100 L118 24', '#e8483f', 7) + star(80, 62, 14, p.b),
  meteor: (p) => [[40, 20, 1], [98, 8, 0.8], [116, 60, 0.6]].map(([x, y, s]) => `<path class="no" d="M${x - 30 * s} ${y - 30 * s} L${x + 10 * s} ${y + 30 * s}" stroke="${p.b}" stroke-width="${10 * s}" stroke-linecap="round" opacity=".7"/><circle cx="${x + 16 * s}" cy="${y + 40 * s}" r="${16 * s}" fill="${p.d}"/><circle class="no" cx="${x + 16 * s}" cy="${y + 40 * s}" r="${8 * s}" fill="${p.a}"/>`).join('') +
    `<path d="M20 120 L40 100 L60 112 L80 96 L104 114 L130 98 L150 120Z" fill="${p.a}"/>`,
  shape: (p) => `<path d="M24 98 C24 76 40 66 56 70 C58 56 70 50 80 56 L64 98Z" fill="${p.a}"/><circle class="no" cx="60" cy="64" r="4" fill="#000"/>` +
    line('M70 70 C84 50 100 50 112 62', p.b, 4) + `<path d="M110 54 L122 66 L106 70Z" fill="${p.b}"/>` +
    `<path d="M90 108 C90 80 104 70 118 74 L128 52 L138 56 L134 76 C144 82 148 94 146 108Z" fill="${p.d}"/>`,
  grow: (p) => line('M80 112 L80 18', p.a, 8) + `<path d="M58 40 L80 12 L102 40Z" fill="${p.a}"/>` + person(46, 100, 0.6, p.d) + person(118, 92, 1.0, p.d) + line('M60 118 L100 118', p.b, 3),
  house: (p) => `<path d="M20 60 L80 16 L140 60Z" fill="${p.d}"/><rect x="34" y="58" width="92" height="56" fill="${p.a}"/><rect x="68" y="78" width="24" height="36" rx="10" fill="${p.d}"/>` +
    `<rect x="44" y="70" width="16" height="16" fill="${p.b}"/><rect x="100" y="70" width="16" height="16" fill="${p.b}"/>` + star(126, 24, 9, '#fff'),
  fist: (p) => `<path d="M48 64 C48 50 58 46 66 50 C68 40 80 38 86 46 C92 38 104 40 106 50 C114 48 122 54 120 66 L118 96 C116 110 104 118 88 118 L66 118 C54 118 46 108 48 96Z" fill="#e8c4a0"/>` +
    `<path d="M66 50 L66 70 M86 46 L86 70 M106 50 L106 70" fill="none" stroke-width="3"/>` + line('M80 6 L80 30 M44 20 L56 36 M116 20 L104 36', p.a, 5),
  target: (p) => `<circle cx="70" cy="66" r="46" fill="#f4f0e8"/><circle cx="70" cy="66" r="32" fill="${p.a}"/><circle cx="70" cy="66" r="18" fill="#f4f0e8"/><circle cx="70" cy="66" r="7" fill="${p.d}"/>` +
    line('M70 66 L140 14', '#8a5a2a', 4) + `<path d="M132 10 L150 6 L146 24Z" fill="${p.b}"/>`,
  dance: (p) => `<g transform="rotate(-14 60 84)">${person(60, 84, 1.1, p.a)}</g>` + `<g transform="translate(66 -6) scale(.6)">${M_NOTE(p)}</g>`,
  disk: (p) => `<ellipse cx="80" cy="76" rx="60" ry="18" fill="${p.a}"/><ellipse class="no" cx="80" cy="72" rx="46" ry="11" fill="${p.b}"/><rect x="56" y="40" width="48" height="30" rx="3" fill="#9a6435"/>` +
    line('M50 104 L56 96 M80 110 L80 100 M110 104 L104 96', p.b, 3),
  rope: (p) => line('M80 124 C70 100 92 84 80 60 C68 36 90 22 80 4', '#c99a5a', 8) + `<ellipse class="no" cx="80" cy="4" rx="22" ry="8" fill="${p.a}" opacity=".7"/>` + star(110, 40, 9, p.b) + star(50, 80, 8, p.b),
  gravity: (p) => [40, 80, 120].map((x) => line(`M${x} 112 L${x} 28`, p.a, 6) + `<path d="M${x - 14} 38 L${x} 14 L${x + 14} 38Z" fill="${p.a}"/>`).join('') + `<rect x="60" y="62" width="40" height="30" rx="4" fill="#9a6435" transform="rotate(20 80 77)"/>`,
  arcane: (p) => star(80, 60, 46, p.b) + star(80, 60, 24, '#fff') + star(126, 22, 10, p.a) + star(34, 100, 9, p.a) + `<path d="M80 14 L92 48 L126 60 L92 72 L80 106 L68 72 L34 60 L68 48Z" fill="none" stroke-width="3"/>`,
  thunder: (p) => `<circle cx="80" cy="62" r="16" fill="${p.a}"/>` + [28, 42, 56].map((r, i) => line(`M${80 - r} ${62 - r * 0.7} A${r} ${r} 0 0 0 ${80 - r} ${62 + r * 0.7} M${80 + r} ${62 - r * 0.7} A${r} ${r} 0 0 1 ${80 + r} ${62 + r * 0.7}`, p.b, 6 - i * 1.5)).join(''),
  water: (p) => `<path d="M80 20 C92 40 104 54 104 70 C104 84 94 94 80 94 C66 94 56 84 56 70 C56 54 68 40 80 20Z" fill="${p.a}"/>` +
    `<path d="M10 110 C30 98 50 120 80 108 S130 98 150 110 L150 124 L10 124Z" fill="${p.d}"/><path class="no" d="M70 62 C66 70 68 78 74 82" stroke="${p.b}" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  ice_wall: (p) => [[20, 34], [48, 20], [80, 28], [110, 18], [136, 36]].map(([x, y]) => `<path d="M${x - 16} 116 L${x - 10} ${y + 16} L${x} ${y} L${x + 10} ${y + 16} L${x + 16} 116Z" fill="${p.a}"/><path class="no" d="M${x - 4} 100 L${x} ${y + 12}" stroke="${p.b}" stroke-width="4"/>`).join(''),
  sword_rain: (p) => [[40, 10], [80, 0], [120, 14]].map(([x, y]) => `<g transform="translate(${x} ${y})"><path d="M-5 0 L5 0 L5 70 L0 84 L-5 70Z" fill="#e9edf2"/><rect x="-14" y="-4" width="28" height="7" rx="2" fill="${p.a}"/></g>`).join('') + `<path d="M20 116 C50 104 110 104 140 116Z" fill="${p.d}"/>`,
};

const cache = new Map<string, string>();
/** SVG pro kartu kouzla: klíč „s:motiv:živel“. */
export function spellArtSvg(key: string): string | undefined {
  if (!key.startsWith('s:')) return undefined;
  const hit = cache.get(key);
  if (hit) return hit;
  const [, motif, energy] = key.split(':');
  const p = PAL[(energy as Energy)] ?? PAL.arcane;
  const draw = M[motif] ?? M.arcane;
  const svg = `<svg viewBox="0 0 160 130" aria-hidden="true"><ellipse class="no" cx="80" cy="122" rx="40" ry="5" fill="#0004"/>${glow(p.g)}<g class="o">${draw(p)}</g>${sparks}</svg>`;
  cache.set(key, svg);
  return svg;
}

export const MOTIFS = Object.keys(M);
