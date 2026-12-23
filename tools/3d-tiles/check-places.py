"""Checks jaipur-3d-map/places.json against the site's own guides, so the 3D map never shows other hours or prices.

    python3 tools/3d-tiles/check-places.py

Run from the repository root. Prints each mismatch and exits with 1 if there is any.
- Monuments: hours and adult prices must match their row in the timings table of /jaipur-monument-timings-tickets/.
- Food: the name must appear in the food guide's table; Masala Chowk's hours and entry, and Lassiwala's shop number, in its text.
- Tips: a tip that names its source must share its key words with that page.
- open: the minutes in "open" must agree with "hours".
- Masala Chowk is drawn, not modelled on photos, so its card must say "illustration" as long as it is shown in 3D.
"""
import html, json, re, sys

def text(path):
    page = open(f'{path.strip("/")}/index.html', encoding='utf-8').read()
    return page, re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', page)))

def minutes(hours):  # "9:30 am to 6:30 pm, last ticket 6 pm" -> [[570, 1110]]
    if hours.startswith('Any time'):
        return [[0, 1440]]
    m = re.match(r'(\d+)(?::(\d+))? (am|pm) to (\d+)(?::(\d+))? (am|pm)', hours)
    at = lambda h, mm, half: (int(h) % 12 + (12 if half == 'pm' else 0)) * 60 + int(mm or 0)
    return [[at(*m.group(1, 2, 3)), at(*m.group(4, 5, 6))]]

data = json.load(open('jaipur-3d-map/places.json', encoding='utf-8'))
wrong = []
page, _ = text('/jaipur-monument-timings-tickets/')
rows = {}
for row in re.findall(r'<tr>(.*?)</tr>', page, re.S):
    cells = [html.unescape(re.sub(r'<[^>]+>', '', c)).strip() for c in re.findall(r'<t[dh][^>]*>(.*?)</t[dh]>', row, re.S)]
    if len(cells) >= 4:
        rows[cells[0]] = cells
_, food = text('/jaipur-food-guide/')
pages = {}

for p in data['places']:
    name, source = p['name'], p['source']
    if source == '/jaipur-monument-timings-tickets/':
        row = rows.get(name)
        if not row:
            wrong.append(f'{name}: no row in the timings table')
            continue
        for key, have, want in (('hours', p['hours'], row[1]), ('indian', p.get('indian'), row[2]), ('international', p.get('international'), row[3])):
            if have != want:
                wrong.append(f'{name}: {key} is "{have}", the guide says "{want}"')
    elif source == '/jaipur-food-guide/':
        if name not in food:
            wrong.append(f'{name}: not in the food guide')
    else:
        wrong.append(f'{name}: unknown source {source}')
    if p.get('hours') and p.get('open') != minutes(p['hours']):
        wrong.append(f'{name}: open {p.get("open")} does not match "{p["hours"]}"')
    if not p.get('hours') and p.get('open'):
        wrong.append(f'{name}: open hours given with no listed hours')
    if p.get('tipSource'):
        _, other = pages.setdefault(p['tipSource'], text(p['tipSource']))
        words = [w for w in re.findall(r'[A-Za-z]{5,}', p['tip']) if w.lower() not in {'there', 'their', 'while', 'about', 'which'}]
        missing = [w for w in words if w.lower() not in other.lower()]
        if len(missing) > len(words) // 3:
            wrong.append(f'{name}: tip shares too few words with {p["tipSource"]} (missing {", ".join(missing)})')

# Facts in the food guide's text
chowk = next(p for p in data['places'] if p['id'] == 'masala-chowk')
for fact in (f'open from {chowk["hours"]}', f'entry is {chowk["entry"]}'):
    if fact not in food:
        wrong.append(f'Masala Chowk: the food guide does not say "{fact}"')
if chowk['model'] == '3d' and 'illustration' not in chowk.get('note', ''):
    wrong.append('Masala Chowk: its card must say that it is an illustration')
if 'shop 312' not in food or '312' not in next(p for p in data['places'] if p['id'] == 'lassiwala')['tip']:
    wrong.append('Lassiwala: shop 312 does not match the food guide')

for w in wrong:
    print(w)
print(f'{len(data["places"])} places checked, {len(wrong)} problems')
sys.exit(1 if wrong else 0)
