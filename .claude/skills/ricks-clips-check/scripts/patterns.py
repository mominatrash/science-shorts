"""The research's style patterns, checked against a measured video.

references/how_to_check.csv says how each of the 214 registry records is checked:
- numbers: decided here, from measure.py's output and the thresholds the pattern's own statement gives;
- words, stills, frames: written into to_judge.md for Claude to judge from words.json, stills/ and strips/;
- sound: for the maker's ears;
- context: applies only to some stories;
- captions: not checked, the skill leaves captions out;
- R, O and U records: not rules of the style (rejected, single observations, undeterminable).

compare.py calls evaluate(); the statements quoted in to_judge.md come from the registry itself."""
import json
import re
from pathlib import Path

import numpy as np
import pandas as pd

import reference

HOW = pd.read_csv(Path(__file__).resolve().parent.parent / 'references' / 'how_to_check.csv').set_index('id')


# ---------------------------------------------------------------- the narration
def load_words(run):
    f = run / 'words.json'
    return json.loads(f.read_text())['words'] if f.exists() else None


def sentences(W):
    out, cur = [], []
    for w in W:
        cur.append(w)
        if re.search(r'[.!?]["\')\]]*$', w['w']):
            out.append(cur)
            cur = []
    if cur:
        out.append(cur)
    return out


def bare(w):
    return re.sub(r"[^a-z0-9']", '', w['w'].lower())


CONNECTORS = {'so', 'but', 'and', 'then', 'well', 'now', 'meanwhile', 'while'}
FIRST_PERSON = {'i', 'my', 'me', 'we', 'our', 'us', "i'm", "i've", "we're", "we've", "let's"}
CTA = ['subscribe', 'follow', 'comment', 'next video', 'part two', 'part 2', 'hello', 'welcome', 'thanks for watching']


def opens_with_you_see(s):
    return len(s) >= 2 and bare(s[0]) == 'you' and bare(s[1]) == 'see'


def opens_with_connector(s):
    return bare(s[0]) in CONNECTORS or opens_with_you_see(s)


# ---------------------------------------------------------------- helpers
def check(C, name):
    return C[C.check == name].iloc[0]


def from_checks(C, *names):
    """A pattern that is one or more of compare.py's checks: it holds when all of them are inside."""
    rs = [check(C, n) for n in names]
    if any(pd.isna(r.severity) for r in rs):
        return None, 'not measured', ''
    f = lambda r, x: f'{x:.{r.digits}f}'
    yours = '; '.join(f'{r.check.split(" (")[0].lower()} {f(r, r.yours)}' for r in rs)
    theirs = '; '.join(f'{f(r, r.ref_min)}–{f(r, r.ref_max)}' for r in rs)
    return all(r.severity == 0 for r in rs), yours, theirs


def fraction_range(pid):
    """The per-video range of a pattern whose per_video values are counts like '12/20'."""
    pv = reference.patterns().loc[pid, 'per_video']
    v = [int(a) / int(b) for a, b in (x.split('/') for x in pv.values()) if int(b)]
    return min(v), max(v)


def inside(x, lo, hi):
    return lo - 1e-9 <= x <= hi + 1e-9


def pct(x):
    return f'{100 * x:.0f} %'


NO_AUDIO = (None, 'no audio track', '')


