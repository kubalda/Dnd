import type { CardArt } from '../lib/character/itemCard';

/* Kreslené ilustrace na kartičky předmětů: tlustý obrys, jasné barvy, jiskry.
   Jen konstantní řetězce (žádná data od uživatelů), proto je lze vložit jako SVG. */

const spark = (x: number, y: number, s = 1) =>
  `<path class="no" d="M${x} ${y - 8 * s} L${x + 2 * s} ${y - 2 * s} L${x + 8 * s} ${y} L${x + 2 * s} ${y + 2 * s} L${x} ${y + 8 * s} L${x - 2 * s} ${y + 2 * s} L${x - 8 * s} ${y} L${x - 2 * s} ${y - 2 * s}Z" fill="#fff"/>`;
const sparks = spark(26, 22) + spark(136, 30, 0.8) + spark(128, 104, 0.7) + spark(34, 96, 0.6);
const W = (inner: string) =>
  `<svg viewBox="0 0 160 130" aria-hidden="true"><ellipse class="no" cx="80" cy="120" rx="44" ry="6" fill="#0004"/><g class="o">${inner}</g>${sparks}</svg>`;
const thick = (d: string, color: string, w = 6) =>
  `<path d="${d}" fill="none" style="stroke:#120d08;stroke-width:${w + 6}"/><path class="no" d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`;

