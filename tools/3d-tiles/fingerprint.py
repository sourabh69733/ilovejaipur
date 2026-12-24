"""Puts a fingerprint in the names of the 3D map's data, so browsers may keep those files for a year (see /_headers).

    python3 tools/3d-tiles/fingerprint.py            after a script here has made new files
    python3 tools/3d-tiles/fingerprint.py --check    changes nothing, exits with 1 if a name is wrong. Run before every push

Run from the repository root. tiles/0_0.bin.gz becomes tiles/0_0.1a2b3c4d.bin.gz: the first 8 digits of the SHA-256 of what is
in it. A file without a fingerprint is a new one and takes the place of the old. The names are written to files.js, which the map
reads, into the imports of the library, and into the pictures of the two pages.
"""
import glob, hashlib, json, os, re, sys

ROOT = 'jaipur-3d-map/'
KEPT = ['tiles/*.gz', 'places/**/*.gz', 'places/**/*.avif', 'places/**/*.webp', 'real/**/*.gz', 'real/**/*.avif', 'real/**/*.webp', 'vendor/*.js', 'pictures/*']
CUT = re.compile(r'^(.+?)(?:\.([0-9a-f]{8}))?((?:\.min\.js|\.bin\.gz|\.avif|\.webp|\.svg))$')

check, wrong, names = '--check' in sys.argv, [], {}
found = {}
for path in sorted({p for k in KEPT for p in glob.glob(ROOT + k, recursive=True)}):
    m = CUT.match(path[len(ROOT):])
    if not m:
        sys.exit(f'{path}: unknown kind of file')
    found.setdefault(m[1] + m[3], []).append((m[2], path))
for name, files in found.items():
    fresh = [p for h, p in files if not h] or [p for _, p in files]
    if len(fresh) > 1:
        sys.exit(f'{name}: more than one version, delete the old one: {fresh}')
    sum8 = hashlib.sha256(open(fresh[0], 'rb').read()).hexdigest()[:8]
    m = CUT.match(name)
    want = f'{ROOT}{m[1]}.{sum8}{m[3]}'
    names[name] = sum8
    if fresh[0] != want or len(files) > 1:
        wrong.append(f'{fresh[0]}: should be {want}')
        if not check:
            os.replace(fresh[0], want)
            for _, p in files:
                if p not in (fresh[0], want):
                    os.remove(p)

def write(path, text):
    old = open(path, encoding='utf-8').read() if os.path.exists(path) else ''
    if old != text:
        wrong.append(f'{path}: names of files are out of date')
        if not check:
            open(path, 'w', encoding='utf-8').write(text)

rows = ',\n'.join(f"  '{n}': '{h}'" for n, h in sorted(names.items()) if not n.startswith(('vendor/', 'pictures/')))
write(ROOT + 'files.js', f'// The fingerprints in the file names. Written by tools/3d-tiles/fingerprint.py, not by hand.\nexport const FILES = {{\n{rows},\n}};\n')
for path in glob.glob(ROOT + '**/*.js', recursive=True) + glob.glob(ROOT + '**/*.html', recursive=True):
    if '/vendor/' in path:
        continue
    text = open(path, encoding='utf-8').read()
    for name, sum8 in names.items():
        if name.startswith(('vendor/', 'pictures/')):
            m = CUT.match(name)
            text = re.sub(re.escape(m[1]) + r'(?:\.[0-9a-f]{8})?' + re.escape(m[3]), f'{m[1]}.{sum8}{m[3]}', text)
    write(path, text)

for w in wrong:
    print(w if check else w.replace(': should be ', ' -> ').replace('are out of date', 'written'))
print(f'{len(names)} files, {len(wrong)} {"problems" if check else "changes"}')
sys.exit(1 if check and wrong else 0)