# ---------------------------------------------------------------- one rule per measured pattern
# each returns (holds: True / False / None, yours, theirs)
def rules(M):
    S, V, C, W, d = M['S'], M['V'], M['C'], M['W'], M['frames']
    dur = V['dur_s']
    snt = sentences(W) if W else None
    audio = V.get('audio', False)
    NEEDS_WORDS = (None, f"skipped: no transcript ({V.get('transcript', 'not requested')})", '')
    R = {}

    def r001():
        if not W:
            return NEEDS_WORDS
        wpm = 60 * len(W) / dur
        return inside(wpm, 201, 235), f'{wpm:.0f} words/min', '201–235 words/min'

    def r002():
        if not audio:
            return NO_AUDIO
        on, tail = V['sound_onset_s'], V['tail_after_last_loud_s']
        ok = on <= 0.25 and tail is not None and tail <= 0.28
        y = f'sound at full level after {on:.2f} s, level stays up until {tail:.2f} s before the end'
        t = 'full level by 0.05–0.25 s; up until 0.0–0.28 s before the end'
        if W:
            last = dur - W[-1]['e']
            ok = ok and W[0]['s'] <= 0.1 and inside(last, 0.04, 0.52)
            y += f'; first word at {W[0]["s"]:.2f} s, last word ends {last:.2f} s before the end'
            t += '; first word at 0.00 s, last word ends 0.04–0.52 s before the end'
        return ok, y, t

    def r003():
        if not W:
            return NEEDS_WORDS
        gaps = np.array([b['s'] - a['e'] for a, b in zip(W, W[1:])])
        n = int((gaps >= 0.15).sum()) * 60 / dur
        mx = float(gaps.max()) if len(gaps) else 0
        return inside(n, 20, 35) and mx < 0.5, f'{n:.0f} pauses/min, longest {mx:.2f} s', '20–35 pauses ≥ 0.15 s per min, none of 0.5 s'

    def r004():
        if not W:
            return NEEDS_WORDS
        spm = 60 * len(snt) / dur
        med = float(np.median([len(s) for s in snt]))
        return (inside(spm, 12.3, 20.6) and inside(med, 9, 18.5), f'{spm:.1f} sentences/min, median {med:.0f} words',
                '12.3–20.6 sentences/min, median 9–18.5 words')

    def r007():
        if not W:
            return NEEDS_WORDS
        k = [s[0]['s'] / dur for s in snt if opens_with_you_see(s)]
        y = f"{len(k)} × 'You see'" + (' at ' + ', '.join(f'{x:.2f}' for x in k) + ' of the running time' if k else '')
        return 1 <= len(k) <= 2, y, "1–2 × 'You see' opening a sentence (9 of 10 videos), at 0.04–0.15 or 0.65–0.75"

    def r010():
        if not W:
            return NEEDS_WORDS
        text = ' '.join(bare(w) for w in W)
        hits = sorted({bare(w) for w in W if bare(w) in FIRST_PERSON} | {c for c in CTA if f' {c} ' in f' {text} '})
        q = snt[-1][-1]['w'].rstrip('"\')').endswith('?')
        y = ('first person or call to action: ' + ', '.join(hits) if hits else 'no first person, no call to action')
        y += '; the last sentence is a question' if q else ''
        return not hits and not q, y + (' (check whether the hits are in quoted lines)' if hits else ''), \
            "no 'I'/'my'/'we' outside quotes, no call to action, last sentence a statement"

    def r013():
        if not W:
            return NEEDS_WORDS
        figs = [w['w'] for w in W if re.search(r'\d', w['w'])]
        years = [x for x in figs if re.fullmatch(r'\D*(1\d{3}|20\d{2})\D*', x)]
        return len(figs) <= 3 and not years, f'{len(figs)} figures' + (f', years {", ".join(years)}' if years else ''), \
            'at most 3 figures, no years'

    def r015():
        if not W:
            return NEEDS_WORDS
        sh = sum(map(opens_with_connector, snt)) / len(snt)
        return inside(sh, 0.29, 0.50), f'{pct(sh)} of sentences', '29–50 % open with So / But / And / Then / You see'

    def r017():
        if not W or len(snt) < 2:
            return NEEDS_WORDS
        gap = snt[-1][0]['s'] - snt[-2][-1]['e']
        return gap <= 0.42, f'{gap:.2f} s before the last sentence', '0.00–0.36 s (no pause anywhere longer than 0.42 s)'

    def r023():
        spm = 60 * len(S) / dur
        return inside(spm, 10.7, 21.6), f'{spm:.1f} shots/min ({len(S)} shots)', '10.7–21.6 shots/min'

    def r024():
        sh = S.loc[S.dur_s >= 5, 'dur_s'].sum() / S.dur_s.sum()
        return inside(sh, 0.26, 0.81), f'shots of ≥ 5 s hold {pct(sh)} of the time', '26–81 %'

    def r025():
        st, sp = V['open_luma_step'], V['open_edge_speed_median']
        ok = st <= 7.0 and sp is not None and inside(sp, 9, 156)
        return ok, f'frame 0 differs by {st:.1f} Y′; opening camera speed {sp} % width/s', '0.0–7.0 Y′; 9–156 % width/s'

    def r027():
        sp, st = V['end_edge_speed_median'], V['end_luma_step']
        ok = sp is not None and sp <= 7.1 and st <= 1.9
        return ok, f'last 12 frames at {sp} % width/s; last frame differs by {st:.1f} Y′', \
            '0.1–7.1 % width/s (9 of 10); within 1.9 Y′'

    def r030():
        a, b = S.edge_speed_last.to_numpy()[:-1], S.edge_speed_first.to_numpy()[1:]
        k = np.isfinite(a) & np.isfinite(b)
        if not k.any():
            return None, 'no measurable boundary', ''
        both = float(((a[k] > 1) & (b[k] > 1)).mean())
        rs, re_ = S.rest_at_start.mean(), S.rest_at_end.mean()
        return both >= 0.65 and rs <= 0.10, \
            f'both sides moving at {pct(both)} of {int(k.sum())} joins; {pct(rs)} of shots start at rest, {pct(re_)} end at rest', \
            '80 % of joins (119/148); 4 % start at rest, 12 % end at rest'

    def r031():
        lo, hi = fraction_range('P031')
        x = S.net_growth_pct.dropna()
        sh = float((x > 3).mean()) if len(x) else np.nan
        return inside(sh, lo, hi), f'{pct(sh)} of shots grow > 3 % (push in)', f'{pct(lo)}–{pct(hi)}'

    def r041():
        f = V.get('fades', [])
        return not f, ('fades at ' + ', '.join(f'{t:.1f} s ({k})' for t, k in f) if f else 'no fade'), 'no fade through black or white'

    def r078():
        lo, hi = fraction_range('P078')
        sh = float((S.upd_hold_run_max >= 8).mean())
        return inside(sh, lo, hi), f'{pct(sh)} of shots hold a still of ≥ 8 frames', f'{pct(lo)}–{pct(hi)}'

    def r125():
        if not audio:
            return NO_AUDIO
        ok, y, t = from_checks(C, 'Loudness (integrated)', 'Loudness range')
        tp, sr, ch = V.get('true_peak_dbtp'), V['sample_rate_hz'], V['channels']
        ok = ok and tp is not None and tp <= -1.0 and sr == 48000 and ch == 2
        return ok, f'{y}; true peak {tp} dBTP; {sr} Hz, {ch} ch', f'{t}; −2.9 to −1.1 dBTP; 48000 Hz, 2 ch'

    def r126():
        x = V.get('momentary_within_3lu_share')
        if x is None:
            return NO_AUDIO
        return inside(x, 0.84, 0.93), f'{pct(x)} of 100 ms steps within ±3 LU of the median', '84–93 %'

    def r127():
        if not audio or V.get('bed_min_50ms_dbfs') is None:
            return NO_AUDIO
        m, s = V['bed_min_50ms_dbfs'], V['bed_share_10ms_below_m40']
        return m >= -55.5 and s <= 0.01, f'lowest 50 ms level {m:.1f} dBFS; {100 * s:.1f} % of 10 ms frames below −40', \
            '−41 to −55.5 dBFS; at most 1 %'

    def r128():
        if not audio:
            return NO_AUDIO
        if V['channels'] < 2:
            return False, 'mono file', 'stereo, correlation 0.984–0.999, side 21–32 dB under mid'
        c, sd = V['stereo_corr_lr'], V['stereo_side_minus_mid_db']
        return c >= 0.984 and sd <= -21, f'correlation {c:.3f}, side {sd:.1f} dB', '0.984–0.999; −21 to −32 dB'

    def r133():
        if not W:
            return NEEDS_WORDS
        on = np.array([w['s'] for w in W])
        n = np.array([((on >= s.start_s) & (on < s.start_s + s.dur_s)).sum() for s in S.itertuples()])
        long_ = S.dur_s.to_numpy() >= 1
        rate = float(np.median(n[long_] / S.dur_s.to_numpy()[long_])) if long_.any() else np.nan
        silent = [int(s) + 1 for s, k, dd in zip(S.shot, n, S.dur_s) if k == 0 and dd >= 0.5]
        y = f'{rate:.2f} words/s in shots ≥ 1 s' + (f'; shots without words: {silent}' if silent else '; words in every shot')
        return inside(rate, 3.32, 3.94) and not silent, y, '3.32–3.94 words/s; words in every shot (163/164)'

    def r136():
        x = S.luma_mean__median
        span, lo = float(x.max() - x.min()), float(x.min())
        return span >= 69 and lo < 70, f'shot brightness spans {span:.0f} levels, darkest shot {lo:.0f}', \
            'spans 69–112 levels; at least one shot darker than 70'

    def r141():
        parts, ok = [], True
        f0 = float(d.luma_mean.iloc[0])
        ok &= inside(f0, 55, 147)
        parts.append(f'first frame luma {f0:.0f}')
        sp = V['open_edge_speed_median']
        ok &= sp is not None and sp >= 9
        parts.append(f'camera {sp} % width/s at the start')
        t = 'first-frame luma 55–147; camera moving from frame 0; first word at 0.00 s, 6–9 words in 2 s'
        if W:
            n2 = sum(w['s'] < 2 for w in W)
            ok &= W[0]['s'] <= 0.1 and 6 <= n2 <= 9
            parts.append(f'first word at {W[0]["s"]:.2f} s, {n2} words in 2 s')
        else:
            parts.append('words not measured')
        return ok, '; '.join(parts), t

    def r142():
        parts, ok = [], True
        sp, st = V['end_edge_speed_median'], V['end_luma_step']
        ok &= sp is not None and sp <= 7.1 and st <= 1.9 and not V.get('fades')
        parts.append(f'camera {sp} % width/s at the end, last frame step {st:.1f} Y′')
        t = 'camera nearly at rest; no fade; last word ends 0.04–0.52 s before the end'
        if W:
            last = dur - W[-1]['e']
            ok &= inside(last, 0.04, 0.52)
            parts.append(f'last word ends {last:.2f} s before the end')
        return ok, '; '.join(parts), t

    R.update({'P001': r001, 'P002': r002, 'P003': r003, 'P004': r004, 'P007': r007, 'P010': r010, 'P013': r013,
              'P015': r015, 'P017': r017, 'P023': r023, 'P024': r024, 'P025': r025, 'P027': r027, 'P030': r030,
              'P031': r031, 'P041': r041, 'P078': r078, 'P125': r125, 'P126': r126, 'P127': r127,
              'P128': r128, 'P133': r133, 'P136': r136, 'P141': r141, 'P142': r142,
              'P029': lambda: from_checks(C, 'Camera moving (share of time)'),
              'P037': lambda: from_checks(C, 'Dissolves among transitions'),
              'P038': lambda: from_checks(C, 'Dissolve length (median)'),
              'P076': lambda: from_checks(C, 'New pictures per second'),
              'P114': lambda: from_checks(C, 'Brightness (mean luma)', 'Contrast (p95 - p05)', 'Saturation')})
    return R


