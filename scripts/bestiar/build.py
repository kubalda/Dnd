"""Sestaví český bestiář SRD ze mezisouboru extract.py a ručních překladů.

Použití: python3 -I build.py <best.json> <aidedd list.json> <spellTable.ts> <výstup.json>
Výstup: seznam hesel kodexu (kategorie Bestiář) s polem `mon` pro statblok.
"""
import glob, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
TR, NAMES, ABIL, AID, SPELL, OBR = {}, {}, {}, {}, {}, {}
AID_FIX = {'giant rat (diseased)': 'giant-rat', 'succubus/incubus': 'succubus'}
SPELL_EXTRA = {'heartstone': 'srdcokam', 'soul bag': 'vak na duše'}

def load_translations(templates, folder):
    """Přečte preklad/*.txt (#index text) k danému seznamu šablon."""
    for f in sorted(glob.glob(f'{folder}/*.txt')):
        for line in open(f, encoding='utf-8'):
            m = re.match(r'#(\d+) (.*)', line.rstrip('\n'))
            if m: TR[templates[int(m[1])]] = m[2].replace('¶', '\n')

def load(listf, spellf):
    NAMES.update(json.load(open(f'{HERE}/jmena.json')))
    ABIL.update(json.load(open(f'{HERE}/schopnosti.json')))
    OBR.update(json.load(open(f'{HERE}/obrazky.json')))
    AID.update({e['name'].lower(): e['vo'] for e in json.load(open(listf))})
    for line in open(spellf, encoding='utf-8'):
        p = line.strip().split('|')
        if len(p) == 4 and p[2].isdigit(): SPELL[p[1].lower()] = p[0]

def slug(s):
    import unicodedata
    s = unicodedata.normalize('NFD', s); s = ''.join(c for c in s if not unicodedata.combining(c))
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')

def spell(en):
    en = en.strip()
    if ',' in en: return ', '.join(spell(x) for x in en.split(','))
    cs = SPELL.get(en.lower())
    if cs: return f'[[kouzlo-{slug(cs)}|{cs.lower()}]]'
    if en.lower() in SPELL_EXTRA: return f'*{SPELL_EXTRA[en.lower()]}*'
    raise SystemExit(f'neznámé kouzlo {en}')

# ---- jednotky ----
def num(s): return int(str(s).replace(',', ''))
def cz(n):  # číslo s mezerou tisíců a desetinnou čárkou
    if isinstance(n, float) and not n.is_integer(): return str(n).replace('.', ',')
    return f'{int(n):,}'.replace(',', ' ')
def sah_n(ft):
    v = num(ft) / 5
    return v if not v.is_integer() else int(v)
def sah(ft, case='nom'):
    v = sah_n(ft)
    if case == 'gen': w = 'sáhu' if v == 1 or not float(v).is_integer() else 'sáhů'
    else: w = 'sáh' if v == 1 else 'sáhy' if v in (2, 3, 4) else 'sáhu' if not float(v).is_integer() else 'sáhů'
    return f'{cz(v)} {w}'

DT = {'piercing': 'bodné', 'bludgeoning': 'drtivé', 'slashing': 'sečné', 'fire': 'ohnivé', 'poison': 'jedové', 'acid': 'kyselinové',
      'cold': 'chladné', 'lightning': 'bleskové', 'radiant': 'zářivé', 'necrotic': 'nekrotické', 'force': 'silové', 'psychic': 'psychické', 'thunder': 'hromové'}
def dice(s): return re.sub(r'(\d)d(\d)', r'\1k\2', s).replace(' - ', ' − ')
def dmg(d):
    avg, dc, t = d
    typ = ' nebo '.join(DT[x] for x in t.split(' or '))
    if avg is not None and dc: return f'{typ} zranění {avg} ({dice(dc)})'
    if dc: return f'{typ} zranění {dice(dc)}'
    return f'{typ} zranění {avg}'

