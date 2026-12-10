#!/usr/bin/env python3
"""Compare a measured video (measure.py's output folder) with the ten Rick's Clips reference Shorts.

Every check is computed the same way for your video and for each reference video, from per-shot tables
measured by the same tools. A check passes when your value lies inside the range of the ten videos;
otherwise it is a difference, ranked by how far outside the range it lies (in widths of that range).
Then single shots that fall outside the 5-95 % band of all 164 reference shots are listed, and the research's
style patterns are checked (patterns.py): the measurable ones are decided, the rest go to to_judge.md.

  python3 compare.py gauge-my_video   # writes report.md, report.json and to_judge.md into gauge-my_video"""
import json, sys
from pathlib import Path
import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))
import reference  # noqa: E402
import patterns as PT  # noqa: E402


def wmedian(x, w):
    x, w = np.asarray(x, float), np.asarray(w, float)
    k = np.isfinite(x) & np.isfinite(w) & (w > 0)
    if not k.any():
        return np.nan
    x, w = x[k], w[k]
    o = np.argsort(x)
    c = np.cumsum(w[o])
    return float(x[o][np.searchsorted(c, 0.5 * c[-1])])


def wmean(x, w):
    x, w = np.asarray(x, float), np.asarray(w, float)
    k = np.isfinite(x) & np.isfinite(w) & (w > 0)
    return float((x[k] * w[k]).sum() / w[k].sum()) if k.any() else np.nan


def share(num, den):
    return float(num.sum() / den.sum()) if den.sum() > 0 else np.nan


def col(S, c):
    return S[c] if c in S else pd.Series(np.nan, index=S.index)