const ART: Record<CardArt, string> = {
  staff: W(`<g transform="rotate(-35 80 66)"><rect x="76" y="20" width="9" height="104" rx="4" fill="#a8703c"/><path class="no" d="M81 20 L85 20 L85 124 L81 124Z" fill="#7a4b26"/>
    <path d="M80 2 C64 8 66 26 80 26 C94 26 96 8 80 2Z" fill="#7a4b26"/><circle cx="80" cy="14" r="8" fill="#5fd4ff"/><circle class="no" cx="77" cy="11" r="3" fill="#fff"/><rect x="74" y="60" width="13" height="10" rx="2" fill="#f2c443"/></g>`),
  sword: W(`<g transform="rotate(-40 80 66)"><path d="M80 4 L88 16 L88 76 L72 76 L72 16Z" fill="#e9edf2"/><path class="no" d="M80 7 L86 17 L86 74 L80 74Z" fill="#b5bdc8"/>
    <rect x="56" y="76" width="48" height="10" rx="4" fill="#f2c443"/><circle cx="80" cy="81" r="4" fill="#d6332f"/>
    <rect x="75" y="86" width="10" height="24" rx="3" fill="#7a4b26"/><circle cx="80" cy="115" r="7" fill="#f2c443"/></g>`),
  axe: W(`<g transform="rotate(-30 80 66)"><rect x="75" y="20" width="10" height="100" rx="4" fill="#8a5a2a"/>
    <path d="M84 24 C110 14 124 30 120 56 C110 48 98 48 84 52Z" fill="#e9edf2"/><path class="no" d="M100 22 C114 24 122 36 120 52 C112 46 104 46 98 47Z" fill="#b5bdc8"/>
    <path d="M76 24 C50 14 36 30 40 56 C50 48 62 48 76 52Z" fill="#e9edf2"/><circle cx="80" cy="38" r="5" fill="#f2c443"/><rect x="75" y="106" width="10" height="10" fill="#f2c443"/></g>`),
  dagger: W(`<g transform="rotate(-40 80 66)"><path d="M80 18 L87 28 L87 70 L73 70 L73 28Z" fill="#e9edf2"/><path class="no" d="M80 21 L85 29 L85 68 L80 68Z" fill="#b5bdc8"/>
    <rect x="62" y="70" width="36" height="8" rx="4" fill="#f2c443"/><rect x="75" y="78" width="10" height="22" rx="3" fill="#3f6fb5"/><circle cx="80" cy="104" r="6" fill="#f2c443"/></g>`),
  mace: W(`<g transform="rotate(-35 80 66)"><rect x="75" y="50" width="10" height="66" rx="4" fill="#8a5a2a"/><rect x="73" y="104" width="14" height="10" rx="3" fill="#f2c443"/>
    <circle cx="80" cy="36" r="22" fill="#aeb6c2"/><path class="no" d="M80 14 A22 22 0 0 1 80 58Z" fill="#8a929e"/>
    <path d="M80 6 L86 16 L74 16Z M80 66 L86 56 L74 56Z M50 36 L60 30 L60 42Z M110 36 L100 30 L100 42Z" fill="#e9edf2"/></g>`),
  spear: W(`<g transform="rotate(-40 80 66)"><rect x="76" y="30" width="8" height="92" rx="3" fill="#a8703c"/>
    <path d="M80 0 L92 26 L80 36 L68 26Z" fill="#e9edf2"/><path class="no" d="M80 3 L89 26 L80 33Z" fill="#b5bdc8"/><path d="M70 36 L90 36 L86 44 L74 44Z" fill="#d6332f"/></g>`),
  bow: W(`${thick('M60 10 C112 30 112 100 60 120', '#b9864d', 7)}<path d="M60 10 L60 120" fill="none" style="stroke:#f4ecdc;stroke-width:2"/>
    <rect x="86" y="56" width="12" height="20" rx="3" fill="#7a4b26"/><g transform="rotate(-8 80 65)"><rect x="40" y="63" width="80" height="4" fill="#c08a4c"/><path d="M124 65 L112 58 L112 72Z" fill="#e9edf2"/><path d="M40 65 L32 58 L36 65 L32 72Z" fill="#e8483f"/></g>`),
  crossbow: W(`${thick('M24 48 Q80 0 136 48', '#b9864d', 5)}<path d="M24 48 L80 60 L136 48" fill="none" style="stroke:#f4ecdc;stroke-width:2"/>
    <rect x="73" y="26" width="14" height="86" rx="4" fill="#9a6435"/><path d="M80 8 L86 20 L86 66 L74 66 L74 20Z" fill="#e9edf2"/><path d="M74 92 L62 110" fill="none" stroke-width="6"/>`),
  shield: W(`<path d="M80 12 L124 24 C124 68 108 96 80 114 C52 96 36 68 36 24Z" fill="#2f6fcf"/><path class="no" d="M80 18 L118 28 C118 66 104 90 80 106Z" fill="#1f4f9e"/>
    <path class="no" d="M80 20 L116 30 C116 66 103 88 80 104 C57 88 44 66 44 30Z" fill="none" stroke="#f2c443" stroke-width="5"/>
    <path d="M80 34 L87 52 L106 52 L91 63 L97 82 L80 70 L63 82 L69 63 L54 52 L73 52Z" fill="#f2c443"/>`),
  mail: W(`<path d="M52 22 L68 14 C72 24 88 24 92 14 L108 22 L126 46 L112 56 L108 46 L108 112 L52 112 L52 46 L48 56 L34 46Z" fill="#aeb6c2"/>
    ${Array.from({ length: 6 }, (_, r) => Array.from({ length: 8 }, (_, c) => `<circle class="no" cx="${58 + c * 7 + (r % 2) * 3}" cy="${36 + r * 8}" r="2.6" fill="none" stroke="#6d7480" stroke-width="1.4"/>`).join('')).join('')}
    <path class="no" d="M80 20 L108 22 L126 46 L112 56 L108 46 L108 112 L80 112Z" fill="#0002"/><rect x="52" y="84" width="56" height="9" fill="#8a5a2a"/><rect x="74" y="82" width="12" height="13" rx="2" fill="#f2c443"/>`),
  potion: W(`<rect x="70" y="10" width="20" height="10" rx="3" fill="#b07a42"/><rect x="72" y="18" width="16" height="16" fill="#d9eef5"/>
    <path d="M72 34 L72 44 C50 52 42 74 48 90 C56 114 104 114 112 90 C118 74 110 52 88 44 L88 34Z" fill="#d9eef5"/>
    <path d="M49 80 C62 72 98 72 111 80 C112 104 94 110 80 110 C66 110 48 104 49 80Z" fill="#ff3b5c"/><path class="no" d="M84 74 C98 74 106 76 111 80 C112 104 94 110 82 110Z" fill="#c41c3c"/>
    <circle class="no" cx="66" cy="92" r="4" fill="#fff8"/><path class="no" d="M60 58 C56 66 56 72 58 78" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>`),
  arrows: W([0, 1, 2].map((i) => `<g transform="rotate(${-26 + i * 13} 80 112)"><rect x="77" y="24" width="6" height="88" rx="2" fill="#c08a4c"/><path d="M80 6 L88 26 L72 26Z" fill="#e9edf2"/><path d="M77 94 L66 112 L77 106Z M83 94 L94 112 L83 106Z" fill="#e8483f"/></g>`).join('')),
  rope: W([42, 28, 14].map((r, i) => `<ellipse cx="80" cy="70" rx="${r + 18}" ry="${r}" fill="none" style="stroke:#120d08;stroke-width:12"/><ellipse class="no" cx="80" cy="70" rx="${r + 18}" ry="${r}" fill="none" stroke="${i % 2 ? '#c99a5a' : '#e8bf7c'}" stroke-width="6"/>`).join('') + thick('M138 74 C146 90 136 104 122 110', '#e8bf7c')),
  torch: W(`<circle class="no" cx="80" cy="34" r="34" fill="#ffd34a55"/><path d="M80 4 C62 24 70 36 68 48 L92 48 C90 36 98 24 80 4Z" fill="#ff8a1e"/><path class="no" d="M80 18 C72 30 77 38 75 46 L85 46 C83 38 88 30 80 18Z" fill="#ffe36a"/>
    <rect x="68" y="48" width="24" height="14" rx="3" fill="#7a4b26"/><path d="M73 62 L87 62 L84 116 L76 116Z" fill="#a8703c"/>`),
  ring: W(`<ellipse cx="80" cy="80" rx="36" ry="26" fill="none" style="stroke:#120d08;stroke-width:17"/><ellipse class="no" cx="80" cy="80" rx="36" ry="26" fill="none" stroke="#f2c443" stroke-width="10"/>
    <path d="M80 26 L98 46 L80 64 L62 46Z" fill="#a35cf0"/><path class="no" d="M80 30 L94 46 L80 60Z" fill="#6e2fc0"/>`),
  scroll: W(`<rect x="44" y="26" width="72" height="80" fill="#f4e3b8"/><path class="no" d="M54 46h52M54 58h52M54 70h40M54 82h46" stroke="#9a7a4a" stroke-width="3"/>
    <rect x="36" y="16" width="88" height="14" rx="7" fill="#d9b874"/><rect x="36" y="102" width="88" height="14" rx="7" fill="#d9b874"/><circle cx="96" cy="96" r="8" fill="#d6332f"/>`),
  book: W(`<path d="M40 24 L112 24 L120 32 L120 112 L48 112 L40 104Z" fill="#7a2f3a"/><rect x="48" y="32" width="72" height="80" fill="#9b3b49"/>
    <path class="no" d="M48 104 L116 104" stroke="#f4ecdc" stroke-width="5"/><path d="M84 46 L94 66 L84 86 L74 66Z" fill="#f2c443"/>`),
  pack: W(`<path d="M46 44 C46 26 114 26 114 44 L118 110 L42 110Z" fill="#9a6435"/><path class="no" d="M80 30 C100 30 114 34 114 44 L118 110 L80 110Z" fill="#7a4b26"/>
    <rect x="54" y="58" width="52" height="30" rx="6" fill="#b9864d"/><rect x="74" y="70" width="12" height="10" rx="2" fill="#f2c443"/><path d="M58 44 C58 20 102 20 102 44" fill="none" stroke-width="6"/>`),
  tool: W(`<g transform="rotate(-30 80 66)"><rect x="76" y="40" width="9" height="76" rx="3" fill="#8a5a2a"/><rect x="58" y="24" width="44" height="20" rx="4" fill="#aeb6c2"/></g>
    <g transform="rotate(35 80 66)"><rect x="76" y="34" width="8" height="80" rx="3" fill="#b9864d"/><path d="M72 18 L88 18 L88 36 L72 36Z" fill="#e9edf2"/></g>`),
  coin: W(`<circle cx="70" cy="74" r="30" fill="#f2c443"/><circle class="no" cx="70" cy="74" r="20" fill="none" stroke="#c99325" stroke-width="4"/><circle cx="98" cy="58" r="22" fill="#f2c443"/>`),
  gem: W(`<path d="M80 20 L118 50 L80 112 L42 50Z" fill="#3fd0c9"/><path class="no" d="M80 20 L118 50 L80 112Z" fill="#1f9a94"/><path class="no" d="M42 50 L118 50" stroke="#120d08" stroke-width="3"/><path class="no" d="M60 40 L70 30" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`),
  bag: W(`<path d="M58 34 L102 34 L96 46 C122 58 126 104 104 112 L56 112 C34 104 38 58 64 46Z" fill="#c99a5a"/><path class="no" d="M80 46 C106 52 124 100 104 112 L80 112Z" fill="#a8703c"/>
    <path d="M62 46 L98 46" fill="none" stroke-width="5"/><circle cx="80" cy="80" r="9" fill="#f2c443"/>`),
};