def fill(tr, e):
    def rep(m):
        k, fmt = m.group(1), m.group(2)
        if k[0] == 'S': return spell(e['spells'][int(k[1:])])
        if k[0] == 'D': return dmg(e['dmg'][int(k[1:])])
        v = e['nums'][int(k)]
        if fmt == 's': return sah(v)
        if fmt == 'sg': return sah(v, 'gen')
        if fmt == 'n': return cz(sah_n(v))
        return cz(num(v)) if len(v) > 3 else v
    return re.sub(r'\{([SD]?\d+)(?::(\w+))?\}', rep, tr)

# ---- útočná hlavička ----
KIND = {('Melee', 'Weapon'): 'Útok zbraní na blízko', ('Ranged', 'Weapon'): 'Útok zbraní na dálku',
        ('Melee or Ranged', 'Weapon'): 'Útok zbraní na blízko nebo na dálku', ('Melee', 'Spell'): 'Útok kouzlem na blízko',
        ('Ranged', 'Spell'): 'Útok kouzlem na dálku'}
TARGET = {
    'one target': 'jeden cíl', 'one creature': 'jeden tvor', 'one prone creature': 'jeden sražený tvor',
    "one target in the swarm's space": 'jeden cíl v prostoru hejna', "one creature in the swarm's space": 'jeden tvor v prostoru hejna',
    'one Large or smaller creature': 'jeden Velký či menší tvor', 'one Medium or smaller creature': 'jeden Střední či menší tvor',
    'one target not grappled by the crocodile': 'jeden cíl, kterého krokodýl neuchopil',
    'one willing creature, or a creature that is grappled by the vampire, incapacitated, or restrained':
        'jeden souhlasící tvor, nebo tvor uchopený upírem, neschopný či zadržený',
}
def rr(s):
    m = re.match(r'(.*?ft\.)[,]? (one .*)$', s)
    dist, tgt = m.group(1), m.group(2)
    parts = []
    for p in re.split(r' (or|and) ', dist):
        if p in ('or', 'and'): parts.append('nebo' if p == 'or' else 'a'); continue
        a = re.match(r'reach (\d+) ft\.', p)
        if a: parts.append(f'dosah {sah(a[1])}'); continue
        a = re.match(r'range[d]? (\d+)(?: ft\.)?(?:/(\d+))? ft\.', p)
        if a:
            parts.append(f'dostřel {cz(sah_n(a[1]))}/{sah(a[2], "gen")}' if a[2] else f'dostřel {sah(a[1])}'); continue
        raise SystemExit('rr? ' + s)
    return ' '.join(parts) + ', ' + TARGET[tgt]

# ---- názvy schopností ----
PAREN = {'1/Day': '1× denně', '3/Day': '3× denně', '4/Day': '4× denně', '1/Turn': '1× za tah',
         'Recharges after a Short or Long Rest': 'obnoví se po krátkém nebo dlouhém odpočinku',
         'Bite in Beast Form': 'kousnutí ve zvířecí podobě', 'Object Form Only': 'jen v podobě předmětu',
         'Hag Form Only': 'jen v podobě ježibaby', 'Oni Form Only': 'jen v podobě oniho', 'Fiend Form Only': 'jen v podobě běsa',
         'Costs 2 Actions': 'stojí 2 akce'}
def ability_name(e):
    n = e['name']; extra = []
    m = re.match(r'(.*?) \((.*)\)$', n)
    if m: n = m[1]; extra.append(PAREN[m[2]])
    cs = ABIL[n]
    if e['recharge']: extra.append(f'dobití {e["recharge"]}–6' if e['recharge'] < 6 else 'dobití 6')
    if e['perDay'] and not any('denně' in x for x in extra): extra.append(f'{e["perDay"]}× denně')
    if e['cost'] and e['cost'] > 1 and not any('stojí' in x for x in extra): extra.append(f'stojí {e["cost"]} akce')
    return cs + (f' ({"; ".join(extra)})' if extra else '')

