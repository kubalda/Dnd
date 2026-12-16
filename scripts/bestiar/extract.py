"""Vytáhne bytosti ze SRD 5.1 (balíček @opencharacter/5e-srd-5.1, CC-BY-4.0) do mezisouboru.

Použití: python3 -I extract.py <cesta k package> <výstup.json>
Každý text schopnosti se rozdělí na útočnou hlavičku (přeloží se strojově) a zbytek,
který se převede na šablonu: čísla → {0}, {1}…, kouzla v kurzívě → {S0}…; šablony se pak
překládají ručně (preklad/*.json).
"""
import glob, json, re, sys, yaml

pkg, out = sys.argv[1], sys.argv[2]
en = json.load(open(f'{pkg}/dist/i18n/en.json'))

HEAD = re.compile(
    r'^\*(?P<kind>Melee or Ranged|Melee|Ranged) (?P<ws>Weapon|Spell) Attack:\* \+(?P<hit>\d+) to hit, (?P<rr>[^*]*?)\. '
    r'\*Hit:\* (?P<dmg>)'
)

DMG = re.compile(r'(?<![\w(])(?:(\d+) \(([^)]+)\)|(\d+d\d+(?: [+-] \d+)?)|(\d+)) ((?:[a-z]+)(?: or [a-z]+)?) damage')

def template(text):
    nums, spells, dmg = [], [], []
    def dm(m):
        avg = m.group(1) or m.group(4)
        dmg.append([int(avg) if avg else None, m.group(2) or m.group(3), m.group(5)]); return '{D%d}' % (len(dmg) - 1)
    text = DMG.sub(dm, text)
    def num(m):
        nums.append(m.group(0)); return '{%d}' % (len(nums) - 1)
    def sp(m):
        spells.append(m.group(1)); return '{S%d}' % (len(spells) - 1)
    t = re.sub(r'\*([a-z][a-z\'/ ,-]+?)\*', sp, text)
    t = re.sub(r'(?<![{SD])\d+(?:,\d{3})*(?!})', num, t)
    return t, nums, spells, dmg

mons, tpls = [], {}
for f in sorted(glob.glob(f'{pkg}/content/monsters/*.yaml')):
    m = yaml.safe_load(open(f))
    mid = m['id']; F = m['fields']
    name = en[mid + '.name']
    entries = []
    for eid in F.get('entries', []):
        ef = f'{pkg}/content/monsters/' + eid.split('.', 1)[1].replace('.', '/') + '.yaml'
        try: E = yaml.safe_load(open(ef))['fields']
        except FileNotFoundError: E = {}
        desc = en.get(eid + '.description', '')
        nm = en.get(eid + '.name', '')
        # jméno tvora v textu → {X}
        d = re.sub(r'\b[Tt]he ' + re.escape(name.lower()) + r"(?='s|\b)", 'the {X}', desc)
        head = None
        hm = HEAD.match(d)
        if hm:
            g = hm.groupdict(); head = {k: g[k] for k in ('kind', 'ws', 'hit', 'rr')}
            d = ('*Hit:* ' + d[hm.start('dmg'):]).strip()
        t, nums, spells, dmg = template(d)
        if t: tpls.setdefault(t, 0); tpls[t] += 1
        entries.append({'id': eid, 'name': nm, 'kind': E.get('kind', 'action'), 'cost': E.get('legendaryCost'),
                        'perDay': E.get('perDay'), 'recharge': E.get('recharge'), 'head': head, 'tpl': t, 'nums': nums, 'spells': spells, 'dmg': dmg})
    mons.append({'id': mid.split('.', 1)[1], 'name': name, 'f': {k: v for k, v in F.items() if k != 'entries'}, 'entries': entries})

json.dump({'monsters': mons, 'templates': sorted(tpls, key=lambda t: (-tpls[t], t))}, open(out, 'w'), ensure_ascii=False, indent=1)
print(len(mons), 'bytostí,', len(tpls), 'šablon,', sum(len(t) for t in tpls), 'znaků')
