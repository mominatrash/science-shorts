"""Mizwala weekly report: pulls fresh Instagram stats, compares with last week's snapshot,
writes an Arabic RTL HTML page + a JSON summary.

  python -I tools/social/report.py              # fetch fresh stats, then build the report
  python -I tools/social/report.py --no-fetch   # rebuild from the latest saved snapshot

Output:  tools/social/reports/mizwala_YYYY-MM-DD.html  and  ..._summary.json
Notes:   if tools/social/reports/notes_YYYY-MM-DD.md exists, its paragraphs go in the
         "ملاحظات" section (the weekly scheduled task writes it from the summary).
"""
import argparse, datetime as dt, glob, html, json, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, "data")
OUT = os.path.join(HERE, "reports")
WEEK = 7


def compact(n):
    if n is None:
        return "—"
    n = float(n)
    for div, suf in ((1e6, "M"), (1e3, "K")):
        if abs(n) >= div:
            v = n / div
            return f"{v:.1f}".rstrip("0").rstrip(".") + suf
    return f"{int(n):,}"


def pct(x):
    return "—" if x is None else f"{x * 100:.1f}%"


def signed(n, fmt=compact):
    if n is None:
        return ""
    return ("+" if n > 0 else "−" if n < 0 else "±") + fmt(abs(n))


def load_snapshots():
    snaps = []
    for p in sorted(glob.glob(os.path.join(DATA, "instagram_*.json"))):
        try:
            s = json.load(open(p, encoding="utf-8"))
            s["_date"] = dt.date.fromisoformat(os.path.basename(p)[10:20])
            snaps.append(s)
        except (ValueError, KeyError):
            continue
    return snaps


def pick(snaps):
    """Latest snapshot, and the newest one at least 5 days older (≈ last week's)."""
    if not snaps:
        sys.exit("no Instagram snapshot yet — run without --no-fetch")
    cur = snaps[-1]
    prev = [s for s in snaps if (cur["_date"] - s["_date"]).days >= 5]
    return cur, (prev[-1] if prev else None)


def rate(a, b):
    return (a / b) if a is not None and b else None


def build(cur, prev):
    today = cur["_date"]
    since = today - dt.timedelta(days=WEEK)
    reels = cur["reels"]
    for r in reels:
        r["share_rate"] = rate(r.get("shares"), r.get("reach"))
        r["save_rate"] = rate(r.get("saved"), r.get("reach"))
    week = [r for r in reels if dt.date.fromisoformat(r["date"]) > since]
    prev_by_id = {r["id"]: r for r in (prev["reels"] if prev else [])}

    growth = []
    for r in reels:
        p = prev_by_id.get(r["id"])
        if p and r.get("views") is not None and p.get("views") is not None:
            growth.append({**r, "gain": r["views"] - p["views"]})
    growth.sort(key=lambda r: r["gain"], reverse=True)

    total = lambda rows, k: sum((r.get(k) or 0) for r in rows)
    watch = [r["avg_watch_s"] for r in week if r.get("avg_watch_s")]
    hold = [r["retention"] for r in week if r.get("retention")]
    summary = {
        "date": today.isoformat(), "since": since.isoformat(),
        "compared_with": prev["_date"].isoformat() if prev else None,
        "followers": cur.get("followers"),
        "followers_change": (cur["followers"] - prev["followers"]) if prev and prev.get("followers") is not None else None,
        "week_reels": len(week),
        "week_views": total(week, "views"), "week_shares": total(week, "shares"),
        "week_saves": total(week, "saved"),
        "week_avg_watch_s": round(sum(watch) / len(watch), 1) if watch else None,
        "week_avg_retention": round(sum(hold) / len(hold), 3) if hold else None,
        "low_retention_threshold": 0.33,
        "all_views_gained": sum(g["gain"] for g in growth) if prev else None,
        "week": week, "top_growth": growth[:5],
        "best_share_rate": sorted([r for r in reels if r["share_rate"]], key=lambda r: r["share_rate"], reverse=True)[:3],
        "best_retention": sorted([r for r in reels if r.get("retention")], key=lambda r: r["retention"], reverse=True)[:3],
    }
    return summary


# ---------------- HTML ----------------

