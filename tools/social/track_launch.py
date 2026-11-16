"""Follow a new reel's first hours (read-only: GET requests only, nothing is posted or changed).

  python -I tools/social/track_launch.py            # wait for the next new reel, then track it
  python -I tools/social/track_launch.py --id <media_id>

Samples every 5 min for the first hour, every 15 min until 6 h, then hourly until 48 h.
Each sample prints one line (for live monitoring) and is saved to tools/social/data/launch_<id>.json.
"""
import argparse, datetime as dt, importlib.util, json, os, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("ig", os.path.join(HERE, "instagram.py"))
ig = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ig)


def now():
    return dt.datetime.now(dt.timezone.utc)


def latest_reels(limit=10):
    r = ig.call(f"{ig.ig()}/media", {"fields": "id,caption,media_product_type,timestamp,permalink,media_url", "limit": limit})
    return [m for m in r.get("data", []) if m.get("media_product_type") == "REELS"]


def account_split():
    """وصول الحساب اليوم (من نص الليل UTC) مقسوم متابعين / غير متابعين. تقريبي: بيشمل بقايا الريلز القديمة."""
    start = int(dt.datetime.combine(now().date(), dt.time(), tzinfo=dt.timezone.utc).timestamp())
    out = {}
    for metric in ("reach", "views"):
        try:
            r = ig.call(f"{ig.IG_USER_ID}/insights", {"metric": metric, "period": "day", "metric_type": "total_value",
                                                     "breakdown": "follow_type", "since": start, "until": int(time.time())})
            for b in r["data"][0]["total_value"].get("breakdowns", [{}])[0].get("results", []):
                out[f"{metric}_{b['dimension_values'][0].lower()}"] = b["value"]
        except (ig.ApiError, KeyError, IndexError):
            pass
    return out or None


def next_gap(age_min):
    return 5 if age_min < 60 else 15 if age_min < 360 else 60


def benchmarks():
    """من آخر لقطة إحصائيات: متوسطات الريلز اللي ضربت (≥100K) واللي وقفت (<15K)."""
    snaps = sorted(f for f in os.listdir(ig.DATA) if f.startswith("instagram_") and f.endswith(".json"))
    reels = json.load(open(os.path.join(ig.DATA, snaps[-1]), encoding="utf-8"))["reels"] if snaps else []
    def avg(rows, f):
        v = [f(r) for r in rows if f(r) is not None]
        return sum(v) / len(v) if v else None
    out = {}
    for name, rows in (("winners", [r for r in reels if (r.get("views") or 0) >= 100_000]),
                       ("stalled", [r for r in reels if (r.get("views") or 0) < 15_000])):
        out[name] = {"n": len(rows),
                     "retention": avg(rows, lambda r: r.get("retention")),
                     "skip": avg(rows, lambda r: r.get("skip_rate")),
                     "share_rate": avg(rows, lambda r: r["shares"] / r["reach"] if r.get("reach") and r.get("shares") is not None else None),
                     "save_rate": avg(rows, lambda r: r["saved"] / r["reach"] if r.get("reach") and r.get("saved") is not None else None),
                     "views_per_reach": avg(rows, lambda r: r["views"] / r["reach"] if r.get("reach") and r.get("views") else None)}
    return out


def analyze(media_id):
    """تشخيص الانطلاقة: السرعة بكل فترة، النسب، الاحتفاظ، حصة غير المتابعين، والمقارنة مع اللي ضربوا واللي وقفوا."""
    L = json.load(open(os.path.join(ig.DATA, f"launch_{media_id}.json"), encoding="utf-8"))
    S = [s for s in L["samples"] if s.get("views") is not None]
    if not S:
        print("no samples yet"); return
    last = S[-1]
    pct = lambda x: "-" if x is None else f"{x * 100:.1f}%"
    print(f"{L['title']} · {L['duration_s']}s · {L['permalink']}")
    print(f"age {last['age_min']:.0f} min · followers {last['followers']}")
    print("\nvelocity (views gained per hour, between samples):")
    for a, b in zip(S, S[1:]):
        h = (b["age_min"] - a["age_min"]) / 60
        if h > 0:
            print(f"  T+{a['age_min']:.0f}→{b['age_min']:.0f}m: +{b['views'] - a['views']} views ({(b['views'] - a['views']) / h:.0f}/h), "
                  f"+{(b['reach'] or 0) - (a['reach'] or 0)} reach, hold {pct(b.get('retention'))}")
    r = last["reach"] or 0
    rate = lambda k: (last[k] or 0) / r if r else None
    one_h = min(S, key=lambda s: abs(s["age_min"] - 60))
    print("\nnow:")
    print(f"  views {last['views']} · reach {last['reach']} · views/reach {last['views'] / r if r else 0:.2f} (rewatch)")
    print(f"  skip rate {last.get('skip_rate')}% (swiped in first 3s) — winners 27–34%, stalled mostly 40–57%")
    print(f"  retention {pct(last.get('retention'))} (avg {last.get('avg_watch_s')}s) — line 33%, winners 43–51%")
    print(f"  share {pct(rate('shares'))} · save {pct(rate('saved'))} · comment {pct(rate('comments'))} · like {pct(rate('likes'))}")
    print(f"  reach at ~T+60m: {one_h['reach']} = {pct((one_h['reach'] or 0) / one_h['followers']) if one_h.get('followers') else '-'} of followers")
    a0, a1 = S[0].get("acct_today") or {}, last.get("acct_today") or {}
    dnf = a1.get("reach_non_follower", 0) - a0.get("reach_non_follower", 0)
    df = a1.get("reach_follower", 0) - a0.get("reach_follower", 0)
    if dnf + df > 0:
        print(f"  account reach since launch (approx, includes old reels): non-followers {dnf} / followers {df} → {pct(dnf / (dnf + df))} non-followers")
    stall = next((s for s in S if s.get("stall")), None)
    print(f"  status: {'STALLED at T+%.0fm' % stall['age_min'] if stall else 'still moving'}")
    b = benchmarks()
    print("\nbenchmarks (latest snapshot):")
    for k, v in b.items():
        print(f"  {k} (n={v['n']}): skip {v['skip'] or 0:.0f}% · retention {pct(v['retention'])} · share {pct(v['share_rate'])} · save {pct(v['save_rate'])} · views/reach {v['views_per_reach'] or 0:.2f}")


