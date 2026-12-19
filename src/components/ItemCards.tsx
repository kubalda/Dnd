import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Character } from '../lib/character/calc';
import { ARMORS } from '../lib/character/data';
import { itemCard, type ItemCardInfo } from '../lib/character/itemCard';
import { isArmorName, wornCharacter, type InventoryItem, type PlayState } from '../lib/character/play';
import { itemBody } from '../lib/items';
import { href } from '../lib/router';
import { normalize } from '../lib/text';
import { RuleMarkdown } from './Links';
import { cardIcon, itemArt } from './itemArt';

const RARITY: Record<ItemCardInfo['rarity'], string> = { bezny: 'běžný', neobvykly: 'neobvyklý', vzacny: 'vzácný', velmi: 'velmi vzácný', leg: 'legendární' };

/** Jedna kartička. Ilustrace a ikony jsou konstantní SVG z itemArt.ts, texty jdou přes React (escapované). */
export function ItemCard({ info, qty, worn, onOpen, big, badge, dim }: { info: ItemCardInfo; qty?: number; worn?: boolean; onOpen?: () => void; big?: boolean; badge?: string; dim?: boolean }) {
  const Tag = onOpen ? 'button' : 'div';
  return (
    <Tag type={onOpen ? 'button' : undefined} className={`icard t-${info.kind} r-${info.rarity}${big ? ' icard-big' : ''}${dim ? ' icard-dim' : ''}`} onClick={onOpen} aria-label={onOpen ? `${info.name}, otevřít kartu` : undefined}>
      {(worn || badge) && <span className="icard-on">{badge ?? 'Na sobě'}</span>}
      <span className="icard-face">
        <span className="icard-plate">{info.name}</span>
        <span className="icard-typ">{info.type}</span>
        <span className="icard-art" dangerouslySetInnerHTML={{ __html: itemArt(info.art) }} />
        <span className="icard-bar">
          <span>{info.left && <><span dangerouslySetInnerHTML={{ __html: cardIcon(info.left.icon) }} />{info.left.text}</>}</span>
          <span className={`icard-hex h-${info.hex.tone}${info.hex.value.length > 3 ? ' long' : ''}`}><b>{info.hex.value}</b><small>{info.hex.label}</small></span>
          <span>{info.right && <>{info.right.text}<span dangerouslySetInnerHTML={{ __html: cardIcon(info.right.icon) }} /></>}</span>
        </span>
        <span className="icard-txt"><span>{info.text}</span></span>
      </span>
      <span className="icard-ribbon">{info.cost}<small>{info.coin}</small></span>
      <span className="icard-corner"><span className="icard-gem" title={RARITY[info.rarity]} /></span>
      {!!qty && qty > 1 && <span className="icard-qty">×{qty}</span>}
    </Tag>
  );
}

export function CardDialog({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className="icard-dialog" onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }} aria-label="Karta předmětu">
      {open && children}
    </dialog>
  );
}

/** Inventář jako balíček karet: nahoře co má postava na sobě, pod tím batoh. Klepnutím se karta otevře ve velkém. */
export function ItemDeck({ c, p, set, gear, rest, qtyControl, noteField }: {
  c: Character; p: PlayState; set: (p: PlayState) => void; gear: InventoryItem[]; rest: InventoryItem[];
  qtyControl: (it: InventoryItem) => ReactNode; noteField: (it: InventoryItem) => ReactNode;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const worn = wornCharacter(c, p);
  const it = openId ? p.items.find((i) => i.id === openId) : undefined;
  const info = it ? itemCard(c, it) : undefined;
  const isGear = (x: InventoryItem) => gear.includes(x);

  // obléct / sundat zbroj a štít přímo z karty
  const n = it ? normalize(it.name).trim() : '';
  const armor = it ? ARMORS.find((a) => isArmorName(n, a.name)) : undefined;
  const shield = n === 'stit' || n.startsWith('stit ');
  const action = armor
    ? (worn.armor === armor.id
      ? <button type="button" className="btn" onClick={() => set({ ...p, armorOff: true })}>Sundat zbroj</button>
      : <button type="button" className="btn btn-red" onClick={() => set({ ...p, armorOff: false, armorId: armor.id })}>Obléct zbroj</button>)
    : shield
      ? <button type="button" className={`btn ${worn.shield ? '' : 'btn-red'}`} onClick={() => set({ ...p, shieldOff: worn.shield })}>{worn.shield ? 'Odložit štít' : 'Vzít štít do ruky'}</button>
      : null;

  const row = (list: InventoryItem[]) => (
    <div className="icard-row">
      {list.map((x) => <ItemCard key={x.id} info={itemCard(c, x)} qty={x.qty} worn={isGear(x)} onOpen={() => setOpenId(x.id)} />)}
    </div>
  );
  return (
    <>
      {gear.length > 0 && <><h3 className="inv-head">Na sobě</h3>{row(gear)}</>}
      {rest.length > 0 && <><h3 className="inv-head">V batohu</h3>{row(rest)}</>}
      <CardDialog open={!!info} onClose={() => setOpenId(null)}>
        {info && it && (
          <div className="icard-det">
            <ItemCard info={info} qty={it.qty} big />
            <div>
              <button type="button" className="icard-x" onClick={() => setOpenId(null)} aria-label="Zavřít">×</button>
              <h3>{info.name}</h3>
              <p className="muted">{info.type} · {RARITY[info.rarity]}{isGear(it) ? ' · na sobě' : ''}</p>
              {info.calc.length > 0 && (
                <dl className="icard-calc">{info.calc.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
              )}
              {info.rule && <div className="icard-rule"><RuleMarkdown src={itemBody(info.rule)} /><a className="small" href={href.rule(info.rule.id)}>Heslo v kodexu →</a></div>}
              {noteField(it)}
              <div className="icard-acts">
                {action}
                <span className="icard-qtyctl">Počet {qtyControl(it)}</span>
                <button type="button" className="btn" onClick={() => setOpenId(null)}>Zavřít</button>
              </div>
            </div>
          </div>
        )}
      </CardDialog>
    </>
  );
}
