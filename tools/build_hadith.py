#!/usr/bin/env python3
"""يبني مجلد كتاب حديثي (أو نصي) بصيغة الموقع من ملف/ملفات المصدر. التشغيل من جذر المشروع:

    python3 tools/build_hadith.py kafi      /مسار/0329Kulayni.Kafi...-ara1  [ملفات أخرى للأجزاء بالترتيب]
    python3 tools/build_hadith.py tahdhib   /مسار/0460Tusi.TahdhibAhkam...-ara1
    python3 tools/build_hadith.py istibsar  /مسار/0460Tusi.Istibsar...-ara1
    python3 tools/build_hadith.py faqih     /مسار/0381IbnBabawayh.ManLaYahduruhu...-ara1
    python3 tools/build_hadith.py ahlam     /مسار/ملف_تفسير_الأحلام.txt

المفتاح (الأول) هو اسم المجلد الناتج ويجب أن يكون أحد: kafi tahdhib istibsar faqih ahlam.
الناتج: <key>/index.json  و  <key>/<ceil(id/100)>/<id>.json = {"t": العنوان, "p": [فقرات]}
(نفس بنية «بحار الأنوار»، فيعرضها الموقع دون تغيير).

صيغتا المصدر (تُكتشفان تلقائياً):
 1) OpenITI mARkdown (من https://github.com/OpenITI/RELEASE ، مجلد data/<المؤلف>/<الكتاب>/):
    ترويسات `### |` (مستوى ١) و`### ||` (مستوى ٢)… وكل فقرة تبدأ بـ `#`.
 2) نص عادي/Markdown (للكتب التي تجمعها بنفسك، مثل تفسير الأحلام):
    `# كتاب` و`## باب` و`### فرع` ترويسات، وكل سطر آخر غير فارغ = فقرة (حديث/رؤيا).

كل مقطع ≤ MAX_CHARS حرفاً حتى يُحمَّل على الجوال بسرعة.
"""
import json
import math
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
KEYS = ("kafi", "tahdhib", "istibsar", "faqih", "ahlam")
MAX_CHARS = 60_000
TITLE_MAX = 90


def strip_noise(s):
    s = re.sub(r"PageV\d+P\d+", " ", s)           # علامات الصفحات
    s = re.sub(r"\bms\d+\b", " ", s)               # علامات الفقرات الداخلية
    s = re.sub(r"@QUR@[\d.]+@\d+", " ", s)         # وسوم الآيات
    s = re.sub(r"\(\s*\d{1,3}\s*\)", " ", s)       # إحالات الحواشي
    s = re.sub(r"\s+", " ", s)
    return s.replace(" ،", "،").replace(" .", ".").strip()


def clean_title(raw):
    s = strip_noise(raw)
    s = re.sub(r"[*{}\[\]\"“”]", " ", s)
    s = s.replace("(", " ").replace(")", " ")
    return re.sub(r"\s+", " ", s).strip(" -:،")


def short(t):
    t = clean_title(t)
    if len(t) > TITLE_MAX:
        t = t[:TITLE_MAX].rsplit(" ", 1)[0] + "…"
    return t


def parse(path):
    """يُرجع قائمة كتل [مستوى، عنوان خام، [فقرات]] بالترتيب."""
    t = Path(path).read_text(encoding="utf-8-sig")
    openiti = "#META#Header#End#" in t
    if openiti:
        t = t[t.index("#META#Header#End#") + len("#META#Header#End#"):]
    blocks = [[0, "", []]]
    cur = blocks[0]
    para = None
    for ln in t.split("\n"):
        ln = ln.rstrip()
        if not ln.strip():
            continue
        if openiti:
            m = re.match(r"^### (\|+)\s?(.*)$", ln)
            if m:
                if para:
                    cur[2].append(para); para = None
                cur = [len(m.group(1)), m.group(2), []]
                blocks.append(cur)
                continue
            if re.match(r"^PageV\d+P\d+\s*$", ln):
                continue
            if ln.startswith("~~"):
                if para is not None:
                    para += " " + ln[2:].strip()
                elif not cur[2]:
                    cur[1] += " " + ln[2:].strip()
                continue
            if ln.startswith("#"):
                if para:
                    cur[2].append(para)
                para = ln.lstrip("#").strip()
        else:
            m = re.match(r"^(#{1,4})\s+(.*)$", ln)
            if m:
                cur = [len(m.group(1)), m.group(2), []]
                blocks.append(cur)
            else:
                cur[2].append(ln.strip())
    if para:
        cur[2].append(para)
    return blocks


def main(key, title, files):
    out = ROOT / key
    entries, outfiles = [], []
    next_id = 1
    stack = {}           # مستوى -> عنوان مختصر

    def emit(name, group, paras):
        nonlocal next_id
        paras = [p for p in (strip_noise(p) for p in paras) if len(p) > 1]
        if not paras:
            return
        chunks, cur_c, size = [], [], 0
        for p in paras:
            if cur_c and size + len(p) > MAX_CHARS:
                chunks.append(cur_c); cur_c, size = [], 0
            cur_c.append(p); size += len(p)
        if cur_c:
            chunks.append(cur_c)
        for k, ch in enumerate(chunks, 1):
            t_ = name if len(chunks) == 1 else f"{name} ({k}/{len(chunks)})"
            entries.append({"id": next_id, "t": t_, "g": group})
            outfiles.append((next_id, {"t": t_, "p": ch}))
            next_id += 1

    multi = len(files) > 1
    for fi, f in enumerate(files, 1):
        stack.clear()
        part = f"الجزء {fi}" if multi else None
        for level, raw, paras in parse(f):
            if level == 0:
                name, group = "مقدمة", (part or title)
            else:
                name = short(raw) or f"قسم {next_id}"
                for l in [l for l in stack if l >= level]:
                    del stack[l]
                stack[level] = name
                path = [stack[l] for l in sorted(stack) if l < level][:2]
                # المستوى الأعلى: المجموعة هي العنوان نفسه
                group = " › ".join(([part] if part else []) + (path if path else [name]))
            emit(name, group, paras)

    if not entries:
        sys.exit("لم يُستخرج أي نص: تحقق من الملف/الصيغة.")
    if out.exists():
        shutil.rmtree(out)
    out.mkdir()
    for fid, d in outfiles:
        sub = out / str(math.ceil(fid / 100))
        sub.mkdir(exist_ok=True)
        (sub / f"{fid}.json").write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    (out / "index.json").write_text(json.dumps(entries, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    groups = []
    for e in entries:
        g = e["g"].split(" › ")[0]
        if g not in groups:
            groups.append(g)
    print(f"{key}: مقاطع {len(entries)} | مجموعات {len(groups)} | فقرات {sum(len(d['p']) for _, d in outfiles)}")
    print("الآن شغّل: python3 tools/build_search.py ثم python3 tools/check_data.py ثم python3 tools/bump_sw.py")


TITLES = {"kafi": "الكافي", "tahdhib": "تهذيب الأحكام", "istibsar": "الاستبصار", "faqih": "من لا يحضره الفقيه", "ahlam": "تفسير الأحلام"}

if __name__ == "__main__":
    if len(sys.argv) < 3 or sys.argv[1] not in KEYS:
        sys.exit(__doc__)
    main(sys.argv[1], TITLES[sys.argv[1]], sys.argv[2:])