# name, unit, how to compute from a per-shot table S (+ video row V), word if lower, word if higher, digits
CHECKS = [
    ('Shot length (median)', 's', lambda S, V: float(S.dur_s.median()),
     'shots are shorter: the picture changes faster than theirs', 'shots are longer: each picture is held longer than theirs', 1),
    ('Shots per minute', '/min', lambda S, V: 60 * len(S) / S.dur_s.sum(),
     'fewer shots per minute', 'more shots per minute', 1),
    ('Dissolves among transitions', '%', lambda S, V: 100 * share((S.transition_in == 'dissolve').astype(float), S.transition_in.notna().astype(float)),
     'fewer dissolves: you cut where they dissolve', 'more dissolves than they use', 0),
    ('Dissolve length (median)', 's', lambda S, V: float(S.loc[S.transition_in == 'dissolve', 'transition_in_mix_s'].median()),
     'dissolves are shorter', 'dissolves are longer', 2),
    ('Camera moving (share of time)', '%', lambda S, V: 100 * share(col(S, 'gm_edge_speed__share_gt1').fillna(0) * S.gm_n_ok, S.gm_n_ok),
     'the camera stands still more: their camera almost never stops', 'the camera moves more of the time', 0),
    ('Camera speed (median per shot)', '% width/s', lambda S, V: wmedian(S.gm_edge_speed__median, S.dur_s),
     'the camera moves more slowly', 'the camera moves faster', 1),
    ('Zoom / push-in rate (median per shot)', '%/s', lambda S, V: wmedian(S.gm_zoom_rate_abs__median, S.dur_s),
     'less push-in or pull-out: framing changes less', 'more zooming than theirs', 2),
    ('Brightness (mean luma)', "Y' 0-255", lambda S, V: wmedian(S.luma_mean__median, S.dur_s),
     'the picture is darker', 'the picture is brighter', 0),
    ('Shadows (5th percentile luma)', "Y'", lambda S, V: wmedian(S.luma_p05__median, S.dur_s),
     'shadows are deeper (crushed)', 'shadows are lifted: blacks look grey', 0),
    ('Highlights (95th percentile luma)', "Y'", lambda S, V: wmedian(S.luma_p95__median, S.dur_s),
     'highlights are dimmer: nothing reaches near-white', 'highlights are brighter', 0),
    ('Contrast (p95 - p05)', "Y'", lambda S, V: wmedian(S.contrast_p95_p05__median, S.dur_s),
     'the picture is flatter: less contrast', 'the picture is more contrasty', 0),
    ('Saturation', 'HSV S', lambda S, V: wmedian(S.sat_mean__median, S.dur_s),
     'colours are more washed out', 'colours are more saturated', 2),
    ('Colourfulness', 'M', lambda S, V: wmedian(S.colourfulness_hs__median, S.dur_s),
     'the picture is less colourful', 'the picture is more colourful', 0),
    ('Green / magenta tint (G - (R+B)/2)', "R'G'B'", lambda S, V: wmedian(S.g_mean__median - (S.r_mean__median + S.b_mean__median) / 2, S.dur_s),
     'the picture leans magenta', 'the picture leans green', 1),
    ('Warm / cool balance (R - B)', "R'G'B'", lambda S, V: wmedian(S.r_mean__median - S.b_mean__median, S.dur_s),
     'the picture is cooler (bluer)', 'the picture is warmer (more orange)', 1),
    ('Reds, oranges and yellows (hue 330-60 deg)', '%', lambda S, V: 100 * wmean(S.hue_w_330__median + S.hue_w_000__median + S.hue_w_030__median, S.dur_s),
     'fewer warm hues', 'more warm hues', 0),
    ('Yellow-greens and greens (hue 60-180 deg)', '%', lambda S, V: 100 * wmean(S.hue_w_060__median + S.hue_w_090__median + S.hue_w_120__median + S.hue_w_150__median, S.dur_s),
     'fewer green hues', 'more green hues: the palette is too green', 0),
    ('Cyans and blues (hue 180-270 deg)', '%', lambda S, V: 100 * wmean(S.hue_w_180__median + S.hue_w_210__median + S.hue_w_240__median, S.dur_s),
     'fewer blue hues', 'more blue hues', 0),
    ('Fine detail (edge density)', '%', lambda S, V: 100 * wmedian(S.edge_density_rest__median, S.dur_s),
     'less fine detail: surfaces look emptier', 'more fine detail and edges than theirs', 1),
    ('Sharpness (Laplacian variance)', '', lambda S, V: wmedian(S.sharp_lapvar_rest__median, S.dur_s),
     'the picture is softer', 'the picture is sharper or noisier', 0),
    ('Light change inside a shot (luma IQR)', "Y'", lambda S, V: wmedian(S.luma_mean__iqr, S.dur_s),
     'the brightness inside a shot is steadier', 'the brightness changes more inside a shot (the light itself, or the camera sweeping between light and dark parts)', 1),
    ('New pictures per second', '/s', lambda S, V: share(S.upd_n_new, S.dur_s.where(S.upd_n_pairs > 0, 0)),
     'fewer new pictures per second: more frames are held', 'more new pictures per second: theirs hold more frames', 1),
    ('Loudness (integrated)', 'LUFS', lambda S, V: V.get('lufs_integrated', np.nan),
     'the sound is quieter', 'the sound is louder', 1),
    ('Loudness range', 'LU', lambda S, V: V.get('lra_lu', np.nan),
     'the sound is more even (compressed)', 'the sound swings more in level', 1),
]

