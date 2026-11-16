"""Download CC0 assets from Poly Haven.
usage: python -I tools/polyhaven.py <out_dir> model:<id>:<res> hdri:<id>:<res> tex:<id>:<res>
models -> gltf (+bin+textures), hdri -> .hdr, tex -> diff/nor_gl/rough jpg. Writes LICENSES.txt."""
import json, os, sys, urllib.request

UA = {'User-Agent': 'science-shorts-asset-fetch'}
def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read()
def save(url, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    if not os.path.exists(path):
        open(path, 'wb').write(get(url))
    print('  ', os.path.relpath(path), os.path.getsize(path) // 1024, 'KB')

out = sys.argv[1]
lic = []
for spec in sys.argv[2:]:
    kind, aid, res = spec.split(':')
    files = json.loads(get(f'https://api.polyhaven.com/files/{aid}'))
    print(kind, aid, res)
    if kind == 'model':
        g = files['gltf'][res]['gltf']
        d = os.path.join(out, aid)
        save(g['url'], os.path.join(d, os.path.basename(g['url'])))
        for rel, f in g.get('include', {}).items():
            save(f['url'], os.path.join(d, rel))
    elif kind == 'hdri':
        h = files['hdri'][res]['hdr']
        save(h['url'], os.path.join(out, f'{aid}_{res}.hdr'))
    elif kind == 'tex':
        for m, key in (('diff', 'Diffuse'), ('nor_gl', 'nor_gl'), ('rough', 'Rough')):
            if key in files:
                u = files[key][res]['jpg']['url']
                save(u, os.path.join(out, aid, f'{m}.jpg'))
    lic.append(f'{aid} ({kind}) - Poly Haven, CC0 - https://polyhaven.com/a/{aid}')
open(os.path.join(out, 'LICENSES.txt'), 'a', encoding='utf-8').write('\n'.join(lic) + '\n')