# ---------------------------------------------------------------- report
def evaluate(run, S, V, C):
    """Decide the measured patterns, write to_judge.md, and return (table, report lines, in-words lines)."""
    P = reference.patterns()
    M = {'S': S, 'V': V, 'C': C, 'W': load_words(run),
         'frames': pd.read_csv(run / 'frames.csv', usecols=['F24', 'luma_mean'])}
    R = rules(M)
    measured = HOW.index[HOW.check == 'numbers']
    assert set(measured) == set(R), 'how_to_check.csv and the rules disagree'
    rows = []
    for pid in measured:
        ok, yours, theirs = R[pid]()
        rows.append({'id': pid, 'title': P.loc[pid, 'title'].strip(), 'holds': ok, 'yours': yours, 'theirs': theirs})
    T = pd.DataFrame(rows)
    held, failed, unknown = T[T.holds == True], T[T.holds == False], T[T.holds.isna()]  # noqa: E712
    n_style = int((P.index.str[0] == 'P').sum())
    has_words = M['W'] is not None
    to = HOW[HOW.check.isin(['stills', 'frames', 'context'] + (['words'] if has_words else []))]
    no_words = [] if has_words else list(HOW.index[HOW.check == 'words'])
    skipped = list(unknown.id[unknown.yours.str.startswith('skipped')])
    ear = HOW[HOW.check == 'sound']

    L = ['## Patterns', '',
         f"The research found {n_style} patterns of the style. {len(T)} are decided here by measure: "
         f"{len(held)} hold, {len(failed)} do not" + (f", {len(unknown)} could not be measured" if len(unknown) else '') + '. '
         f"{len(to)} more are judged by eye" + (' or from the transcript' if has_words else '') +
         f" (to_judge.md), and {len(ear)} need listening." +
         (f" Without a transcript ({V.get('transcript', 'not requested')}), {len(skipped) + len(no_words)} script patterns "
          'are skipped; the rest is checked as usual.' if not has_words else ''), '',
         '| Pattern | Holds | Yours | Theirs |', '|---|---|---|---|']
    for r in pd.concat([failed, unknown, held]).itertuples():
        mark = {True: 'yes', False: '**no**'}.get(r.holds, '–')
        L.append(f'| {r.id} {r.title} | {mark} | {r.yours} | {r.theirs} |')
    L += ['', 'To judge by eye and from the transcript (statements in to_judge.md): '
          + '; '.join(f'{k} {", ".join(to[to.check == k].index)}' for k in ('stills', 'frames', 'words', 'context') if (to.check == k).any()) + '.',
          *(['', 'Skipped without a transcript: ' + ', '.join(skipped + no_words) + '.'] if not has_words else []),
          '', 'To listen to (Claude cannot hear the mix): ' + ', '.join(ear.index) + '.', '',
          f"Not rules of the style, so never counted: {', '.join(HOW.index[HOW.check.isin(['rejected', 'one video', 'undeterminable'])])} "
          '(rejected by the research, seen once, or undeterminable).', '',
          f"Captions are not checked, so the caption patterns are left out: {', '.join(HOW.index[HOW.check == 'captions'])}.", '']

    W = ['Patterns: ' + (f'{len(held)} of {len(held) + len(failed)} measured patterns of the style hold.'
                         if len(held) + len(failed) else 'none could be measured.')]
    if len(failed):
        W[0] += ' Not held: ' + '; '.join(f'{r.id} {lower_first(r.title)} (yours: {r.yours})' for r in failed.head(5).itertuples()) + '.'
        if len(failed) > 5:
            W[0] += f' {len(failed) - 5} more in the Patterns table.'
    W += ['', f'{len(to)} more patterns (drawing, sets, effects, acting' + (', script' if has_words else '') +
          ') are judged from the stills, frame strips' + (' and transcript' if has_words else '') + ': see to_judge.md.'
          + ('' if has_words else ' The script was not checked: there is no transcript.'), '']

    write_to_judge(run, P, to, ear, no_words)
    return T, L, W


