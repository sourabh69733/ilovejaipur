"""Checks jaipur-3d-map/places.json against the site's own guides, so the 3D map never shows other hours or prices.

    python3 tools/3d-tiles/check-places.py

Run from the repository root. Prints each mismatch and exits with 1 if there is any.
- Monuments: hours and adult prices must match their row in the timings table of /jaipur-monument-timings-tickets/.
- Food: the name must appear in the food guide's table; Masala Chowk's hours and entry, and Lassiwala's shop number, in its text.
- Tips: a tip that names its source must share its key words with that page.
- open: the minutes in "open" must agree with "hours".
- Best time: must share its key words, or its hours, with the page named in bestSource.
- The page itself: each place's section, row and mark on the drawn map must be there, with the hours, prices, best time and links
  of places.json, and must say whether the place is built in 3D. The switches on <html> must name real places.
- Masala Chowk is drawn, not modelled on photos, so its card must say "illustration" as long as it is shown in 3D.
"""
import html, json, re, sys

def text(path):
    page = open(f'./{path.strip("/")}/index.html', encoding='utf-8').read()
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

    _, other = pages.setdefault(p['bestSource'], text(p['bestSource']))
    words = [w for w in re.findall(r'[A-Za-z]{4,}', p['best']) if w.lower() not in {'when', 'from', 'hour'}] or [p['best']]
    missing = [w for w in words if w.lower() not in other.lower().replace('\u2013', ' to ')]
    if len(missing) > len(words) // 3:
        wrong.append(f'{name}: best time shares too few words with {p["bestSource"]} (missing {", ".join(missing)})')

# The page, which must stand on its own without 3D
raw = open('jaipur-3d-map/index.html', encoding='utf-8').read()
clean = lambda s: re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', s))).strip()
sections = {i: body for i, body in re.findall(r'<article class="place" id="([^"]+)" data-place="\1">(.*?)</article>', raw, re.S)}
ids = [p['id'] for p in data['places']]
if sorted(sections) != sorted(ids):
    wrong.append(f'page: sections {sorted(sections)} are not the ten places')
for p in data['places']:
    body, name, built = sections.get(p['id'], ''), p['name'], p['model'] == '3d'
    if not body:
        continue
    facts = {clean(k): clean(v) for k, v in re.findall(r'<dt>(.*?)</dt><dd>(.*?)</dd>', body, re.S)}
    price = facts.get('Price', '')
    money = [v for v in (p.get('indian'), p.get('international'), p.get('entry')) if v]
    for key, ok in {
        'name': name in clean(re.search(r'<h3>(.*?)</h3>', body, re.S)[1]),
        'hours': facts.get('Hours') == (p.get('hours') or 'Not confirmed. Check before you go.'),
        'price': all(v in price for v in money) and set(re.findall(r'₹[\d,]*\d', price)) == {v for v in money if v.startswith('₹')},
        'best time': facts.get('Best time') == p['best'],
        'guide link': f'href="..{p["source"]}"' in body,
        'directions': f'destination={p["lat"]},{p["lon"]}"' in body,
        'built in 3D or not': ('Not built in 3D yet' in body) != built and (f'data-go="{p["id"]}"' in body) == built,
        'picture': re.search(r'<img [^>]*src="pictures/' + p['id'] + r'\.', body) is not None,
        'row in the list': f'<li data-place="{p["id"]}"><a href="#{p["id"]}">' in raw,
        'mark on the drawn map': f'<g data-place="{p["id"]}">' in raw,
    }.items():
        if not ok:
            wrong.append(f'page, {name}: {key} does not match places.json')
if f'datetime="{data["checked"]}"' not in raw:
    wrong.append(f'page: does not show {data["checked"]}, the date the hours were checked')
if 'illustration' not in sections.get('masala-chowk', ''):
    wrong.append('page, Masala Chowk: must say that it is an illustration')
switch = re.search(r'<html lang="en" data-3d="([^"]*)" data-hide="([^"]*)" data-kite="(on|off)" data-talk="(on|off)" data-drive="(on|off)" data-crash="(on|off)" data-street="(on|off)">', raw)
if not switch or switch[1] not in ('on', 'off'):
    wrong.append('page: data-3d, data-kite, data-talk, data-drive, data-crash and data-street on <html> must be "on" or "off"')
if switch:
    wrong += [f'page: data-hide names "{i}", which is no place' for i in switch[2].split() if i not in ids]
    print(f'3D is {switch[1]}, hidden: {switch[2] or "none"}')
style = open('jaipur-3d-map/map.css', encoding='utf-8').read()
wrong += [f'map.css: no rule that hides {i}' for i in ids if f'[data-hide~="{i}"] [data-place="{i}"]' not in style]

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