export function itemArt(a: CardArt): string {
  return ART[a] ?? ART.bag;
}

const IC: Record<string, string> = {
  dmg: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 16 L14 6 L16 2 L18 4 L14 6" fill="#e8e8e8" stroke="#000" stroke-width="1.5"/><path d="M3 13 L7 17 M5 15 L2 18" stroke="#e2b64e" stroke-width="2.5" stroke-linecap="round"/></svg>',
  range: '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8" fill="#fff" stroke="#000" stroke-width="1.5"/><circle cx="10" cy="10" r="5" fill="#d33"/><circle cx="10" cy="10" r="2" fill="#fff"/></svg>',
  kg: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 7 H15 L18 18 H2Z" fill="#9aa0a8" stroke="#000" stroke-width="1.5"/><circle cx="10" cy="5" r="2.5" fill="none" stroke="#000" stroke-width="1.5"/></svg>',
  str: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 14 C3 8 8 6 10 8 C11 4 16 4 16 9 C16 14 12 17 6 17 C4 17 3 16 3 14Z" fill="#f0b98a" stroke="#000" stroke-width="1.5"/></svg>',
  time: '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8" fill="#f4ecdc" stroke="#000" stroke-width="1.5"/><path d="M10 5 V10 L14 12" stroke="#000" stroke-width="2" fill="none"/></svg>',
  light: '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="5" fill="#ffd34a" stroke="#000" stroke-width="1.5"/><path d="M10 1v3M10 16v3M1 10h3M16 10h3" stroke="#ffd34a" stroke-width="2"/></svg>',
  heal: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 17 C2 11 2 4 7 4 C9 4 10 6 10 6 C10 6 11 4 13 4 C18 4 18 11 10 17Z" fill="#e04a8a" stroke="#000" stroke-width="1.5"/></svg>',
};

export function cardIcon(i: string): string {
  return IC[i] ?? '';
}
