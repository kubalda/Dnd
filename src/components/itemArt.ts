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
  lantern: W(`<rect x="66" y="8" width="28" height="8" rx="3" fill="#3b3b3b"/><path d="M80 8 C70 0 90 0 80 8" fill="none" stroke-width="4"/>
    <path d="M56 22 L104 22 L100 104 L60 104Z" fill="#3b3b3b"/><path d="M62 28 L98 28 L95 98 L65 98Z" fill="#ffe7a0"/><circle class="no" cx="80" cy="62" r="26" fill="#ffd34a88"/>
    <path class="no" d="M80 46 C72 58 76 66 74 74 L86 74 C84 66 88 58 80 46Z" fill="#ff8a1e"/><path d="M62 28 L98 28 M80 28 L80 98 M64 63 L96 63" fill="none" stroke-width="2.5"/>
    <rect x="52" y="104" width="56" height="10" rx="3" fill="#3b3b3b"/><rect x="50" y="16" width="60" height="8" rx="3" fill="#5a5a5a"/>`),
  candle: W(`<circle class="no" cx="80" cy="30" r="26" fill="#ffd34a66"/><path d="M80 8 C72 20 76 28 74 36 L86 36 C84 28 88 20 80 8Z" fill="#ff8a1e"/><path class="no" d="M80 18 C76 26 78 30 77 34 L83 34 C82 30 84 26 80 18Z" fill="#ffe36a"/>
    <rect x="68" y="38" width="24" height="64" rx="4" fill="#f4ecdc"/><path class="no" d="M70 42 C70 52 74 52 74 60" stroke="#e0d4bc" stroke-width="4" fill="none"/><ellipse cx="80" cy="106" rx="30" ry="8" fill="#c9a24a"/>`),
  clothes: W(`<path d="M50 24 L66 16 C70 26 90 26 94 16 L110 24 L128 52 L112 60 L108 52 L108 112 L52 112 L52 52 L48 60 L32 52Z" fill="#5f8fd0"/>
    <path class="no" d="M80 24 C90 26 94 16 94 16 L110 24 L128 52 L112 60 L108 52 L108 112 L80 112Z" fill="#0002"/><path d="M80 26 L80 112" fill="none" stroke-width="2.5"/>
    <circle cx="80" cy="44" r="3" fill="#f2c443"/><circle cx="80" cy="62" r="3" fill="#f2c443"/><circle cx="80" cy="80" r="3" fill="#f2c443"/><path d="M52 96 L108 96" fill="none" stroke-width="2.5"/>`),
  cloak: W(`<path d="M64 14 C72 22 88 22 96 14 L104 20 C112 54 126 86 132 114 L28 114 C34 86 48 54 56 20Z" fill="#7a2f3a"/><path class="no" d="M80 22 L104 20 C112 54 126 86 132 114 L80 114Z" fill="#0003"/>
    <path d="M64 14 C70 34 90 34 96 14" fill="#9b3b49"/><circle cx="80" cy="30" r="6" fill="#f2c443"/>`),
  boots: W(`<path d="M44 20 L70 20 L70 86 L92 92 C100 94 100 112 92 112 L40 112 L42 86Z" fill="#7a4b26"/><path d="M42 98 L96 98" fill="none" stroke-width="2.5"/><rect x="42" y="20" width="30" height="12" fill="#5b3a22"/>
    <path d="M86 16 L112 16 L112 82 L130 88 C138 90 138 108 130 108 L84 108 L86 82Z" fill="#9a6435"/><rect x="86" y="16" width="28" height="12" fill="#7a4b26"/>`),
  hat: W(`<ellipse cx="80" cy="96" rx="56" ry="14" fill="#3f3a6e"/><path d="M52 94 C52 60 64 40 80 14 C96 40 108 60 108 94Z" fill="#4f4a8a"/><path class="no" d="M80 14 C96 40 108 60 108 94 L80 94Z" fill="#0003"/>
    <path d="M54 82 L106 82 L107 92 L53 92Z" fill="#f2c443"/><path class="no" d="M70 50 L73 56 L79 56 L74 60 L76 66 L70 62 L64 66 L66 60 L61 56 L67 56Z" fill="#ffe36a"/>`),
  helmet: W(`<path d="M40 76 C40 34 60 18 80 18 C100 18 120 34 120 76 L120 104 L96 104 L96 82 L64 82 L64 104 L40 104Z" fill="#aeb6c2"/><path class="no" d="M80 18 C100 18 120 34 120 76 L120 104 L96 104 L96 82 L80 82Z" fill="#0002"/>
    <rect x="58" y="56" width="44" height="10" rx="3" fill="#1d1d1d"/><path d="M80 18 L80 56" fill="none" stroke-width="3"/>`),
  quill: W(`<path d="M120 10 C80 20 52 56 44 100 C66 86 96 60 120 10Z" fill="#f4f0e8"/><path class="no" d="M120 10 C100 40 80 64 50 94" stroke="#c9bfae" stroke-width="3" fill="none"/>
    ${[0,1,2,3,4].map(i=>`<path class="no" d="M${104-i*12} ${26+i*13} L${92-i*12} ${24+i*13}" stroke="#c9bfae" stroke-width="2"/>`).join('')}
    <path d="M50 94 L36 120" fill="none" stroke-width="4"/><path class="no" d="M50 94 L38 118" stroke="#3b3b3b" stroke-width="3"/>`),
  ink: W(`<path d="M56 50 L104 50 L112 66 L112 110 L48 110 L48 66Z" fill="#2f3a5c"/><path class="no" d="M80 50 L104 50 L112 66 L112 110 L80 110Z" fill="#0003"/>
    <rect x="66" y="34" width="28" height="18" rx="3" fill="#1d1d1d"/><path class="no" d="M54 72 L106 72" stroke="#5b6a9a" stroke-width="5"/>
    <path d="M112 6 C94 14 86 30 86 46 C96 36 106 24 112 6Z" fill="#f4f0e8"/><path d="M86 46 L84 56" fill="none" stroke-width="3"/>`),
  paper: W(`<path d="M44 16 L104 16 L120 32 L120 114 L44 114Z" fill="#f4ecdc"/><path d="M104 16 L104 32 L120 32" fill="#e0d4bc"/>
    <path class="no" d="M56 44h52M56 58h52M56 72h52M56 86h36" stroke="#b9a88d" stroke-width="3"/>`),
  chest: W(`<path d="M34 56 C34 28 126 28 126 56Z" fill="#9a6435"/><rect x="34" y="56" width="92" height="54" rx="3" fill="#7a4b26"/>
    <path class="no" d="M80 34 C110 34 126 40 126 56 L126 110 L80 110Z" fill="#0002"/><path d="M48 33 L48 110 M112 33 L112 110" fill="none" style="stroke:#f2c443;stroke-width:7"/>
    <rect x="70" y="50" width="20" height="22" rx="3" fill="#f2c443"/><circle class="no" cx="80" cy="60" r="3" fill="#1d1d1d"/><path d="M34 56 L126 56" fill="none" stroke-width="3"/>`),
  barrel: W(`<path d="M50 14 C40 40 40 90 50 116 L110 116 C120 90 120 40 110 14Z" fill="#a8703c"/><path class="no" d="M80 14 L110 14 C120 40 120 90 110 116 L80 116Z" fill="#0002"/>
    <path d="M46 34 L114 34 M43 96 L117 96" fill="none" style="stroke:#5a5a5a;stroke-width:7"/><path class="no" d="M64 16 C60 44 60 86 64 114 M96 16 C100 44 100 86 96 114" stroke="#7a4b26" stroke-width="2.5" fill="none"/>`),
  sack: W(`<path d="M60 28 C40 50 34 100 50 114 L110 114 C126 100 120 50 100 28Z" fill="#d9b874"/><path class="no" d="M80 30 L100 28 C120 50 126 100 110 114 L80 114Z" fill="#0002"/>
    <path d="M58 30 C70 22 90 22 102 30 L96 16 C90 20 70 20 64 16Z" fill="#c99a5a"/><path d="M58 32 L102 32" fill="none" style="stroke:#7a4b26;stroke-width:5"/>`),
  pot: W(`<path d="M30 48 L130 48 L122 60 C120 96 104 112 80 112 C56 112 40 96 38 60Z" fill="#3b3b3b"/><path class="no" d="M80 50 L128 50 L122 60 C120 96 104 112 80 112Z" fill="#0004"/>
    <path d="M52 48 C52 20 108 20 108 48" fill="none" stroke-width="5"/><path class="no" d="M52 64 C64 70 96 70 108 64" stroke="#7a7a7a" stroke-width="4" fill="none"/>`),
  bedroll: W(`<rect x="36" y="44" width="88" height="56" rx="28" fill="#4f9a4a"/><ellipse cx="38" cy="72" rx="12" ry="28" fill="#6ab765"/><ellipse class="no" cx="38" cy="72" rx="6" ry="16" fill="none" stroke="#2f6a2b" stroke-width="3"/>
    <path d="M70 42 L70 102 M100 42 L100 102" fill="none" style="stroke:#7a4b26;stroke-width:7"/>`),
  tent: W(`<path d="M80 14 L136 110 L24 110Z" fill="#c99a5a"/><path class="no" d="M80 14 L136 110 L80 110Z" fill="#0002"/><path d="M80 52 L98 110 L62 110Z" fill="#5b3a22"/><path d="M80 14 L80 6" fill="none" stroke-width="4"/>`),
  food: W(`<path d="M30 80 C30 50 90 46 100 64 C112 84 90 108 60 106 C40 104 30 96 30 80Z" fill="#d99a4a"/><path class="no" d="M44 70 L52 62 M60 66 L68 58 M76 66 L84 58" stroke="#a8661c" stroke-width="4"/>
    <circle cx="112" cy="92" r="18" fill="#f2c443"/><path class="no" d="M100 88 L124 88 M112 76 L112 108" stroke="#c99325" stroke-width="2"/><path d="M96 40 C108 30 124 34 126 46 C118 54 104 52 96 40Z" fill="#d6332f"/>`),
  waterskin: W(`<path d="M74 20 L86 20 L86 32 C112 40 120 70 112 96 C104 114 56 114 48 96 C40 70 48 40 74 32Z" fill="#9a6435"/><path class="no" d="M86 32 C112 40 120 70 112 96 C108 106 96 112 80 112 L80 32Z" fill="#0002"/>
    <rect x="70" y="12" width="20" height="10" rx="3" fill="#5b3a22"/><path d="M50 50 C70 60 90 60 110 50" fill="none" stroke-width="3"/>`),
  mug: W(`<rect x="44" y="34" width="56" height="74" rx="6" fill="#a8703c"/><path d="M100 50 C126 50 126 92 100 92" fill="none" stroke-width="9"/><path class="no" d="M100 50 C122 50 122 92 100 92" fill="none" stroke="#a8703c" stroke-width="4"/>
    <path d="M44 48 L100 48 M44 92 L100 92" fill="none" style="stroke:#5a5a5a;stroke-width:5"/><path d="M40 34 C44 18 100 18 104 34Z" fill="#f4ecdc"/>`),
  chain: W(`${[0,1,2,3,4].map(i=>`<ellipse cx="${36+i*22}" cy="${40+i*16}" rx="${i%2?8:16}" ry="${i%2?16:9}" fill="none" style="stroke:#120d08;stroke-width:11" transform="rotate(35 ${36+i*22} ${40+i*16})"/><ellipse class="no" cx="${36+i*22}" cy="${40+i*16}" rx="${i%2?8:16}" ry="${i%2?16:9}" fill="none" stroke="#aeb6c2" stroke-width="5" transform="rotate(35 ${36+i*22} ${40+i*16})"/>`).join('')}`),
  key: W(`<circle cx="58" cy="44" r="24" fill="#f2c443"/><circle cx="58" cy="44" r="10" fill="#c99325"/><path d="M74 60 L124 110" fill="none" style="stroke:#120d08;stroke-width:14"/><path class="no" d="M74 60 L124 110" stroke="#f2c443" stroke-width="8"/>
    <path d="M104 90 L94 100 M116 102 L106 112" fill="none" style="stroke:#120d08;stroke-width:8"/>`),
  lock: W(`<path d="M56 54 L56 38 C56 12 104 12 104 38 L104 54" fill="none" style="stroke:#120d08;stroke-width:16"/><path class="no" d="M56 54 L56 38 C56 16 104 16 104 38 L104 54" fill="none" stroke="#aeb6c2" stroke-width="9"/>
    <rect x="42" y="52" width="76" height="60" rx="8" fill="#f2c443"/><circle cx="80" cy="76" r="7" fill="#1d1d1d"/><path d="M80 80 L80 96" fill="none" stroke-width="5"/>`),
  hammer: W(`<g transform="rotate(-30 80 66)"><rect x="75" y="36" width="10" height="84" rx="3" fill="#a8703c"/><rect x="50" y="16" width="60" height="26" rx="4" fill="#7a7f88"/><path class="no" d="M80 18 L108 18 L108 40 L80 40Z" fill="#0002"/></g>`),
  pick: W(`<g transform="rotate(-25 80 66)"><rect x="75" y="30" width="10" height="90" rx="3" fill="#a8703c"/><path d="M24 40 C50 18 110 18 136 40 C110 30 50 30 24 40Z" fill="#aeb6c2"/><rect x="72" y="24" width="16" height="16" rx="2" fill="#7a7f88"/></g>`),
  shovel: W(`<g transform="rotate(-30 80 66)"><rect x="76" y="6" width="8" height="72" rx="3" fill="#a8703c"/><path d="M68 4 L92 4" fill="none" stroke-width="6"/><path d="M60 76 L100 76 L98 106 C94 122 66 122 62 106Z" fill="#aeb6c2"/></g>`),
  crowbar: W(`<path d="M40 112 L112 26 C118 18 128 20 128 30" fill="none" style="stroke:#120d08;stroke-width:14"/><path class="no" d="M40 112 L112 26 C118 18 128 20 128 30" fill="none" stroke="#c8473f" stroke-width="8"/><path d="M36 106 L30 118 L44 114" fill="none" stroke-width="5"/>`),
  spyglass: W(`<g transform="rotate(-25 80 66)"><rect x="20" y="54" width="40" height="22" rx="3" fill="#c99325"/><rect x="58" y="50" width="40" height="30" rx="3" fill="#7a4b26"/><rect x="96" y="46" width="40" height="38" rx="3" fill="#c99325"/>
    <ellipse cx="136" cy="65" rx="5" ry="19" fill="#5fd4ff"/></g>`),
  magnifier: W(`<circle cx="70" cy="56" r="34" fill="#c9eefa"/><circle cx="70" cy="56" r="34" fill="none" style="stroke:#c99325;stroke-width:9"/><path class="no" d="M54 40 C60 34 68 32 74 34" stroke="#fff" stroke-width="5" fill="none"/>
    <path d="M96 82 L126 114" fill="none" style="stroke:#120d08;stroke-width:15"/><path class="no" d="M96 82 L126 114" stroke="#7a4b26" stroke-width="9"/>`),
  mirror: W(`<ellipse cx="80" cy="54" rx="34" ry="42" fill="#c9eefa"/><ellipse cx="80" cy="54" rx="34" ry="42" fill="none" style="stroke:#aeb6c2;stroke-width:8"/><path class="no" d="M62 30 L74 22 M60 46 L88 24" stroke="#fff" stroke-width="5"/>
    <rect x="74" y="96" width="12" height="24" rx="3" fill="#aeb6c2"/>`),
  bell: W(`<path d="M80 14 C56 14 50 40 48 74 C46 90 38 96 34 100 L126 100 C122 96 114 90 112 74 C110 40 104 14 80 14Z" fill="#f2c443"/><path class="no" d="M80 14 C104 14 110 40 112 74 C114 90 122 96 126 100 L80 100Z" fill="#c99325"/>
    <circle cx="80" cy="108" r="9" fill="#c99325"/><circle cx="80" cy="10" r="6" fill="none" stroke-width="4"/>`),
  hourglass: W(`<rect x="44" y="10" width="72" height="12" rx="3" fill="#7a4b26"/><rect x="44" y="106" width="72" height="12" rx="3" fill="#7a4b26"/><path d="M54 22 L106 22 C106 50 86 56 86 64 C86 72 106 78 106 106 L54 106 C54 78 74 72 74 64 C74 56 54 50 54 22Z" fill="#d9eef5"/>
    <path class="no" d="M62 36 L98 36 C94 48 86 54 80 60 C74 54 66 48 62 36Z M58 104 C62 90 74 84 80 84 C86 84 98 90 102 104Z" fill="#f2c443"/>`),
  scales: W(`<rect x="76" y="20" width="8" height="86" fill="#c99325"/><rect x="54" y="104" width="52" height="10" rx="3" fill="#7a4b26"/><path d="M30 34 L130 34" fill="none" style="stroke:#120d08;stroke-width:9"/><path class="no" d="M30 34 L130 34" stroke="#c99325" stroke-width="4"/>
    <path d="M22 70 C22 84 54 84 54 70Z M106 70 C106 84 138 84 138 70Z" fill="#f2c443"/><path d="M38 34 L22 70 M38 34 L54 70 M122 34 L106 70 M122 34 L138 70" fill="none" stroke-width="2"/>`),
  whistle: W(`<path d="M36 56 L100 56 C124 56 132 76 120 92 C108 106 86 100 84 84 L36 84Z" fill="#aeb6c2"/><rect x="26" y="54" width="14" height="32" rx="3" fill="#7a7f88"/><rect x="60" y="48" width="14" height="10" fill="#1d1d1d"/><circle cx="106" cy="80" r="6" fill="#7a7f88"/>`),
  animal: W(`<path d="M30 78 C30 56 52 48 78 50 L104 50 L110 24 L122 26 L124 40 L138 52 L134 62 L118 60 L112 74 C112 92 100 96 96 96 L98 116 L88 116 L84 96 L56 96 L54 116 L44 116 L44 94 C34 92 30 86 30 78Z" fill="#a8703c"/>
    <path class="no" d="M108 30 L104 50 L80 50 C70 40 84 30 108 30Z" fill="#5b3a22"/><circle class="no" cx="122" cy="42" r="2.5" fill="#000"/><path d="M30 76 C20 82 18 96 22 104" fill="none" stroke-width="5"/>`),
  cart: W(`<path d="M24 50 L132 50 L124 84 L32 84Z" fill="#a8703c"/><path class="no" d="M28 62 L128 62 M30 74 L126 74" stroke="#7a4b26" stroke-width="3"/><circle cx="50" cy="94" r="20" fill="#7a4b26"/><circle cx="110" cy="94" r="20" fill="#7a4b26"/>
    <circle class="no" cx="50" cy="94" r="6" fill="#f2c443"/><circle class="no" cx="110" cy="94" r="6" fill="#f2c443"/>`),
  boat: W(`<path d="M18 74 L142 74 C134 100 112 110 80 110 C48 110 26 100 18 74Z" fill="#9a6435"/><path class="no" d="M80 74 L142 74 C134 100 112 110 80 110Z" fill="#0002"/><rect x="77" y="10" width="6" height="66" fill="#7a4b26"/>
    <path d="M84 14 L128 66 L84 66Z" fill="#f4ecdc"/><path d="M76 20 L40 66 L76 66Z" fill="#e8dcc0"/><path class="no" d="M10 112 C30 104 50 120 70 112 S110 104 150 112" stroke="#5fb1ea" stroke-width="5" fill="none"/>`),
  saddle: W(`<path d="M24 70 C34 40 60 52 80 52 C100 52 126 40 136 70 C120 66 104 76 80 76 C56 76 40 66 24 70Z" fill="#7a4b26"/><path d="M50 72 L50 108 M110 72 L110 108" fill="none" stroke-width="4"/><path d="M42 108 L58 108 M102 108 L118 108" fill="none" stroke-width="6"/>
    <path d="M70 52 C70 36 90 36 90 52" fill="#5b3a22"/>`),
  lute: W(`<g transform="rotate(-30 80 66)"><ellipse cx="80" cy="88" rx="30" ry="34" fill="#c99a5a"/><path class="no" d="M80 54 C98 54 110 70 110 88 C110 108 98 122 80 122Z" fill="#0002"/><circle cx="80" cy="84" r="9" fill="#3b2414"/>
    <rect x="74" y="6" width="12" height="52" fill="#7a4b26"/><rect x="70" y="0" width="20" height="12" rx="3" fill="#5b3a22"/><path class="no" d="M77 10 L77 110 M80 10 L80 110 M83 10 L83 110" stroke="#f4ecdc" stroke-width="1"/></g>`),
  drum: W(`<ellipse cx="80" cy="40" rx="44" ry="16" fill="#f4ecdc"/><path d="M36 40 L36 96 C36 116 124 116 124 96 L124 40" fill="#c8473f"/><ellipse cx="80" cy="40" rx="44" ry="16" fill="#f4ecdc"/>
    <path class="no" d="M40 52 L60 100 L80 52 L100 100 L120 52" stroke="#f2c443" stroke-width="3" fill="none"/>`),
  flute: W(`<g transform="rotate(-30 80 66)"><rect x="20" y="58" width="120" height="14" rx="7" fill="#c99a5a"/>${[0,1,2,3,4].map(i=>`<circle cx="${60+i*14}" cy="65" r="3" fill="#3b2414"/>`).join('')}<rect x="20" y="58" width="16" height="14" rx="6" fill="#7a4b26"/></g>`),
  dice: W(`<path d="M30 56 L64 40 L98 56 L64 72Z" fill="#f4ecdc"/><path d="M30 56 L64 72 L64 108 L30 92Z" fill="#e0d4bc"/><path d="M98 56 L64 72 L64 108 L98 92Z" fill="#c8bca4"/>
    <circle class="no" cx="64" cy="56" r="4" fill="#d6332f"/><circle class="no" cx="46" cy="78" r="3.5" fill="#1d1d1d"/><circle class="no" cx="82" cy="78" r="3.5" fill="#1d1d1d"/><circle class="no" cx="82" cy="94" r="3.5" fill="#1d1d1d"/>
    <path d="M108 40 L134 54 L124 84 L96 84 L90 58Z" fill="#a35cf0"/><path class="no" d="M108 40 L112 64 L124 84 M112 64 L90 58 M112 64 L96 84" stroke="#6e2fc0" stroke-width="2" fill="none"/>`),
  kit: W(`<rect x="30" y="40" width="100" height="70" rx="8" fill="#7a4b26"/><path class="no" d="M80 40 L130 40 L130 110 L80 110Z" fill="#0002"/><path d="M60 40 C60 22 100 22 100 40" fill="none" stroke-width="6"/>
    <rect x="70" y="58" width="20" height="34" rx="2" fill="#f4ecdc"/><rect x="63" y="65" width="34" height="20" rx="2" fill="#f4ecdc"/><path class="no" d="M76 70 L84 70 L84 64 M76 80 L84 80" stroke="#d6332f" stroke-width="0"/>`),
  wand: W(`<g transform="rotate(-40 80 66)"><rect x="76" y="24" width="8" height="92" rx="3" fill="#5b3a22"/><rect x="74" y="80" width="12" height="36" rx="4" fill="#7a4b26"/><circle cx="80" cy="20" r="8" fill="#5fd4ff"/></g>
    ${'<path class="no" d="M118 18 L121 26 L129 29 L121 32 L118 40 L115 32 L107 29 L115 26Z" fill="#ffe36a"/>'}`),
  orb: W(`<path d="M50 106 L110 106 L100 88 L60 88Z" fill="#7a4b26"/><circle cx="80" cy="56" r="38" fill="#8a4fd1"/><circle class="no" cx="80" cy="56" r="38" fill="url(#none)"/><path class="no" d="M80 18 A38 38 0 0 1 80 94Z" fill="#0002"/>
    <circle class="no" cx="66" cy="42" r="10" fill="#fff6"/><circle class="no" cx="92" cy="66" r="5" fill="#d9b8ff"/>`),
  holy: W(`<circle cx="80" cy="66" r="40" fill="#f2c443"/><circle class="no" cx="80" cy="66" r="30" fill="none" stroke="#c99325" stroke-width="4"/><path d="M80 34 L88 58 L112 66 L88 74 L80 98 L72 74 L48 66 L72 58Z" fill="#fff6d0"/>
    <path d="M80 14 L80 26" fill="none" stroke-width="4"/>`),
  leaf: W(`<path d="M80 116 C80 80 74 50 60 30" fill="none" stroke-width="5"/><path d="M60 30 C30 30 24 60 40 74 C56 64 64 48 60 30Z" fill="#4f9a4a"/><path d="M78 70 C100 46 128 54 128 74 C110 86 92 84 78 70Z" fill="#6ab765"/>
    <path d="M76 52 C82 28 106 18 116 30 C108 48 92 54 76 52Z" fill="#3f8a3a"/><circle cx="56" cy="90" r="6" fill="#f4f0e8"/><circle cx="66" cy="98" r="6" fill="#f4f0e8"/>`),
  whip: W(`<path d="M30 108 L54 84" fill="none" style="stroke:#120d08;stroke-width:14"/><path class="no" d="M30 108 L54 84" stroke="#5b3a22" stroke-width="8"/>
    ${'<path d="M54 84 C90 50 130 80 120 40 C114 18 84 24 96 44" fill="none" style="stroke:#120d08;stroke-width:9"/><path class="no" d="M54 84 C90 50 130 80 120 40 C114 18 84 24 96 44" fill="none" stroke="#a8703c" stroke-width="4"/>'}`),
  flail: W(`<g transform="rotate(-30 80 66)"><rect x="75" y="64" width="10" height="56" rx="3" fill="#8a5a2a"/></g><path d="M66 58 C60 46 58 40 62 32" fill="none" style="stroke:#120d08;stroke-width:8"/><path class="no" d="M66 58 C60 46 58 40 62 32" fill="none" stroke="#aeb6c2" stroke-width="3" stroke-dasharray="4 3"/>
    <circle cx="62" cy="26" r="18" fill="#7a7f88"/><path d="M62 4 L68 12 L56 12Z M84 26 L76 32 L76 20Z M40 26 L48 20 L48 32Z M62 48 L56 40 L68 40Z" fill="#e9edf2"/>`),
  polearm: W(`<g transform="rotate(-35 80 66)"><rect x="76" y="30" width="8" height="96" rx="3" fill="#a8703c"/><path d="M84 30 C112 28 120 50 112 72 C104 62 94 58 84 58Z" fill="#e9edf2"/><path d="M80 0 L88 30 L72 30Z" fill="#e9edf2"/><path d="M76 40 L60 34 L76 50Z" fill="#e9edf2"/></g>`),
  trident: W(`<g transform="rotate(-35 80 66)"><rect x="76" y="40" width="8" height="86" rx="3" fill="#a8703c"/><path d="M54 40 L106 40 L106 46 L54 46Z" fill="#c9ced6"/><path d="M80 2 L86 16 L84 44 L76 44 L74 16Z M56 10 L60 20 L60 44 L54 44 L52 20Z M104 10 L108 20 L106 44 L100 44 L100 20Z" fill="#e9edf2"/></g>`),
  sling: W(`<path d="M30 30 C50 70 70 90 80 96 C90 90 110 70 130 30" fill="none" style="stroke:#120d08;stroke-width:9"/><path class="no" d="M30 30 C50 70 70 90 80 96 C90 90 110 70 130 30" fill="none" stroke="#a8703c" stroke-width="4"/>
    <ellipse cx="80" cy="96" rx="18" ry="10" fill="#7a4b26"/><circle cx="80" cy="90" r="8" fill="#aeb6c2"/>`),
  net: W(`<path d="M30 30 L130 30 L118 112 L42 112Z" fill="#00000010"/>${[0,1,2,3,4].map(i=>`<path d="M${30+i*25} 30 L${42+i*19} 112" fill="none" style="stroke:#c99a5a;stroke-width:3"/><path d="M${30+i*3} ${30+i*20.5} L${130-i*3} ${30+i*20.5}" fill="none" style="stroke:#c99a5a;stroke-width:3"/>`).join('')}
    ${[0,1,2,3].map(i=>`<circle cx="${36+i*30}" cy="112" r="5" fill="#7a7f88"/>`).join('')}`),
  blowgun: W(`<g transform="rotate(-25 80 66)"><rect x="14" y="58" width="132" height="14" rx="7" fill="#6a8a3a"/><rect x="40" y="56" width="10" height="18" fill="#4a6a2a"/><rect x="100" y="56" width="10" height="18" fill="#4a6a2a"/></g>`),
  caltrops: W(`${[[50,80],[96,70],[76,100],[116,100]].map(([x,y])=>`<path d="M${x} ${y-18} L${x+6} ${y} L${x+16} ${y+10} L${x} ${y+5} L${x-16} ${y+10} L${x-6} ${y}Z" fill="#7a7f88"/>`).join('')}`),
  trap: W(`<path d="M24 90 C24 50 70 40 80 40 C90 40 136 50 136 90" fill="none" style="stroke:#120d08;stroke-width:12"/><path class="no" d="M24 90 C24 50 70 40 80 40 C90 40 136 50 136 90" fill="none" stroke="#aeb6c2" stroke-width="6"/>
    ${[0,1,2,3,4,5].map(i=>`<path d="M${36+i*18} ${i<3?64-i*6:52+(i-3)*6} l6 12 l-12 0z" fill="#e9edf2"/>`).join('')}<rect x="40" y="88" width="80" height="14" rx="4" fill="#5a5a5a"/>`),
  ladder: W(`<path d="M50 10 L50 120 M110 10 L110 120" fill="none" style="stroke:#120d08;stroke-width:12"/><path class="no" d="M50 10 L50 120 M110 10 L110 120" stroke="#a8703c" stroke-width="6"/>
    ${[0,1,2,3,4].map(i=>`<rect x="50" y="${22+i*22}" width="60" height="7" fill="#c99a5a"/>`).join('')}`),
  quiver: W(`<g transform="rotate(-20 80 66)"><path d="M58 36 L102 36 L96 120 L64 120Z" fill="#7a4b26"/><path class="no" d="M80 36 L102 36 L96 120 L80 120Z" fill="#0002"/><path d="M58 60 L102 60 M60 96 L98 96" fill="none" style="stroke:#f2c443;stroke-width:5"/>
    ${[0,1,2].map(i=>`<path d="M${66+i*12} 36 L${66+i*12} 8 M${60+i*12} 14 L${66+i*12} 4 L${72+i*12} 14" fill="none" style="stroke:#e8483f;stroke-width:4"/>`).join('')}</g>`),
  tube: W(`<g transform="rotate(-30 80 66)"><rect x="66" y="10" width="28" height="110" rx="10" fill="#9a6435"/><rect x="64" y="10" width="32" height="16" rx="6" fill="#5b3a22"/><path d="M66 50 L94 50 M66 90 L94 90" fill="none" style="stroke:#f2c443;stroke-width:4"/></g>`),
  pole: W(`<path d="M30 116 L130 14" fill="none" style="stroke:#120d08;stroke-width:14"/><path class="no" d="M30 116 L130 14" stroke="#c99a5a" stroke-width="8"/>`),
  soap: W(`<rect x="40" y="58" width="80" height="44" rx="14" fill="#f2b5d4"/><path class="no" d="M80 58 L106 58 C114 58 120 64 120 72 L120 88 C120 96 114 102 106 102 L80 102Z" fill="#0002"/>
    <circle cx="62" cy="40" r="10" fill="#d9eef5"/><circle cx="90" cy="30" r="14" fill="#d9eef5"/><circle cx="110" cy="46" r="7" fill="#d9eef5"/>`),
  chalk: W(`<g transform="rotate(-30 80 66)"><rect x="70" y="20" width="20" height="90" rx="4" fill="#f4f0e8"/><path class="no" d="M70 30 L90 30" stroke="#d9d4c8" stroke-width="2"/></g><path class="no" d="M28 110 C50 100 70 116 96 106" stroke="#f4f0e8" stroke-width="5" fill="none" stroke-linecap="round"/>`),
  tattoo: W(`<path d="M40 110 C40 70 50 30 80 20 C110 30 120 70 120 110Z" fill="#e0b48a"/><path d="M80 40 C66 54 66 70 80 84 C94 70 94 54 80 40Z" fill="#2f6fcf"/><path d="M62 62 L98 62" fill="none" style="stroke:#2f6fcf;stroke-width:4"/><circle cx="80" cy="62" r="5" fill="#f2c443"/>`),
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

