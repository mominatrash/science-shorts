# يطابق كلمات الكابشن (المكتوبة بإيدنا) مع توقيت whisper كلمة كلمة.
# usage: python -I align.py lines.json whisper_words.json out.json [--free]
# --free: لتسجيل جديد (ما منعتمد على أوقات السطور القديمة)
import sys, json, re, difflib
sys.stdout.reconfigure(encoding="utf-8")

lines = json.load(open(sys.argv[1], encoding="utf-8"))
wh = json.load(open(sys.argv[2], encoding="utf-8"))["words"]

TASHKEEL = re.compile(r"[ؐ-ًؚ-ٰٟۖ-ۭـ]")
def norm(s):
    s = TASHKEEL.sub("", s)
    s = re.sub("[أإآٱ]", "ا", s).replace("ة", "ه").replace("ى", "ي").replace("ؤ", "و").replace("ئ", "ي")
    s = s.translate(str.maketrans("٠١٢٣٤٥٦٧٨٩", "0123456789"))
    return re.sub(r"[^\w]", "", s)

# تقسيم الكابشن لكلمات مع لون كل جزء
TAG = re.compile(r"<(o|c|r)>(.*?)</\1>")
cap_words = []  # (line_idx, [(text, cls)...])
for li, L in enumerate(lines):
    parts, pos = [], 0
    for m in TAG.finditer(L["text"]):
        if m.start() > pos: parts.append((L["text"][pos:m.start()], ""))
        parts.append((m.group(2), m.group(1))); pos = m.end()
    if pos < len(L["text"]): parts.append((L["text"][pos:], ""))
    L["words"] = []
    cur = None
    for txt, cls in parts:
        for tok in re.split(r"(\s+)", txt):
            if not tok: continue
            if tok.isspace(): cur = None; continue
            if cur is None:
                cur = {"segs": [], "line": li}; L["words"].append(cur); cap_words.append(cur)
            cur["segs"].append({"t": tok, "c": cls})

def chars(items, key):
    seq, own = [], []
    for i, it in enumerate(items):
        for ch in norm(key(it)): seq.append(ch); own.append(i)
    return seq, own

ca, co = chars(cap_words, lambda w: "".join(s["t"] for s in w["segs"]))
wa, wo = chars(wh, lambda w: w["w"])
sm = difflib.SequenceMatcher(None, ca, wa, autojunk=False)
hit = {}
for a, b, n in sm.get_matching_blocks():
    for k in range(n):
        ci, wi = co[a + k], wo[b + k]
        hit.setdefault(ci, []).append(wi)

FREE = "--free" in sys.argv  # تسجيل جديد: أوقات السطور القديمة ما بتنفع كنافذة
prev_at = -1.0
for i, w in enumerate(cap_words):
    if i in hit:
        L = lines[w["line"]]
        if FREE:
            # بنقبل المطابقة إذا نص حروف الكلمة على الأقل انطابقت، وبالترتيب الزمني
            need = max(1, len(norm("".join(s["t"] for s in w["segs"]))) // 2)
            ids = hit[i] if len(hit[i]) >= need and wh[min(hit[i])]["s"] >= prev_at - 0.05 else []
        else:
            # بنقبل بس كلمات whisper اللي جوا نافذة السطر التقريبية (بتمنع مطابقات غلط بعيدة)
            ids = [x for x in hit[i] if L["s"] - 0.8 <= wh[x]["s"] <= L["e"] + 0.8]
        if not ids: del hit[i]; continue
        prev_at = wh[min(ids)]["s"]
        w["at"] = wh[min(ids)]["s"]; w["end"] = wh[max(ids)]["e"]; w["src"] = "whisper"
        w["w0"], w["w1"] = min(ids), max(ids)
used = {wi for ids in hit.values() for wi in ids}
# كلمات ما انطابقت (أرقام مكتوبة بالحروف مثلاً "4" = "أربع"):
# أول شي منشوف إذا في كلمة whisper ما انطابقت بين الجيران، وإلا توزيع خطي
for i, w in enumerate(cap_words):
    if "at" in w: continue
    j = i - 1
    while j >= 0 and "at" not in cap_words[j]: j -= 1
    k = i + 1
    while k < len(cap_words) and "at" not in cap_words[k]: k += 1
    lo = cap_words[j]["w1"] if j >= 0 and "w1" in cap_words[j] else -1
    hi = cap_words[k]["w0"] if k < len(cap_words) and "w0" in cap_words[k] else len(wh)
    free = [x for x in range(lo + 1, hi) if x not in used]
    if free:
        x = free[0]; used.add(x)
        w["at"], w["end"], w["src"], w["w0"], w["w1"] = wh[x]["s"], wh[x]["e"], "whisper-num", x, x
        continue
    a = cap_words[j]["end"] if j >= 0 else lines[w["line"]]["s"]
    b = cap_words[k]["at"] if k < len(cap_words) else a + 0.5
    frac = (i - j) / (k - j)
    w["at"] = round(a + (b - a) * frac, 3); w["end"] = w["at"] + 0.2; w["src"] = "interp"

# أوقات السطور من الكلمات
for li, L in enumerate(lines):
    ws = L["words"]
    L["s0"], L["e0"] = L["s"], L["e"]
    L["s"] = round(max(0.0, ws[0]["at"] - 0.12), 3)
for li, L in enumerate(lines):
    last = L["words"][-1]["end"]
    nxt = lines[li + 1]["s"] if li + 1 < len(lines) else last + 1.5
    L["e"] = round(min(max(last + 0.35, last + 0.6 if FREE else L["e0"]), nxt - 0.04), 3)

out = [{"s": L["s"], "e": L["e"], **({"style": L["style"]} if "style" in L else {}),
        "words": [{"segs": w["segs"], "at": round(w["at"], 3), "src": w["src"]} for w in L["words"]]} for L in lines]
json.dump(out, open(sys.argv[3], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
n_i = sum(1 for w in cap_words if w["src"] == "interp")
print(f"{len(cap_words)} words, {len(cap_words) - n_i} matched, {n_i} interpolated")
for L in out:
    print(f"{L['s']:6.2f}-{L['e']:6.2f}  " + " ".join(f"{''.join(s['t'] for s in w['segs'])}@{w['at']:.2f}{'*' if w['src']=='interp' else ''}" for w in L["words"]))