CSS = """
:root{--bg:#f6f5f2;--surface:#fcfcfb;--line:#e4e2dc;--ink:#0b0b0b;--ink2:#52514e;--ink3:#7a7974;
--series:#2a78d6;--track:#ecebe6;--good:#1f7a3a;--bad:#b3261e;color-scheme:light}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#121211;--surface:#1a1a19;--line:#2c2c2a;
--ink:#f0efec;--ink2:#c3c2b7;--ink3:#8f8e88;--series:#3987e5;--track:#262624;--good:#6cc58a;--bad:#f2867f;color-scheme:dark}}
:root[data-theme="dark"]{--bg:#121211;--surface:#1a1a19;--line:#2c2c2a;--ink:#f0efec;--ink2:#c3c2b7;--ink3:#8f8e88;
--series:#3987e5;--track:#262624;--good:#6cc58a;--bad:#f2867f;color-scheme:dark}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font-family:Cairo,system-ui,sans-serif;line-height:1.6}
main{max-width:980px;margin:0 auto;padding:32px 16px 64px}
header h1{font-size:28px;margin:0}header p{margin:4px 0 0;color:var(--ink2)}
h2{font-size:19px;margin:40px 0 12px}
.tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:24px}
@media (max-width:640px){.tiles{grid-template-columns:repeat(2,1fr)}}
.tile{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:14px 16px}
.tile .l{color:var(--ink2);font-size:13px}.tile .v{font-size:26px;font-weight:700;font-variant-numeric:tabular-nums}
.tile .d{font-size:13px;color:var(--ink3)}.up{color:var(--good)}.down{color:var(--bad)}
.card{background:var(--surface);border:1px solid var(--line);border-radius:12px;overflow-x:auto}
table{width:100%;border-collapse:collapse;font-size:14px;font-variant-numeric:tabular-nums}
th,td{padding:10px 8px;text-align:start;border-bottom:1px solid var(--line);white-space:nowrap}
th{color:var(--ink2);font-weight:600;font-size:13px}tr:last-child td{border-bottom:0}
td.t{white-space:normal;min-width:180px}td.t a{color:var(--ink);text-decoration:none}td.t a:hover{text-decoration:underline}
.n{text-align:end}.bar{display:flex;align-items:center;gap:8px;min-width:120px}
.bar i{display:block;height:12px;border-radius:4px 0 0 4px;background:var(--series);min-width:2px}
.bar span{min-width:52px}.muted{color:var(--ink3)}
.notes{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:8px 20px}
.notes p{margin:12px 0}.flag{color:var(--bad);font-size:12px;font-weight:600}footer{margin-top:40px;color:var(--ink3);font-size:12px}
"""


def tile(label, value, delta=None, good_up=True):
    d = ""
    if delta is not None:
        cls = "up" if (delta > 0) == good_up and delta != 0 else "down" if delta != 0 else ""
        d = f'<div class="d"><span class="{cls}">{html.escape(signed(delta))}</span> عن الأسبوع الماضي</div>'
    return f'<div class="tile"><div class="l">{label}</div><div class="v">{value}</div>{d}</div>'


def title_cell(r):
    t = html.escape(r.get("title") or "(بدون كابشن)")
    link = r.get("permalink")
    return f'<td class="t"><a href="{html.escape(link)}" target="_blank" rel="noopener">{t}</a></td>' if link else f'<td class="t">{t}</td>'


def views_bar(v, vmax):
    w = 0 if not v or not vmax else max(2, round(100 * v / vmax))
    return (f'<td><div class="bar" title="{v:,} مشاهدة"><span>{compact(v)}</span>'
            f'<i style="width:{w}%"></i></div></td>') if v is not None else '<td class="muted">—</td>'


def hold_cell(r):
    """Retention % with a small text flag under the ~33% line where reels have stalled so far."""
    h = r.get("retention")
    if h is None:
        return "—"
    flag = ' <span class="flag">⚠ ضعيف</span>' if h < 0.33 else ""
    return f"{h * 100:.0f}%{flag}"


def reels_table(rows, extra=None):
    if not rows:
        return '<p class="muted">ما في حلقات بهالفترة.</p>'
    vmax = max((r.get("views") or 0) for r in rows)
    head = "<tr><th>التاريخ</th><th>الحلقة</th><th>المشاهدات</th><th class='n'>الوصول</th>" \
           "<th class='n'>معدل المشاهدة</th><th class='n'>الاحتفاظ</th><th class='n'>نسبة الإرسال</th><th class='n'>نسبة الحفظ</th>" \
           + (f"<th class='n'>{extra[0]}</th>" if extra else "") + "</tr>"
    body = ""
    for r in rows:
        body += (f"<tr><td>{r['date']}</td>{title_cell(r)}{views_bar(r.get('views'), vmax)}"
                 f"<td class='n'>{compact(r.get('reach'))}</td>"
                 f"<td class='n'>{r['avg_watch_s'] if r.get('avg_watch_s') else '—'} ث</td>"
                 f"<td class='n'>{hold_cell(r)}</td>"
                 f"<td class='n'>{pct(r.get('share_rate'))}</td><td class='n'>{pct(r.get('save_rate'))}</td>"
                 + (f"<td class='n'>{extra[1](r)}</td>" if extra else "") + "</tr>")
    return f'<div class="card"><table><thead>{head}</thead><tbody>{body}</tbody></table></div>'


