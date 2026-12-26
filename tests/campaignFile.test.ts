import { describe, expect, it } from 'vitest';
import { campaignCreatures, campaignPanels, campaignStats, chapterList, filterCreatures, mapImageSrc, parseCampaignFile, planImport } from '../src/lib/campaignFile';
import { editedEntry, inBestiary, type WorldEntry } from '../src/lib/world';
import { findRule, type Rule } from '../src/lib/rules';
import { makeBackup, parseBackup } from '../src/lib/storage';
import { newCreature } from '../src/lib/creature';
import { batches } from '../src/lib/remote';

// vymyšlená zkušební kampaň (žádný skutečný obsah)
const SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 50"><rect width="100" height="50" fill="#eee"/></svg>';
const file = () => ({
  format: 'kodex-kampan',
  verze: 1,
  kampan: { id: 'k-test', name: 'Zkušební výprava' },
  zaznamy: [
    { id: 't-mlyn', name: 'Starý mlýn', type: 'misto', text: 'U řeky.', kapitola: '1. Začátek', setkani: [{ bytost: 'bytost-goblin', pocet: '4', pozn: 'na hlídce' }, { bytost: 't-mlynar', pocet: 1 }], mapa: { svg: SVG, popis: 'plánek', body: [{ x: 10, y: 20, n: '1', nazev: 'Kolo', cil: 't-mlynar' }] } },
    { id: 't-mlynar', name: 'Mlynář Bořek', type: 'postava', text: 'Hraje se jako [[bytost-bandit|bandita]].', kapitola: '1. Začátek' },
    { id: 't-sklep', name: 'Sklep', type: 'misto', kapitola: '10. Konec', setkani: [{ bytost: 'bytost-goblin', pocet: '2' }, { bytost: 'bytost-neexistuje', pocet: '1' }, { bytost: 't-stin', pocet: '3' }] },
    { id: 't-stin', name: 'Mlýnský stín', type: 'bytost', aliases: ['Mill Shade'], text: '', bytost: { ...newCreature(), cr: '1' } },
  ],
});

