# Water Glasses 💧

<div dir="rtl">

وجت على شاشة الآيفون بيبين كم باقي عليك مية اليوم: 8 كاسات، كل كاسة 250 مل ولها وقتها. بدون Claude وبدون اشتراك.

</div>

![Water Glasses widget](preview.png)

<div dir="rtl">

## التركيب (مرة وحدة)

1. نزّل **[Scriptable](https://apps.apple.com/app/scriptable/id1405459188)** من App Store. مجاني، وبده iOS 17 أو أحدث.
2. انسخ الكود اللي تحت من زر النسخ على زاوية المربع.
3. افتح Scriptable، اضغط **+**، الزق الكود، وسمّيه **Water Glasses**.
4. على الشاشة الرئيسية: ضغطة طويلة، ثم **Edit**، ثم **Add Widget**، ثم **Scriptable**، واختار الحجم.
5. ضغطة طويلة على الوجت، ثم **Edit Widget**:
   - **Script**: اختار Water Glasses
   - **When Interacting**: اختار **Run Script** (ضروري عشان الأزرار تشتغل)

بعدها اضغط **+ 250 ml** كل ما تشرب كاسة. السهم بيرجّع آخر ضغطة، والعدّاد بيبدأ من جديد كل يوم.

</div>

```js
// Water Glasses: a Home Screen widget for the free Scriptable app (1.8 or later).
// 8 glasses of 250 ml, each with its moment of the day. All data stays on this iPhone.
const CUP = 250;
const PLAN = [[8, "Wake up"], [10, "Morning"], [12, "Midday"], [13, "Lunch"], [15, "Afternoon"], [17, "Evening"], [19, "Dinner"], [20, "Last one"]];
const GOAL = PLAN.length, KEY = "water-glasses";

const WHITE = new Color("#FFFFFF"), SOFT = new Color("#FFFFFF", 0.9), TEAL = new Color("#046A7E");
const GROUND = Color.dynamic(TEAL, new Color("#06323D"));

// Today's count. A new day starts again at 0
const now = new Date(), hour = now.getHours();
const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].join("-");
let saved = {};
try { if (Keychain.contains(KEY)) saved = JSON.parse(Keychain.get(KEY)); } catch (e) {}
let n = saved.day === today ? saved.count : 0;

// A tap on a button runs this script again with the button's id
const tapped = args.widgetAction ? args.widgetAction.id : null;
if (tapped === "add") n = Math.min(40, n + 1);
if (tapped === "undo") n = Math.max(0, n - 1);
if (tapped) Keychain.set(KEY, JSON.stringify({ day: today, count: n }));

const amount = ml => ml < 1000 ? ml + " ml" : +(ml / 1000).toFixed(2) + " L";
const half = h => h < 12 ? "AM" : "PM", twelve = h => (h + 11) % 12 + 1, clock = h => twelve(h) + " " + half(h);
const due = PLAN.filter(p => p[0] <= hour).length, late = due - n, done = n >= GOAL;
const moment = i => PLAN[i][1] + " · " + clock(PLAN[i][0]);
const next = done ? "Tomorrow " + clock(PLAN[0][0]) : late > 0 ? "Drink one now" : moment(n);
const verdict = done ? "Done for today" : late > 1 ? late + " glasses late" : late === 1 ? "Time to drink" : "On time";

function text(to, s, size, weight = "regular", color = WHITE) {
  const t = to.addText(String(s));
  t.font = Font[weight + "RoundedSystemFont"](size);
  t.textColor = color;
  t.lineLimit = 1;
  t.minimumScaleFactor = 0.7;
  return t;
}
function row(to, spacing = 0) { const s = to.addStack(); s.layoutHorizontally(); s.centerAlignContent(); s.spacing = spacing; return s; }
function column(to, spacing = 0) { const s = to.addStack(); s.layoutVertically(); s.spacing = spacing; return s; }
// One line in the middle of its column
function middle(to, fill) { const r = row(to); r.addSpacer(0); fill(r); r.addSpacer(0); }

function cupImage(w, h, color) {
  const c = new DrawContext(), p = new Path(), at = (x, y) => new Point(x * w, y * h);
  c.size = new Size(w, h); c.opaque = false; c.respectScreenScale = true;
  p.move(at(0, 0)); p.addLine(at(1, 0)); p.addLine(at(0.86, 0.9)); p.addQuadCurve(at(0.72, 1), at(0.84, 1));
  p.addLine(at(0.28, 1)); p.addQuadCurve(at(0.14, 0.9), at(0.16, 1)); p.closeSubpath();
  c.addPath(p); c.setFillColor(color); c.fillPath();
  return c.getImage();
}
// Glasses from..to in one row. Under each: its lines of text, the next one in bold
function glasses(to, from, end, w, h, width, lines) {
  const r = row(to), full = cupImage(w, h, new Color("#8DEBFA")), empty = cupImage(w, h, new Color("#FFFFFF", 0.24));
  for (let i = from; i < end; i++) {
    if (i > from) r.addSpacer();
    const c = column(r);
    c.size = new Size(width, 0);
    middle(c, m => { m.addImage(i < n ? full : empty).imageSize = new Size(w, h); });
    if (lines) c.addSpacer(3);
    for (const s of lines ? lines(PLAN[i]) : []) middle(c, m => text(m, s, 12, i === n ? "bold" : "regular", i === n ? WHITE : SOFT));
  }
}

// width 0: as wide as the widget lets it be
function buttons(to, size, width = 0) {
  const r = row(to, 8);
  if (n > 0) {
    const u = row(r);
    u.size = new Size(size, size); u.cornerRadius = size / 2; u.borderWidth = 1; u.borderColor = new Color("#FFFFFF", 0.45);
    u.addSpacer();
    const i = u.addImage(SFSymbol.named("arrow.uturn.backward").image);
    i.imageSize = new Size(size * 0.42, size * 0.42); i.tintColor = WHITE;
    u.addSpacer();
    u.setAction("Undo", { id: "undo" });
  }
  const a = row(r);
  a.size = new Size(width && width - (n > 0 ? size + 8 : 0), size); a.cornerRadius = size / 2; a.backgroundColor = WHITE;
  a.addSpacer();
  text(a, "+ " + CUP + " ml", size > 40 ? 17 : 14, "semibold", TEAL);
  a.addSpacer();
  a.setAction("I drank a 250 ml glass", { id: "add" });
}
function hero(to, size, label) {
  text(to, done ? "You drank" : "Left today", label, "regular", SOFT);
  text(to, amount((done ? n : GOAL - n) * CUP), size, "bold");
}

function build(family) {
  const w = new ListWidget();
  w.backgroundColor = GROUND;
  // Draw again at the next moment of the plan, or at midnight
  const coming = PLAN.map(p => p[0]).find(h => h > hour) || 24;
  w.refreshAfterDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), coming, 0, 5);

  if (family === "accessoryInline") { w.addText(done ? "Water done" : amount((GOAL - n) * CUP) + " left"); return w; }
  if (family === "accessoryCircular" || family === "accessoryRectangular") {
    text(w, n + "/" + GOAL, 20, "bold").centerAlignText();
    text(w, family === "accessoryCircular" ? "water" : next, 12).centerAlignText();
    return w;
  }
  if (typeof w.addButton !== "function") { text(w, "Update Scriptable", 15, "semibold"); return w; }

  if (family === "small") {
    w.setPadding(14, 14, 12, 14);
    hero(w, 28, 13);
    text(w, next, 13, "regular", SOFT);
    w.addSpacer();
    glasses(w, 0, GOAL, 11, 13, 12);
    w.addSpacer();
    buttons(w, 34);
  } else if (family === "medium") {
    w.setPadding(12, 16, 12, 16);
    const r = row(w);
    r.topAlignContent();
    hero(column(r), 32, 14);
    r.addSpacer();
    const c = column(r, 4);
    buttons(c, 38, 158);
    const line = row(c);
    line.size = new Size(158, 0);
    line.addSpacer();
    text(line, next, 13, "regular", SOFT);
    w.addSpacer();
    glasses(w, 0, GOAL, 26, 22, 34, p => [twelve(p[0]), half(p[0])]);
  } else {
    w.setPadding(16, 16, 14, 16);
    const r = row(w), lines = p => [clock(p[0]), p[1]];
    r.bottomAlignContent();
    hero(column(r), 44, 15);
    r.addSpacer();
    const c = column(r);
    for (const [s, size, weight, color] of [["You drank", 14, "regular", SOFT], [amount(n * CUP), 20, "semibold", WHITE]]) {
      const line = row(c);
      line.size = new Size(90, 0);
      line.addSpacer();
      text(line, s, size, weight, color);
    }
    w.addSpacer();
    glasses(w, 0, 4, 32, 32, 68, lines);
    w.addSpacer(8);
    glasses(w, 4, 8, 32, 32, 68, lines);
    w.addSpacer();
    const f = row(w);
    text(f, verdict, 15, "semibold");
    f.addSpacer();
    text(f, done || late <= 0 ? next : moment(n), 14, "regular", SOFT);
    w.addSpacer(8);
    buttons(w, 44);
  }
  return w;
}

const widget = build(config.runsInWidget ? config.widgetFamily : "medium");
if (config.runsInWidget) Script.setWidget(widget); else await widget.presentMedium();
Script.complete();
```
