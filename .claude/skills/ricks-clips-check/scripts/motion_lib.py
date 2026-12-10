"""motion_lib -- block phase-correlation motion field + robust similarity/affine fit.

Used by global_motion.py (TOOL-GMOTION) and track.py (TOOL-TRACK).

Algorithm (per frame pair A -> B, luma Y' float32):
  1. coarse prior: global phase correlation on 4x area-downsampled frames (Hann window);
  2. block field: BxB blocks on a regular grid (step S) inside the allowed mask, skipping
     texture-poor blocks (std < min_std); each block of A is phase-correlated against the patch of
     B taken at the PREDICTED position (bilinear resampling, so prediction can be sub-pixel);
     sub-pixel peak by 3-point Gaussian (log-parabola) fit in x and y separately;
  3. RANSAC similarity (2-point minimal sets, inlier threshold thr px), least-squares refit
     (Umeyama) on inliers; steps 2-3 are repeated with the fitted model as prediction (n_iter),
     so the final residual shifts are small and the sub-pixel estimator works near zero shift
     where its bias is smallest;
  4. affine LS fit on the same inliers (to expose non-similarity: perspective/parallax).
Coordinates: pixels of the analysed image, origin top-left, x right, y down. The model is
expressed about the image centre c:  p_B - c = s * R(theta) * (p_A - c) + t
so t = displacement of the image-centre point (content motion, A->B). theta > 0 = clockwise on
screen (because y points down). Content moving right => dx > 0 (a camera pan LEFT, or a
truck left, would produce that; interpretation is left to analysts).
"""
from __future__ import annotations

import numpy as np
from scipy import ndimage as ndi

DEFAULTS = dict(block=64, step=40, min_std=3.0, thr=1.5, ransac_iter=400, n_iter=3,
                min_peak=0.08, coarse_factor=4, seed=0)


def _hann(n):
    w = np.hanning(n)
    return np.outer(w, w).astype(np.float32)


def _gauss_sub(c_m, c_0, c_p):
    c_m, c_0, c_p = [max(v, 1e-6) for v in (c_m, c_0, c_p)]
    lm, l0, lp = np.log(c_m), np.log(c_0), np.log(c_p)
    den = lm - 2 * l0 + lp
    if abs(den) < 1e-9:
        return 0.0
    return float(np.clip(0.5 * (lm - lp) / den, -0.5, 0.5))


