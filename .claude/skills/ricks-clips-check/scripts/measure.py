#!/usr/bin/env python3
"""Measure a vertical video the way the Rick's Clips research measured its ten reference Shorts.

A port of the research's stage-1 tools (frame_metrics, global_motion + motion_lib, update_rate, shots)
and of the stage-3 per-shot aggregation, so the numbers land on the same scale as reference/*.csv:
- every frame of a 24 fps grid (the real source frame nearest to F24/24, ties to the earlier one),
  scaled to 540x960 (area), BT.709 limited range -> full-range R'G'B' (CONVENTIONS 3, 6, 13);
- the caption band found as in frame_metrics (white text with a dark outline) and left out of
  "_rest" metrics, camera motion and held-frame counts;
- camera motion per grid pair (block phase correlation + RANSAC similarity, motion_lib unchanged);
- held frames on every source frame pair (update_rate's noise floor and thresholds);
- shots: the cuts you give (--shots) or the automatic draft of shots.py (high and medium candidates);
- loudness: ffmpeg ebur128 (integrated LUFS, LRA, true peak).

Writes into --out: frames.csv (one row per grid frame), shots.csv (per-shot aggregates, the research's columns),
transitions.csv, pairs.csv (held frames), summary.json (with the sound measures), stills/ (the middle frame of
every shot), strips/ (every third grid frame of every shot) and, with --transcribe, words.json.

  python3 measure.py my_video.mp4 --out gauge-my_video
  python3 measure.py my_video.mp4 --out gauge-my_video --shots 0,3.2,7.9,12.5     # shot starts in s
  python3 measure.py my_video.mp4 --out gauge-my_video --shots cuts.txt           # one start per line
  python3 measure.py my_video.mp4 --out gauge-my_video --transcribe               # also the narration's words
Needs ffmpeg/ffprobe, numpy, scipy, pandas, Pillow; openai-whisper for --transcribe."""
import argparse, json, math, os, re, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
import pandas as pd
from scipy import ndimage as ndi

sys.path.insert(0, str(Path(__file__).resolve().parent))
import motion_lib as ML  # noqa: E402

W, H, FPS = 540, 960, 24
HALF_DIAG_W = math.hypot(0.5, 0.5 * 1920 / 1080)
SW, SH = 135, 240           # small frames for the shot detector
B = 16                      # update-rate block size
SMALL_THR, SMALL_THR2 = 1.0, 5.0


# ---------------------------------------------------------------- decoding on the 24 fps grid
def probe(path):
    j = json.loads(subprocess.run(
        ['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries',
         'stream=width,height,color_range:frame=pts_time,best_effort_timestamp_time,duration_time,pkt_duration_time',
         '-of', 'json', str(path)], capture_output=True, check=True).stdout)
    st = j['streams'][0]
    pts, dur = [], []
    for f in j['frames']:
        t = f.get('pts_time', f.get('best_effort_timestamp_time'))
        pts.append(float(t))
        d = f.get('duration_time', f.get('pkt_duration_time'))
        dur.append(float(d) if d not in (None, 'N/A') else np.nan)
    pts = np.array(pts)
    if np.any(np.diff(pts) <= 0):
        sys.exit('frame timestamps are not increasing; re-encode the video first')
    last = dur[-1] if np.isfinite(dur[-1]) else float(np.median(np.diff(pts)))
    return {'width': st['width'], 'height': st['height'], 'range': st.get('color_range', 'tv'),
            'pts': pts, 'end': float(pts[-1] + last)}


def grid_map(pts, end):
    n = int(math.ceil(end * FPS - 1e-9))
    rows = []
    for k in range(n):
        t = k / FPS
        i = int(np.searchsorted(pts, t))
        if i >= len(pts):
            i = len(pts) - 1
        elif i > 0 and (t - pts[i - 1]) <= (pts[i] - t):
            i -= 1
        rows.append((k, i, pts[i]))
    g = pd.DataFrame(rows, columns=['F24', 'source_frame', 'source_pts'])
    g['is_repeat'] = (g.source_frame.diff() == 0).astype(int)
    return g


def decode(path, rng):
    inr = 'pc' if rng == 'pc' else 'tv'
    vf = (f'scale={W}:{H}:flags=area+accurate_rnd+full_chroma_int:in_range={inr}:out_range=pc:'
          f'in_color_matrix=bt709,format=rgb24')
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-nostdin', '-i', str(path), '-map', '0:v:0', '-vf', vf,
                          '-fps_mode', 'passthrough', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                         stdout=subprocess.PIPE)
    n = W * H * 3
    i = 0
    while True:
        b = p.stdout.read(n)
        if len(b) < n:
            break
        yield i, np.frombuffer(b, np.uint8).reshape(H, W, 3)
        i += 1
    p.wait()


def luma709(rgb):
    rgb = rgb.astype(np.float32)
    return 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]


# ---------------------------------------------------------------- frame_metrics (TOOL-FMETRICS)
def caption_like(fr):
    f = fr.astype(np.int16)
    mn, mx = f.min(2), f.max(2)
    white = (mn >= 215) & ((mx - mn) <= 30)
    dark = ndi.binary_dilation(luma709(fr) <= 70, iterations=3)
    return white & dark


