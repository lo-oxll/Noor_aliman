#!/usr/bin/env python3
"""يبني tib/ (طب المعصومين) من health_knowledge.json الناتج عن فهرسة ٦ كتب.
كل مقطع يُوضع مرة واحدة في أخصّ موضوع له (الأقل ورودًا)، ويُضاف له مصدره. تشغيل: python3 tools/build_tib.py <health_knowledge.json>"""
import json, sys, collections, re
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
src = json.load(open(sys.argv[1], encoding="utf-8"))
AD = str.maketrans("0123456789", "٠١٢٣٤٥٦٧٨٩")
BK = {1: "القاموس الطبي", 2: "الإمام الرضا ورسالته", 3: "طب الرسول (ص)", 4: "طب الإمام الكاظم", 5: "طب الرضا (ع)", 6: "الرسالة الذهبية"}
CAT = {"مرض": "الأمراض والأعراض", "غذاء": "الأغذية", "دواء_عشب": "الأدوية والأعشاب", "علاج_وإجراء": "العلاجات والإجراءات"}
ORDER = list(CAT)
FIX = {"حمي": "الحمّى", "وجع الاضراس": "وجع الأضراس", "وجع الاذن": "وجع الأذن", "وجع الراس": "وجع الرأس", "وجع الكلي": "وجع الكلى",
       "اسهال": "الإسهال", "امساك": "الإمساك", "اورام": "الأورام", "ارق": "الأرق", "اذخر": "الإذخر", "اثمد": "الإثمد", "ايارج": "الإيارج",
       "افسنتين": "الأفسنتين", "استسقاء": "الاستسقاء", "اكتحال": "الاكتحال", "استفراغ": "الاستفراغ", "ماء الورد": "ماء الورد", "حبه السوداء": "الحبة السوداء",
       "رطب": "الرُّطَب", "قيء": "القيء", "سم": "السم", "سموم": "السموم", "كحل": "الكحل", "نوره": "النورة", "ضعف الباه": "ضعف الباه", "عقرب": "العقرب"}
def disp(t):
    if t in FIX: return FIX[t]
    t = re.sub(r"ه$", "ة", t)
    return t if t.startswith(("وجع", "ضعف", "ضيق", "ماء", "دهن")) else "ال" + t if not t.startswith("ال") else t
P = src["passages"]; ent = {e["term"]: e for e in src["entries"]}
freq = collections.Counter()
for p in P:
    for t in p["terms"]: freq[t] += 1
by = collections.defaultdict(list)
for p in P:
    if not p["terms"] or not p["text"].strip(): continue
    by[min(p["terms"], key=lambda t: (freq[t], t))].append(p)
def key(p): s = p["sources"][0]; return (s["book"], s["page"], p["id"])
def tag(srcs):
    g = collections.OrderedDict()
    for s in srcs[:6]: g.setdefault(s["book"], []).append(str(s["page"]).translate(AD))
    return " (" + "، ".join(f"{BK[b]} ص{'، '.join(pp[:3])}" for b, pp in list(g.items())[:3]) + ")"
def paras(ps):
    out, cur, cs = [], "", None
    for p in sorted(ps, key=key):
        sig = tuple((s["book"], s["page"]) for s in p["sources"])
        if cur and sig == cs and len(cur) < 500: cur += " " + p["text"]; continue
        if cur: out.append(cur + tag(srcs))
        cur, cs, srcs = p["text"], sig, p["sources"]
    if cur: out.append(cur + tag(srcs))
    return out
idx, files, nid = [], {}, 1
intro = ["هذا القسم جُمع من ستة كتب في الطب النبوي وطب أهل البيت (ع): " + "؛ ".join(f"{b['title']} — {b['author']}" for b in src["books"]) + ".",
 "رُتّبت المقاطع بحسب الموضوع (مرض أو غذاء أو دواء أو إجراء علاجي)، وكل مقطع ورد في أكثر من كتاب يظهر مرة واحدة فقط وبجانبه مصادره (اسم الكتاب ورقم الصفحة في ملف PDF الأصلي).",
 "تنبيه: خمسة من هذه الكتب نُقلت من نسخ مصوّرة بالتعرف الآلي على الحروف (OCR) وبلا مراجعة بشرية، فقد توجد أخطاء إملائية وكلمات مغلوطة وتقطيع. وهي مادة تاريخية وروائية، وليست وصفات طبية؛ استشر الطبيب قبل أي علاج.",
 f"عدد المقاطع في هذا القسم: {sum(len(v) for v in by.values())}."]
idx.append({"id": "1", "t": "عن هذا القسم ومصادره", "g": "مقدمة"}); files["1"] = {"t": "عن هذا القسم ومصادره", "p": intro}; nid = 2
CH = 120
def emit(title, ch, cat, n):
    global nid
    parts = [ch[i:i + CH] for i in range(0, len(ch), CH)]
    for k, part in enumerate(parts, 1):
        tt = title + (f" — الجزء {str(k).translate(AD)}" if len(parts) > 1 else "")
        idx.append({"id": str(nid), "t": tt, "g": CAT[cat] + " · " + str(n).translate(AD) + " مقطعاً"})
        files[str(nid)] = {"t": tt, "p": part}; nid += 1
for cat in ORDER:
    misc = []
    for t in sorted((t for t in by if ent[t]["category"] == cat), key=disp):
        ps = by[t]
        if len(ps) < 4:
            misc.append((disp(t), paras(ps))); continue
        emit(disp(t), paras(ps), cat, len(ps)); continue
    if misc:
        ch = []
        for name, pp in misc: ch.append("— " + name + " —"); ch += pp
        emit("مواضيع متفرقة: " + CAT[cat], ch, cat, sum(len(p) for _, p in misc))
for cat in []:
    for t in []:
        ps = by[t]
        ch = paras(ps); parts = [ch[i:i + CH] for i in range(0, len(ch), CH)]
        for k, part in enumerate(parts, 1):
            title = disp(t) + (f" — الجزء {str(k).translate(AD)}" if len(parts) > 1 else "")
            idx.append({"id": str(nid), "t": title, "g": CAT[cat] + " · " + str(len(ps)).translate(AD) + " مقطعاً"})
            files[str(nid)] = {"t": title, "p": part}; nid += 1
tib = ROOT / "tib"
for f in tib.rglob("*.json"): f.unlink()
for i, d in files.items():
    sub = tib / str((int(i) + 98) // 99); sub.mkdir(exist_ok=True)  # حدّ ٩٩ ملفاً لكل مجلد
    (sub / f"{i}.json").write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
(tib / "index.json").write_text(json.dumps(idx, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print("chapters", len(idx), "paragraphs", sum(len(d["p"]) for d in files.values()))
