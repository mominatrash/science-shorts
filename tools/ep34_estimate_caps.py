"""Estimated caption timings for ep34 (bridge) before the real voice exists.
usage: python -I tools/ep34_estimate_caps.py <total_seconds>
Reads the caption block (section 3) of studio/ep34_bridge_script.md, spreads the words over the total
by letter count (plus a short breath after each sentence end), and writes
studio/src/captions/ep34_bridge.lines.json (for align.py) and ep34_bridge.words.json (what the episode reads).
Once the real voice is in: transcribe.py -> align.py lines.json whisper.json words.json --free,
and every scene follows, because the episode times its beats from these caption lines."""
import json, re, sys, os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
total = float(sys.argv[1]) if len(sys.argv) > 1 else 68.0
md = open(os.path.join(root, 'studio/ep34_bridge_script.md'), encoding='utf-8').read()
block = md.split('## 3. نسخة الكابشن', 1)[1].split('```', 2)[1].strip().splitlines()
lines = [l.strip() for l in block if l.strip()]
TAG = re.compile(r'<(o|c|r)>(.*?)</\1>')
def words(text):
    out, pos = [], 0
    parts = []
    for m in TAG.finditer(text):
        if m.start() > pos: parts.append((text[pos:m.start()], ''))
        parts.append((m.group(2), m.group(1))); pos = m.end()
    if pos < len(text): parts.append((text[pos:], ''))
    for txt, c in parts:
        for tok in txt.split():
            out.append({'segs': [{'t': tok, 'c': c}]})
    return out
W = [words(l) for l in lines]
letters = lambda w: len(re.sub(r'[^\w]', '', w['segs'][0]['t'])) + 1.5
BREATH = 0.22
pauses = [BREATH if re.search(r'[.،:]$|كيفه$|بالضبط$|أعلى$|عايشين$|آلاف$', lines[i]) or True else 0 for i in range(len(lines))]
speech = total - 0.1 - sum(pauses) - 0.3
per = speech / sum(letters(w) for L in W for w in L)
t = 0.1
out = []
for i, L in enumerate(W):
    s = t
    for w in L:
        w['at'] = round(t, 3); w['src'] = 'estimate'; t += letters(w) * per
    out.append({'s': round(max(0, s - 0.05), 3), 'e': round(t + 0.15, 3), 'words': L})
    t += pauses[i]
for i in range(len(out) - 1):
    out[i]['e'] = min(out[i]['e'], round(out[i + 1]['s'] - 0.04, 3))
cap = os.path.join(root, 'studio/src/captions')
json.dump([{'text': l, 's': o['s'], 'e': o['e']} for l, o in zip(lines, out)], open(os.path.join(cap, 'ep34_bridge.lines.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
json.dump(out, open(os.path.join(cap, 'ep34_bridge.words.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
for i, o in enumerate(out): print(f"{i:2d} {o['s']:6.2f}-{o['e']:6.2f} {lines[i]}")
