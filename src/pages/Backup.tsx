import { useEffect, useRef, useState } from 'react';
import { Hero } from '../components/Hero';
import { ConfirmButton } from '../components/ConfirmButton';
import { downloadJson, makeBackup, parseBackup } from '../lib/storage';
import { plural } from '../lib/text';
import type { WorldEntry } from '../lib/world';
import type { Character } from '../lib/character/calc';
import { useStore } from '../store';

export function BackupPage() {
  const { world, characters, replaceAll } = useStore();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, setPending] = useState<{ world: WorldEntry[]; characters: Character[] } | null>(null);
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => {
    document.title = 'Záloha – Kodex';
  }, []);

  const exportAll = () => {
    const date = new Date().toISOString().slice(0, 10);
    downloadJson(`kodex-zaloha-${date}.json`, makeBackup(world, characters));
    setMsg({ ok: true, text: 'Záloha stažena.' });
  };

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    try {
      const b = parseBackup<WorldEntry, Character>(await f.text());
      setPending({ world: b.world, characters: b.characters });
      setMsg(null);
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    }
    if (file.current) file.current.value = '';
  };

  const apply = (mode: 'replace' | 'merge') => {
    if (!pending) return;
    if (mode === 'replace') replaceAll(pending.world, pending.characters);
    else {
      const w = new Map(world.map((e) => [e.id, e]));
      for (const e of pending.world) w.set(e.id, e);
      const c = new Map(characters.map((x) => [x.id, x]));
      for (const x of pending.characters) c.set(x.id, x);
      replaceAll([...w.values()], [...c.values()]);
    }
    setMsg({ ok: true, text: mode === 'replace' ? 'Data byla nahrazena zálohou.' : 'Záloha byla sloučena s aktuálními daty.' });
    setPending(null);
  };

  return (
    <>
      <Hero scene="library" kicker="Data" title="Záloha a obnova" subtitle="Svět i postavy se ukládají v tomto prohlížeči (IndexedDB). Pravidelně si stáhněte zálohu." />
      <main className="content">
        <div className="grid2">
          <section className="panel">
            <h2 className="panel-title">Export</h2>
            <p>Aktuálně uloženo: {plural(world.length, 'záznam světa', 'záznamy světa', 'záznamů světa')} a {plural(characters.length, 'postava', 'postavy', 'postav')}.</p>
            <button className="btn btn-red" onClick={exportAll}>Stáhnout zálohu (JSON)</button>
          </section>
          <section className="panel">
            <h2 className="panel-title">Import</h2>
            <p>Nahrajte dříve stažený soubor zálohy Kodexu.</p>
            <input ref={file} type="file" accept="application/json,.json" onChange={(e) => onFile(e.target.files?.[0])} aria-label="Soubor zálohy" />
            {pending && (
              <div className="issues">
                <p>
                  Soubor obsahuje {plural(pending.world.length, 'záznam světa', 'záznamy světa', 'záznamů světa')} a {plural(pending.characters.length, 'postavu', 'postavy', 'postav')}. Jak naložit s daty?
                </p>
                <div className="row-btns">
                  <button className="btn btn-violet" onClick={() => apply('merge')}>Sloučit (stejná ID přepíše)</button>
                  <ConfirmButton confirmLabel="Ano, nahradit všechna data" onConfirm={() => apply('replace')}>Nahradit vše</ConfirmButton>
                  <button className="btn" onClick={() => setPending(null)}>Zrušit</button>
                </div>
              </div>
            )}
          </section>
        </div>
        {msg && <p className={`panel ${msg.ok ? 'ok' : 'warn'}`} role="status">{msg.text}</p>}
      </main>
    </>
  );
}