def main():
    sys.stdout.reconfigure(encoding="utf-8", errors="replace", line_buffering=True)
    ap = argparse.ArgumentParser()
    ap.add_argument("--id")
    ap.add_argument("--hours", type=float, default=48)
    ap.add_argument("--analyze", metavar="MEDIA_ID", help="print the launch diagnosis from saved samples (no tracking)")
    a = ap.parse_args()
    if a.analyze:
        analyze(a.analyze)
        return

    if a.id:
        m = ig.call(a.id, {"fields": "id,caption,media_product_type,timestamp,permalink,media_url"})
    else:
        # «جديد» = أي ريل نزل بآخر 20 دقيقة أو بعد ما بلّشنا (لو نزل قبل ما يشتغل السكربت بشوي)
        cutoff = now() - dt.timedelta(minutes=20)
        known = {m["id"] for m in latest_reels()
                 if dt.datetime.strptime(m["timestamp"], "%Y-%m-%dT%H:%M:%S%z") < cutoff}
        print(f"WAITING for a new reel ({len(known)} recent reels known) — checking every 60 s", flush=True)
        m = None
        first = True
        while m is None:
            if not first:
                time.sleep(60)
            first = False
            try:
                new = [x for x in latest_reels() if x["id"] not in known]
            except ig.ApiError as e:
                print(f"api error while waiting: {e}", flush=True)
                continue
            m = new[0] if new else None
    posted = dt.datetime.strptime(m["timestamp"], "%Y-%m-%dT%H:%M:%S%z")
    title = " ".join((m.get("caption") or "").split("\n")[0].split())[:50]
    cache = json.load(open(ig.DURATIONS, encoding="utf-8")) if os.path.exists(ig.DURATIONS) else {}
    dur = ig.reel_duration(m, cache)
    with open(ig.DURATIONS, "w", encoding="utf-8") as f:
        json.dump(cache, f, indent=1)
    path = os.path.join(ig.DATA, f"launch_{m['id']}.json")
    log = {"id": m["id"], "title": title, "permalink": m.get("permalink"), "posted": m["timestamp"], "duration_s": dur, "samples": []}
    if os.path.exists(path):                       # استكمال بعد إعادة تشغيل: منحتفظ بالقراءات القديمة
        log["samples"] = json.load(open(path, encoding="utf-8")).get("samples", [])
    print(f"FOUND {m['id']} posted {posted.astimezone():%H:%M} · {dur}s · {title} · {m.get('permalink')}", flush=True)
    stalled = any(s.get("stall") for s in log["samples"])

    end = posted + dt.timedelta(hours=a.hours)
    while now() < end:
        age = (now() - posted).total_seconds() / 60
        try:
            ins = ig.reel_insights(m["id"])
            followers = ig.me().get("followers_count")
        except ig.ApiError as e:
            print(f"T+{age:.0f}m api error: {e}", flush=True)
            time.sleep(300)
            continue
        avg_ms = ins.get("ig_reels_avg_watch_time")
        s = {"t": now().isoformat(timespec="seconds"), "age_min": round(age, 1), "followers": followers,
             **{k: ins.get(k) for k in ("views", "reach", "likes", "comments", "shares", "saved")},
             "avg_watch_s": round(avg_ms / 1000, 1) if avg_ms else None,
             "retention": round(avg_ms / 1000 / dur, 3) if avg_ms and dur else None,
             "skip_rate": ins.get("reels_skip_rate"), "reposts": ins.get("reposts"),
             "acct_today": account_split()}
        # «مات»: بعد ساعة ونص، الساعة الأخيرة جابت أقل من 5% من المجموع وأقل من 300 مشاهدة
        prev = [x for x in log["samples"] if age - 60 - 7 <= x["age_min"] <= age - 60 + 7 and x.get("views") is not None]
        if not stalled and age >= 90 and prev and s["views"] is not None:
            gain = s["views"] - prev[-1]["views"]
            if gain < max(300, 0.05 * s["views"]):
                stalled = True
                s["stall"] = True
                print(f"STALL at T+{age:.0f}m: only +{gain} views in the last hour (total {s['views']})", flush=True)
        log["samples"].append(s)
        with open(path, "w", encoding="utf-8") as f:
            json.dump(log, f, ensure_ascii=False, indent=1)
        reach = s["reach"] or 0
        rate = lambda k: f"{(s[k] or 0) / reach * 100:.1f}%" if reach else "-"
        hold = f"{s['retention'] * 100:.0f}%" if s["retention"] else "-"
        print(f"T+{age:.0f}m views={s['views']} reach={s['reach']} skip={s['skip_rate']}% likes={s['likes']} comments={s['comments']} "
              f"shares={s['shares']} ({rate('shares')}) saves={s['saved']} avg={s['avg_watch_s']}s hold={hold} followers={followers}",
              flush=True)
        time.sleep(next_gap(age) * 60)
    print(f"DONE tracking {m['id']} after {a.hours} h -> {os.path.relpath(path)}", flush=True)


if __name__ == "__main__":
    main()