# per check: the area it belongs to, and the per-shot column that shows where a difference sits
META = {
    'Shot length (median)': ('editing', 'dur_s'), 'Shots per minute': ('editing', None),
    'Dissolves among transitions': ('editing', None), 'Dissolve length (median)': ('editing', None),
    'Camera moving (share of time)': ('camera', 'gm_edge_speed__share_gt1'),
    'Camera speed (median per shot)': ('camera', 'gm_edge_speed__median'),
    'Zoom / push-in rate (median per shot)': ('camera', 'gm_zoom_rate_abs__median'),
    'Brightness (mean luma)': ('light', 'luma_mean__median'), 'Shadows (5th percentile luma)': ('light', 'luma_p05__median'),
    'Highlights (95th percentile luma)': ('light', 'luma_p95__median'), 'Contrast (p95 - p05)': ('light', 'contrast_p95_p05__median'),
    'Light change inside a shot (luma IQR)': ('light', 'luma_mean__iqr'),
    'Saturation': ('colour', 'sat_mean__median'), 'Colourfulness': ('colour', 'colourfulness_hs__median'),
    'Green / magenta tint (G - (R+B)/2)': ('colour', 'tint_gm'), 'Warm / cool balance (R - B)': ('colour', 'tint_rb'),
    'Reds, oranges and yellows (hue 330-60 deg)': ('colour', 'hue_warm'),
    'Yellow-greens and greens (hue 60-180 deg)': ('colour', 'hue_green'),
    'Cyans and blues (hue 180-270 deg)': ('colour', 'hue_blue'),
    'Fine detail (edge density)': ('detail', 'edge_density_rest__median'),
    'Sharpness (Laplacian variance)': ('detail', 'sharp_lapvar_rest__median'),
    'New pictures per second': ('animation rate', 'upd_new_content_rate_per_s'),
    'Loudness (integrated)': ('sound', None), 'Loudness range': ('sound', None),
}
PCT = {'gm_edge_speed__share_gt1': 100, 'edge_density_rest__median': 100}
AREAS = ['editing', 'camera', 'light', 'colour', 'detail', 'animation rate', 'sound']
AREA_WORDS = {'editing': 'editing (shot length and joins)', 'camera': 'camera movement', 'light': 'light',
              'colour': 'colour', 'detail': 'detail', 'animation rate': 'animation rate', 'sound': 'loudness'}


def andlist(xs):
    xs = list(xs)
    return xs[0] if len(xs) == 1 else ', '.join(xs[:-1]) + ' and ' + xs[-1]


def degree(sev):
    if sev < 0.25:
        return 'just outside their range'
    if sev < 1:
        return 'clearly outside their range'
    return f'far outside their range ({sev:.1f} times its width)'


def where(S, r):
    """The shots that carry a difference: up to three, beyond the originals' bound, most extreme first."""
    colname = META[r.check][1]
    if colname is None or colname not in S:
        return ''
    x = S[colname].astype(float) * PCT.get(colname, 1)
    sel = x > r.ref_max if r.side == 'high' else x < r.ref_min
    if not sel.any():
        return ''
    k = x[sel].sort_values(ascending=r.side != 'high').index[:3]
    names = [f'shot {int(S.shot[i]) + 1} ({tc(S.start_s[i])})' for i in k]
    lead = 'Most in ' if sel.sum() > len(k) or len(S) > 1 else 'In '
    return ' ' + lead + (names[0] if len(names) == 1 else ', '.join(names[:-1]) + ' and ' + names[-1]) + '.'


