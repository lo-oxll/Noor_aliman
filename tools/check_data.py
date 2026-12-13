#!/usr/bin/env python3
"""يتحقق أن كل ملف تطلبه الواجهة موجود وصالح، ويُبلغ بما ينقص.

شغّله قبل كل رفع:   python3 tools/check_data.py
يخرج برمز 1 إن وُجد ملف ناقص أو JSON غير صالح (مفيد قبل النشر).

سبب وجوده: الرفع من واجهة GitHub يقتصر على نحو ١٠٠ ملف في المرة، فقد يُرفع جزء من المجلد وتبقى
مدخلات في الفهرس بلا ملفات (تظهر للزائر «تعذّر تحميل المحتوى»).
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DFOLDER = {"d": "duas", "s": "sahifa", "z": "ziyarat"}  # مطابق لـ DFOLDER في library.js


def load(rel):
    return json.loads((ROOT / rel).read_text(encoding="utf-8"))


need = []  # (الملف، سبب الطلب)
try:
    duas = load("duas/index.json")
    ghurar = load("ghurar/index.json")
    mafatih = load("mafatih/index.json")
    diya = load("diya/index.json")
    tib = load("tib/index.json")
except Exception as e:  # noqa: BLE001
    sys.exit(f"تعذّرت قراءة أحد الفهارس: {e}")

need += [(f"duas/index.json", "فهرس"), ("ghurar/index.json", "فهرس"), ("mafatih/index.json", "فهرس"), ("quran/index.json", "فهرس")]
need += [(f"quran/{n}.json", "سورة") for n in range(1, 115)]
need += [(f"{DFOLDER.get(x['c'], 'duas')}/{x['id']}.json", f"دعاء/زيارة: {x.get('t', '')}") for x in duas]
need += [(f"ghurar/{x['id']}.json", f"غرر الحكم: {x.get('title', '')}") for x in ghurar]
need += [(f"mafatih/{x['id']}.json", f"مفاتيح الجنان: {x.get('t', x.get('title', ''))}") for x in mafatih]
need += [("diya/index.json", "فهرس")] + [(f"diya/{(int(x['id']) + 99) // 100}/{x['id']}.json", f"ضياء الصالحين: {x.get('t', '')}") for x in diya]
need += [("tib/index.json", "فهرس")] + [(f"tib/{(int(x['id']) + 98) // 99}/{x['id']}.json", f"طب المعصومين: {x.get('t', '')}") for x in tib]
need += [(f"nahj/{k}.json", "نهج البلاغة") for k in ("khutab", "kutub", "hikam")]
need += [("search.json", "فهرس البحث")]

missing, invalid = [], []
for rel, why in need:
    p = ROOT / rel
    if not p.exists():
        missing.append((rel, why))
        continue
    try:
        json.loads(p.read_text(encoding="utf-8"))
    except Exception as e:  # noqa: BLE001
        invalid.append((rel, str(e)[:80]))

# ملفات موجودة لكن لا يطلبها أحد (قد تكون زائدة أو في مجلد خاطئ)
wanted = {rel for rel, _ in need}
extra = []
for folder in ("duas", "sahifa", "ziyarat", "ghurar", "mafatih", "quran", "nahj"):
    for p in sorted((ROOT / folder).glob("*.json")):
        rel = f"{folder}/{p.name}"
        if rel not in wanted:
            extra.append(rel)

# ---- التفسير: صحة الفهرس والملفات وحدّ الملفات في المجلد ----
try:
    tf_books = load("tafsir/index.json")
except Exception as e:  # noqa: BLE001
    tf_books = []
    invalid.append(("tafsir/index.json", str(e)[:80]))
qidx = {x["n"]: x["c"] for x in load("quran/index.json")}
tf_known = {f"{b['id']}-{g}" for b in tf_books for g in (1, 2)}
tf_dir = ROOT / "tafsir"
if tf_dir.is_dir():
    for d in sorted(p for p in tf_dir.iterdir() if p.is_dir()):
        files = sorted(d.glob("*.json"))
        if len(files) >= 100:
            invalid.append((f"tafsir/{d.name}/", f"{len(files)} ملفاً (الحد الأقصى 99)"))
        if d.name not in tf_known:
            extra.append(f"tafsir/{d.name}/   (كتاب غير مذكور في tafsir/index.json)")
        g = int(d.name.rsplit("-", 1)[1]) if d.name.rsplit("-", 1)[-1].isdigit() else 0
        for f in files:
            n = int(f.stem) if f.stem.isdigit() else 0
            rel = f"tafsir/{d.name}/{f.name}"
            if not n or n not in qidx or (n <= 57) != (g == 1):
                invalid.append((rel, "رقم سورة أو مجلد غير صحيح"))
                continue
            try:
                rows = json.loads(f.read_text(encoding="utf-8"))
                last = 0
                for r in rows:
                    assert len(r) == 3 and isinstance(r[2], str) and r[2].strip(), "صف غير صالح"
                    assert 1 <= r[0] <= r[1] <= qidx[n], f"نطاق آيات خارج السورة {r[0]}-{r[1]}"
                    assert r[0] > last, "صفوف متداخلة أو غير مرتبة"
                    last = r[1]
            except Exception as e:  # noqa: BLE001
                invalid.append((rel, str(e)[:80]))

print(f"مطلوب: {len(need)} ملفاً")
print(f"ناقص: {len(missing)}")
for rel, why in missing:
    print(f"  - {rel}   ({why})")
print(f"غير صالح: {len(invalid)}")
for rel, e in invalid:
    print(f"  - {rel}: {e}")
print(f"موجود لكن غير مستخدم: {len(extra)}")
for rel in extra:
    print(f"  - {rel}")
sys.exit(1 if (missing or invalid) else 0)