def phase_corr_batch(pa, pb):
    """pa, pb: (n, B, B). Returns shift (n,2) [dx,dy] such that pb(x) ~ pa(x - d), peak (n,)."""
    n, B, _ = pa.shape
    w = _hann(B)
    pa = (pa - pa.mean((1, 2), keepdims=True)) * w
    pb = (pb - pb.mean((1, 2), keepdims=True)) * w
    Fa = np.fft.rfft2(pa)
    Fb = np.fft.rfft2(pb)
    R = Fb * np.conj(Fa)
    R /= np.abs(R) + 1e-3 * np.abs(R).max(axis=(1, 2), keepdims=True) + 1e-12
    r = np.fft.irfft2(R, s=(B, B))
    r = np.fft.fftshift(r, axes=(1, 2))
    flat = r.reshape(n, -1)
    k = flat.argmax(1)
    py, px = np.unravel_index(k, (B, B))
    out = np.zeros((n, 2))
    peak = flat[np.arange(n), k]
    for i in range(n):
        y, x = py[i], px[i]
        sx = _gauss_sub(r[i, y, (x - 1) % B], r[i, y, x], r[i, y, (x + 1) % B])
        sy = _gauss_sub(r[i, (y - 1) % B, x], r[i, y, x], r[i, (y + 1) % B, x])
        out[i] = (x + sx - B // 2, y + sy - B // 2)
    return out, peak


def coarse_shift(a, b, f=4):
    h, w = a.shape
    h2, w2 = h // f * f, w // f * f
    sa = a[:h2, :w2].reshape(h2 // f, f, w2 // f, f).mean((1, 3))
    sb = b[:h2, :w2].reshape(h2 // f, f, w2 // f, f).mean((1, 3))
    hh, ww = sa.shape
    win = np.outer(np.hanning(hh), np.hanning(ww))
    Fa = np.fft.fft2((sa - sa.mean()) * win)
    Fb = np.fft.fft2((sb - sb.mean()) * win)
    R = Fb * np.conj(Fa)
    R /= np.abs(R) + 1e-9
    r = np.real(np.fft.ifft2(R))
    r = np.fft.fftshift(r)
    y, x = np.unravel_index(r.argmax(), r.shape)
    return np.array([(x - ww // 2) * f, (y - hh // 2) * f], float), float(r.max())


def umeyama_sim(P, Q):
    """LS similarity Q ~ s R P + t (2D). Returns s, theta, t(2)."""
    mp, mq = P.mean(0), Q.mean(0)
    Pc, Qc = P - mp, Q - mq
    a = (Pc[:, 0] * Qc[:, 0] + Pc[:, 1] * Qc[:, 1]).sum()
    b = (Pc[:, 0] * Qc[:, 1] - Pc[:, 1] * Qc[:, 0]).sum()
    var = (Pc ** 2).sum()
    if var < 1e-9:
        return 1.0, 0.0, mq - mp
    th = np.arctan2(b, a)
    s = np.hypot(a, b) / var
    Rm = np.array([[np.cos(th), -np.sin(th)], [np.sin(th), np.cos(th)]])
    t = mq - s * (Rm @ mp)
    return float(s), float(th), t


def sim_apply(P, s, th, t):
    Rm = np.array([[np.cos(th), -np.sin(th)], [np.sin(th), np.cos(th)]])
    return s * P @ Rm.T + t


def affine_fit(P, Q):
    X = np.c_[P, np.ones(len(P))]
    A, *_ = np.linalg.lstsq(X, Q, rcond=None)
    return A.T  # 2x3


def ransac_sim(P, Q, thr, iters, rng):
    n = len(P)
    if n < 3:
        return None
    best = None
    best_n = -1
    for _ in range(iters):
        i, j = rng.choice(n, 2, replace=False)
        if np.hypot(*(P[i] - P[j])) < 20:
            continue
        s, th, t = umeyama_sim(P[[i, j]], Q[[i, j]])
        if not (0.5 < s < 2.0):
            continue
        res = np.hypot(*(sim_apply(P, s, th, t) - Q).T)
        inl = res < thr
        k = inl.sum()
        if k > best_n:
            best_n, best = k, inl
    # also try pure translation hypothesis (median) -- robust when blocks are few
    d = Q - P
    med = np.median(d, 0)
    inl_t = np.hypot(*(d - med).T) < thr
    if inl_t.sum() > best_n:
        best = inl_t
        best_n = inl_t.sum()
    if best is None or best_n < 3:
        return None
    for _ in range(3):  # refine
        s, th, t = umeyama_sim(P[best], Q[best])
        res = np.hypot(*(sim_apply(P, s, th, t) - Q).T)
        nb = res < thr
        if nb.sum() < 3 or (nb == best).all():
            break
        best = nb
    s, th, t = umeyama_sim(P[best], Q[best])
    return s, th, t, best


def block_grid(shape, allowed, block, step, min_std, a):
    h, w = shape
    ys = np.arange(0, h - block + 1, step)
    xs = np.arange(0, w - block + 1, step)
    cents, ok = [], []
    for y in ys:
        for x in xs:
            if allowed is not None and allowed[y:y + block, x:x + block].mean() < 0.999:
                continue
            p = a[y:y + block, x:x + block]
            cents.append((x + block / 2 - 0.5, y + block / 2 - 0.5))
            ok.append(p.std() >= min_std)
    return np.array(cents, float).reshape(-1, 2), np.array(ok, bool)


def extract(img, cents, offs, block):
    """Bilinear patches of size block centred at cents+offs."""
    n = len(cents)
    g = np.arange(block) - (block / 2 - 0.5)
    gy, gx = np.meshgrid(g, g, indexing="ij")
    cy = (cents[:, 1] + offs[:, 1])[:, None, None] + gy[None]
    cx = (cents[:, 0] + offs[:, 0])[:, None, None] + gx[None]
    return ndi.map_coordinates(img, [cy.ravel(), cx.ravel()], order=1, mode="nearest").reshape(n, block, block)


def estimate(a, b, allowed=None, **kw):
    """Estimate motion A->B. a, b: 2-D float32 luma. allowed: bool mask of usable pixels.
    Returns dict with model, quality and block arrays (cents, disp, peak, inlier)."""
    p = {**DEFAULTS, **kw}
    rng = np.random.default_rng(p["seed"])
    h, w = a.shape
    c = np.array([(w - 1) / 2, (h - 1) / 2])
    prior, cpk = coarse_shift(a, b, p["coarse_factor"])
    cents, tex = block_grid(a.shape, allowed, p["block"], p["step"], p["min_std"], a)
    out = {"coarse_dx": prior[0], "coarse_dy": prior[1], "coarse_peak": cpk, "n_blocks": len(cents),
           "n_textured": int(tex.sum())}
    if tex.sum() < 4:
        out.update(ok=False, reason="too few textured blocks")
        return out
    C_ = cents[tex]
    pa = extract(a, C_, np.zeros_like(C_), p["block"])
    pred = np.tile(prior, (len(C_), 1))
    model = None
    for it in range(p["n_iter"]):
        pb = extract(b, C_, pred, p["block"])
        r, pk = phase_corr_batch(pa, pb)
        disp = pred + r
        good = (pk >= p["min_peak"]) & (np.abs(r).max(1) < p["block"] / 4)
        if good.sum() < 3:
            # fall back: zero prior (coarse estimate may be wrong for repetitive textures)
            if it == 0 and np.any(prior != 0):
                pred = np.zeros_like(pred)
                continue
            out.update(ok=False, reason="too few reliable blocks")
            return out
        P = C_[good] - c
        Q = P + disp[good]
        fit = ransac_sim(P, Q, p["thr"], p["ransac_iter"], rng)
        if fit is None:
            out.update(ok=False, reason="ransac failed")
            return out
        s, th, t, inl = fit
        model = (s, th, t)
        pred = sim_apply(C_ - c, s, th, t) - (C_ - c)  # predicted displacement for ALL blocks
    s, th, t = model
    gi = np.where(good)[0][inl]
    full_inl = np.zeros(len(C_), bool)
    full_inl[gi] = True
    pred_all = sim_apply(C_ - c, s, th, t) - (C_ - c)
    resid = np.hypot(*(disp - pred_all).T)
    A = affine_fit(C_[full_inl] - c, C_[full_inl] - c + disp[full_inl])
    aff_pred = (C_[full_inl] - c) @ A[:, :2].T + A[:, 2]
    aff_res = np.hypot(*(aff_pred - (C_[full_inl] - c + disp[full_inl])).T)
    out.update(ok=True, dx=float(t[0]), dy=float(t[1]), scale=float(s), rot_deg=float(np.degrees(th)),
               n_reliable=int(good.sum()), n_inliers=int(full_inl.sum()),
               inlier_ratio=float(full_inl.sum() / max(good.sum(), 1)),
               resid_inl_rmse=float(np.sqrt(np.mean(resid[full_inl] ** 2))),
               resid_all_median=float(np.median(resid[good])),
               resid_all_p90=float(np.percentile(resid[good], 90)),
               frac_outlier_gt2px=float((resid[good] > 2).mean()),
               aff=A, aff_resid_rmse=float(np.sqrt(np.mean(aff_res ** 2))),
               cents=C_, disp=disp, peak=pk, reliable=good, inlier=full_inl, resid=resid)
    out_mask = good & ~full_inl & (resid > 2)
    if out_mask.sum():
        cc = C_[out_mask]
        out.update(outlier_cx=float(cc[:, 0].mean()), outlier_cy=float(cc[:, 1].mean()),
                   outlier_mean_resid_dx=float((disp - pred_all)[out_mask, 0].mean()),
                   outlier_mean_resid_dy=float((disp - pred_all)[out_mask, 1].mean()))
    return out


def warp_sim(img, s, th, t, inverse=True):
    """Resample img (=B) into A's frame using the A->B similarity about the centre.
    Returns warped image and validity mask."""
    h, w = img.shape
    c = np.array([(w - 1) / 2, (h - 1) / 2])
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    P = np.stack([xx.ravel() - c[0], yy.ravel() - c[1]], 1)
    Q = sim_apply(P, s, th, t) + c
    vals = ndi.map_coordinates(img, [Q[:, 1], Q[:, 0]], order=1, mode="constant", cval=np.nan)
    v = vals.reshape(h, w)
    return v, ~np.isnan(v)
