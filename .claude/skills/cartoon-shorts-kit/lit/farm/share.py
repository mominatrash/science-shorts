"""Shares the work of a film between machines.

    python share.py takes  takes.json                             the scenes, for the plan
    python share.py light  takes.json <plans folder> <machines>   every light plate and every place where people stand
    python share.py frames takes.json <machines> [from-to,...]    every picture, or only these

Prints a JSON list for GitHub Actions; each entry is what one machine does: { i, take, work: "light:0,1,2 points:3" }.
"""
import json
import math
import os
import sys


def load(path):
    """[scene, first picture in the film, number of pictures it must give]"""
    c = json.load(open(path, encoding='utf-8'))
    fps, takes, out = c['fps'], c['takes'], []
    for i, t in enumerate(takes):
        a = round(t['start'] * fps)
        b, melt = (round(takes[i + 1]['start'] * fps), takes[i + 1].get('melt', 0)) if i + 1 < len(takes) else (round(c['seconds'] * fps), 0)
        out.append((t['scene'], a, b - a + melt))
    return out


def spread(work, machines):
    """work: {take: [(kind, number, cost), ...]}; every take gets machines by its cost, at least one"""
    cost = {t: sum(j[2] for j in w) for t, w in work.items() if w}
    share = {t: 1 for t in cost}
    for _ in range(max(0, machines - len(cost))):  # the next machine goes where one has most to do
        t = max(cost, key=lambda q: cost[q] / share[q])
        if share[t] >= len(work[t]):
            break
        share[t] += 1
    jobs = []
    for t, n in share.items():
        parts, used, limit = [[]], 0.0, cost[t] / n
        for j in work[t]:
            if parts[-1] and used + j[2] / 2 > limit * len(parts) and len(parts) < n:
                parts.append([])
            parts[-1].append(j)
            used += j[2]
        for p in parts:
            kinds = {}
            for kind, i, _ in p:
                kinds.setdefault(kind, []).append(i)
            jobs.append({'i': len(jobs), 'take': t, 'work': ' '.join(f'{k}:{",".join(map(str, v))}' for k, v in kinds.items())})
    return jobs


def main():
    what, takes = sys.argv[1], load(sys.argv[2])
    if what == 'takes':
        return [t[0] for t in takes]
    work = {}
    if what == 'light':
        folder, machines = sys.argv[3], int(sys.argv[4])
        for take, *_ in takes:
            read = lambda *p: json.load(open(os.path.join(folder, take, *p)))
            normal = read('scene.json')['light']['samples']
            work[take] = [('light', i, q.get('spp', normal) / normal) for i, q in enumerate(read('film', 'plates.json'))]
            work[take] += [('points', i, 0.03) for i in range(len(read('film', 'points.json')))]
    else:
        machines = int(sys.argv[3])
        parts = [(int(p.split('-')[0]), int(p.split('-')[-1])) for p in sys.argv[4].split(',')] if len(sys.argv) > 4 else [(0, math.inf)]
        for take, first, n in takes:
            work[take] = [('frames', f, 1) for f in range(n) if any(a <= first + f <= b for a, b in parts)]
    return spread(work, machines)


if __name__ == '__main__':
    print(json.dumps(main()))
