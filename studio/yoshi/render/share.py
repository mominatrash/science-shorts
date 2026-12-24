"""Shares the work of the film between the machines.

    python share.py light  <plans folder> <machines>     every light plate and every place where people stand
    python share.py frames <machines> [from-to]          every picture of every take

Prints one line `list=[...]` for GitHub Actions: each entry is what one machine does.
"""
import json
import os
import sys

TAKES = {'yoshi1': (0, 20.9), 'yoshi2': (20.9, 7.35), 'yoshi3': (28.2, 13.55), 'yoshi4': (41.55, 0.95), 'yoshi7': (42.25, 2.15), 'yoshi6': (44.15, 4.9)}
FPS, START = 30, 2.2  # START: opening a take costs as much as this many light plates / 40 pictures


def spread(jobs, machines, start):
    """jobs: [take, kind, number, cost], in order; a machine gets neighbours, so that it opens few takes"""
    total = sum(j[3] for j in jobs) + start * machines
    share, out, now, used = total / machines, [], [], 0
    for j in jobs:
        if now and used + j[3] / 2 > share and len(out) < machines - 1:
            out.append(now)
            now, used = [], 0
        if not now or now[-1][0] != j[0]:
            used += start
        now.append(j)
        used += j[3]
    return [q for q in out + [now] if q]


def entry(i, jobs):
    """a machine's list as a small shell-friendly text: take:kind:1,2,3 take:kind:4"""
    parts = {}
    for take, kind, n, _ in jobs:
        parts.setdefault((take, kind), []).append(n)
    return {'i': i, 'do': ' '.join(f'{t}:{k}:{",".join(map(str, n))}' for (t, k), n in parts.items())}


if sys.argv[1] == 'light':
    folder, machines, jobs = sys.argv[2], int(sys.argv[3]), []
    for take in TAKES:
        read = lambda f: json.load(open(os.path.join(folder, take, 'film', f)))
        c = read('../scene.json')
        for i, q in enumerate(read('plates.json')):
            jobs.append([take, 'light', i, q.get('spp', c['light']['samples']) / c['light']['samples'] * (0.2 if take == 'yoshi6' else 1)])
        for i in range(len(read('points.json'))):
            jobs.append([take, 'points', i, 0.03])
    lists = spread(jobs, machines, 0.35)
else:
    machines, jobs = int(sys.argv[2]), []
    a, b = map(int, sys.argv[3].split('-')) if len(sys.argv) > 3 else (0, 10**6)
    for take, (t0, length) in TAKES.items():
        for f in range(round(length * FPS)):
            if a <= t0 * FPS + f <= b:
                jobs.append([take, 'frames', f, 1])
    lists = spread(jobs, machines, 6)
print('list=' + json.dumps([entry(i, q) for i, q in enumerate(lists)]))
