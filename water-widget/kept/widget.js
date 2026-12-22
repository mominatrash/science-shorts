// هدف اليوم: 8 كاسات، كل كاسة 250 مل، كاسة كل ساعتين من 8 الصبح
const GOAL = 8, CUP = 250, FIRST = 8, EVERY = 2;

const P = (light, dark) => ({ light, dark });
const GROUND = P("#046A7E", "#06323D"), INK = "#FFFFFF", SOFT = "#FFFFFFE6", WATER = P("#8DEBFA", "#5FD3E6"), EMPTY = { color: "#FFFFFF", opacity: 0.24 };
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const END = { maxWidth: "infinity", frameAlign: "trailing" };

const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const hourOf = (ms, zone) => Number(formatOf("en-US", { timeZone: zone, hour: "numeric", hourCycle: "h23" }).format(new Date(ms)));

const todayKey = ctx => dayOf(ctx.now, ctx.timeZone);
const today = ctx => ctx.state.log[todayKey(ctx)] ?? 0;
const hourAt = i => FIRST + EVERY * i;
const due = ctx => Array.from({ length: GOAL }, (_, i) => hourAt(i)).filter(h => h <= hourOf(ctx.now, ctx.timeZone)).length;
const amount = ml => (ml < 1000 ? ml + " مل" : +(ml / 1000).toFixed(2) + " لتر");
const cups = n => (n === 1 ? "كاسة" : n === 2 ? "كاستين" : n + " كاسات");
const shortHour = (ctx, h) => String(ctx.units.hours === 12 ? ((h + 11) % 12) + 1 : h);
const clock = (ctx, h) => (ctx.units.hours === 12 ? shortHour(ctx, h) + (h < 12 ? " الصبح" : h < 16 ? " الظهر" : " المسا") : h + ":00");
const left = n => Math.max(0, GOAL - n) * CUP;

const rtl = s => "\u2067" + s + "\u2069";   // عشان "2 لتر" ما تنقلب
const t = (s, font, weight = "regular", o = {}) => Text(rtl(s), { font, weight, color: INK, lineLimit: 1, ...o });
const soft = (s, font = 15, o = {}) => t(s, font, "regular", { color: SOFT, ...o });

// متى الكاسة الجاية
function next(ctx, n) {
  if (n >= GOAL) return "الجاية بكرا " + clock(ctx, FIRST);
  return n < due(ctx) ? "اشرب كاسة هلأ" : "الجاية " + clock(ctx, hourAt(n));
}
function verdict(ctx, n) {
  const late = due(ctx) - n;
  return n >= GOAL ? "خلصت هدف اليوم" : late > 1 ? "متأخر " + cups(late) : late === 1 ? "إجا وقت كاستك" : "ماشي عالوقت";
}

// كاسة وحدة: مليانة إذا انشربت
const glass = (w, h, full) => Path({ d: [["M", 0, 0], ["L", 1, 0], ["L", 0.86, 0.9], ["Q", 0.84, 1, 0.72, 1], ["L", 0.28, 1], ["Q", 0.16, 1, 0.14, 0.9], ["Z"]], width: w, height: h, fill: full ? WATER : EMPTY, accentable: full });
const range = (a, b) => Array.from({ length: b - a }, (_, i) => b - 1 - i);   // من اليمين لليسار
const glasses = (ctx, n, from, to, w, h, hours = true) => HStack({ spacing: 0, maxWidth: "infinity" }, range(from, to).map(i =>
  VStack({ spacing: 4, maxWidth: "infinity", label: "كاسة الساعة " + clock(ctx, hourAt(i)) + (i < n ? "، انشربت" : "، لسا") },
    glass(w, h, i < n),
    hours ? t(shortHour(ctx, hourAt(i)), 13, i === n ? "bold" : "regular", { color: i === n ? INK : SOFT }) : null)));
const grid = (ctx, n, w, h) => VStack({ spacing: 12 }, glasses(ctx, n, 0, 4, w, h), glasses(ctx, n, 4, 8, w, h));

const hero = (n, font, label = 15) => VStack({ align: "trailing", spacing: 2 },
  soft(n >= GOAL ? "شربت اليوم" : "باقي لليوم", label),
  t(amount(n >= GOAL ? n * CUP : left(n)), font, "bold", { contentTransition: "numericText", accentable: true, minScale: 0.75 }));

const add = (height, o = {}, small = false) => Button({ action: "add", label: "شربت كاسة 250 مل" }, HStack({ spacing: small ? 4 : 6, height, background: INK, clip: "capsule", ...o },
  t(CUP + " مل", small ? 13 : 15, "semibold", { color: GROUND, fixedSize: true }), Icon("plus", { font: 17, weight: "semibold", color: GROUND })));
const undo = (n, size) => Button({ action: "undo", hidden: n === 0 }, Icon("arrow-bend-up-left", { label: "تراجع", font: 17, weight: "semibold", color: INK, width: size, height: size, border: { color: { color: INK, opacity: 0.4 }, width: 1 }, clip: "circle" }));