def entry_md(e):
    body = fill(TR[e['tpl']], e) if e['tpl'] else ''
    if e['head']:
        h = e['head']
        body = f'*{KIND[(h["kind"], h["ws"])]}:* +{h["hit"]} k zásahu, {rr(h["rr"])}. ' + body.replace('*Hit:*', '*Zásah:*')
    body = body.replace('*Hit:*', '*Zásah:*')
    return f'**{ability_name(e)}.** {body}'

# ---- hlavička statbloku ----
SIZE = {'tiny': 'Drobn', 'small': 'Mal', 'medium': 'Středn', 'large': 'Velk', 'huge': 'Obrovsk', 'gargantuan': 'Gigantick'}
TYPE = {'beast': ('zvíře', 'n', 'Zvířata'), 'dragon': ('drak', 'm', 'Draci'), 'humanoid': ('humanoid', 'm', 'Humanoidi'),
        'monstrosity': ('zrůda', 'f', 'Zrůdy'), 'fiend': ('běs', 'm', 'Běsi'), 'undead': ('nemrtvý', 'm', 'Nemrtví'),
        'elemental': ('elementál', 'm', 'Elementálové'), 'giant': ('obr', 'm', 'Obři'), 'construct': ('výtvor', 'm', 'Výtvory'),
        'plant': ('rostlina', 'f', 'Rostliny'), 'fey': ('víla', 'f', 'Víly'), 'celestial': ('nebešťan', 'm', 'Nebešťané'),
        'aberration': ('aberace', 'f', 'Aberace'), 'ooze': ('sliz', 'm', 'Slizy')}
def adj(stem, g):
    if stem.endswith('n') and stem == 'Středn': return stem + 'í'
    return stem + {'m': 'ý', 'f': 'á', 'n': 'é'}[g]
SUB = {'any-race': 'libovolná rasa', 'devil': 'ďábel', 'demon': 'démon', 'human': 'člověk', 'goblinoid': 'goblinoid', 'titan': 'titán',
       'gnome': 'gnóm', 'elf': 'elf', 'dwarf': 'trpaslík', 'gnoll': 'gnol', 'grimlock': 'grimlock', 'kobold': 'kobold',
       'lizardfolk': 'ještěrec', 'merfolk': 'mořský lid', 'orc': 'ork', 'sahuagin': 'sahuagin'}
ALIGN = {'unaligned': 'bez přesvědčení', 'chaotic-evil': 'chaoticky zlé', 'lawful-evil': 'zákonně zlé', 'neutral-evil': 'neutrálně zlé',
         'neutral': 'neutrální', 'lawful-good': 'zákonně dobré', 'any': 'libovolné přesvědčení', 'chaotic-good': 'chaoticky dobré',
         'neutral-good': 'neutrálně dobré', 'any-non-good': 'libovolné kromě dobrého', 'lawful-neutral': 'zákonně neutrální',
         'chaotic-neutral': 'chaoticky neutrální', 'any-non-lawful': 'libovolné kromě zákonného', 'any-chaotic': 'libovolné chaotické',
         'neutral-good-or-evil': 'neutrálně dobré nebo neutrálně zlé', 'any-evil': 'libovolné zlé'}
ARMOR = {'leather': 'kožená zbroj', 'hide': 'kožešinová zbroj', 'plate': 'plátová zbroj', 'studded-leather': 'pobíjená kožená zbroj',
         'chain-shirt': 'kroužková košile', 'shield': 'štít', 'scale-mail': 'šupinová zbroj', 'chain-mail': 'kroužková zbroj',
         'breastplate': 'kyrys', 'splint': 'pásová zbroj'}
