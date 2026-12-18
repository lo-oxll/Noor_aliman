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
    chunked = {k: load(f"{k}/index.json") for k in ("bihar", "kafi", "tahdhib", "istibsar", "faqih", "ahlam")}
except Exception as e:  # noqa: BLE001
    sys.exit(f"تعذّرت قراءة أحد الفهارس: {e}")

need += [(f"duas/index.json", "فهرس"), ("ghurar/index.json", "فهرس"), ("mafatih/index.json", "فهرس"), ("quran/index.json", "فهرس")]
need += [(f"quran/{n}.json", "سورة") for n in range(1, 115)]
need += [(f"{DFOLDER.get(x['c'], 'duas')}/{x['id']}.json", f"دعاء/زيارة: {x.get('t', '')}") for x in duas]
need += [(f"ghurar/{x['id']}.json", f"غرر الحكم: {x.get('title', '')}") for x in ghurar]
need += [(f"mafatih/{x['id']}.json", f"مفاتيح الجنان: {x.get('t', x.get('title', ''))}") for x in mafatih]
need += [("diya/index.json", "فهرس")] + [(f"diya/{(int(x['id']) + 99) // 100}/{x['id']}.json", f"ضياء الصالحين: {x.get('t', '')}") for x in diya]
for _k, _name in (("bihar", "بحار الأنوار"), ("kafi", "الكافي"), ("tahdhib", "تهذيب الأحكام"), ("istibsar", "الاستبصار"), ("faqih", "من لا يحضره الفقيه"), ("ahlam", "تفسير الأحلام")):
    need += [(f"{_k}/index.json", "فهرس")] + [(f"{_k}/{(int(x['id']) + 99) // 100}/{x['id']}.json", f"{_name}: {x.get('t', '')}") for x in chunked[_k]]
need += [("tib/index.json", "فهرس")] + [(f"tib/{x['id']}.json", f"طب المعصومين: {x.get('t', '')}") for x in tib]
need += [("tib/foods.json", "طب المعصومين: الأغذية حسب المرض")]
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