// آخر 7 أيام، واليوم على الشمال
const NAMES = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"], LETTERS = ["ح", "ن", "ث", "ر", "خ", "ج", "س"];
function week(ctx, h, w = 18) {
  const now = todayKey(ctx);
  return HStack({ spacing: 0, maxWidth: "infinity" }, Array.from({ length: 7 }, (_, i) => {
    const got = ctx.state.log[now - i] ?? 0, d = partsOf(now - i).weekday;
    return VStack({ spacing: 6, maxWidth: "infinity" },
      ZStack({ align: "bottom", width: w, height: h, frameAlign: "bottom" }, Capsule({ width: w, height: Math.max(w, h * Math.min(got, GOAL) / GOAL), fill: got ? WATER : EMPTY })),
      t(LETTERS[d], 13, i ? "regular" : "bold", { color: i ? SOFT : INK, label: NAMES[d] + "، " + got + " من " + GOAL }));
  }));
}
const fullDays = ctx => { const now = todayKey(ctx), k = range(0, 7).filter(i => (ctx.state.log[now - i] ?? 0) >= GOAL).length; return k === 0 ? "الهدف 2 لتر" : k === 1 ? "يوم كامل" : k === 2 ? "يومين كاملين" : k + " أيام كاملة"; };
const weekHead = ctx => HStack({ spacing: 8 }, soft(fullDays(ctx)), t("آخر 7 أيام", 17, "semibold", END));

const top = n => HStack({ spacing: 8, align: "bottom" }, VStack({ align: "leading", spacing: 2 }, soft("شربت"), t(amount(n * CUP), 20, "semibold", { contentTransition: "numericText" })), Spacer({ minLength: 8 }), hero(n, 48));
const foot = (ctx, n) => HStack({ spacing: 8, align: "bottom", margin: { leading: -4, bottom: -4 } }, add(40, { padding: { horizontal: 16 } }), undo(n, 40),
  VStack({ align: "trailing", spacing: 7, padding: { bottom: 5 }, ...END }, t(verdict(ctx, n), 15, "semibold"), soft(next(ctx, n))));

widget = {
  layout: 2,
  initialState: { log: {} },
  refreshMinutes: 360,
  // صورة جاهزة عند نص الليل وعند وقت كل كاسة
  timeline(ctx) {
    const d = new Date(ctx.now);
    return Array.from({ length: 36 }, (_, i) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours() + i + 1))
      .filter(at => at.getHours() === 0 || (at.getHours() >= FIRST && (at.getHours() - FIRST) % EVERY === 0))
      .map(at => ({ at: at.getTime() + 1000, state: {} }));
  },
  relevantNow: ctx => today(ctx) < due(ctx),
  actions: {
    add(ctx) {
      const key = todayKey(ctx);
      ctx.state.log[key] = Math.min(40, today(ctx) + 1);
      for (const k of Object.keys(ctx.state.log)) if (+k < key - 60) delete ctx.state.log[k];
    },
    undo(ctx) { if (today(ctx) > 0) ctx.state.log[todayKey(ctx)] = today(ctx) - 1; },
  },
  render(ctx) {
    const n = today(ctx), f = ctx.family, gap = () => Spacer({ minLength: 4 });
    const root = { containerBackground: { linear: [GROUND, GROUND] }, tint: INK, color: INK, design: "rounded", padding: 4, spacing: 0, ...FULL };
    if (f === "small") return VStack({ ...root, align: "trailing" },
      VStack({ align: "trailing", spacing: 0, ...END }, hero(n, 28, 13), soft(next(ctx, n), 13, { ...END, textAlign: "trailing" })), gap(),
      glasses(ctx, n, 0, GOAL, 11, 13, false), gap(),
      HStack({ spacing: 8, margin: { horizontal: -4, bottom: -4 } }, undo(n, 32), add(36, { maxWidth: "infinity" }, true)));
    if (f === "medium") return VStack({ ...root },
      HStack({ spacing: 0, align: "top" },
        VStack({ align: "leading", spacing: 6, margin: { leading: -4, top: -4 } },
          HStack({ spacing: 8 }, add(40, { padding: { horizontal: 14 } }), undo(n, 40)),
          soft(next(ctx, n), 13, { padding: { leading: 4 } })),
        Spacer({ minLength: 8 }), VStack({ align: "trailing", width: 130, frameAlign: "trailing" }, hero(n, 34))),
      gap(), glasses(ctx, n, 0, GOAL, 24, 28));
    if (f === "extraWide") return HStack({ ...root, spacing: 32 },
      VStack({ spacing: 0, ...FULL }, weekHead(ctx), gap(), week(ctx, 236, 28)),
      VStack({ spacing: 0, ...FULL }, top(n), gap(), grid(ctx, n, 40, 46), gap(), foot(ctx, n)));
    if (f === "extraLarge") return VStack({ ...root },
      top(n), gap(), grid(ctx, n, 48, 56), gap(), weekHead(ctx), Spacer({ minLength: 8, maxHeight: 14 }), week(ctx, 80), gap(), foot(ctx, n));
    return VStack({ ...root }, top(n), gap(), grid(ctx, n, 44, 50), gap(), foot(ctx, n));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => Gauge({ value: Math.min(today(ctx), GOAL), max: GOAL, valueLabel: String(today(ctx)), label: "كاسات", style: "circularCapacity" }),
    rectangular: ctx => VStack({ align: "trailing", spacing: 3, ...END },
      Text(rtl(today(ctx) >= GOAL ? "خلصت مية اليوم" : "باقي " + amount(left(today(ctx))) + " مية"), { font: 15, weight: "semibold", lineLimit: 1 }),
      Text(rtl(next(ctx, today(ctx))), { font: 15, lineLimit: 1 }),
      Progress({ value: Math.min(today(ctx), GOAL), total: GOAL })),
    inline: ctx => Text(rtl(today(ctx) >= GOAL ? "خلصت مية اليوم" : "باقي " + amount(left(today(ctx))) + " مية")),
  },
  control: ctx => ({ title: "شربت كاسة", value: rtl(today(ctx) + " من " + GOAL), icon: "drop", action: "add" }),
};