LANG = {'common': 'obecná řeč', 'draconic': 'dračí jazyk', 'primordial': 'prvotní jazyk', 'abyssal': 'propastný jazyk',
        'infernal': 'pekelný jazyk', 'giant': 'obří jazyk', 'elvish': 'elfština', 'sylvan': 'sylvánština', 'undercommon': 'podobecná řeč',
        'goblin': 'goblinština', 'deep-speech': 'hlubinná řeč', 'sphinx': 'sfinžština', 'druidic': 'druidština', 'orc': 'orčtina',
        'celestial': 'nebeský jazyk', 'thieves-cant': 'zlodějská hantýrka', 'blink-dog': 'řeč mihotavých psů', 'gnomish': 'gnómština',
        'dwarvish': 'trpasličtina', 'giant-eagle': 'řeč obřích orlů', 'giant-elk': 'řeč obřích losů', 'giant-owl': 'řeč obřích sov',
        'gnoll': 'gnolština', 'otyugh': 'otyughština', 'sahuagin': 'sahuaginština', 'winter-wolf': 'řeč zimních vlků', 'worg': 'vargština'}
LNOTE = {'any-one': 'jeden libovolný jazyk (obvykle obecná řeč)', 'knew-in-life': 'jazyky, které znal zaživa', 'any-two': 'dva libovolné jazyky',
         'understands-creator': 'rozumí jazykům svého tvůrce, ale nemluví', 'all': 'všechny jazyky', 'understands-knew-in-life':
         'rozumí jazykům, které znal zaživa, ale nemluví', 'creator-one': 'jeden jazyk svého tvůrce', 'any-six': 'šest libovolných jazyků',
         'up-to-five': 'až pět libovolných jazyků', 'any-four': 'čtyři libovolné jazyky', 'understands-commands': 'rozumí povelům, ale nemluví'}
SKILL = {'perception': ('Vnímání', 'wis'), 'stealth': ('Nenápadnost', 'dex'), 'deception': ('Klamání', 'cha'), 'insight': ('Vhled', 'wis'),
         'persuasion': ('Přesvědčování', 'cha'), 'history': ('Historie', 'int'), 'athletics': ('Atletika', 'str'), 'arcana': ('Arkána', 'int'),
         'religion': ('Náboženství', 'int'), 'survival': ('Přežití', 'wis'), 'medicine': ('Lékařství', 'wis'), 'intimidation': ('Zastrašování', 'cha'),
         'investigation': ('Pátrání', 'int'), 'nature': ('Příroda', 'int'), 'acrobatics': ('Akrobacie', 'dex'), 'performance': ('Vystupování', 'cha'),
         'sleight-of-hand': ('Šikovnost rukou', 'dex')}
ABL = ['str', 'dex', 'con', 'int', 'wis', 'cha']
ABL_CZ = {'str': 'SIL', 'dex': 'OBR', 'con': 'ODL', 'int': 'INT', 'wis': 'MDR', 'cha': 'CHA'}
COND = {'poisoned': 'otrávený', 'charmed': 'okouzlený', 'frightened': 'vyděšený', 'paralyzed': 'ochromený', 'petrified': 'zkamenělý',
        'prone': 'sražený', 'grappled': 'uchopený', 'restrained': 'zadržený', 'blinded': 'oslepený', 'deafened': 'ohluchlý',
        'stunned': 'omráčený', 'unconscious': 'v bezvědomí'}
PHYS = 'drtivé, bodné a sečné zranění z nemagických útoků'
DSPEC = {'nonmagical': PHYS, 'nonmagical-unsilvered': PHYS + ', které nejsou postříbřené',
         'nonmagical-not-adamantine': PHYS + ', které nejsou z adamantinu',
         'piercing-slashing-not-adamantine': 'bodné a sečné zranění z nemagických útoků, které nejsou z adamantinu',
         'spell': 'zranění od kouzel', 'piercing-magic-weapon-by-good': 'bodné zranění od magických zbraní v rukou dobrých tvorů'}