def band_from_profile(prof):
    sm = ndi.uniform_filter1d(prof, 9)
    pk = int(np.argmax(sm))
    thr = 0.3 * sm[pk]
    y0 = y1 = pk
    while y0 > 0 and sm[y0 - 1] >= thr:
        y0 -= 1
    while y1 < H - 1 and sm[y1 + 1] >= thr:
        y1 += 1
    pad = int(round(0.02 * H))
    return max(0, y0 - pad), min(H, y1 + 1 + pad), float(sm[pk])


def hsv(fr):
    f = fr.astype(np.float32) / 255
    mx, mn = f.max(2), f.min(2)
    d = mx - mn
    s = np.where(mx > 0, d / np.maximum(mx, 1e-6), 0)
    r, g, b = f[..., 0], f[..., 1], f[..., 2]
    h = np.zeros_like(mx)
    nz = d > 1e-6
    rm = nz & (mx == r)
    gm = nz & (mx == g) & ~rm
    bm = nz & ~rm & ~gm
    h[rm] = ((g - b)[rm] / d[rm]) % 6
    h[gm] = (b - r)[gm] / d[gm] + 2
    h[bm] = (r - g)[bm] / d[bm] + 4
    return h * 60, s, mx


def bhatt(h1, h2):
    h1 = h1 / max(h1.sum(), 1e-12)
    h2 = h2 / max(h2.sum(), 1e-12)
    return float(np.sqrt(max(0.0, 1 - np.sum(np.sqrt(h1 * h2)))))


HB = np.linspace(0, 360, 13)


