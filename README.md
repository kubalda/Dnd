# Kodex – český průvodce pro Dungeons & Dragons 5e

Čistě klientská webová aplikace (React + TypeScript + Vite): provázaná pravidla, svět kampaně,
vyhledávání „Co víme o…“, průvodce tvorbou postavy a deník k tisku na A4.

## Spuštění

```bash
npm install
npm run dev
```

Aplikace poběží na adrese, kterou Vite vypíše (obvykle http://localhost:5173).

## Testy

```bash
npm test
```

Testují výpočty postavy (opravy, ZB, životy, OČ, útoky, SO kouzel, pozice), vyhledávání
v pádech, automatické prolinkování a platnost všech odkazů `[[…]]` v `pravidla-cz.json`.

## Sestavení pro nasazení

```bash
npm run build
```

Výsledek je ve složce `dist/` – statické soubory, které lze nahrát na libovolný hosting
(GitHub Pages, Netlify, obyčejný webserver). Díky hash routingu a `base: './'` funguje
i z podadresáře a bez nastavení přesměrování. Náhled sestavené verze: `npm run preview`.

## Soukromé rozšíření pravidel

Veřejný repozitář obsahuje jen pravidla ze SRD 5.1. Hesla z dalších knih (Příručka hráče,
Xanatharův průvodce, Tashin kotel, Průvodce Mečovým pobřežím, Divutepec) leží v soukromém
repozitáři `kubalda/dnd-zdroje` ve složce `rozsireni/` a Kodex si je při spuštění a sestavení
přibalí, pokud je najde vedle sebe:

```
../dnd-zdroje/rozsireni/*.json
```

Jinou cestu určí proměnná `KODEX_ROZSIRENI`. Soubory mají stejný formát jako `pravidla-cz.json`;
heslo se stejným `id` nahradí heslo SRD, nové heslo se zařadí za heslo uvedené v poli `po`
a pole `z` nese zkratku knihy (PH, XG, TC, MP, DT). Bez balíčku se aplikace sestaví jen se SRD.

Sestavení s rozšířením nešiř dál – obsah knih je chráněný autorským právem.

## Struktura

- `pravidla-cz.json` – 105 hesel pravidel (zdroj v `docs/pravidla-cz-zdroj.md`)
- `src/lib/markdown.ts` – parser vlastního markdownu, `src/components/Markdown.tsx` – renderer
- `src/lib/text.ts` – normalizace, české koncovky (stemming)
- `src/lib/search.ts`, `src/lib/world.ts` – hledání, prolinkování, zmínky
- `src/lib/character/` – data a výpočty postavy
- `src/scenes/` – ilustrovaná SVG pozadí; **`themes.ts` je tabulka téma → pozadí**
  (hesla, povolání, rasy, klíčová slova, typy záznamů, kategorie, stránky)
- Data se ukládají do IndexedDB (záloha localStorage); export/import JSON na stránce „Záloha“.

Pravidla vycházejí z System Reference Document 5.1 od Wizards of the Coast LLC,
licence CC BY 4.0; český převod je volný a zkrácený.
