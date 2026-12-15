"""Runs on the GitHub runner (this sandbox can't reach the asset hosts).
Reads studio/assets34.txt and downloads free CC0 assets for ep34 into studio/public/ep34_bridge/.
Lines:
  catalog models|textures|hdris        -> studio/previews/catalog_<type>.json (slug: categories + tags)
  ph <slug> <res>                      -> Poly Haven asset (hdri: .hdr + tonemapped jpg; texture: diff/nor_gl/rough/ao jpg; model: gltf + its files)
  acg <AssetId> <res>                  -> ambientCG material zip (jpg maps), e.g. acg Grass004 2K
Every download is logged to studio/public/ep34_bridge/ASSETS.md with its source and licence (all CC0)."""
import json, os, sys, urllib.request, zipfile, io

ROOT = os.environ.get("ASSET_ROOT", "studio/public/ep34_bridge")
UA = {'User-Agent': 'science-shorts-asset-fetch'}

def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r:
        return r.read()

def save(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, 'wb').write(data)
    print('saved', path, len(data))

log = []
for line in open(os.environ.get("ASSET_LIST", "studio/assets34.txt"), encoding='utf-8'):
    w = line.split('#')[0].split()
    if not w: continue
    try:
        if w[0] == 'catalog':
            t = w[1]
            d = json.loads(get(f'https://api.polyhaven.com/assets?t={t}'))
            out = {k: {'c': v.get('categories', []), 't': v.get('tags', [])[:8]} for k, v in d.items()}
            save(f'studio/previews/catalog_{t}.json', json.dumps(out, ensure_ascii=False, indent=0).encode())
        elif w[0] == 'ph':
            slug, res = w[1], w[2]
            files = json.loads(get(f'https://api.polyhaven.com/files/{slug}'))
            dst = f'{ROOT}/ph/{slug}'
            if 'hdri' in files:
                save(f'{dst}/{slug}_{res}.hdr', get(files['hdri'][res]['hdr']['url']))
                if 'tonemapped' in files: save(f'{dst}/{slug}_tonemapped.jpg', get(files['tonemapped']['url']))
            elif json.loads(get(f'https://api.polyhaven.com/info/{slug}')).get('type') == 2:
                g = files['gltf'][res]['gltf']
                save(f'{dst}/{os.path.basename(g["url"])}', get(g['url']))
                for rel, f in g.get('include', {}).items(): save(f'{dst}/{rel}', get(f['url']))
            else:
                for key in ['Diffuse', 'nor_gl', 'Rough', 'AO', 'arm', 'Displacement']:
                    if key in files and res in files[key]:
                        fm = files[key][res]
                        f = fm.get('jpg') or fm.get('png')
                        if f: save(f'{dst}/{os.path.basename(f["url"])}', get(f['url']))
            log.append(f'- {slug} ({res}): Poly Haven, CC0, https://polyhaven.com/a/{slug}')
        elif w[0] == 'acg':
            aid, res = w[1], w[2]
            z = zipfile.ZipFile(io.BytesIO(get(f'https://ambientcg.com/get?file={aid}_{res}-JPG.zip')))
            for n in z.namelist():
                if n.lower().endswith('.jpg') and any(k in n for k in ['Color', 'NormalGL', 'Roughness', 'AmbientOcclusion']):
                    save(f'{ROOT}/acg/{aid}/{os.path.basename(n)}', z.read(n))
            log.append(f'- {aid} ({res}): ambientCG, CC0, https://ambientcg.com/view?id={aid}')
    except Exception as e:
        print('FAILED', line.strip(), repr(e))
        log.append(f'- FAILED: {line.strip()} ({e!r})')
if log:
    os.makedirs(ROOT, exist_ok=True)
    with open(f'{ROOT}/ASSETS.md', 'a', encoding='utf-8') as f: f.write('\n'.join(log) + '\n')
