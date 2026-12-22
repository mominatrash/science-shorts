# Water Glasses 💧

<div dir="rtl">

وجت للآيفون بيذكّرك كم باقي عليك مية اليوم: 8 كاسات، كل كاسة 250 مل، ولكل كاسة وقتها.

</div>

<div dir="rtl">

## بدون Claude: على أي جوال

**[افتح Water Glasses](https://htmlpreview.github.io/?https://github.com/mominatrash/science-shorts/blob/claude/awesome-meitner-e91in7/water-widget/app.html)**، وبعدين من المتصفح اختار "إضافة إلى الشاشة الرئيسية".

</div>

![Water Glasses widget](preview.png)

<div dir="rtl">

## وجت حقيقي على الآيفون (بده Claude)

1. انسخ النص اللي بالمربع تحت (زر النسخ فوق المربع).
2. افتح محادثة جديدة بتطبيق Claude على الآيفون، الزقه وابعته.
3. لما يخلص، اضغط مطوّل على الشاشة الرئيسية، ثم Edit، ثم Add Widget، وأضف "Widgets" من Claude واختار Water Glasses.

**بدك:** iOS 26.4 أو أحدث، وأحدث نسخة من تطبيق Claude، واشتراك Pro أو Max أو Ultra.

</div>

```text
Make me a Home Screen widget for my iPhone called "Water Glasses". Use this widget.js exactly as it is, do not redesign it:

// The goal: 8 glasses of 250 ml. Each has its moment: spread over the day, tied to waking and meals, the last one well before sleep
const CUP = 250, PLAN = [[8, "Wake up"], [10, "Morning"], [12, "Midday"], [13, "Lunch"], [15, "Afternoon"], [17, "Evening"], [19, "Dinner"], [20, "Last one"]];
const GOAL = PLAN.length;

const P = (light, dark) => ({ light, dark });
const GROUND = P("#046A7E", "#06323D"), INK = "#FFFFFF", SOFT = "#FFFFFFE6", WATER = P("#8DEBFA", "#5FD3E6"), EMPTY = { color: "#FFFFFF", opacity: 0.24 };
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const START = { maxWidth: "infinity", frameAlign: "leading" };

const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const weekdayOf = day => new Date(day * DAY).getUTCDay();

// Speed: the day and the hour come from the phone's own clock, once for each picture, with no Intl (slow to start at each tap)
let seen = {};
const clockOf = ctx => { if (seen.now !== ctx.now) { const d = new Date(ctx.now); seen = { now: ctx.now, day: dayAt(d.getFullYear(), d.getMonth() + 1, d.getDate()), hour: d.getHours() }; } return seen; };
const todayKey = ctx => clockOf(ctx).day;
const today = ctx => ctx.state.log[todayKey(ctx)] ?? 0;
const hourAt = i => PLAN[i][0], nameAt = i => PLAN[i][1];
const dueAt = hour => PLAN.filter(([h]) => h <= hour).length;
const due = ctx => dueAt(clockOf(ctx).hour);
const amount = ml => (ml < 1000 ? ml + " ml" : +(ml / 1000).toFixed(2) + " L");
const clock = (ctx, h, gap = " ") => ((h + 11) % 12) + 1 + gap + (h < 12 ? "AM" : "PM");   // always with AM or PM
const left = n => Math.max(0, GOAL - n) * CUP;

const t = (s, font, weight = "regular", o = {}) => Text(String(s), { font, weight, color: INK, lineLimit: 1, ...o });
const soft = (s, font = 15, o = {}) => t(s, font, "regular", { color: SOFT, ...o });

// When the next glass is
function next(ctx, n) {
  if (n >= GOAL) return "Tomorrow " + clock(ctx, hourAt(0));
  return n < due(ctx) ? "Drink one now" : nameAt(n) + " · " + clock(ctx, hourAt(n));
}
function verdict(ctx, n) {
  const late = due(ctx) - n;
  return n >= GOAL ? "Done for today" : late > 1 ? late + " glasses late" : late === 1 ? "Time to drink" : "On time";
}

// One glass: full once you drank it
const CUP_SHAPE = [["M", 0, 0], ["L", 1, 0], ["L", 0.86, 0.9], ["Q", 0.84, 1, 0.72, 1], ["L", 0.28, 1], ["Q", 0.16, 1, 0.14, 0.9], ["Z"]];
const glass = (w, h, full) => Path({ d: CUP_SHAPE, width: w, height: h, fill: full ? WATER : EMPTY, accentable: full });
const range = (a, b) => Array.from({ length: b - a }, (_, i) => a + i);
const glasses = (ctx, n, from, to, w, h, hours = true) => HStack({ spacing: 0, maxWidth: "infinity" }, range(from, to).map(i =>
  VStack({ spacing: 4, maxWidth: "infinity", label: nameAt(i) + " glass, " + clock(ctx, hourAt(i)) + (i < n ? ", done" : ", not yet") },
    glass(w, h, i < n),
    hours ? t(clock(ctx, hourAt(i), "\n"), 13, i === n ? "bold" : "regular", { lineLimit: 2, textAlign: "center", color: i === n ? INK : SOFT }) : null)));
// The day's plan: each glass with its hour and its moment. The next one is bold
const planRow = (ctx, n, from, to, w, h) => HStack({ spacing: 7, maxWidth: "infinity" }, range(from, to).map(i =>
  VStack({ spacing: 4, width: 70, label: nameAt(i) + " glass, " + clock(ctx, hourAt(i)) + (i < n ? ", done" : ", not yet") },
    glass(w, h, i < n),
    t(clock(ctx, hourAt(i)), 13, i === n ? "bold" : "regular"),
    t(nameAt(i), 13, i === n ? "bold" : "regular", { color: i === n ? INK : SOFT }))));
const grid = (ctx, n, w, h) => VStack({ spacing: 8 }, planRow(ctx, n, 0, 4, w, h), planRow(ctx, n, 4, 8, w, h));

const hero = (n, font, label = 15) => VStack({ align: "leading", spacing: 2 },
  soft(n >= GOAL ? "You drank" : "Left today", label),
  t(amount(n >= GOAL ? n * CUP : left(n)), font, "bold", { contentTransition: "numericText", accentable: true, minScale: 0.75 }));

const add = (height, o = {}, small = false) => Button({ action: "add", label: "I drank a 250 ml glass" }, HStack({ spacing: small ? 4 : 6, height, background: INK, clip: "capsule", ...o },
  Icon("plus", { font: 17, weight: "semibold", color: GROUND }), t(CUP + " ml", small ? 13 : 15, "semibold", { color: GROUND, fixedSize: true, padding: { trailing: small ? 2 : 4 } })));
const undo = (n, size) => Button({ action: "undo", hidden: n === 0 }, Icon("arrow-bend-up-left", { label: "Undo", font: 17, weight: "semibold", color: INK, width: size, height: size, border: { color: { color: INK, opacity: 0.4 }, width: 1 }, clip: "circle" }));

// The last 7 days, today at the right
const NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
function week(ctx, h, w = 18) {
  const now = todayKey(ctx);
  return HStack({ spacing: 0, maxWidth: "infinity" }, [6, 5, 4, 3, 2, 1, 0].map(i => {
    const got = ctx.state.log[now - i] ?? 0, d = weekdayOf(now - i);
    return VStack({ spacing: 6, maxWidth: "infinity" },
      ZStack({ align: "bottom", width: w, height: h, frameAlign: "bottom" }, Capsule({ width: w, height: Math.max(w, h * Math.min(got, GOAL) / GOAL), fill: got ? WATER : EMPTY })),
      t(NAMES[d][0], 13, i ? "regular" : "bold", { color: i ? SOFT : INK, label: NAMES[d] + ", " + got + " of " + GOAL }));
  }));
}
const fullDays = ctx => { const now = todayKey(ctx), k = range(0, 7).filter(i => (ctx.state.log[now - i] ?? 0) >= GOAL).length; return k === 0 ? "Goal: 2 L" : k === 1 ? "1 full day" : k + " full days"; };
const weekHead = ctx => HStack({ spacing: 8 }, t("Last 7 days", 17, "semibold", START), soft(fullDays(ctx)));

const top = n => HStack({ spacing: 8, align: "bottom" }, hero(n, 48), Spacer({ minLength: 8 }), VStack({ align: "trailing", spacing: 2 }, soft("You drank"), t(amount(n * CUP), 20, "semibold", { contentTransition: "numericText" })));
const foot = (ctx, n) => VStack({ spacing: 8, margin: { horizontal: -4, bottom: -4 } },
  HStack({ spacing: 8, padding: { horizontal: 4 } }, t(verdict(ctx, n), 15, "semibold", START), soft(n < due(ctx) ? nameAt(n) + " · " + clock(ctx, hourAt(n)) : next(ctx, n))),
  HStack({ spacing: 8 }, undo(n, 44), add(44, { maxWidth: "infinity" })));

widget = {
  layout: 2,
  initialState: { log: {} },
  refreshMinutes: 300,
  // Speed: iOS draws each picture ahead again at every tap. So only the next 6 moments when the picture really changes
  timeline(ctx) {
    const d = new Date(ctx.now), n = today(ctx), list = [];
    for (let i = 1; i <= 48 && list.length < 6; i++) {
      const at = new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours() + i), h = at.getHours();
      const drunk = at.getDate() === d.getDate() ? n : 0;
      if (h === 0 || (dueAt(h) > dueAt(h - 1) && dueAt(h) > drunk)) list.push({ at: at.getTime() + 1000, state: {} });
    }
    return list;
  },
  relevantNow: ctx => today(ctx) < due(ctx),
  actions: {
    add(ctx) {
      const key = todayKey(ctx), n = today(ctx);
      ctx.state.log[key] = Math.min(40, n + 1);
      if (n === 0) for (const k of Object.keys(ctx.state.log)) if (+k < key - 60) delete ctx.state.log[k];
    },
    undo(ctx) { if (today(ctx) > 0) ctx.state.log[todayKey(ctx)] = today(ctx) - 1; },
  },
  render(ctx) {
    const n = today(ctx), f = ctx.family, gap = () => Spacer({ minLength: 4 });
    const root = { containerBackground: { linear: [GROUND, GROUND] }, tint: INK, color: INK, design: "rounded", padding: 4, spacing: 0, animation: { curve: "snappy", duration: 0.15, value: n }, ...FULL };
    if (f === "small") return VStack({ ...root, align: "leading" },
      VStack({ align: "leading", spacing: 0, ...START }, hero(n, 28, 13), soft(next(ctx, n), 13, START)), gap(),
      glasses(ctx, n, 0, GOAL, 11, 13, false), gap(),
      HStack({ spacing: 8, margin: { horizontal: -4, bottom: -4 } }, undo(n, 32), add(36, { maxWidth: "infinity" }, true)));
    if (f === "medium") return VStack({ ...root },
      HStack({ spacing: 0, align: "top" },
        VStack({ align: "leading", width: 130, frameAlign: "leading" }, hero(n, 34)), Spacer({ minLength: 8 }),
        VStack({ align: "trailing", spacing: 6, margin: { trailing: -4, top: -4 } },
          HStack({ spacing: 8 }, undo(n, 40), add(40, { width: 118 })),
          soft(next(ctx, n), 13, { padding: { trailing: 4 } }))),
      gap(), glasses(ctx, n, 0, GOAL, 27, 23));
    if (f === "extraWide") return HStack({ ...root, spacing: 32 },
      VStack({ spacing: 0, ...FULL }, top(n), gap(), grid(ctx, n, 32, 34), gap(), foot(ctx, n)),
      VStack({ spacing: 0, ...FULL }, weekHead(ctx), gap(), week(ctx, 236, 28)));
    if (f === "extraLarge") return VStack({ ...root },
      top(n), gap(), grid(ctx, n, 44, 44), gap(), weekHead(ctx), Spacer({ minLength: 8, maxHeight: 14 }), week(ctx, 80), gap(), foot(ctx, n));
    return VStack({ ...root }, top(n), gap(), grid(ctx, n, 32, 34), gap(), foot(ctx, n));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => Gauge({ value: Math.min(today(ctx), GOAL), max: GOAL, valueLabel: String(today(ctx)), label: "Glasses", style: "circularCapacity" }),
    rectangular: ctx => VStack({ align: "leading", spacing: 3, ...START },
      Text(today(ctx) >= GOAL ? "Water done today" : amount(left(today(ctx))) + " water left", { font: 15, weight: "semibold", lineLimit: 1 }),
      Text(next(ctx, today(ctx)), { font: 15, lineLimit: 1 }),
      Progress({ value: Math.min(today(ctx), GOAL), total: GOAL })),
    inline: ctx => Text(today(ctx) >= GOAL ? "Water done today" : amount(left(today(ctx))) + " water left"),
  },
  control: ctx => ({ title: "Add a glass", value: today(ctx) + " of " + GOAL, icon: "drop", action: "add" }),
};
```