describe('kampaň ze souboru', () => {
  it('platný soubor se přečte a spočítají se statistiky', () => {
    const f = parseCampaignFile(JSON.stringify(file()), 5);
    expect(f.kampan).toEqual({ id: 'k-test', name: 'Zkušební výprava' });
    expect(f.zaznamy[0]).toMatchObject({ aliases: [], createdAt: 5, kapitola: '1. Začátek' });
    expect(f.zaznamy[0].setkani?.[1]).toEqual({ bytost: 't-mlynar', pocet: '1' });
    expect(campaignStats(f)).toEqual({ zaznamy: 4, mista: 2, bytosti: 4, mapy: 1 });
  });

  it('chybný soubor skončí českou chybou', () => {
    expect(() => parseCampaignFile('{')).toThrow('není platný JSON');
    expect(() => parseCampaignFile(JSON.stringify({ format: 'jiny' }))).toThrow('není kampaň Kodexu');
    expect(() => parseCampaignFile(JSON.stringify({ ...file(), verze: 2 }))).toThrow('verze');
    const bad = file();
    bad.zaznamy[1].id = 't-mlyn';
    (bad.zaznamy[2] as { type: string }).type = 'hrad';
    bad.zaznamy[0].mapa!.body[0].x = 140;
    const msg = (() => {
      try {
        parseCampaignFile(JSON.stringify(bad));
        return '';
      } catch (e) {
        return (e as Error).message;
      }
    })();
    expect(msg).toContain('nic se nenahrálo');
    expect(msg).toContain('id se v souboru opakuje');
    expect(msg).toContain('neznámý typ „hrad“');
    expect(msg).toContain('mimo 0–100');
  });

  it('mapa se skriptem nebo odkazem ven se odmítne', () => {
    for (const svg of ['<svg><script>alert(1)</script></svg>', '<svg onload="x()"></svg>', '<svg><image href="https://x.cz/a.png"/></svg>', '<svg><image href="data:text/html;base64,PHA+"/></svg>', '<svg><use href="soubor.svg#a"/></svg>', '<div></div>']) {
      const f = file();
      f.zaznamy[0].mapa!.svg = svg;
      expect(() => parseCampaignFile(JSON.stringify(f))).toThrow('mapa.svg');
    }
    // Vložený rastrový obrázek je povolený, i když je plánek velký.
    const img = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><image href="data:image/jpeg;base64,${'A'.repeat(600_000)}" width="10" height="10"/><use href="#a"/></svg>`;
    const g = file();
    g.zaznamy[0].mapa!.svg = img;
    expect(parseCampaignFile(JSON.stringify(g)).zaznamy[0].mapa!.svg).toBe(img);
    expect(mapImageSrc(SVG)).toMatch(/^data:image\/svg\+xml;charset=utf-8,%3Csvg/);
  });

  it('opakované nahrání nezmění hráče, nezdvojí záznamy a nesmaže vlastní', () => {
    const f = parseCampaignFile(JSON.stringify(file()), 1);
    const first = planImport(f, undefined, [], 'doplnit', 2);
    expect(first.isNew).toBe(true);
    expect(first.write).toHaveLength(4);
    const existing = { ...first.campaign, name: 'Moje jméno', members: [{ uid: 'u1', charIds: ['c1'] }] };
    const own: WorldEntry = { id: 'vlastni', name: 'Moje poznámka', type: 'jine', aliases: [], text: '', createdAt: 1, updatedAt: 1 };
    const current = [...first.write, own];
    const again = planImport(f, existing, current, 'doplnit', 3);
    expect(again.isNew).toBe(false);
    expect(again.campaign).toBe(existing);
    expect(again.campaign.members).toEqual([{ uid: 'u1', charIds: ['c1'] }]);
    expect(again.write).toEqual([]);
    expect(again.skipped).toBe(4);
    const over = planImport(f, existing, current, 'prepsat', 4);
    expect(over.write.map((e) => e.id)).toEqual(['t-mlyn', 't-mlynar', 't-sklep', 't-stin']);
    expect(over.write.every((e) => e.updatedAt === 4)).toBe(true);
    expect(over.write.some((e) => e.id === 'vlastni')).toBe(false);
    // doplní jen chybějící
    const part = planImport(f, existing, [first.write[0]], 'doplnit', 5);
    expect(part.write.map((e) => e.id)).toEqual(['t-mlynar', 't-sklep', 't-stin']);
  });

  it('bytosti ze souboru patří jen do kampaně, ne do Bestiáře', () => {
    const f = parseCampaignFile(JSON.stringify(file()), 1);
    const { write } = planImport(f, undefined, [], 'doplnit', 2);
    expect(write.filter((e) => e.type === 'bytost').every((e) => e.jenKampan)).toBe(true);
    expect(write.filter((e) => e.type !== 'bytost').some((e) => e.jenKampan)).toBe(false);
    expect(write.filter(inBestiary)).toEqual([]);
    const own: WorldEntry = { id: 'moje', name: 'Bažinný škrkal', type: 'bytost', aliases: [], text: '', bytost: write.find((e) => e.bytost)!.bytost, createdAt: 1, updatedAt: 1 };
    expect(inBestiary(own)).toBe(true);
    const edited = editedEntry(write.find((e) => e.bytost)!, { id: 't-stin', name: 'Stín', type: 'bytost', aliases: [], text: 'x' }, 3);
    expect(edited.jenKampan).toBe(true);
  });

  it('vyprávění: příznak se načte, špatná hodnota se odmítne a úprava ho zachová', () => {
    const f = file();
    (f.zaznamy[0] as Record<string, unknown>).vypraveni = true;
    const ok = parseCampaignFile(JSON.stringify(f), 1);
    expect(ok.zaznamy[0].vypraveni).toBe(true);
    expect(ok.zaznamy[1].vypraveni).toBeUndefined();
    const kept = editedEntry(ok.zaznamy[0], { id: ok.zaznamy[0].id, name: 'Jiný', type: ok.zaznamy[0].type, aliases: [], text: 'x' }, 5);
    expect(kept.vypraveni).toBe(true);
    (f.zaznamy[0] as Record<string, unknown>).vypraveni = 'ano';
    expect(() => parseCampaignFile(JSON.stringify(f))).toThrow('vypraveni');
  });

  it('panely pro DM: pole se načte, panely se seskupí a seřadí podle čísla', () => {
    const f = file();
    const z = f.zaznamy as Record<string, unknown>[];
    z[0].panel = '2. Úkoly';
    z[1].panel = '1. Život ve městě';
    z[0].text = z[0].text || 'Něco k udělání.';
    z[1].text = z[1].text || 'Jak se tu žije.';
    const ok = parseCampaignFile(JSON.stringify(f), 1);
    expect(ok.zaznamy[0].panel).toBe('2. Úkoly');
    const panels = campaignPanels(ok.zaznamy);
    expect(panels.map((p) => p.title)).toEqual(['Život ve městě', 'Úkoly']);
    expect(panels[1].entries.map((e) => e.id)).toEqual([ok.zaznamy[0].id]);
    const kept = editedEntry(ok.zaznamy[0], { id: ok.zaznamy[0].id, name: 'Jiný', type: ok.zaznamy[0].type, aliases: [], text: 'x' }, 5);
    expect(kept.panel).toBe('2. Úkoly');
    expect(campaignPanels([{ ...ok.zaznamy[0], text: '  ' }])).toEqual([]);
    z[0].panel = 42;
    expect(() => parseCampaignFile(JSON.stringify(f))).toThrow('panel');
  });

  it('zápis po dávkách', () => {
    expect(batches([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(batches([], 40)).toEqual([]);
  });
});

describe('nová pole záznamu světa', () => {
  const base = (): WorldEntry => parseCampaignFile(JSON.stringify(file()), 1).zaznamy[0];
  it('úprava ve formuláři zachová kapitolu, setkání i mapu', () => {
    const e = base();
    const next = editedEntry(e, { id: e.id, name: 'Nový mlýn', type: 'misto', aliases: ['Mlýnek'], text: 'Jiný text.' }, 9);
    expect(next).toMatchObject({ name: 'Nový mlýn', text: 'Jiný text.', aliases: ['Mlýnek'], kapitola: e.kapitola, setkani: e.setkani, mapa: e.mapa, createdAt: 1, updatedAt: 9 });
    expect(next.bytost).toBeUndefined();
  });
  it('statistiky bytosti zmizí jen při změně typu', () => {
    const stin = parseCampaignFile(JSON.stringify(file()), 1).zaznamy[3];
    expect(editedEntry(stin, { id: stin.id, name: stin.name, type: 'bytost', aliases: [], text: '', bytost: stin.bytost }, 2).bytost).toEqual(stin.bytost);
    expect(editedEntry(stin, { id: stin.id, name: stin.name, type: 'postava', aliases: [], text: '' }, 2).bytost).toBeUndefined();
  });
  it('nový záznam bez předchozího', () => {
    expect(editedEntry(undefined, { id: 'a', name: 'A', type: 'jine', aliases: [], text: '' }, 7)).toEqual({ id: 'a', name: 'A', type: 'jine', aliases: [], text: '', createdAt: 7, updatedAt: 7 });
  });
  it('záloha a obnova pole zachová', () => {
    const e = base();
    const back = parseBackup<WorldEntry, never>(JSON.stringify(makeBackup([e], [])));
    expect(back.world[0]).toEqual(e);
  });
});

describe('bytosti v kampani', () => {
  const world = () => parseCampaignFile(JSON.stringify(file()), 1).zaznamy;
  const lookup = (id: string): Rule | undefined => findRule(id);
  it('jedna bytost = jeden řádek s místy a počty', () => {
    const rows = campaignCreatures(world(), lookup);
    const goblin = rows.find((r) => r.id === 'bytost-goblin')!;
    expect(goblin.missing).toBe(false);
    expect(goblin.link).toEqual({ kind: 'rule', id: 'bytost-goblin' });
    expect(goblin.mon?.cr).toBe('1/4');
    expect(goblin.mista.map((p) => [p.entryId, p.pocet])).toEqual([['t-mlyn', '4'], ['t-sklep', '2']]);
    expect(goblin.mista[0].pozn).toBe('na hlídce');
    expect(goblin.kapitoly).toEqual(['1. Začátek', '10. Konec']);
    expect(rows.filter((r) => r.id === 'bytost-goblin')).toHaveLength(1);
  });
  it('postava se hraje podle bytosti z bestiáře, vlastní bytost má statistiky', () => {
    const rows = campaignCreatures(world(), lookup);
    const mlynar = rows.find((r) => r.id === 't-mlynar')!;
    expect(mlynar.link).toEqual({ kind: 'world', id: 't-mlynar' });
    expect(mlynar.base?.id).toBe('bytost-bandit');
    expect(mlynar.mon?.oc).toBeTruthy();
    const stin = rows.find((r) => r.id === 't-stin')!;
    expect(stin.mon?.cr).toBe('1');
    expect(stin.mista).toHaveLength(1);
  });
  it('chybějící bytost je neaktivní řádek a nic nespadne', () => {
    const w = world();
    (w[2].setkani as unknown[]).push(null, { bytost: 5 });
    const rows = campaignCreatures(w, lookup);
    const miss = rows.find((r) => r.id === 'bytost-neexistuje')!;
    expect(miss).toMatchObject({ missing: true, link: null });
    expect(rows).toHaveLength(4);
  });
  it('filtr podle kapitoly a hledání česky i anglicky', () => {
    const rows = campaignCreatures(world(), lookup);
    expect(chapterList(world())).toEqual(['1. Začátek', '10. Konec']);
    expect(filterCreatures(rows, '10. Konec', '').map((r) => r.id).sort()).toEqual(['bytost-goblin', 'bytost-neexistuje', 't-stin']);
    expect(filterCreatures(rows, '', 'mill').map((r) => r.id)).toEqual(['t-stin']);
    expect(filterCreatures(rows, '', 'mlynsky').map((r) => r.id)).toEqual(['t-stin']);
    expect(filterCreatures(rows, '', 'goblin').map((r) => r.id)).toEqual(['bytost-goblin']);
  });
});

describe('průvodce DM v souboru kampaně', () => {
  const withGuide = (url: unknown) => JSON.stringify({ ...file(), kampan: { id: 'k-test', name: 'Zkušební výprava', pruvodce: url } });
  it('odkaz na claude.ai se uloží do kampaně, jinam se odmítne', () => {
    const f = parseCampaignFile(withGuide('https://claude.ai/artifact/Abc123'), 1);
    expect(f.kampan.pruvodce).toBe('https://claude.ai/artifact/Abc123');
    const plan = planImport(f, undefined, [], 'doplnit', 2);
    expect(plan.campaign.guide).toBe('https://claude.ai/artifact/Abc123');
    expect(plan.campaignChanged).toBe(false);
    for (const bad of ['https://example.com/x', 'javascript:alert(1)', 'http://claude.ai/x', 'https://claude.ai/x?y=<b>', 42]) {
      expect(() => parseCampaignFile(withGuide(bad))).toThrow(/pruvodce/);
    }
  });
  it('u existující kampaně se odkaz doplní a hráči zůstanou', () => {
    const f = parseCampaignFile(withGuide('https://claude.ai/artifact/Abc123'), 1);
    const existing = { id: 'k-test', name: 'Moje', members: [{ uid: 'u1', charIds: [] }], createdAt: 1, updatedAt: 1 };
    const plan = planImport(f, existing, [], 'doplnit', 9);
    expect(plan.campaignChanged).toBe(true);
    expect(plan.campaign).toMatchObject({ name: 'Moje', members: existing.members, guide: 'https://claude.ai/artifact/Abc123' });
    const same = planImport(f, plan.campaign, [], 'doplnit', 10);
    expect(same.campaignChanged).toBe(false);
  });
  it('soubor bez odkazu funguje jako dřív', () => {
    const plan = planImport(parseCampaignFile(JSON.stringify(file()), 1), undefined, [], 'doplnit', 2);
    expect(plan.campaign.guide).toBeUndefined();
  });
});