def in_words(C, S, pattern_words):
    n = int(C.severity.notna().sum())
    bad = C[C.severity > 0].sort_values('severity', ascending=False)
    ok_areas = [a for a in AREAS if (C[C.area == a].severity.fillna(0) == 0).all() and (C.area == a).any()]
    off_areas = [a for a in AREAS if a in set(bad.area)]
    fmt = lambda x, d: f'{x:.{d}f}'
    if not len(bad):
        head = (f'Measured, this video is inside the range of the ten Rick\'s Clips Shorts on all {n} checks: '
                'in editing, camera, light, colour, detail and sound it behaves like the originals.')
    else:
        top = bad.severity.max()
        what = andlist(AREA_WORDS[a] for a in off_areas)
        clear = [a for a in AREAS if a in set(bad[bad.severity >= 0.25].area)]
        slight = [a for a in off_areas if a not in clear]
        if top < 0.25:
            head = (f'Measured, this video is very close to Rick\'s Clips. {n - len(bad)} of {n} checks are inside the range '
                    f'of the ten originals; the other {len(bad)} are only just outside it ({what}).')
        elif top < 1:
            tail = f', and slight ones in {andlist(AREA_WORDS[a] for a in slight)}' if slight else ''
            head = (f'Measured, this video is close to Rick\'s Clips, with clear differences in {andlist(AREA_WORDS[a] for a in clear)}{tail}. '
                    f'{n - len(bad)} of {n} checks are inside the range of the ten originals.')
        else:
            far = andlist(AREA_WORDS[a] for a in AREAS if a in set(bad[bad.severity >= 1].area))
            head = (f'Measured, this video is still far from Rick\'s Clips in {far}. '
                    f'{n - len(bad)} of {n} checks are inside the range of the ten originals.')
    L = ['## In words', '', head, '']
    if ok_areas:
        L += ['Like theirs: ' + andlist(AREA_WORDS[a] for a in ok_areas) + '.', '']
    if len(bad):
        L += ['The biggest differences:', '']
        for i, r in enumerate(bad.head(3).itertuples(), 1):
            d = r.digits
            v = r.verdict[0].upper() + r.verdict[1:]
            L.append(f'{i}. {v} — yours {fmt(r.yours, d)} {r.unit}, theirs {fmt(r.ref_min, d)}–{fmt(r.ref_max, d)} '
                     f'(median {fmt(r.ref_median, d)}): {degree(r.severity)}.{where(S, r)}')
        if len(bad) > 3:
            L.append(f'{len(bad) - 3} smaller differences are in the table below.')
        L.append('')
    L += pattern_words
    L += ['The numbers cannot judge drawing, outlines, shading or how figures and sets are built. Put the stills '
          'beside the originals before calling the video close.', '']
    return L


# per-shot checks: column, label, lower word, higher word
SHOT_CHECKS = [
    ('luma_mean__median', 'brightness', 'darker', 'brighter'),
    ('contrast_p95_p05__median', 'contrast', 'flatter', 'more contrasty'),
    ('sat_mean__median', 'saturation', 'more washed out', 'more saturated'),
    ('tint_gm', 'green/magenta tint', 'more magenta', 'greener'),
    ('tint_rb', 'warm/cool balance', 'cooler', 'warmer'),
    ('gm_edge_speed__median', 'camera speed', 'stiller', 'faster'),
    ('edge_density_rest__median', 'fine detail', 'emptier', 'busier'),
]


def tc(s):
    return f'{int(s // 60)}:{s % 60:04.1f}'