def lower_first(s):
    return s[0].lower() + s[1:] if s[:2] != s[:2].upper() else s


def write_to_judge(run, P, to, ear, no_words):
    words = not no_words
    L = ["# Patterns to judge by eye, from the transcript, or by ear", '',
         'For each pattern below, decide whether the video holds it, and write it into judged.md as '
         '`P0xx | yes / no / does not apply | what you saw, with shots and times`. Compare with frames of the originals '
         'where you can. A pattern counts only if you can see it (or read it) in the video.', '',
         'Captions are not checked: where a statement speaks of captions, judge only the rest of it.', '',
         'Sources: stills/ (the middle frame of every shot), strips/ (every third frame of every shot), '
         + ('words.json (the narration, word by word with times).' if words else
            'no transcript, so the script patterns are skipped: ' + ', '.join(no_words) + '.'), '']
    names = {'stills': 'From the stills: drawing, figures, sets, light, colour',
             'frames': 'From the frame strips: motion, acting, effects, staging over time',
             'words': 'From the transcript: the script', 'context': 'Only for some stories'}
    for k in ('stills', 'frames', 'words', 'context'):
        ids = to.index[to.check == k]
        if not len(ids):
            continue
        L += [f'## {names[k]}', '']
        for pid in ids:
            r = P.loc[pid]
            note = f' ({HOW.loc[pid, "how"]})' if k == 'context' else ''
            L += [f'**{pid} {r.title.strip()}**{note}', '', str(r.statement).strip(), '']
    L += ['## By ear (the maker listens)', '']
    for pid in ear.index:
        L.append(f'- **{pid}** {P.loc[pid, "title"].strip()}')
    (run / 'to_judge.md').write_text('\n'.join(L) + '\n')