def render(s, notes):
    ar_date = lambda d: dt.date.fromisoformat(d).strftime("%Y/%m/%d")
    cmp = f"مقارنة مع {ar_date(s['compared_with'])}" if s["compared_with"] else "أول تقرير — المقارنة بتبلش الأسبوع الجاي"
    tiles = "".join([
        tile("المتابعين", compact(s["followers"]), s["followers_change"]),
        tile("حلقات هالأسبوع", s["week_reels"]),
        tile("مشاهدات حلقات الأسبوع", compact(s["week_views"])),
        tile("إرسال (Shares)", compact(s["week_shares"])),
        tile("متوسط الاحتفاظ", (f"{s['week_avg_retention'] * 100:.0f}%" if s["week_avg_retention"] else "—")
             + (f'<span class="muted" style="font-size:14px;font-weight:400"> · {s["week_avg_watch_s"]} ث</span>'
                if s["week_avg_watch_s"] else "")),
        tile("مشاهدات جديدة لكل الحلقات", compact(s["all_views_gained"]) if s["all_views_gained"] is not None else "—"),
    ])
    week = sorted(s["week"], key=lambda r: r["date"], reverse=True)
    growth = (reels_table(s["top_growth"], ("زادت", lambda r: signed(r["gain"])))
              if s["compared_with"] else '<p class="muted">بتظهر من الأسبوع الجاي، بعد ما يصير عندنا لقطتين نقارن بيناتهم.</p>')
    notes_html = "".join(f"<p>{html.escape(p.strip())}</p>" for p in notes.split("\n\n") if p.strip()) if notes else ""
    notes_block = f'<h2>ملاحظات</h2><div class="notes">{notes_html}</div>' if notes_html else ""
    return f"""<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>تقرير مزولة الأسبوعي</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700&display=swap" rel="stylesheet">
<style>{CSS}</style></head><body><main>
<header><h1>تقرير مزولة الأسبوعي</h1>
<p>إنستغرام · من {(dt.date.fromisoformat(s['since']) + dt.timedelta(days=1)).strftime('%Y/%m/%d')} لـ {ar_date(s['date'])} · {cmp}</p></header>
<div class="tiles">{tiles}</div>
{notes_block}
<h2>حلقات هالأسبوع</h2>{reels_table(week)}
<h2>أكثر حلقات زادت مشاهداتها هالأسبوع</h2>{growth}
<h2>أعلى نسبة إرسال</h2>{reels_table(s['best_share_rate'])}
<h2>أعلى احتفاظ</h2>{reels_table(s['best_retention'])}
<footer>الاحتفاظ = متوسط مدة المشاهدة ÷ طول الفيديو. لحد هلأ، كل ريل احتفاظه تحت 33% وقف بين 4 و12 ألف مشاهدة (⚠ ضعيف).
نسبة الإرسال = الإرسال ÷ الوصول. نسبة الحفظ = الحفظ ÷ الوصول. الأرقام من Instagram API بتاريخ {ar_date(s['date'])}.</footer>
</main></body></html>"""


def main():
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    ap = argparse.ArgumentParser()
    ap.add_argument("--no-fetch", action="store_true")
    a = ap.parse_args()
    if not a.no_fetch:
        r = subprocess.run([sys.executable, "-I", os.path.join(HERE, "instagram.py"), "stats", "--days", "60"],
                           capture_output=True, text=True, encoding="utf-8")
        if r.returncode:
            sys.exit(f"stats fetch failed:\n{r.stderr or r.stdout}")
    cur, prev = pick(load_snapshots())
    s = build(cur, prev)
    os.makedirs(OUT, exist_ok=True)
    stem = os.path.join(OUT, f"mizwala_{s['date']}")
    notes_path = os.path.join(OUT, f"notes_{s['date']}.md")
    notes = open(notes_path, encoding="utf-8").read() if os.path.exists(notes_path) else ""
    with open(stem + ".html", "w", encoding="utf-8") as f:
        f.write(render(s, notes))
    with open(stem + "_summary.json", "w", encoding="utf-8") as f:
        json.dump(s, f, ensure_ascii=False, indent=2)
    print(f"followers {s['followers']} ({signed(s['followers_change']) or 'first report'}) · "
          f"{s['week_reels']} reels this week · {compact(s['week_views'])} views")
    print(f"report  -> {os.path.relpath(stem + '.html')}")
    print(f"summary -> {os.path.relpath(stem + '_summary.json')}")


if __name__ == "__main__":
    main()