def main():
    run = Path(sys.argv[1])
    S = pd.read_csv(run / 'shots.csv')
    T = pd.read_csv(run / 'transitions.csv') if (run / 'transitions.csv').stat().st_size > 1 else pd.DataFrame(columns=['type', 'mix_dur_s'])
    summ = json.loads((run / 'summary.json').read_text())
    S['transition_in'] = [None] + [None if t == 'unseen' else t for t in T.type][:len(S) - 1]
    S['transition_in_mix_s'] = [np.nan] + list(T.mix_dur_s)[:len(S) - 1]
    R = reference.shots()
    RV = reference.videos()
    for X in (S, R):
        X['tint_gm'] = X.g_mean__median - (X.r_mean__median + X.b_mean__median) / 2
        X['tint_rb'] = X.r_mean__median - X.b_mean__median
        X['hue_warm'] = 100 * (X.hue_w_330__median + X.hue_w_000__median + X.hue_w_030__median)
        X['hue_green'] = 100 * (X.hue_w_060__median + X.hue_w_090__median + X.hue_w_120__median + X.hue_w_150__median)
        X['hue_blue'] = 100 * (X.hue_w_180__median + X.hue_w_210__median + X.hue_w_240__median)

    rows = []
    for name, unit, f, lo, hi, dg in CHECKS:
        refv = {v: f(g, RV.loc[v].to_dict()) for v, g in R.groupby('video')}
        ref = np.array([x for x in refv.values() if np.isfinite(x)])
        you = f(S, summ)
        r = {'check': name, 'unit': unit, 'yours': you, 'ref_min': ref.min(), 'ref_median': float(np.median(ref)),
             'ref_max': ref.max(), 'digits': dg, 'area': META[name][0], 'side': ''}
        width = max(ref.max() - ref.min(), 1e-9)
        if not np.isfinite(you):
            r.update(verdict='not measured', severity=np.nan)
        elif ref.min() - 0.01 * width <= you <= ref.max() + 0.01 * width:
            r.update(verdict='like theirs', severity=0.0)
        elif you < ref.min():
            r.update(verdict=lo, severity=(ref.min() - you) / width, side='low')
        elif you > ref.max():
            r.update(verdict=hi, severity=(you - ref.max()) / width, side='high')
        else:
            r.update(verdict='like theirs', severity=0.0)
        rows.append(r)
    C = pd.DataFrame(rows)

    shots_out = []
    for c, label, lo, hi in SHOT_CHECKS:
        p5, p95 = np.nanpercentile(R[c], [5, 95])
        for s in S.itertuples():
            x = getattr(s, c)
            if np.isfinite(x) and (x < p5 or x > p95):
                shots_out.append({'shot': int(s.shot) + 1, 'start': tc(s.start_s), 'what': label,
                                  'how': lo if x < p5 else hi, 'yours': x, 'ref_p5': p5, 'ref_p95': p95})
    SO = pd.DataFrame(shots_out)
    PTab, PL, PW = PT.evaluate(run, S, summ, C)

    fmt = lambda x, d: '–' if not np.isfinite(x) else f'{x:.{d}f}'
    ok = C[C.severity == 0]
    bad = C[C.severity > 0].sort_values('severity', ascending=False)
    L = [f"# {summ['video']} against Rick's Clips", '',
         f"{len(ok)} of {int(C.severity.notna().sum())} checks lie inside the range of the ten reference Shorts. "
         f"{summ['n_shots']} shots ({summ['shots_from']}), {summ['dur_s']:.1f} s.", '',
         *in_words(C, S, PW),
         '## Differences, biggest first', '',
         '| # | What | Yours | Theirs: range (median) | Off by |', '|---|---|---|---|---|']
    for i, r in enumerate(bad.itertuples(), 1):
        d = r.digits
        L.append(f'| {i} | **{r.check}**: {r.verdict} | {fmt(r.yours, d)} {r.unit} | '
                 f'{fmt(r.ref_min, d)}–{fmt(r.ref_max, d)} ({fmt(r.ref_median, d)}) | {r.severity:.1f}× the range |')
    if not len(bad):
        L.append('| – | none | | | |')
    L += ['', '## Like theirs', '', '| What | Yours | Theirs: range (median) |', '|---|---|---|']
    for r in ok.itertuples():
        d = r.digits
        L.append(f'| {r.check} | {fmt(r.yours, d)} {r.unit} | {fmt(r.ref_min, d)}–{fmt(r.ref_max, d)} ({fmt(r.ref_median, d)}) |')
    if len(SO):
        L += ['', '## Shots outside 90 % of their shots', '',
              '| Shot | Starts | What | Yours | Their shots, 5–95 % |', '|---|---|---|---|---|']
        for r in SO.sort_values(['shot', 'what']).itertuples():
            L.append(f'| {r.shot} | {r.start} | {r.what}: {r.how} | {r.yours:.3g} | {r.ref_p5:.3g}–{r.ref_p95:.3g} |')
    nm = C[C.severity.isna()]
    if len(nm):
        L += ['', 'Not measured: ' + ', '.join(nm.check) + '.']
    L += ['', *PL]
    (run / 'report.md').write_text('\n'.join(L) + '\n')
    json.dump({'checks': C.replace({np.nan: None}).to_dict('records'), 'shots': SO.to_dict('records'),
               'patterns': PTab.astype(object).where(PTab.notna(), None).to_dict('records')},
              open(run / 'report.json', 'w'), indent=1, default=float)
    print('\n'.join(L))


if __name__ == '__main__':
    main()