export function itemArt(a: string): string {
  return (ART as Record<string, string>)[a] ?? SPELL_ART[a] ?? ART.bag;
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

/* ---------- Kouzla: symbol energie nebo účinku se září ---------- */
const glow = (c: string) => `<circle class="no" cx="80" cy="62" r="54" fill="${c}" opacity=".28"/><circle class="no" cx="80" cy="62" r="36" fill="${c}" opacity=".35"/>`;
const S = (c: string, inner: string) =>
  `<svg viewBox="0 0 160 130" aria-hidden="true"><ellipse class="no" cx="80" cy="120" rx="40" ry="6" fill="#0004"/>${glow(c)}<g class="o">${inner}</g>${sparks}</svg>`;
const star = (x: number, y: number, r: number, c: string) =>
  `<path class="no" d="M${x} ${y - r} L${x + r * 0.3} ${y - r * 0.3} L${x + r} ${y} L${x + r * 0.3} ${y + r * 0.3} L${x} ${y + r} L${x - r * 0.3} ${y + r * 0.3} L${x - r} ${y} L${x - r * 0.3} ${y - r * 0.3}Z" fill="${c}"/>`;

const SPELL_ART: Record<string, string> = {
  's-fire': S('#ff8a1e', `<path d="M80 8 C96 34 120 44 114 78 C110 104 92 114 80 114 C62 114 44 102 44 78 C44 58 58 50 62 32 C70 44 72 52 76 56 C80 40 78 24 80 8Z" fill="#e8483f"/>
    <path d="M80 44 C90 60 102 70 98 88 C96 102 88 108 80 108 C70 108 62 100 62 88 C62 76 70 72 72 62 C76 70 78 72 80 74Z" fill="#ff9a2e"/><path class="no" d="M80 74 C86 84 90 90 88 98 C86 104 82 106 80 106 C76 106 72 102 72 96 C72 90 78 86 80 74Z" fill="#ffe36a"/>`),
  's-cold': S('#5fd4ff', `${[0, 60, 120].map((r) => `<g transform="rotate(${r} 80 62)"><rect x="76" y="14" width="8" height="96" rx="3" fill="#d9f4ff"/><path d="M68 26 L80 38 L92 26 M68 98 L80 86 L92 98" fill="none" style="stroke:#120d08;stroke-width:10"/><path class="no" d="M68 26 L80 38 L92 26 M68 98 L80 86 L92 98" fill="none" stroke="#d9f4ff" stroke-width="5"/></g>`).join('')}<circle cx="80" cy="62" r="10" fill="#9fe6ff"/>`),
  's-lightning': S('#ffe36a', `<path d="M92 6 L46 70 L74 70 L60 120 L116 48 L86 48 L104 6Z" fill="#ffe36a"/><path class="no" d="M92 10 L56 64 L80 64 L72 98" fill="none" stroke="#fff" stroke-width="4"/>`),
  's-thunder': S('#8fb3ff', `<circle cx="80" cy="62" r="16" fill="#3e7fd6"/>${[28, 42, 56].map((r, i) => `<path d="M${80 - r} ${62 - r * 0.7} A${r} ${r} 0 0 0 ${80 - r} ${62 + r * 0.7} M${80 + r} ${62 - r * 0.7} A${r} ${r} 0 0 1 ${80 + r} ${62 + r * 0.7}" fill="none" style="stroke:#120d08;stroke-width:${11 - i * 2}"/><path class="no" d="M${80 - r} ${62 - r * 0.7} A${r} ${r} 0 0 0 ${80 - r} ${62 + r * 0.7} M${80 + r} ${62 - r * 0.7} A${r} ${r} 0 0 1 ${80 + r} ${62 + r * 0.7}" fill="none" stroke="#bcd3ff" stroke-width="${6 - i * 1.5}"/>`).join('')}`),
  's-acid': S('#8be04a', `<path d="M80 8 C94 34 116 58 116 80 C116 102 100 116 80 116 C60 116 44 102 44 80 C44 58 66 34 80 8Z" fill="#6ac23a"/><path class="no" d="M80 30 C88 46 104 64 104 80 C104 96 94 104 82 106" fill="none" stroke="#b8f07a" stroke-width="5"/>
    <circle class="no" cx="68" cy="82" r="8" fill="#b8f07a"/><circle class="no" cx="88" cy="70" r="5" fill="#b8f07a"/><circle cx="124" cy="104" r="7" fill="#6ac23a"/><circle cx="36" cy="108" r="5" fill="#6ac23a"/>`),
  's-poison': S('#9a5ce0', `<path d="M58 30 L102 30 L96 44 C118 52 124 80 112 98 C100 116 60 116 48 98 C36 80 42 52 64 44Z" fill="#6c3fb0"/><rect x="62" y="16" width="36" height="16" rx="4" fill="#3b3b3b"/>
    <circle class="no" cx="80" cy="76" r="16" fill="#e9e0ff"/><circle class="no" cx="74" cy="74" r="4" fill="#3b1f6e"/><circle class="no" cx="86" cy="74" r="4" fill="#3b1f6e"/><rect class="no" x="72" y="86" width="16" height="6" fill="#e9e0ff"/>`),
  's-necrotic': S('#5fbf6a', `<path d="M44 58 C44 30 60 16 80 16 C100 16 116 30 116 58 C116 74 108 80 104 86 L104 104 L56 104 L56 86 C52 80 44 74 44 58Z" fill="#e9e4d6"/>
    <path d="M58 56 C58 46 74 46 74 58 C74 66 58 68 58 56Z M86 58 C86 46 102 46 102 56 C102 68 86 66 86 58Z" fill="#163a1c"/><circle class="no" cx="66" cy="57" r="3" fill="#7dff8a"/><circle class="no" cx="94" cy="57" r="3" fill="#7dff8a"/>
    <path d="M76 76 L80 68 L84 76Z" fill="#163a1c"/><path d="M66 104 L66 92 M76 104 L76 92 M86 104 L86 92 M96 104 L96 92" fill="none" stroke-width="3"/>`),
  's-radiant': S('#ffe36a', `${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<path d="M80 62 L${80 + 56 * Math.cos(i * Math.PI / 4 - 0.12)} ${62 + 56 * Math.sin(i * Math.PI / 4 - 0.12)} L${80 + 56 * Math.cos(i * Math.PI / 4 + 0.12)} ${62 + 56 * Math.sin(i * Math.PI / 4 + 0.12)}Z" fill="#ffd34a"/>`).join('')}<circle cx="80" cy="62" r="26" fill="#fff3b0"/><circle class="no" cx="80" cy="62" r="14" fill="#fff"/>`),
  's-force': S('#b48af0', `${[[30, 100], [56, 108], [40, 76]].map(([x, y]) => `<path d="M${x} ${y} L${x + 70} ${y - 70}" fill="none" style="stroke:#120d08;stroke-width:14"/><path class="no" d="M${x} ${y} L${x + 70} ${y - 70}" stroke="#d9c4ff" stroke-width="7" stroke-linecap="round"/>${star(x + 72, y - 72, 14, '#fff')}`).join('')}`),
  's-psychic': S('#ff7ad1', `<path d="M80 62 m0 0 a6 6 0 0 1 6 6 a12 12 0 0 1 -18 0 a18 18 0 0 1 24 -18 a24 24 0 0 1 6 36 a30 30 0 0 1 -48 -6 a36 36 0 0 1 12 -48 a42 42 0 0 1 54 12" fill="none" style="stroke:#120d08;stroke-width:12"/>
    <path class="no" d="M80 62 m0 0 a6 6 0 0 1 6 6 a12 12 0 0 1 -18 0 a18 18 0 0 1 24 -18 a24 24 0 0 1 6 36 a30 30 0 0 1 -48 -6 a36 36 0 0 1 12 -48 a42 42 0 0 1 54 12" fill="none" stroke="#ff9ade" stroke-width="6"/>`),
  's-heal': S('#7dff8a', `<path d="M80 112 C40 84 22 64 22 44 C22 26 36 16 50 16 C64 16 74 24 80 34 C86 24 96 16 110 16 C124 16 138 26 138 44 C138 64 120 84 80 112Z" fill="#e8483f"/>
    <path class="no" d="M70 40 L90 40 L90 54 L104 54 L104 74 L90 74 L90 88 L70 88 L70 74 L56 74 L56 54 L70 54Z" fill="#fff"/>`),
  's-ward': S('#5fb1ea', `<path d="M80 10 L126 26 C126 74 106 104 80 118 C54 104 34 74 34 26Z" fill="#3e7fd6"/><path class="no" d="M80 22 L114 34 C112 72 98 94 80 104Z" fill="#fff3"/>
    <path class="no" d="M80 40 L80 86 M64 52 L96 76 M96 52 L64 76" stroke="#d9f4ff" stroke-width="5" stroke-linecap="round"/>`),
  's-light': S('#fff3b0', `<circle cx="80" cy="58" r="30" fill="#fff3b0"/><circle class="no" cx="80" cy="58" r="18" fill="#fff"/>${[0, 1, 2, 3, 4, 5].map((i) => star(80 + 46 * Math.cos(i * 1.05), 58 + 46 * Math.sin(i * 1.05), 7, '#ffe36a')).join('')}<path d="M70 88 L90 88 L86 104 L74 104Z" fill="#c99325"/>`),
  's-sleep': S('#7a8cff', `<path d="M92 14 C62 18 44 44 50 72 C56 100 86 114 112 104 C90 100 74 82 74 60 C74 40 82 24 92 14Z" fill="#ffe36a"/>
    <path d="M100 30 L120 30 L100 52 L120 52" fill="none" style="stroke:#120d08;stroke-width:9"/><path class="no" d="M100 30 L120 30 L100 52 L120 52" fill="none" stroke="#fff" stroke-width="4"/>
    <path d="M118 62 L130 62 L118 76 L130 76" fill="none" style="stroke:#120d08;stroke-width:7"/><path class="no" d="M118 62 L130 62 L118 76 L130 76" fill="none" stroke="#fff" stroke-width="3"/>`),
  's-charm': S('#ff7ad1', `<path d="M80 108 C46 84 30 66 30 48 C30 32 42 22 56 22 C68 22 76 30 80 38 C84 30 92 22 104 22 C118 22 130 32 130 48 C130 66 114 84 80 108Z" fill="#ff5fae"/>
    <path class="no" d="M50 40 C54 32 62 30 66 34" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>${star(122, 22, 10, '#fff')}${star(34, 96, 8, '#fff')}`),
  's-eye': S('#5fe0d0', `<path d="M14 62 C40 22 120 22 146 62 C120 102 40 102 14 62Z" fill="#f4f0e8"/><circle cx="80" cy="62" r="26" fill="#1fa89a"/><circle class="no" cx="80" cy="62" r="12" fill="#0b2b28"/><circle class="no" cx="72" cy="54" r="6" fill="#fff"/>`),
  's-hand': S('#b48af0', `<path d="M52 116 L52 64 C52 56 62 56 62 64 L62 30 C62 22 72 22 72 30 L72 58 L72 22 C72 14 84 14 84 22 L84 58 L84 28 C84 20 96 20 96 28 L96 64 L96 44 C96 36 108 36 108 44 L108 84 C108 104 96 116 80 116Z" fill="#c9b0ff" opacity=".95"/>
    <path class="no" d="M60 100 C70 108 92 108 100 96" stroke="#fff8" stroke-width="5" fill="none"/>`),
  's-portal': S('#9a5ce0', `<ellipse cx="80" cy="62" rx="40" ry="54" fill="#2a1450"/>${[44, 32, 20].map((r, i) => `<ellipse class="no" cx="80" cy="62" rx="${r * 0.74}" ry="${r}" fill="none" stroke="${['#8d63d6', '#b48af0', '#e0d0ff'][i]}" stroke-width="5" stroke-dasharray="${18 - i * 4} 8" transform="rotate(${i * 30} 80 62)"/>`).join('')}<circle class="no" cx="80" cy="62" r="8" fill="#fff"/>`),
  's-summon': S('#5fd4ff', `<path d="M50 116 C40 90 40 50 50 34 C58 16 102 16 110 34 C120 50 120 90 110 116 L98 104 L88 116 L80 104 L72 116 L62 104Z" fill="#cfeefa" opacity=".92"/>
    <ellipse class="no" cx="68" cy="52" rx="7" ry="10" fill="#123"/><ellipse class="no" cx="92" cy="52" rx="7" ry="10" fill="#123"/><ellipse class="no" cx="80" cy="76" rx="8" ry="6" fill="#123"/>`),
  's-mask': S('#b48af0', `<path d="M24 40 C50 28 110 28 136 40 C138 72 116 96 80 104 C44 96 22 72 24 40Z" fill="#f4f0e8"/><path d="M46 54 C52 44 66 44 70 56 C62 62 52 62 46 54Z M90 56 C94 44 108 44 114 54 C108 62 98 62 90 56Z" fill="#3b1f6e"/>
    <path d="M64 80 C74 88 86 88 96 80" fill="none" stroke-width="4"/><path class="no" d="M80 32 C96 32 120 34 134 42 C134 70 116 92 80 102Z" fill="#0001"/>`),
  's-voice': S('#ffe36a', `<path d="M24 30 L114 30 C124 30 130 36 130 46 L130 76 C130 86 124 92 114 92 L64 92 L42 112 L46 92 C30 92 24 86 24 76Z" fill="#f4f0e8"/>
    <circle class="no" cx="56" cy="61" r="7" fill="#7a4b26"/><circle class="no" cx="78" cy="61" r="7" fill="#7a4b26"/><circle class="no" cx="100" cy="61" r="7" fill="#7a4b26"/>`),
  's-plant': S('#7dff8a', `<path d="M80 118 C80 90 80 60 84 30" fill="none" style="stroke:#120d08;stroke-width:12"/><path class="no" d="M80 118 C80 90 80 60 84 30" fill="none" stroke="#3f8a3a" stroke-width="6"/>
    <path d="M82 70 C60 70 40 54 38 34 C60 34 78 48 82 70Z" fill="#4f9a4a"/><path d="M82 52 C100 50 120 34 124 16 C100 16 84 30 82 52Z" fill="#6ab765"/><path d="M80 94 C100 94 118 84 126 68 C104 66 86 76 80 94Z" fill="#3f8a3a"/>`),
  's-shape': S('#ffb04a', `<path d="M30 96 C30 70 50 60 66 62 L76 38 L88 40 L86 60 C100 64 110 76 110 96Z" fill="#a8703c"/><path class="no" d="M76 38 L88 40 L86 60 L72 58Z" fill="#7a4b26"/>
    <path d="M112 60 L128 34 L134 60 M120 46 L138 46" fill="none" style="stroke:#120d08;stroke-width:9"/><path class="no" d="M112 60 L128 34 L134 60 M120 46 L138 46" fill="none" stroke="#ffe36a" stroke-width="4"/>
    <path d="M30 40 C40 20 60 22 62 32" fill="none" style="stroke:#120d08;stroke-width:9"/><path class="no" d="M30 40 C40 20 60 22 62 32" fill="none" stroke="#ffe36a" stroke-width="4"/>`),
  's-spark': S('#b48af0', `${star(80, 60, 44, '#e0d0ff')}${star(80, 60, 24, '#fff')}${star(124, 24, 10, '#ffe36a')}${star(34, 100, 9, '#ffe36a')}<path d="M80 16 L92 48 L124 60 L92 72 L80 104 L68 72 L36 60 L68 48Z" fill="none" stroke-width="3"/>`),
};