XP = {0: 10, 0.125: 25, 0.25: 50, 0.5: 100, 1: 200, 2: 450, 3: 700, 4: 1100, 5: 1800, 6: 2300, 7: 2900, 8: 3900, 9: 5000, 10: 5900,
      11: 7200, 12: 8400, 13: 10000, 14: 11500, 15: 13000, 16: 15000, 17: 18000, 18: 20000, 19: 22000, 20: 25000, 21: 33000,
      22: 41000, 23: 50000, 24: 62000, 25: 75000, 26: 90000, 27: 105000, 28: 120000, 29: 135000, 30: 155000}
def crs(cr): return {0.125: '1/8', 0.25: '1/4', 0.5: '1/2'}.get(cr, str(int(cr)))
def prof(cr): return 2 if cr < 5 else 2 + (int(cr) - 1) // 4
def mod(v): return (v - 10) // 2
def sgn(v): return f'+{v}' if v >= 0 else f'−{-v}'

def dmglist(vals):
    plain = [DT[v.split('.')[1]] for v in vals if v.startswith('damage.')]
    spec = [DSPEC[v] for v in vals if not v.startswith('damage.')]
    parts = []
    if plain: parts.append(', '.join(plain))
    return '; '.join(parts + spec)

DRAGON = re.compile(r'^(Adult|Ancient|Young) (\w+) Dragon$|^(\w+) Dragon Wyrmling$')
COLOR = {'Black': 'černý', 'Blue': 'modrý', 'Brass': 'mosazný', 'Bronze': 'bronzový', 'Copper': 'měděný', 'Gold': 'zlatý',
         'Green': 'zelený', 'Red': 'červený', 'Silver': 'stříbrný', 'White': 'bílý'}
def cz_name(n):
    if n in NAMES: return NAMES[n]
    m = DRAGON.match(n)
    if m:
        if m[3]: return f'Dráče – {COLOR[m[3]]} drak'
        return f'{ {"Adult": "Dospělý", "Ancient": "Prastarý", "Young": "Mladý"}[m[1]] } {COLOR[m[2]]} drak'
    raise SystemExit('jméno? ' + n)