def frame_row(fr, y, prev, bandm, restm):
    f = fr.astype(np.float32)
    hh, ss, vv = hsv(fr)
    e = np.hypot(ndi.sobel(y, 1), ndi.sobel(y, 0))
    lap = ndi.laplace(y)
    yr = y.ravel()
    o = {'luma_mean': yr.mean(), 'luma_std': yr.std()}
    for p, v in zip([1, 5, 25, 50, 75, 95, 99], np.percentile(yr, [1, 5, 25, 50, 75, 95, 99])):
        o[f'luma_p{p:02d}'] = v
    o['frac_luma_ge250'] = (yr >= 250).mean()
    o['frac_luma_ge235'] = (yr >= 235).mean()
    o['frac_luma_le16'] = (yr <= 16).mean()
    o['frac_luma_le5'] = (yr <= 5).mean()
    o['r_mean'], o['g_mean'], o['b_mean'] = f[..., 0].mean(), f[..., 1].mean(), f[..., 2].mean()
    o['sat_mean'] = ss.mean()
    o['val_mean'] = vv.mean()
    wts = ss * (vv > 0.1)
    hist, _ = np.histogram(hh, bins=HB, weights=wts)
    hn = hist / max(hist.sum(), 1e-9)
    for i in range(12):
        o[f'hue_w_{i * 30:03d}'] = hn[i]
    ang = np.deg2rad(hh)
    cx, cy = (wts * np.cos(ang)).sum(), (wts * np.sin(ang)).sum()
    o['hue_circ_mean_deg'] = np.rad2deg(np.arctan2(cy, cx)) % 360
    o['hue_concentration'] = np.hypot(cx, cy) / max(wts.sum(), 1e-9)
    rg = f[..., 0] - f[..., 1]
    yb = 0.5 * (f[..., 0] + f[..., 1]) - f[..., 2]
    o['colourfulness_hs'] = np.hypot(rg.std(), yb.std()) + 0.3 * np.hypot(rg.mean(), yb.mean())
    o['contrast_rms'] = yr.std() / 255
    o['contrast_p95_p05'] = o['luma_p95'] - o['luma_p05']
    o['sharp_lapvar'] = lap.var()
    o['sharp_lapvar_rest'] = lap[restm].var()
    o['edge_density'] = (e > 100).mean()
    o['edge_density_rest'] = (e[restm] > 100).mean()
    o['edge_density_band'] = (e[bandm] > 100).mean()
    o['band_luma_mean'] = y[bandm].mean()
    o['rest_luma_mean'] = y[restm].mean()
    if prev is not None:
        pfr, py = prev
        dy = np.abs(y - py)
        o['d_mad_luma'] = dy.mean()
        o['d_mad_luma_rest'] = dy[restm].mean()
        o['d_changed_px_frac_rest'] = (dy[restm] > 12).mean()
        q1 = (fr[restm] // 32).astype(np.int32)
        q0 = (pfr[restm] // 32).astype(np.int32)
        c1 = np.bincount(q1[:, 0] * 64 + q1[:, 1] * 8 + q1[:, 2], minlength=512).astype(float)
        c0 = np.bincount(q0[:, 0] * 64 + q0[:, 1] * 8 + q0[:, 2], minlength=512).astype(float)
        o['d_hist_bhatt_rgb_rest'] = bhatt(c1, c0)
        o['d_luma_mean_delta'] = o['luma_mean'] - py.mean()
    return o


# ---------------------------------------------------------------- global_motion (TOOL-GMOTION)
def gm_pair(args):
    ya, yb, allowed, dt = args
    est = ML.estimate(ya, yb, allowed)
    r = {'gm_ok': 0, 'mad_comp_rest': np.nan}
    if not est['ok']:
        r['gm_fail_reason'] = est['reason']
        return r
    r.update(gm_ok=1, gm_dx_px540=est['dx'], gm_dy_px540=est['dy'], gm_scale=est['scale'], gm_rot_deg=est['rot_deg'],
             gm_inlier_ratio=est['inlier_ratio'])
    if dt > 0:
        r['gm_vx_pct_w_per_s'] = 100 * est['dx'] / W / dt
        r['gm_vy_pct_h_per_s'] = 100 * est['dy'] / H / dt
        r['gm_scale_rate_log_per_s'] = np.log(est['scale']) / dt
        r['gm_rot_rate_deg_per_s'] = est['rot_deg'] / dt
    warped, valid = ML.warp_sim(yb, est['scale'], np.radians(est['rot_deg']), np.array([est['dx'], est['dy']]))
    vm = valid & allowed
    r['mad_comp_rest'] = float(np.abs(warped - ya)[vm].mean()) if vm.any() else np.nan
    return r


# ---------------------------------------------------------------- shots (TOOL-SHOTS, pass 1 + 2, draft)
def hist_small(fr, mask):
    q = (fr[mask] // 32).astype(np.int32).clip(0, 7)
    h = np.bincount(q[:, 0] * 64 + q[:, 1] * 8 + q[:, 2], minlength=512).astype(float)
    return h / h.sum()


def bh(a, b):
    return float(np.sqrt(max(0, 1 - np.sqrt(a * b).sum())))


def dissolve_fit(F, s, e, mask):
    A = ndi.gaussian_filter(F[s - 1].mean(2), 1.5)[mask]
    Bf = ndi.gaussian_filter(F[e - 1].mean(2), 1.5)[mask]
    d = A - Bf
    den = float((d * d).sum())
    al, rr = [], []
    base = float(np.abs(d).mean()) + 1e-6
    for i in range(s, e - 1):
        X = ndi.gaussian_filter(F[i].mean(2), 1.5)[mask]
        a = float(((X - Bf) * d).sum() / den) if den > 0 else np.nan
        a_c = np.clip(a, 0, 1)
        al.append(a)
        rr.append(np.abs(X - (a_c * A + (1 - a_c) * Bf)).mean() / base)
    return al, rr


def shot_candidates(d, F, mask, nint, min_endpoint=0.2):
    N = len(d)
    h = d.d_hist_bhatt_rgb_rest.fillna(0).to_numpy()
    m = d.mad_comp_rest.where(d.gm_ok == 1, d.d_mad_luma_rest).fillna(0).to_numpy()
    rep = d.is_repeat.to_numpy().astype(bool)
    H0 = max(0.08, 3 * np.median(h[1:]))
    M0 = max(4.0, 3 * np.median(m[1:]))
    c = np.maximum(h / H0, m / M0) / nint
    c[0] = 0
    c[rep] = 0
    elev = c >= 1.0
    e2 = elev.copy()
    for k in range(1, N - 1):
        if not elev[k] and elev[k - 1] and elev[k + 1]:
            e2[k] = True
    runs, k = [], 1
    while k < N:
        if e2[k]:
            s = k
            while k < N and e2[k]:
                k += 1
            runs.append((s, k))
        else:
            k += 1
    hists = np.array([hist_small(F[i], mask) for i in range(N)])
    gm = d[['gm_ok', 'gm_inlier_ratio', 'gm_dx_px540', 'gm_dy_px540', 'gm_scale']]
    rows = []
    for s, e in runs:
        A, Bi = s - 1, min(e - 1, N - 1)
        if Bi <= A:
            continue
        L = e - s
        ep = bh(hists[A], hists[Bi])
        r = {'F24_start': s, 'F24_end': e, 'peak_c': float(c[s:e].max()),
             'peak_share': float(c[s:e].max() / max(c[s:e].sum(), 1e-9)), 'endpoint_hist_bhatt': ep}
        dissolve_like = False
        if L >= 2:
            al, rr = dissolve_fit(F, s, e, mask)
            mono = all(al[i + 1] <= al[i] + 0.1 for i in range(len(al) - 1))
            dissolve_like = bool(rr and np.mean(rr) < 0.45 and mono and min(al) < 0.85 and max(al) > 0.15)
            cross = [i for i, x in enumerate(al) if x < 0.5]
            r['boundary_F24'] = int(s + cross[0]) if cross else int((s + e) // 2)
        else:
            r['boundary_F24'] = s
        g = gm.iloc[s:e]
        okg = g[g.gm_ok == 1]
        gm_ok_frac = len(okg) / max(len(g), 1)
        gm_inl = float(okg.gm_inlier_ratio.median()) if len(okg) else np.nan
        nb = np.r_[c[max(1, s - 6):s], c[e:min(N, e + 6)]]
        iso = float(c[s:e].max() / max(np.median(nb) if len(nb) else 0, 0.05))
        short = L == 1 or (r['peak_share'] >= 0.6 and L <= 2)
        if short:
            kind = 'hard_cut' if (ep >= 0.2 or (r['peak_c'] >= 2.0 and iso >= 4.0)) else 'in_shot_change'
        else:
            kind = 'gradual' if ep >= 0.2 else 'in_shot_change'
        if kind == 'hard_cut':
            conf = 'high' if (ep >= 0.3 and iso >= 3) else 'medium'
        elif kind == 'gradual':
            conf = 'high' if ep >= 0.35 else ('medium' if ep >= min_endpoint else 'low')
            if not dissolve_like and gm_ok_frac >= 0.8 and (gm_inl if np.isfinite(gm_inl) else 0) >= 0.6:
                conf = 'low'  # coherent frame motion without a linear mix: a camera move, not a transition
        else:
            conf = 'low'
        r.update(kind=kind, confidence=conf, dissolve_like=int(dissolve_like), mix_frames=L if kind == 'gradual' else 0)
        rows.append(r)
    w = 8
    D = np.zeros(N)
    for k in range(w, N - w):
        D[k] = bh(hists[k - w], hists[k + w - 1])
    strong = np.zeros(N, bool)
    for r in rows:
        if r['kind'] in ('hard_cut', 'gradual'):
            strong[r['F24_start'] - 1:r['F24_end']] = True
    for k in range(w + 1, N - w - 1):
        if D[k] >= 0.35 and D[k] == D[k - 4:k + 5].max() and not strong[k - w:k + w].any():
            rows.append({'F24_start': k - w + 1, 'F24_end': k + w, 'peak_c': float(c[k - w + 1:k + w].max()),
                         'endpoint_hist_bhatt': float(D[k]), 'boundary_F24': k, 'kind': 'slow_change',
                         'confidence': 'low', 'dissolve_like': 0, 'mix_frames': 2 * w - 1})
    return pd.DataFrame(rows).sort_values('F24_start').reset_index(drop=True) if rows else pd.DataFrame(
        columns=['F24_start', 'F24_end', 'boundary_F24', 'kind', 'confidence', 'mix_frames'])


def read_shots(spec, n):
    if spec is None:
        return None
    txt = Path(spec).read_text() if Path(spec).exists() else spec
    starts = sorted({int(round(float(x) * FPS)) for x in re.split(r'[\s,;]+', txt.strip()) if x})
    return [b for b in starts if 0 < b < n]


# ---------------------------------------------------------------- per-shot aggregates (stage 3, 40_frame_series)
def q(x, p):
    return float(np.nanpercentile(x, p)) if np.isfinite(x).any() else np.nan


def aggregate(fs, shots):
    meta = {'F24', 'source_frame', 'source_pts', 'is_repeat', 'shot', 'frame_in_shot', 'gm_ok', 'gm_fail_reason'}
    gmc = {'trans_speed_pct_w_per_s', 'zoom_rate_pct_per_s', 'edge_speed_pct_w_per_s'}
    fm_num = [c for c in fs.columns if not c.startswith('gm_') and c not in meta and c not in gmc and c != 'mad_comp_rest'
              and pd.api.types.is_numeric_dtype(fs[c])]
    pair_cols = [c for c in fm_num if c.startswith('d_')]
    rows = []
    for sid, g in fs.groupby('shot', sort=True):
        g = g.sort_values('F24')
        r = {'shot': int(sid), 'start_f24': int(g.F24.min()), 'end_f24': int(g.F24.max()) + 1, 'n_frames': len(g),
             'dur_s': round(len(g) / FPS, 4), 'start_s': round(g.F24.min() / FPS, 3)}
        r['n_repeat_frames'] = int(g.is_repeat.sum())
        r['share_repeat_frames'] = round(r['n_repeat_frames'] / len(g), 4)
        g_in = g[g.frame_in_shot > 0]
        for c in fm_num:
            x = (g_in[c] if c in pair_cols else g[c]).astype(float).values
            x = x[np.isfinite(x)]
            if not len(x):
                continue
            r[f'{c}__median'] = float(np.median(x))
            r[f'{c}__min'] = float(x.min())
            r[f'{c}__max'] = float(x.max())
            r[f'{c}__iqr'] = q(x, 75) - q(x, 25)
            r[f'{c}__delta'] = float(x[-1] - x[0])
        ok = g_in[g_in.gm_ok == 1]
        r['gm_n_pairs'], r['gm_n_ok'] = len(g_in), len(ok)
        r['gm_ok_share'] = round(len(ok) / len(g_in), 4) if len(g_in) else np.nan
        for c, nm in (('trans_speed_pct_w_per_s', 'trans_speed'), ('edge_speed_pct_w_per_s', 'edge_speed'),
                      ('zoom_rate_pct_per_s', 'zoom_rate_abs'), ('gm_rot_rate_deg_per_s', 'rot_rate_abs')):
            x = ok[c].astype(float).abs().values if len(ok) else np.array([])
            x = x[np.isfinite(x)]
            r[f'gm_{nm}__median'] = float(np.median(x)) if len(x) else np.nan
            r[f'gm_{nm}__p90'] = q(x, 90) if len(x) else np.nan
            r[f'gm_{nm}__max'] = float(x.max()) if len(x) else np.nan
            if nm in ('trans_speed', 'edge_speed'):
                r[f'gm_{nm}__share_gt{SMALL_THR:g}'] = float((x > SMALL_THR).mean()) if len(x) else np.nan
                r[f'gm_{nm}__share_gt{SMALL_THR2:g}'] = float((x > SMALL_THR2).mean()) if len(x) else np.nan
        for c in ('gm_vx_pct_w_per_s', 'gm_vy_pct_h_per_s'):
            r[c + '__median_signed'] = float(ok[c].median()) if len(ok) else np.nan
        rows.append(r)
    return pd.DataFrame(rows)


# ---------------------------------------------------------------- update_rate (TOOL-UPDRATE, source level)
def held_frames(pairs, bm, hists, broi, shots_edges, min_frac=0.002):
    med = np.median(bm, 0)
    cand = med[broi]
    thr = np.quantile(cand, 0.2) if len(cand) else 0
    sm = broi & (med <= thr)
    roi_mads = pairs.roi_mad.to_numpy()
    quiet = roi_mads <= np.quantile(roi_mads, 0.3)
    sv = bm[quiet][:, sm].ravel() if sm.any() else np.array([])
    if len(sv) == 0 or np.median(sv) > 2.0:
        floor, flag = 1.0, 'default floor'
    else:
        floor, flag = float(max(np.quantile(sv, 0.9), 0.05)), ''
        if floor > 3.0:
            floor, flag = 3.0, 'floor capped'
    tpx = max(4.0, 3 * floor * np.sqrt(np.pi / 2))
    ti = int(np.ceil(tpx))
    pairs['changed_px_frac'] = hists[:, ti + 1:].sum(1) / hists.sum(1)
    pairs['new_content'] = ((pairs.roi_mad > max(2 * floor, 0.3)) & (pairs.changed_px_frac > min_frac)).astype(int)
    f_from = np.round(pairs.pts_from * FPS).astype(int)
    f_to = np.round(pairs.source_pts * FPS).astype(int)
    edges = np.array(shots_edges)
    pairs['shot'] = np.searchsorted(edges, f_to, side='right') - 1
    pairs['cross'] = (np.searchsorted(edges, f_from, side='right') - 1) != pairs.shot
    noise = {'floor_mad': floor, 'T_px': tpx, 'flag': flag}
    return pairs, noise


# ---------------------------------------------------------------- sound (P002, P125-P128, P141, P142)
def loudness(path):
    r = subprocess.run(['ffmpeg', '-nostats', '-hide_banner', '-i', str(path), '-vn', '-af', 'ebur128=peak=true',
                        '-f', 'null', '-'], capture_output=True, text=True)
    s = r.stderr.rsplit('Summary:', 1)
    if len(s) < 2:
        return {}
    get = lambda pat: (float(m.group(1)) if (m := re.search(pat, s[1])) else None)
    mom = np.array([float(x) for x in re.findall(r' t: [\d.]+ .*?M:\s*(-?[\d.]+)', s[0])])
    mom = mom[mom > -70]  # gated: silence before the first sound would otherwise count
    within3 = float(np.mean(np.abs(mom - np.median(mom)) <= 3)) if len(mom) else None
    return {'lufs_integrated': get(r'I:\s+(-?[\d.]+) LUFS'), 'lra_lu': get(r'LRA:\s+(-?[\d.]+) LU'),
            'true_peak_dbtp': get(r'Peak:\s+(-?[\d.]+) dBFS'), 'momentary_within_3lu_share': within3}


def sound(path):
    """Level, bed and stereo measures on the decoded audio, as the research's P002/P127/P128 state them."""
    st = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'a:0', '-show_entries',
                                    'stream=sample_rate,channels', '-of', 'json', str(path)],
                                   capture_output=True, check=True).stdout).get('streams', [])
    if not st:
        return {'audio': False}
    sr, ch = int(st[0]['sample_rate']), int(st[0]['channels'])
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-vn', '-f', 'f32le', '-ac', str(ch), '-'],
                         capture_output=True, check=True).stdout
    a = np.frombuffer(raw, np.float32).reshape(-1, ch).astype(np.float64)
    mono = a.mean(1)
    dur = len(mono) / sr

    def levels(win):
        n = int(win * sr)
        f = mono[:len(mono) // n * n].reshape(-1, n)
        return 20 * np.log10(np.sqrt((f ** 2).mean(1)) + 1e-12)

    l50, l10 = levels(0.05), levels(0.01)
    med = float(np.median(l50))
    onset = float(np.argmax(l50 >= med - 10) * 0.05)
    loud = np.flatnonzero(l50 > -30)
    tail = float(dur - (loud[-1] + 1) * 0.05) if len(loud) else None
    i0, i1 = int(0.2 / 0.05), len(l50) - int(np.ceil(0.35 / 0.05))
    j0, j1 = int(0.2 / 0.01), len(l10) - int(np.ceil(0.35 / 0.01))
    o = {'audio': True, 'sample_rate_hz': sr, 'channels': ch, 'level_median_50ms_dbfs': round(med, 2),
         'sound_onset_s': round(onset, 3), 'tail_after_last_loud_s': None if tail is None else round(tail, 3),
         'bed_min_50ms_dbfs': round(float(l50[i0:i1].min()), 2) if i1 > i0 else None,
         'bed_share_10ms_below_m40': round(float((l10[j0:j1] < -40).mean()), 4) if j1 > j0 else None}
    if ch >= 2:
        L, R = a[:, 0], a[:, 1]
        M, S = (L + R) / 2, (L - R) / 2
        o['stereo_corr_lr'] = round(float(np.corrcoef(L, R)[0, 1]), 4) if L.std() > 0 and R.std() > 0 else 1.0
        o['stereo_side_minus_mid_db'] = round(float(20 * np.log10((np.sqrt((S ** 2).mean()) + 1e-12) / (np.sqrt((M ** 2).mean()) + 1e-12))), 2)
    return o


# ---------------------------------------------------------------- shots in motion (P025, P027, P030, P031, P041, P078)
def shot_extras(d, edges, pairs):
    rows = []
    for k, (s0, s1) in enumerate(zip(edges[:-1], edges[1:])):
        g = d[(d.F24 >= s0) & (d.F24 < s1) & (d.frame_in_shot > 0)]
        ok = g[g.gm_ok == 1]
        sp = ok.edge_speed_pct_w_per_s.to_numpy()
        hp = pairs[(pairs.shot == k) & ~pairs.cross].new_content.to_numpy()
        run = best = 0
        for v in hp:
            run = run + 1 if v == 0 else 0
            best = max(best, run)
        rows.append({'shot': k, 'net_growth_pct': 100 * (float(np.prod(ok.gm_scale)) - 1) if len(ok) else np.nan,
                     'edge_speed_first': float(sp[0]) if len(sp) else np.nan,
                     'edge_speed_last': float(sp[-1]) if len(sp) else np.nan,
                     'rest_at_start': bool(len(sp) >= 6 and (sp[:6] < 1).all()),
                     'rest_at_end': bool(len(sp) >= 6 and (sp[-6:] < 1).all()),
                     'upd_hold_run_max': best})
    return pd.DataFrame(rows)


def video_edges(d, trans):
    ok = d[d.gm_ok == 1]
    sp, f24 = ok.edge_speed_pct_w_per_s.to_numpy(), ok.F24.to_numpy()
    lum = d.luma_mean.to_numpy()
    o = {'open_luma_step': round(float(abs(lum[0] - lum[1:13].mean())), 2),
         'open_edge_speed_median': round(float(np.median(sp[f24 <= 12])), 2) if (f24 <= 12).any() else None,
         'end_edge_speed_median': round(float(np.median(sp[f24 >= len(d) - 12])), 2) if (f24 >= len(d) - 12).any() else None,
         'end_luma_step': round(float(abs(lum[-1] - lum[-12:].mean())), 2)}
    fades = []
    for t in trans:
        b = t['boundary_F24']
        seg = lum[max(0, b - 12):min(len(lum), b + 12)]
        ends = (lum[max(0, b - 12)], lum[min(len(lum) - 1, b + 11)])
        if seg.min() <= 20 and min(ends) > 30:
            fades.append((t['boundary_s'], 'through black'))
        elif seg.max() >= 230 and max(ends) < 200:
            fades.append((t['boundary_s'], 'through white'))
    o['fades'] = fades
    return o


# ---------------------------------------------------------------- frame strips for the look check
def strips(frames, edges, out, per_sheet=24, tw=180, th=320):
    from PIL import Image, ImageDraw
    (out / 'strips').mkdir(exist_ok=True)
    for k, (s0, s1) in enumerate(zip(edges[:-1], edges[1:])):
        # the kept frames are every third grid frame plus each shot's first: a shot may start off that grid
        f24s = sorted(f for f in frames if s0 <= f < s1)
        for j in range(0, len(f24s), per_sheet):
            part = f24s[j:j + per_sheet]
            cols = min(8, len(part))
            rows = (len(part) + cols - 1) // cols
            sheet = Image.new('RGB', (cols * tw, rows * (th + 16)), 'white')
            dr = ImageDraw.Draw(sheet)
            for i, f in enumerate(part):
                x, y = (i % cols) * tw, (i // cols) * (th + 16)
                sheet.paste(frames[f], (x, y))
                dr.text((x + 4, y + th + 2), f'{f / FPS:.2f}s', fill='black')
            sheet.save(out / 'strips' / f'shot{k + 1:02d}_{j // per_sheet + 1}.jpg', quality=85)


# ---------------------------------------------------------------- narration (optional)
def transcribe(path, model_name, out):
    """Runs transcribe.py in its own process (see there) and says what became of the transcript."""
    r = subprocess.run([sys.executable, str(Path(__file__).with_name('transcribe.py')), str(path), str(out / 'words.json'),
                        '--model', model_name])
    return {0: 'words.json', 3: 'whisper not installed'}.get(r.returncode, f'transcription failed (exit code {r.returncode})')


# ---------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('video')
    ap.add_argument('--out', required=True)
    ap.add_argument('--shots', help='shot start times in seconds (comma list or a file); default: automatic')
    ap.add_argument('--jobs', type=int, default=max(1, (os.cpu_count() or 2) - 1))
    ap.add_argument('--transcribe', action='store_true', help='transcribe the narration with openai-whisper (words.json)')
    ap.add_argument('--whisper-model', default='base', help='whisper model for --transcribe (default base, as the research)')
    a = ap.parse_args()
    out = Path(a.out)
    (out / 'stills').mkdir(parents=True, exist_ok=True)
    pr = probe(a.video)
    if pr['height'] <= pr['width']:
        sys.exit(f"{pr['width']}x{pr['height']}: the references are vertical 9:16 Shorts; give a vertical video")
    g = grid_map(pr['pts'], pr['end'])
    N = len(g)
    need = {}
    for r in g.itertuples(index=False):
        need.setdefault(int(r.source_frame), []).append(int(r.F24))
    print(f'{a.video}: {pr["width"]}x{pr["height"]}, {len(pr["pts"])} frames, {pr["end"]:.2f} s, {N} grid frames', flush=True)

    # pass 1: caption band
    prof, n = np.zeros(H), 0
    x0, x1 = int(0.1 * W), int(0.9 * W)
    for i, fr in decode(a.video, pr['range']):
        for _ in need.get(i, ()):
            prof += caption_like(fr)[:, x0:x1].mean(1)
            n += 1
    b0, b1, peak = band_from_profile(prof / max(n, 1))
    bandm = np.zeros((H, W), bool)
    bandm[b0:b1] = True
    restm = ~bandm

    # pass 2: frame metrics, motion, held frames, small frames
    nby, nbx = H // B, W // B
    broi = restm[:nby * B, :nbx * B].reshape(nby, B, nbx, B).mean((1, 3)) >= 0.999
    fm, gm_jobs, F = {}, {}, np.zeros((N, SH, SW, 3), np.float16)
    pairs, bm, hists = [], [], []
    prev_src, prev_grid = None, None
    ex = ProcessPoolExecutor(a.jobs)
    futs = {}
    for i, fr in decode(a.video, pr['range']):
        p = pr['pts'][i]
        y = luma709(fr)
        if prev_src is not None:
            pp, py = prev_src
            d = np.abs(y - py)
            dr = d[restm]
            bm.append(d[:nby * B, :nbx * B].reshape(nby, B, nbx, B).mean((1, 3)))
            hists.append(np.bincount(np.minimum(dr.astype(np.int32), 255), minlength=256))
            pairs.append({'pts_from': pp, 'source_pts': p, 'roi_mad': float(dr.mean())})
        prev_src = (p, y)
        for f24 in need.get(i, ()):
            row = frame_row(fr, y, None if prev_grid is None else (prev_grid[1], prev_grid[2]), bandm, restm)
            row.update(F24=f24, source_frame=i, source_pts=p, is_repeat=int(g.is_repeat[f24]))
            fm[f24] = row
            F[f24] = fr.reshape(SH, 4, SW, 4, 3).mean((1, 3))
            if prev_grid is not None and not g.is_repeat[f24]:
                futs[f24] = ex.submit(gm_pair, (prev_grid[2], y, restm, p - prev_grid[0]))
                while sum(not f.done() for f in futs.values()) > 2 * a.jobs:
                    next(iter(f for f in futs.values() if not f.done())).result()
            prev_grid = (p, fr, y)
    if len(fm) != N:
        sys.exit(f'decoded {len(fm)} of {N} grid frames')
    gmr = {k: f.result() for k, f in futs.items()}
    ex.shutdown()
    d = pd.DataFrame([fm[k] for k in range(N)])
    gmd = pd.DataFrame([{'F24': k, **gmr.get(k, {'gm_ok': 0})} for k in range(N)])
    d = d.merge(gmd, on='F24', how='left')
    d['gm_ok'] = d.gm_ok.fillna(0).astype(int)
    for c in ('gm_inlier_ratio', 'gm_dx_px540', 'gm_dy_px540', 'gm_scale', 'gm_vx_pct_w_per_s', 'gm_vy_pct_h_per_s',
              'gm_scale_rate_log_per_s', 'gm_rot_rate_deg_per_s', 'mad_comp_rest'):
        if c not in d:
            d[c] = np.nan
    d['trans_speed_pct_w_per_s'] = np.hypot(d.gm_vx_pct_w_per_s, d.gm_vy_pct_h_per_s * 16 / 9)
    d['zoom_rate_pct_per_s'] = 100 * d.gm_scale_rate_log_per_s
    d['edge_speed_pct_w_per_s'] = (d.trans_speed_pct_w_per_s + (d.zoom_rate_pct_per_s.abs() / 100
                                   + np.radians(d.gm_rot_rate_deg_per_s.abs())) * 100 * HALF_DIAG_W)

    # shots and transitions
    nint = np.r_[1, np.diff(g.source_frame.to_numpy())].clip(1, None)
    mask = np.ones((SH, SW), bool)
    mask[b0 // 4:int(np.ceil(b1 / 4))] = False
    cand = shot_candidates(d, F.astype(np.float32), mask, nint)
    given = read_shots(a.shots, N)
    acc = cand[cand.confidence.isin(['high', 'medium']) & cand.kind.isin(['hard_cut', 'gradual'])]
    bnds = given if given is not None else sorted({int(b) for b in acc.boundary_F24 if 0 < b < N})
    edges = [0] + bnds + [N]
    trans = []
    for j, b in enumerate(bnds, 1):
        near = cand[(cand.kind != 'in_shot_change') & ((cand.boundary_F24 - b).abs() <= 12)]
        if len(near):
            c0 = near.loc[(near.boundary_F24 - b).abs().idxmin()]
            kind = {'hard_cut': 'hard_cut', 'gradual': 'dissolve', 'slow_change': 'dissolve'}[c0.kind]
            mix = int(c0.mix_frames) if kind == 'dissolve' else 0
        else:
            kind, mix = 'unseen', 0  # a given boundary with no visible change: not counted as a join type
        trans.append({'transition': j, 'boundary_F24': b, 'boundary_s': round(b / FPS, 3), 'type': kind,
                      'mix_dur_s': round(mix / FPS, 3)})
    d['shot'] = np.searchsorted(np.array(edges), d.F24, side='right') - 1
    d['frame_in_shot'] = d.F24 - np.array(edges)[d.shot]
    shots = aggregate(d, edges)

    # held frames per shot
    pairs = pd.DataFrame(pairs)
    pairs, noise = held_frames(pairs, np.array(bm), np.array(hists), broi, edges)
    hp = pairs[~pairs.cross]
    hs = hp.groupby('shot').agg(upd_n_pairs=('new_content', 'size'), upd_n_new=('new_content', 'sum'))
    shots = shots.merge(hs, left_on='shot', right_index=True, how='left')
    shots['upd_share_no_change'] = 1 - shots.upd_n_new / shots.upd_n_pairs
    shots['upd_new_content_rate_per_s'] = shots.upd_n_new / shots.dur_s
    shots = shots.merge(shot_extras(d, edges, pairs), on='shot', how='left')

    # stills (the middle grid frame of every shot) and strips (every third grid frame, 8 a second)
    mids = {int((s0 + s1) // 2): k for k, (s0, s1) in enumerate(zip(edges[:-1], edges[1:]))}
    from PIL import Image
    small = {}
    for i, fr in decode(a.video, pr['range']):
        for f24 in need.get(i, ()):
            if f24 in mids:
                Image.fromarray(fr).save(out / 'stills' / f'shot{mids[f24] + 1:02d}_F{f24:05d}.jpg', quality=88)
            if f24 % 3 == 0 or f24 - edges[np.searchsorted(edges, f24, side='right') - 1] == 0:
                small[f24] = Image.fromarray(fr).resize((180, 320), Image.LANCZOS)
    strips(small, edges, out)

    d.drop(columns=['gm_fail_reason'], errors='ignore').to_csv(out / 'frames.csv', index=False, float_format='%.5g')
    shots.to_csv(out / 'shots.csv', index=False, float_format='%.5g')
    pd.DataFrame(trans).to_csv(out / 'transitions.csv', index=False)
    pairs.to_csv(out / 'pairs.csv', index=False, float_format='%.5g')
    summ = {'video': str(Path(a.video).resolve().name), 'width': pr['width'], 'height': pr['height'],
            'source_fps': round((len(pr['pts']) - 1) / (pr['pts'][-1] - pr['pts'][0]), 3), 'dur_s': round(N / FPS, 3),
            'n_grid_frames': N, 'shots_from': 'given' if given is not None else 'automatic draft (shots.py rules)',
            'n_shots': len(edges) - 1, 'caption_band_pct': [round(100 * b0 / H, 1), round(100 * b1 / H, 1)],
            'caption_band_peak_fraction': round(peak, 4), 'held_frames_noise': noise,
            'n_pairs_held_total': int(len(hp)), 'held_share_no_change': round(float(1 - hp.new_content.mean()), 4) if len(hp) else None,
            'transcript': 'not requested',
            **video_edges(d, trans), **loudness(a.video), **sound(a.video)}
    (out / 'summary.json').write_text(json.dumps(summ, indent=1))
    if a.transcribe:  # last, so a failing transcription keeps every measurement above
        (out / 'words.json').unlink(missing_ok=True)
        summ['transcript'] = transcribe(a.video, a.whisper_model, out)
        (out / 'summary.json').write_text(json.dumps(summ, indent=1))
    print(json.dumps(summ, indent=1))


if __name__ == '__main__':
    main()
