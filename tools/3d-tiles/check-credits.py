"""Fails if a photo, model, picture, font, library or data file of the 3D map has no entry on its credits page.

    python3 tools/3d-tiles/check-credits.py

Run from the repository root, before every push. Every file in jaipur-3d-map/ that is not our own page or code counts, and every font
its style uses. An entry is an <article data-files="..."> in jaipur-3d-map/credits/index.html: names from that folder, * for
anything, without fingerprints. Each entry must cover at least one file and say something: a licence link, or that it is our own.
It also checks that the postcard names everybody whose work is CC BY.
"""
import fnmatch, glob, html, os, re, sys

ROOT = 'jaipur-3d-map/'
OURS = ('.js', '.html', '.css')  # code and pages. vendor/ is not ours, so it counts whatever it is
NOTES = re.compile(r'(^|/)(three-)?LICENSE\.txt$')

page = re.sub(r'<!--.*?-->', '', open(f'{ROOT}credits/index.html', encoding='utf-8').read(), flags=re.S)
entries = []
for attributes, body in re.findall(r'<article([^>]*)>(.*?)</article>', page, re.S):
    names = re.search(r'data-files="([^"]*)"', attributes)
    title = html.unescape(re.sub(r'<[^>]+>', '', (re.search(r'<h3>(.*?)</h3>', body, re.S) or ['', '?'])[1])).strip()
    entries.append((title, names[1].split() if names else [], body))

files = [p[len(ROOT):] for p in glob.glob(f'{ROOT}**/*', recursive=True) if os.path.isfile(p)]
files = [f for f in files if not NOTES.search(f) and (f.startswith('vendor/') or not f.endswith(OURS))]
files += sorted(set(re.findall(r"url\(['\"]?(\.\./fonts/[^'\")]+)", open(f'{ROOT}map.css', encoding='utf-8').read())))
plain = {f: re.sub(r'\.[0-9a-f]{8}(?=\.)', '', f) for f in files}

wrong = []
for f, name in sorted(plain.items()):
    if not any(fnmatch.fnmatchcase(name, g) for _, globs, _ in entries for g in globs):
        wrong.append(f'{f}: no entry on the credits page')
for title, globs, body in entries:
    if not globs:
        wrong.append(f'"{title}": the entry names no files')
    for g in globs:
        if not any(fnmatch.fnmatchcase(n, g) for n in plain.values()):
            wrong.append(f'"{title}": no file is called {g}')
    if not re.search(r'[Ll]icen[cs]e|CC0|CC BY|Copernicus', body) and not re.search(r'\b[Oo]ur own\b|Drawn for ilovejaipur', body):
        wrong.append(f'"{title}": neither a licence nor a word that it is our own')

# Whoever is named for a CC BY work must also be named on the postcards made on the map
card = open(f'{ROOT}postcard/card.js', encoding='utf-8').read()
plainer = html.unescape(re.sub(r'<[^>]+>', '', page))
for author in sorted(set(re.findall(r'\bby ([^,.()\n]+), CC BY \d', plainer)) | {'Tung et al.'}):
    if author not in card:
        wrong.append(f'postcard/card.js: does not name {author}, who the credits page names for a CC BY work')

for w in wrong:
    print(w)
print(f'{len(files)} files, {len(entries)} entries, {len(wrong)} problems')
sys.exit(1 if wrong else 0)