def build(m):
    f = m['f']; cr = f['cr']; pb = prof(cr)
    tname, g, group = TYPE[f['creatureType']]
    size = adj(SIZE[f['size']], g)
    if f.get('swarm'):
        line = f'{adj(SIZE[f["size"]], "n")} hejno drobných zvířat'
    else:
        line = f'{size} {tname}' + (f' ({SUB[f["subtype"]]})' if f.get('subtype') else '')
    line += f', {ALIGN[f["alignment"]]}'
    ac = str(f['ac'])
    arm = []
    if f.get('naturalArmor'): arm.append('přirozená zbroj')
    arm += [ARMOR[a.split('.')[1]] for a in f.get('armor', [])]
    if arm: ac += f' ({", ".join(arm)})'
    sp = [sah(f['speed'])]
    for k, w in (('burrowSpeed', 'hrabání'), ('climbSpeed', 'šplhání'), ('flySpeed', 'létání'), ('swimSpeed', 'plavání')):
        if f.get(k): sp.append(f'{w} {sah(f[k])}' + (' (vznáší se)' if k == 'flySpeed' and f.get('hover') else ''))
    rows = []
    if f.get('saves'):
        rows.append(['Záchrany', ', '.join(f'{ABL_CZ[s[5:]]} {sgn(mod(f[s[5:]]) + pb)}' for s in f['saves'])])
    exp = set(f.get('expertise', []))
    if f.get('skills'):
        rows.append(['Dovednosti', ', '.join(f'{SKILL[s[6:]][0]} {sgn(mod(f[SKILL[s[6:]][1]]) + pb * (2 if s in exp else 1))}' for s in f['skills'])])
    if f.get('damageVulnerabilities'): rows.append(['Zranitelnost', dmglist(f['damageVulnerabilities'])])
    if f.get('damageResistances'): rows.append(['Odolnost', dmglist(f['damageResistances'])])
    if f.get('damageImmunities'): rows.append(['Imunita vůči zranění', dmglist(f['damageImmunities'])])
    ci = [COND[c.split('.')[1]] for c in f.get('conditionImmunities', [])]
    if f.get('exhaustionImmune'): ci.append('vyčerpání')
    if ci: rows.append(['Imunita vůči stavům', ', '.join(ci)])
    sen = []
    if f.get('blindsight'): sen.append(f'slepecký zrak {sah(f["blindsight"])}' + (' (mimo tento okruh je slepý)' if f.get('blindBeyond') else ''))
    if f.get('darkvision'): sen.append(f'vidění ve tmě {sah(f["darkvision"])}')
    if f.get('tremorsense'): sen.append(f'citlivost na otřesy {sah(f["tremorsense"])}')
    if f.get('truesight'): sen.append(f'pravdivé vidění {sah(f["truesight"])}')
    perc = 'skill.perception' in f.get('skills', [])
    pp = 10 + mod(f['wis']) + (pb * (2 if 'skill.perception' in exp else 1) if perc else 0)
    sen.append(f'pasivní Vnímání {pp}')
    rows.append(['Smysly', ', '.join(sen)])
    lg = [LANG[l.split('.')[1]] for l in f.get('languages', [])]
    if f.get('languagesNote'):
        note = LNOTE[f['languagesNote']]
        lg = [note] + lg if note.startswith('rozumí') is False else lg + [note]
    if f.get('understands'):
        lg.append('rozumí: ' + ', '.join(LANG[l.split('.')[1]] for l in f['understands']) + ', ale nemluví')
    if f.get('telepathy'): lg.append(f'telepatie {sah(f["telepathy"])}')
    rows.append(['Jazyky', ', '.join(lg) if lg else '—'])
    xp = f.get('xp', XP[cr])
    secs = {'trait': [], 'action': [], 'reaction': [], 'legendary': []}
    for e in m['entries']: secs[e['kind']].append(entry_md(e))
    md = list(secs['trait'])
    if secs['action']: md += ['### Akce'] + secs['action']
    if secs['reaction']: md += ['### Reakce'] + secs['reaction']
    if secs['legendary']:
        n = f.get('legendaryActions', 3)
        md += ['### Legendární akce',
               f'Může provést {n} legendární akce a vybírá z možností níže. Najednou lze použít jen jednu, a to jen na konci tahu jiného tvora. '
               f'Utracené legendární akce si obnoví na začátku svého tahu.'] + secs['legendary']
    en = m['name']
    vo = AID.get(en.lower()) or AID_FIX.get(en.lower()) or (AID['swarm of insects'] if en.startswith('Swarm of') else None)
    if not vo: raise SystemExit('aidedd? ' + en)
    t = cz_name(en)
    return {
        'id': 'bytost-' + slug(en), 't': t, 'c': 'Bestiář', 'en': en,
        'k': ', '.join([tname, group.lower(), f'nebezpečnost {crs(cr)}']),
        'b': '\n\n'.join(md),
        'mon': {'typ': line, 'sk': group, 'oc': ac, 'zv': f'{f["hp"]} ({dice(f["hitDice"])})', 'rych': ', '.join(sp),
                'vl': [f[a] for a in ABL], 'r': rows, 'cr': crs(cr), 'crn': cr, 'xp': xp, 'pb': pb, 'vo': vo, 'obr': OBR.get(vo)},
    }

if __name__ == '__main__':
    best, listf, spellf, out = sys.argv[1:5]
    B = json.load(open(best))
    load_translations(B['templates'], f'{HERE}/preklad')
    load(listf, spellf)
    res = sorted((build(m) for m in B['monsters']), key=lambda r: r['t'])
    ids = [r['id'] for r in res]; assert len(ids) == len(set(ids))
    json.dump(res, open(out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(len(res), 'bytostí,', os.path.getsize(out), 'B')
