/**
 * Katalog ilustrovaných pozadí. Každá scéna je složená z více vrstev
 * (obloha, světlo, vzdálené a blízké siluety, mlha, částice).
 * Výběr scény podle obsahu řeší tabulka v themes.ts.
 */
import { useId, type ReactNode } from 'react';
import {
  Castle, Clouds, D20, Dragon, Fireball, Flames, Glow, H, Hills, Mist, Moon, Mountains, Pagoda, Particles, Roofs, Sky, Stars, Temple, Trees, W, WizardTower,
} from './primitives';

export type SceneId =
  | 'castle-dusk' | 'castle-dawn' | 'fire' | 'dragon' | 'night-roofs' | 'wizard-tower' | 'snow-mountains'
  | 'forest' | 'river' | 'city' | 'temple' | 'monastery' | 'battle' | 'storm' | 'portal' | 'tavern'
  | 'library' | 'campfire' | 'swamp' | 'arcane' | 'forge' | 'valley' | 'mountains';

type Render = (id: (s: string) => string) => ReactNode;

const scenes: Record<SceneId, { label: string; render: Render }> = {
  /* ---------------- domov: hrad za soumraku a velká k20 ---------------- */
  'castle-dusk': {
    label: 'Hrad za soumraku',
    render: (id) => (
      <>
        <Sky id={id('sky')} stops={[[0, '#1b1338'], [0.45, '#4a2457'], [0.75, '#b04a4a'], [1, '#f0a35e']]} />
        <Stars seed={3} count={90} maxY={260} />
        <Glow id={id('sun')} cx={480} cy={470} r={420} color="#ffb36b" opacity={0.6} />
        <Clouds seed={8} y={200} color="#6d3a66" count={5} opacity={0.5} />
        <Mountains seed={11} baseY={480} height={230} color="#3b2149" count={8} opacity={0.9} />
        <Mist y={430} blurId={id('m1')} color="#e7a0a0" opacity={0.25} seed={2} />
        <Hills seed={5} baseY={500} amp={70} color="#2a1734" />
        <Castle x={760} baseY={470} scale={1.05} color="#1d1026" />
        <Trees seed={21} baseY={548} color="#140a1a" count={46} minH={40} maxH={90} />
        <Mist y={560} blurId={id('m2')} color="#d9b0d0" opacity={0.25} seed={9} />
        <D20 cx={1180} cy={270} r={150} glowId={id('d20')} className="anim-float-slow" />
      </>
    ),
  },
  'castle-dawn': {
    label: 'Hrad za úsvitu',
    render: (id) => (
      <>
        <Sky id={id('sky')} stops={[[0, '#3d5a8f'], [0.5, '#9fb5d6'], [0.8, '#f4c58a'], [1, '#ffe2a8']]} />
        <Glow id={id('sun')} cx={1100} cy={460} r={380} color="#fff0b8" opacity={0.85} />
        <circle cx={1100} cy={440} r={46} fill="#fff6d6" />
        <Clouds seed={4} y={170} color="#fde9cf" count={5} opacity={0.6} />
        <Mountains seed={14} baseY={470} height={200} color="#7b8db3" count={7} opacity={0.8} />
        <Mist y={440} blurId={id('m1')} color="#fff3e0" opacity={0.45} seed={3} />
        <Hills seed={7} baseY={500} amp={60} color="#4f5f80" />
        <Castle x={1000} baseY={480} scale={0.95} color="#2f3852" windowColor="#ffe3a3" />
        <Trees seed={33} baseY={555} color="#222a3d" count={44} kind="round" minH={40} maxH={80} />
        <Mist y={570} blurId={id('m2')} color="#ffffff" opacity={0.3} seed={6} />
      </>
    ),
  },
  /* ---------------- oheň ---------------- */
  fire: {
    label: 'Plameny a ohnivá koule',
    render: (id) => (
      <>
        <Sky id={id('sky')} stops={[[0, '#12040a'], [0.5, '#3d0a0e'], [0.85, '#8a1d0e'], [1, '#d2470f']]} />
        <Glow id={id('g1')} cx={800} cy={620} r={700} color="#ff5a1a" opacity={0.55} />
        <Mountains seed={17} baseY={520} height={170} color="#1a0608" count={9} opacity={0.95} />
        <Particles seed={5} count={70} kind="sparks" color="#ffcf5a" area={[0, 200, W, H]} />
        <Fireball cx={1150} cy={210} r={70} idp={id('fb')} />
        <Flames seed={9} baseY={H + 4} count={26} height={170} />
        <Particles seed={8} count={40} kind="sparks" color="#fff1b0" area={[0, 380, W, H]} />
      </>
    ),
  },
  /* ---------------- drak nad horami ---------------- */
  dragon: {
    label: 'Drak nad horami při západu slunce',
    render: (id) => (
      <>
        <Sky id={id('sky')} stops={[[0, '#2a1840'], [0.4, '#7b2e4a'], [0.72, '#e0703a'], [1, '#ffc46b']]} />
        <Glow id={id('sun')} cx={820} cy={470} r={460} color="#ffd27a" opacity={0.85} />
        <circle cx={820} cy={455} r={70} fill="#ffe7a8" />
        <Clouds seed={12} y={260} color="#a2456a" count={5} opacity={0.45} />
        <Mountains seed={19} baseY={470} height={260} color="#5a2c4c" count={7} snow snowColor="#f4c9b0" opacity={0.85} />
        <Mist y={455} blurId={id('m1')} color="#ffb48a" opacity={0.35} seed={5} />
        <Mountains seed={23} baseY={540} height={210} color="#2d1428" count={6} jag={0.5} />
        <Dragon x={1060} y={190} scale={1.25} color="#1a0b16" />
        <Dragon x={420} y={250} scale={0.45} color="#3b1a33" flip />
        <Mist y={580} blurId={id('m2')} color="#7a3a55" opacity={0.4} seed={8} />
      </>
    ),
  },
  /* ---------------- tulák: noční střechy za úplňku ---------------- */
  'night-roofs': {
    label: 'Noční střechy za úplňku',
    render: (id) => (
      <>
        <Sky id={id('sky')} stops={[[0, '#070b1c'], [0.6, '#16234a'], [1, '#2c3f6e']]} />
        <Stars seed={7} count={140} maxY={380} />
        <Moon cx={1150} cy={170} r={80} glowId={id('moon')} />
        <Clouds seed={2} y={250} color="#2c3b66" count={4} opacity={0.6} />
        <Roofs seed={4} baseY={470} color="#18213d" count={16} minH={70} maxH={170} litChance={0.25} />
        <Mist y={480} blurId={id('m1')} color="#7d8fc0" opacity={0.25} seed={4} />
        <Roofs seed={9} baseY={600} color="#0a0e1d" count={9} minH={60} maxH={130} litChance={0.3} />
        {/* postava na střeše */}
        <path d="M 1004 386 q 4 -14 12 -16 q 9 -2 10 -10 a 7 7 0 1 1 6 0 q 6 4 4 18 l 12 18 l -6 2 l -10 -12 l -2 22 l -6 0 l -1 -18 l -9 12 l -6 -2 Z" fill="#05070f" />
      </>
    ),
  },
  /* ---------------- kouzelník: věž s knihovnou ---------------- */
  'wizard-tower': {
    label: 'Věž s knihovnou',
    render: (id) => (
      <>
        <Sky id={id('sky')} stops={[[0, '#0d0b2a'], [0.55, '#2b2a6b'], [1, '#5b4b9a']]} />
        <Stars seed={13} count={150} maxY={420} color="#dfe6ff" />
        <Glow id={id('aur')} cx={1100} cy={160} r={420} color="#7fb7ff" opacity={0.3} />
        <Mountains seed={31} baseY={520} height={160} color="#28244f" count={8} />
        <Mist y={510} blurId={id('m1')} color="#a8b4ff" opacity={0.25} seed={7} />
        <WizardTower x={1080} baseY={585} scale={1.05} color="#120f2b" />
        <Particles seed={4} count={40} kind="fireflies" color="#bfe3ff" area={[800, 80, 1400, 560]} />
        <Trees seed={3} baseY={590} color="#0b0a1c" count={30} minH={40} maxH={100} />
      </>
    ),
  },
  /* ---------------- barbar: sněžné hory ---------------- */
  'snow-mountains': {
    label: 'Sněžné hory',
    render: (id) => (
      <>
        <Sky id={id('sky')} stops={[[0, '#5b7397'], [0.6, '#a9bed6'], [1, '#e8eef5']]} />
        <Glow id={id('sun')} cx={350} cy={140} r={260} color="#ffffff" opacity={0.6} />
        <Mountains seed={41} baseY={430} height={300} color="#8597b5" count={7} snow opacity={0.75} />
        <Mist y={420} blurId={id('m1')} color="#ffffff" opacity={0.5} seed={2} />
        <Mountains seed={43} baseY={520} height={260} color="#4c5a78" count={6} snow jag={0.6} />
        <Mist y={520} blurId={id('m2')} color="#f4f8ff" opacity={0.45} seed={3} />
        <Trees seed={45} baseY={590} color="#24304a" count={36} minH={50} maxH={120} />
        <Particles seed={6} count={120} kind="snow" color="#ffffff" />
      </>
    ),
  },
  /* ---------------- les ---------------- */
  forest: {
    label: 'Hluboký les',
    render: (id) => (
      <>
        <Sky id={id('sky')} stops={[[0, '#0f2a24'], [0.5, '#2f5a45'], [1, '#9cc39a']]} />
        <Glow id={id('rays')} cx={900} cy={80} r={520} color="#e8ffd0" opacity={0.45} />
        <Trees seed={51} baseY={420} color="#2e5444" count={60} minH={120} maxH={220} />
        <Mist y={400} blurId={id('m1')} color="#d8f0d0" opacity={0.4} seed={1} />
        <Trees seed={52} baseY={500} color="#1b3a2e" count={40} minH={150} maxH={280} />
        <Mist y={500} blurId={id('m2')} color="#c4e6c0" opacity={0.3} seed={2} />
        <Trees seed={53} baseY={610} color="#0b1c16" count={22} minH={200} maxH={360} />
        <Particles seed={9} count={45} kind="fireflies" color="#f6ff9e" area={[0, 250, W, 580]} />
      </>
    ),
  },
  /* ---------------- řeka ---------------- */
  river: {
    label: 'Řeka v údolí',
    render: (id) => (
      <>
        <Sky id={id('sky')} stops={[[0, '#2b4d7a'], [0.55, '#86a9c9'], [1, '#f2d7a6']]} />
        <Glow id={id('sun')} cx={760} cy={330} r={300} color="#fff2c6" opacity={0.7} />
        <Clouds seed={6} y={150} color="#f5f0e6" count={5} opacity={0.55} />
        <Mountains seed={61} baseY={380} height={150} color="#6f86a6" count={8} opacity={0.85} />
        <Hills seed={62} baseY={420} amp={50} color="#4f6f6a" />
        <defs>
          <linearGradient id={id('water')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f6e4b8" />
            <stop offset="1" stopColor="#5f87a8" />
          </linearGradient>
        </defs>
        <path d="M 740 410 Q 790 430 760 450 Q 700 480 760 510 Q 850 550 700 600 L 1080 600 Q 980 550 900 515 Q 840 485 880 455 Q 905 432 800 410 Z" fill={`url(#${id('water')})`} />
        <path className="anim-shimmer" d="M 770 460 q 40 6 80 0 M 760 500 q 60 8 120 0 M 790 550 q 80 10 160 0" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="3" fill="none" />
        <Hills seed={63} baseY={520} amp={60} color="#2f4a3c" />
        <Trees seed={64} baseY={560} color="#1c3024" count={20} kind="round" x0={0} x1={640} minH={50} maxH={100} />
        <Trees seed={65} baseY={560} color="#1c3024" count={20} kind="round" x0={1120} x1={W} minH={50} maxH={100} />
        <Mist y={470} blurId={id('m1')} color="#ffffff" opacity={0.3} seed={4} />
      </>
    ),
  },
  /* ---------------- město ---------------- */
  city: {
    label: 'Město za soumraku',
    render: (id) => (
      <>
        <Sky id={id('sky')} stops={[[0, '#22234a'], [0.55, '#6c4a72'], [1, '#e79a68']]} />
        <Glow id={id('sun')} cx={1200} cy={500} r={380} color="#ffbe7a" opacity={0.6} />
        <Stars seed={21} count={50} maxY={200} />
        <Hills seed={71} baseY={470} amp={40} color="#4a3456" />
        <Roofs seed={72} baseY={480} color="#352643" count={22} minH={40} maxH={120} litChance={0.45} />
        <path d="M 752 400 L 752 230 L 742 230 L 780 110 L 818 230 L 808 230 L 808 400 Z M 700 400 L 700 300 L 752 270 L 752 400 Z M 808 400 L 808 270 L 860 300 L 860 400 Z" fill="#2a1d36" />
        <rect className="anim-flicker" x="772" y="250" width="16" height="26" rx="8" fill="#ffcf6b" />
        <Mist y={480} blurId={id('m1')} color="#f4c0a0" opacity={0.25} seed={2} />
        <Roofs seed={73} baseY={600} color="#160f1f" count={12} minH={70} maxH={150} litChance={0.4} />
      </>
    ),
  },
  /* ---------------- chrám (klerik) ---------------- */
  temple: {
    label: 'Chrám ve světle',
    render: (id) => (
      <>
        <Sky id={id('sky')} stops={[[0, '#2d3e6e'], [0.6, '#c3b5d8'], [1, '#fff0cf']]} />
        <Glow id={id('light')} cx={800} cy={140} r={560} color="#fff7d6" opacity={0.85} />
        <g className="anim-rays" opacity="0.35" style={{ transformOrigin: '800px 0px' }}>
          {[-50, -30, -12, 6, 24, 42].map((a, i) => (
            <polygon key={i} points={`800,-40 ${800 + Math.tan((a * Math.PI) / 180) * 700 - 40},640 ${800 + Math.tan((a * Math.PI) / 180) * 700 + 40},640`} fill="#fffbe6" />
          ))}
        </g>
        <Clouds seed={31} y={210} color="#ffffff" count={4} opacity={0.55} />
        <Hills seed={81} baseY={470} amp={40} color="#8a8fb6" />
        <Temple x={800} baseY={500} scale={1.05} color="#3b3f63" />
        <Mist y={510} blurId={id('m1')} color="#ffffff" opacity={0.45} seed={3} />
        <Hills seed={82} baseY={560} amp={30} color="#272a47" />
        <Particles seed={2} count={40} kind="dust" color="#fff6c8" area={[400, 0, 1200, 560]} />
      </>
    ),
  },
  /* ---------------- klášter (mnich) ---------------- */
  monastery: {
    label: 'Klášter v horách',
    render: (id) => (
      <>
        <Sky id={id('sky')} stops={[[0, '#253a52'], [0.5, '#c27a63'], [1, '#f5cf9a']]} />
        <Glow id={id('sun')} cx={500} cy={420} r={320} color="#ffd9a0" opacity={0.7} />
        <Mountains seed={91} baseY={420} height={260} color="#7a6a88" count={8} opacity={0.7} jag={0.7} />
        <Mist y={400} blurId={id('m1')} color="#ffe9d0" opacity={0.5} seed={1} />
        <Mountains seed={92} baseY={500} height={240} color="#433651" count={6} jag={0.8} />
        <path d="M 980 600 L 980 380 Q 1030 350 1110 360 Q 1170 370 1200 400 L 1210 600 Z" fill="#241a2f" />
        <Pagoda x={1095} baseY={368} scale={0.9} color="#241a2f" />
        <Mist y={540} blurId={id('m2')} color="#f7d8c4" opacity={0.45} seed={2} />
        <Trees seed={93} baseY={600} color="#140e1b" count={14} kind="round" x0={0} x1={700} minH={40} maxH={80} />
      </>
    ),
  },
  /* ---------------- bojiště (bojovník, boj) ---------------- */
  battle: {
    label: 'Bojiště s prapory',
    render: (id) => (
      <>
        <Sky id={id('sky')} stops={[[0, '#2a1f24'], [0.55, '#7a4636'], [1, '#d9894e']]} />
        <Glow id={id('sun')} cx={900} cy={480} r={420} color="#ffb070" opacity={0.6} />
        <Clouds seed={41} y={180} color="#4d3237" count={5} opacity={0.7} />
        <Mountains seed={101} baseY={460} height={140} color="#4d2f33" count={8} opacity={0.8} />
        <Mist y={450} blurId={id('m1')} color="#c88a70" opacity={0.35} seed={2} />
        <Hills seed={102} baseY={520} amp={50} color="#24171b" />
        {/* prapory a kopí */}
        {[260, 420, 560, 1040, 1180, 1330].map((x, i) => (
          <g key={x}>
            <rect x={x} y={300 + (i % 3) * 20} width="4" height={240 - (i % 3) * 20} fill="#140c0f" />
            <path className="anim-wave" style={{ animationDelay: `${i * 0.4}s`, transformOrigin: `${x + 4}px ${305 + (i % 3) * 20}px` }} d={`M ${x + 4} ${305 + (i % 3) * 20} l 54 8 l -10 18 l 10 18 l -54 4 Z`} fill={i % 2 ? '#9a1222' : '#2d2a55'} />
          </g>
        ))}
        {/* zkřížené meče */}
        <g transform="translate(800 330)" fill="#120a0d">
          <g transform="rotate(35)">
            <rect x="-5" y="-150" width="10" height="200" />
            <rect x="-30" y="45" width="60" height="9" />
            <rect x="-4" y="54" width="8" height="34" />
            <polygon points="-5,-150 0,-170 5,-150" />
          </g>
          <g transform="rotate(-35)">
            <rect x="-5" y="-150" width="10" height="200" />
            <rect x="-30" y="45" width="60" height="9" />
            <rect x="-4" y="54" width="8" height="34" />
            <polygon points="-5,-150 0,-170 5,-150" />
          </g>
        </g>
        <Particles seed={11} count={40} kind="sparks" color="#ffb066" area={[0, 300, W, H]} />
        <Mist y={590} blurId={id('m2')} color="#8a5a4a" opacity={0.5} seed={4} />
      </>
    ),
  },
  /* ---------------- bouře (čaroděj) ---------------- */
  storm: {
    label: 'Bouře nad útesy',
    render: (id) => (
      <>
        <Sky id={id('sky')} stops={[[0, '#0c1020'], [0.55, '#2a3153'], [1, '#55608a']]} />
        <rect className="anim-flash" width={W} height={H} fill="#cfe0ff" opacity="0" />
        <Clouds seed={51} y={90} color="#1b2038" count={6} opacity={0.95} spread={60} />
        <Clouds seed={52} y={160} color="#2b3152" count={6} opacity={0.8} spread={60} />
        <path className="anim-bolt" d="M 1050 120 L 1010 230 L 1045 228 L 990 360 L 1070 210 L 1035 212 L 1080 120 Z" fill="#eaf2ff" />
        <Glow id={id('bolt')} cx={1030} cy={240} r={220} color="#aac4ff" opacity={0.5} className="anim-bolt" />
        <Mountains seed={111} baseY={500} height={220} color="#1a1d33" count={6} jag={0.9} />
        <Particles seed={7} count={110} kind="rain" color="#b9c7ea" />
        <Mist y={560} blurId={id('m1')} color="#56618e" opacity={0.5} seed={3} />
      </>
    ),
  },
  /* ---------------- portál (černokněžník) ---------------- */
  portal: {
    label: 'Mimosvětský portál',
    render: (id) => (
      <>
        <Sky id={id('sky')} stops={[[0, '#07040f'], [0.6, '#24113d'], [1, '#3e1a4f']]} />
        <Stars seed={61} count={100} maxY={500} color="#e3c8ff" />
        <Glow id={id('p')} cx={1100} cy={330} r={330} color="#b45cff" opacity={0.75} className="anim-pulse" />
        <g className="anim-spin" style={{ transformOrigin: '1100px 330px' }}>
          <ellipse cx={1100} cy={330} rx={120} ry={160} fill="none" stroke="#d6a8ff" strokeWidth="3" strokeDasharray="14 10" opacity="0.8" />
          <ellipse cx={1100} cy={330} rx={90} ry={128} fill="none" stroke="#7ef0c8" strokeWidth="2" strokeDasharray="4 12" opacity="0.7" />
        </g>
        <ellipse cx={1100} cy={330} rx={70} ry={104} fill="#1a0526" />
        {/* zřícený oblouk */}
        <path d="M 950 560 L 950 330 Q 950 150 1100 150 Q 1250 150 1250 330 L 1250 560 L 1215 560 L 1215 330 Q 1215 190 1100 190 Q 985 190 985 330 L 985 560 Z" fill="#120818" />
        <Hills seed={121} baseY={540} amp={40} color="#160a1f" />
        <Trees seed={122} baseY={570} color="#0b0510" count={18} kind="dead" minH={70} maxH={150} />
        <Particles seed={3} count={40} kind="fireflies" color="#c58bff" area={[900, 120, 1300, 560]} />
        <Mist y={580} blurId={id('m1')} color="#5d2a7a" opacity={0.5} seed={1} />
      </>
    ),
  },
  /* ---------------- hostinec (bard) ---------------- */
  tavern: {
    label: 'Hostinec v noci',
    render: (id) => (
      <>
        <Sky id={id('sky')} stops={[[0, '#141029'], [0.6, '#2c2246'], [1, '#4a2f4a']]} />
        <Stars seed={71} count={80} maxY={300} />
        <Moon cx={300} cy={120} r={40} glowId={id('moon')} />
        <Roofs seed={131} baseY={470} color="#231a33" count={14} minH={60} maxH={130} litChance={0.3} />
        {/* hostinec */}
        <path d="M 900 600 L 900 330 L 1060 220 L 1220 330 L 1220 600 Z M 1170 270 L 1170 200 L 1195 200 L 1195 290 Z" fill="#1a1222" />
        {[[940, 380], [1000, 380], [1120, 380], [1160, 380], [940, 470], [1160, 470]].map(([x, y], i) => (
          <rect key={i} className="anim-flicker" style={{ animationDelay: `${i * 0.7}s` }} x={x} y={y} width="36" height="46" rx="4" fill="#ffc36b" />
        ))}
        <rect x="1040" y="480" width="44" height="120" rx="20" fill="#ffb35a" opacity="0.9" />
        <Glow id={id('door')} cx={1062} cy={520} r={180} color="#ffb35a" opacity={0.5} />
        <path d="M 900 340 L 840 340 M 850 340 L 850 352" stroke="#1a1222" strokeWidth="5" />
        <rect className="anim-sway" style={{ transformOrigin: '850px 352px' }} x="824" y="352" width="52" height="34" rx="4" fill="#5a3a20" />
        {/* girlanda lampionů */}
        <path d="M 600 300 Q 750 350 900 330" stroke="#140d1c" strokeWidth="2" fill="none" />
        {[640, 690, 740, 790, 840].map((x, i) => (
          <circle key={x} className="anim-flicker" style={{ animationDelay: `${i * 0.5}s` }} cx={x} cy={318 + Math.sin(i) * 6 + 10} r="7" fill={i % 2 ? '#ff8a5a' : '#ffd36b'} />
        ))}
        <Roofs seed={132} baseY={610} color="#0d0913" count={6} minH={40} maxH={90} x0={-20} x1={700} litChance={0.4} />
        <Mist y={590} blurId={id('m1')} color="#6a4a70" opacity={0.4} seed={3} />
      </>
    ),
  },
  /* ---------------- knihovna (základy pravidel) ---------------- */
  library: {
    label: 'Stará knihovna',
    render: (id) => (
      <>
        <Sky id={id('sky')} stops={[[0, '#1d120c'], [0.6, '#3b2516'], [1, '#5a3a22']]} />
        {/* gotické okno */}
        <path d="M 700 520 L 700 220 Q 700 90 800 60 Q 900 90 900 220 L 900 520 Z" fill="#2c3f6e" />
        <path d="M 700 520 L 700 220 Q 700 90 800 60 Q 900 90 900 220 L 900 520 Z" fill="none" stroke="#1a0f08" strokeWidth="14" />
        <path d="M 800 60 L 800 520 M 700 300 L 900 300" stroke="#1a0f08" strokeWidth="8" />
        <Moon cx={840} cy={170} r={30} glowId={id('moon')} />
        <g className="anim-rays" opacity="0.18" style={{ transformOrigin: '800px 300px' }}>
          <polygon points="700,220 900,220 1150,620 420,620" fill="#cfe0ff" />
        </g>
        {/* police */}
        {[0, 1].map((side) => {
          const x0 = side ? 960 : 40;
          return (
            <g key={side}>
              <rect x={x0} y={80} width={600} height={520} fill="#24150c" />
              {[0, 1, 2, 3].map((row) => (
                <g key={row}>
                  <rect x={x0} y={180 + row * 110} width={600} height={12} fill="#120a05" />
                  {Array.from({ length: 34 }, (_, b) => {
                    const h = 60 + ((b * 37 + row * 11) % 34);
                    const wdt = 12 + ((b * 13) % 8);
                    const xx = x0 + 8 + b * 17.4;
                    const cols = ['#6b1d1d', '#3f4f2a', '#2c3c5e', '#7a5a22', '#4a2a4a', '#5a3018'];
                    return <rect key={b} x={xx} y={180 + row * 110 - h} width={wdt} height={h} fill={cols[(b + row) % cols.length]} opacity="0.85" />;
                  })}
                </g>
              ))}
            </g>
          );
        })}
        {/* svíce */}
        {[560, 1040].map((x, i) => (
          <g key={x}>
            <rect x={x} y={470} width="14" height="60" fill="#efe2c0" />
            <path className="anim-candle" style={{ transformOrigin: `${x + 7}px 470px` }} d={`M ${x + 7} 440 Q ${x + 16} 458 ${x + 7} 470 Q ${x - 2} 458 ${x + 7} 440 Z`} fill="#ffd36b" />
            <Glow id={id(`c${i}`)} cx={x + 7} cy={455} r={160} color="#ffb84d" opacity={0.6} className="anim-pulse" />
          </g>
        ))}
        <Particles seed={5} count={50} kind="dust" color="#ffe9b0" area={[400, 60, 1200, 560]} />
      </>
    ),
  },
  /* ---------------- táborák (odpočinek) ---------------- */
  campfire: {
    label: 'Táborák pod hvězdami',
    render: (id) => (
      <>
        <Sky id={id('sky')} stops={[[0, '#060914'], [0.7, '#1a2140'], [1, '#2a2a3c']]} />
        <Stars seed={81} count={200} maxY={450} />
        <path d="M -50 140 Q 600 40 1650 220" stroke="#c9d4ff" strokeOpacity="0.07" strokeWidth="90" fill="none" />
        <Mountains seed={141} baseY={480} height={150} color="#141a30" count={8} />
        <Trees seed={142} baseY={520} color="#0b0f1d" count={40} minH={60} maxH={130} />
        <Hills seed={143} baseY={560} amp={20} color="#0d0f18" />
        {/* stany */}
        <path d="M 560 560 L 650 450 L 740 560 Z M 1000 560 L 1080 470 L 1160 560 Z" fill="#1e1d2a" />
        <Glow id={id('fire')} cx={850} cy={540} r={260} color="#ff9a3a" opacity={0.75} className="anim-pulse" />
        <path d="M 800 565 L 900 545 M 805 545 L 895 568" stroke="#2b1a10" strokeWidth="10" strokeLinecap="round" />
        <g>
          <path className="anim-flame" style={{ transformOrigin: '850px 560px' }} d="M 815 560 Q 812 520 850 470 Q 846 520 885 560 Z" fill="#ff7a1f" />
          <path className="anim-flame" style={{ transformOrigin: '850px 560px', animationDelay: '-0.3s' }} d="M 828 560 Q 828 528 852 495 Q 852 530 872 560 Z" fill="#ffd35a" />
        </g>
        <Particles seed={9} count={30} kind="sparks" color="#ffcf5a" area={[800, 400, 900, 560]} />
      </>
    ),
  },
  /* ---------------- bažina (stavy) ---------------- */
  swamp: {
    label: 'Mlžná bažina',
    render: (id) => (
      <>
        <Sky id={id('sky')} stops={[[0, '#0e1714'], [0.6, '#2c3b33'], [1, '#56664f']]} />
        <Moon cx={1250} cy={140} r={50} glowId={id('moon')} color="#e9f0d5" />
        <Trees seed={151} baseY={430} color="#25332c" count={24} kind="dead" minH={90} maxH={170} />
        <Mist y={420} blurId={id('m1')} color="#b8d4b0" opacity={0.45} seed={1} />
        <rect x="0" y="470" width={W} height="130" fill="#1a2620" />
        <path className="anim-shimmer" d="M 100 500 q 80 6 160 0 M 500 530 q 60 6 120 0 M 900 510 q 90 6 180 0 M 1300 540 q 60 6 120 0" stroke="#9bc29a" strokeOpacity="0.3" strokeWidth="2" fill="none" />
        <Trees seed={152} baseY={560} color="#0c130f" count={14} kind="dead" minH={140} maxH={240} />
        <Particles seed={4} count={30} kind="fireflies" color="#b6ff9e" area={[0, 300, W, 560]} />
        <Mist y={540} blurId={id('m2')} color="#c4dcc0" opacity={0.4} seed={2} />
      </>
    ),
  },
  /* ---------------- arkánní kruh (kouzla) ---------------- */
  arcane: {
    label: 'Kouzelný kruh',
    render: (id) => (
      <>
        <Sky id={id('sky')} stops={[[0, '#0a0a24'], [0.6, '#1f1d55'], [1, '#3a2c6e']]} />
        <Stars seed={91} count={160} maxY={600} color="#dcd8ff" />
        <Glow id={id('g')} cx={1080} cy={300} r={380} color="#8a7dff" opacity={0.55} className="anim-pulse" />
        <g className="anim-spin" style={{ transformOrigin: '1080px 300px' }}>
          <circle cx={1080} cy={300} r={210} fill="none" stroke="#bdb5ff" strokeWidth="2" opacity="0.7" />
          <circle cx={1080} cy={300} r={180} fill="none" stroke="#bdb5ff" strokeWidth="1" strokeDasharray="3 9" opacity="0.8" />
          {Array.from({ length: 12 }, (_, i) => {
            const a = (i / 12) * Math.PI * 2;
            return <text key={i} x={1080 + Math.cos(a) * 195} y={300 + Math.sin(a) * 195 + 6} textAnchor="middle" fontSize="18" fill="#e6e1ff" opacity="0.85" fontFamily="serif">{'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃ'[i]}</text>;
          })}
        </g>
        <g className="anim-spin-rev" style={{ transformOrigin: '1080px 300px' }}>
          <polygon points="1080,150 1210,375 950,375" fill="none" stroke="#9ff0ff" strokeWidth="2" opacity="0.7" />
          <polygon points="1080,450 950,225 1210,225" fill="none" stroke="#9ff0ff" strokeWidth="2" opacity="0.7" />
          <circle cx={1080} cy={300} r={120} fill="none" stroke="#c9c2ff" strokeWidth="1.5" opacity="0.6" />
        </g>
        <Mountains seed={161} baseY={560} height={120} color="#120f30" count={9} />
        <Particles seed={6} count={50} kind="fireflies" color="#c8c0ff" area={[700, 60, 1500, 560]} />
      </>
    ),
  },
  /* ---------------- kovárna (vybavení) ---------------- */
  forge: {
    label: 'Kovárna',
    render: (id) => (
      <>
        <Sky id={id('sky')} stops={[[0, '#120a08'], [0.6, '#2d150c'], [1, '#4a1f0e']]} />
        <Glow id={id('g')} cx={1100} cy={420} r={420} color="#ff7a1f" opacity={0.6} className="anim-pulse" />
        {/* výheň */}
        <path d="M 980 600 L 980 330 L 1220 330 L 1220 600 Z" fill="#1d0f09" />
        <path d="M 1030 470 Q 1030 400 1100 400 Q 1170 400 1170 470 L 1170 520 L 1030 520 Z" fill="#ff8a1f" className="anim-flicker" />
        <path d="M 1050 520 Q 1060 450 1100 430 Q 1140 450 1150 520 Z" fill="#ffd35a" className="anim-flicker" style={{ animationDelay: '0.4s' }} />
        <rect x="1070" y="120" width="60" height="210" fill="#1d0f09" />
        {/* kovadlina */}
        <path d="M 640 470 L 840 470 Q 830 495 790 500 L 770 500 L 780 545 L 800 560 L 680 560 L 700 545 L 710 500 L 690 500 Q 620 490 600 470 Z" fill="#0d0705" />
        {/* zbraně na stěně */}
        <g fill="#0d0705">
          <rect x="250" y="150" width="8" height="260" transform="rotate(-20 254 280)" />
          <rect x="300" y="150" width="8" height="260" transform="rotate(20 304 280)" />
          <path d="M 400 200 a 70 70 0 1 0 0.1 0 Z" />
          <rect x="1350" y="160" width="10" height="240" />
          <path d="M 1340 170 Q 1300 200 1320 240 L 1355 230 Z" />
        </g>
        <Particles seed={10} count={60} kind="sparks" color="#ffcf5a" area={[600, 300, 1250, 560]} />
      </>
    ),
  },
  /* ---------------- údolí (místo obecně) ---------------- */
  valley: {
    label: 'Zelené údolí',
    render: (id) => (
      <>
        <Sky id={id('sky')} stops={[[0, '#4a73a8'], [0.6, '#a6c4dc'], [1, '#f3e2b8']]} />
        <Glow id={id('sun')} cx={1200} cy={170} r={300} color="#fff6d0" opacity={0.75} />
        <Clouds seed={17} y={130} color="#ffffff" count={5} opacity={0.7} />
        <Mountains seed={171} baseY={390} height={180} color="#7a8fb0" count={7} snow opacity={0.8} />
        <Mist y={380} blurId={id('m1')} color="#ffffff" opacity={0.4} seed={1} />
        <Hills seed={172} baseY={440} amp={60} color="#6f9a6a" />
        <Hills seed={173} baseY={500} amp={50} color="#4d7a4e" />
        <Trees seed={174} baseY={500} color="#2f5634" count={26} kind="round" minH={30} maxH={60} />
        <Hills seed={175} baseY={570} amp={30} color="#2b4a2e" />
      </>
    ),
  },
  /* ---------------- hory (prostředí, trpaslík) ---------------- */
  mountains: {
    label: 'Horský průsmyk',
    render: (id) => (
      <>
        <Sky id={id('sky')} stops={[[0, '#2d3550'], [0.6, '#7c7f9c'], [1, '#d9b99a']]} />
        <Glow id={id('sun')} cx={400} cy={380} r={320} color="#ffd9a8" opacity={0.6} />
        <Mountains seed={181} baseY={420} height={280} color="#6a6d8c" count={7} snow opacity={0.8} />
        <Mist y={410} blurId={id('m1')} color="#f3e3d3" opacity={0.4} seed={1} />
        <Mountains seed={182} baseY={500} height={260} color="#3e3f59" count={6} jag={0.7} />
        {/* vchod do jeskyně s ohněm */}
        <path d="M 1090 500 Q 1090 420 1140 420 Q 1190 420 1190 500 Z" fill="#120c10" />
        <Glow id={id('cave')} cx={1140} cy={480} r={90} color="#ff9a3a" opacity={0.6} className="anim-pulse" />
        <Mist y={540} blurId={id('m2')} color="#b9a8b8" opacity={0.4} seed={2} />
        <Hills seed={183} baseY={580} amp={30} color="#1d1b2a" />
      </>
    ),
  },
};

export const SCENE_LABELS: Record<SceneId, string> = Object.fromEntries(Object.entries(scenes).map(([k, v]) => [k, v.label])) as Record<SceneId, string>;

export function SceneSvg({ scene }: { scene: SceneId }) {
  const uid = useId().replace(/:/g, '');
  const s = scenes[scene] ?? scenes['castle-dusk'];
  return (
    <svg className="scene-svg" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      {s.render((name) => `${scene}-${uid}-${name}`)}
    </svg>
  );
}
