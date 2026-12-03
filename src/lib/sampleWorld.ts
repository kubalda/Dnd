import type { WorldEntry, WorldType } from './world';

/** Ukázkový (vymyšlený) svět pro vyzkoušení prolinkování a hledání. */
const RAW: { id: string; name: string; type: WorldType; aliases: string[]; text: string }[] = [
  {
    id: 'vranov',
    name: 'Vranov',
    type: 'misto',
    aliases: ['Vraní město'],
    text: `Opevněné městečko na soutoku Stříbrnice a Černého potoka. Nad střechami se tyčí hrad Kamenec, pod hradbami se každou středu koná trh.

## Co tu najdete
- Hostinec **U Tří havranů** – hostinská Elara Vrbová ví o všem, co se ve městě šustne.
- Kapli Bratrstva Šedé lucerny, kde se po setmění rozsvěcují šedé plameny.
- Starý dřevěný most přes Stříbrnici (viz [[Pád mostu u Vranova]]).

Ve Vranově platí zákaz nošení zbraní po západu slunce. Kdo ho poruší, skončí v hladomorně pod Kamencem.`,
  },
  {
    id: 'stribrnice',
    name: 'Stříbrnice',
    type: 'misto',
    aliases: ['Stříbrná řeka'],
    text: `Řeka pramenící v Šerolesu. Za úplňku se její hladina leskne jako tekuté stříbro – vesničané tvrdí, že na dně leží poklady utonulých rytířů.

U Vranova je brod, který je při jarním tání nebezpečný. Plavba proti proudu trvá dva dny; proud je silný a skrývá peřeje ([[Ověření vlastnosti]] Síly (Atletika), SO 13).`,
  },
  {
    id: 'seroles',
    name: 'Šeroles',
    type: 'misto',
    aliases: ['Šerý hvozd'],
    text: `Prastarý les severně od Vranova. I za poledne je v něm šero a pod korunami se drží mlha. Stezky se tu prý samy přesouvají.

Uprostřed Šerolesu stojí kamenný kruh, u kterého Lucerníci každou novoluní zapalují své lucerny. Kdo v lese zabloudí, má [[Výhoda a nevýhoda|nevýhodu]] na ověření Přežití.`,
  },
  {
    id: 'kamenec',
    name: 'Kamenec',
    type: 'misto',
    aliases: ['hrad Kamenec'],
    text: `Hrad nad Vranovem, sídlo purkrabího Otakara Hrubého. Hradby jsou z tmavého čediče, v hladomorně pod hradem se prý ozývá zvonění řetězů.

Purkrabí si najímá dobrodruhy, aby pročistili sklepení pod Kamencem, kde se usadilo něco, co se bojí světla (viz [[Světlo]]).`,
  },
  {
    id: 'elara-vrbova',
    name: 'Elara Vrbová',
    type: 'postava',
    aliases: ['Elara'],
    text: `Hostinská z hostince U Tří havranů ve Vranově. Půlelfka středního věku s pronikavým pohledem. Dříve sloužila u Bratrstva Šedé lucerny jako zvěd, ale po Pádu mostu odešla.

Ví víc, než říká – za pořádnou historku (nebo zlaťák) prozradí, co se šušká o Šerolesu. U výčepu má schovanou kuši.`,
  },
  {
    id: 'bratrstvo-sede-lucerny',
    name: 'Bratrstvo Šedé lucerny',
    type: 'frakce',
    aliases: ['Lucerníci', 'Šedá lucerna'],
    text: `Tajemný řád strážců, kteří chrání kraj před tím, co přichází z mlhy. Jejich znakem je šedá lucerna s plamenem, který nehřeje.

Sídlí v kapli ve Vranově. Vůdkyní je sestra Bohdana. Lucerníci hledají ztracenou Mlžnou lucernu – věří, že s ní lze mlhu nad Šerolesem rozehnat. Elaře Vrbové nedůvěřují, od chvíle, kdy opustila jejich řady.`,
  },
  {
    id: 'mlzna-lucerna',
    name: 'Mlžná lucerna',
    type: 'predmet',
    aliases: [],
    text: `Starobylá lucerna z šedého skla. Když se rozsvítí, mlha v okruhu 18 metrů ustoupí a ukáže skryté stezky. Svítí jako kouzlo [[Světlo]].

Podle pověsti ji naposledy nesl rytíř, který se utopil ve Stříbrnici, když se zřítil most. Po Mlžné lucerně pátrá Bratrstvo Šedé lucerny i [[Kostěný král]].`,
  },
  {
    id: 'pad-mostu-u-vranova',
    name: 'Pád mostu u Vranova',
    type: 'udalost',
    aliases: ['Pád mostu'],
    text: `Před dvaceti lety se za bouřlivé noci zřítil kamenný most přes Stříbrnici. Spolu s ním zmizel rytíř Lucerníků i s Mlžnou lucernou. Svědci tvrdí, že most zasáhla obrovská ohnivá koule ([[Ohnivá koule]]).

Od té doby se mlha ze Šerolesu každý podzim přibližuje k Vranovu.`,
  },
  {
    id: 'sezeni-1',
    name: 'Sezení 1: Mlha nad Vranovem',
    type: 'pribeh',
    aliases: [],
    text: `Družina dorazila do Vranova za soumraku. V hostinci je oslovila Elara a vyprávěla o mizejících poutnících v Šerolesu.

1. Na trhu jsme potkali sestru Bohdanu z Bratrstva Šedé lucerny.
2. V noci zaútočili kostlivci – kouzelnice Mira je rozmetala [[Ohnivý šíp|ohnivými šípy]], bojovník Dorn padl na 0 životů a musel házet [[Hody proti smrti|hody proti smrti]].
3. Ráno jsme u brodu přes Stříbrnici našli střep šedého skla – možná z Mlžné lucerny?

**Otevřené otázky:** Kdo je [[Kostěný král]]? Proč se mlha přibližuje k Vranovu?`,
  },
];

export function SAMPLE_WORLD(): WorldEntry[] {
  const now = Date.now();
  return RAW.map((r, i) => ({ ...r, createdAt: now - (RAW.length - i) * 60000, updatedAt: now - (RAW.length - i) * 60000 }));
}
