# بيبني "خريطة زمن" من التسجيل القديم (اللي المشاهد متزبطة عليه) للتسجيل الجديد.
# usage: python -I warp.py ref_words.json new_words.json out_warp.json
# كل كلمة كابشن موجودة بالاثنين (نفس السطر ونفس النص) بتصير نقطة ربط [new, ref].
import sys, json
sys.stdout.reconfigure(encoding="utf-8")
ref = json.load(open(sys.argv[1], encoding="utf-8"))
new = json.load(open(sys.argv[2], encoding="utf-8"))
txt = lambda w: "".join(s["t"] for s in w["segs"])
pairs = [[0.0, 0.0]]
for lr, ln in zip(ref, new):
    # نفس الكلمة ممكن تتكرر بالسطر ("مرة ورا مرة")، فمنطابق حسب ترتيب ظهورها
    seen, wr = {}, {}
    for w in lr["words"]:
        k = (txt(w), seen.get(txt(w), 0)); seen[txt(w)] = k[1] + 1; wr[k] = w
    seen = {}
    for w in ln["words"]:
        k = (txt(w), seen.get(txt(w), 0)); seen[txt(w)] = k[1] + 1
        if k in wr and w.get("src") != "interp" and wr[k].get("src") != "interp":
            pairs.append([round(w["at"], 3), round(wr[k]["at"], 3)])
pairs.sort()
mono = [pairs[0]]
for p in pairs[1:]:
    if p[0] > mono[-1][0] + 0.02 and p[1] > mono[-1][1] + 0.02:
        mono.append(p)
end_new = max(w["at"] for L in new for w in L["words"])
json.dump({"pairs": mono, "endNew": round(end_new, 3)}, open(sys.argv[3], "w"), indent=0)
print(len(mono), "anchors; last word (new) at", end_new)
