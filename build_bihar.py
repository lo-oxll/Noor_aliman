#!/usr/bin/env python3
"""يبني مجلد bihar/ (بحار الأنوار) من نسخة OpenITI. التشغيل من جذر المشروع:

    python3 tools/build_bihar.py /مسار/1111Majlisi.BiharAnwar.Shia001432Vols-ara1

المصدر: https://github.com/OpenITI/RELEASE  (data/1111Majlisi/1111Majlisi.BiharAnwar/)
الناتج: bihar/index.json  و  bihar/<ceil(id/100)>/<id>.json  = {"t": العنوان, "p": [فقرات]}
كل ملف مقطع ≤ MAX_CHARS حرفاً حتى يُحمَّل على الجوال بسرعة.
"""
import json
import math
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "bihar"
MAX_CHARS = 100_000      # أقصى حجم مقطع واحد (أحرف)
TITLE_MAX = 90

ORD = r"(?:الأول|الثاني|الثالث|الرابع|الخامس|السادس|السابع|الثامن|التاسع|العاشر|الحادي|الثاني|الثالث|الرابع|الخامس|السادس|السابع|الثامن|التاسع|عشر|العشرون|الثلاثون|و|\s)+"
VOL_RE = re.compile(r"(المجلد|الجزء)\s+(" + ORD + r")")


def strip_noise(s):
    s = re.sub(r"PageV\d+P\d+", " ", s)           # علامات الصفحات
    s = re.sub(r"\bms\d+\b", " ", s)               # علامات الفقرات الداخلية
    s = re.sub(r"@QUR@[\d.]+@\d+", " ", s)         # وسوم الآيات (يبقى نص الآية بين ﴿ ﴾)
    s = re.sub(r"\(\s*\d{1,3}\s*\)", " ", s)       # إحالات الحواشي (حُذفت الحواشي نفسها من المصدر)
    s = re.sub(r"\s+", " ", s)
    return s.replace(" ،", "،").replace(" .", ".").strip()


def clean_title(raw):
    s = strip_noise(raw)
    s = re.sub(r"[*{}\[\]\"“”]", " ", s)
    s = s.replace("(", " ").replace(")", " ")
    return re.sub(r"\s+", " ", s).strip(" -:،")


def make_title(raw, level):
    """يُرجع (العنوان المختصر، نص الترويسة الكامل ليُحفظ فقرةً أولى إن كان أطول من العنوان)."""
    base = strip_noise(raw)
    full = clean_title(raw)
    n = None
    if level == 4:
        m = re.search(r"باب\s*[}\])\s*]*\s*(\d{1,3})\b", base[:60]) or re.search(r"\b(\d{1,3})\b", base[:30])
        n = m.group(1) if m else None
    # العنوان عادة بين قوسين محاطين بنجمتين:  * (عنوان الباب) *
    m = re.search(r"\*\s*[({]\s*([^(){}*]{3,}?)\s*[)}]\s*\*", base) if level == 4 else None
    if m and not re.fullmatch(r"\s*باب\s*", m.group(1)):
        cut = clean_title(m.group(1))
    else:
        cut = full
        for pat in (r"\sالآيات\b", r"\s1\s*-\s"):
            mm = re.search(pat, cut)
            if mm and mm.start() > 8:
                cut = cut[:mm.start()]
        cut = clean_title(cut)
        if level == 4:
            if n:
                cut = re.sub(r"\b" + n + r"\b", " ", cut, count=1)
            cut = re.sub(r"^[\s.\-:،]*باب[\s.\-:،]*", "", cut).strip(" -:،.")
            cut = re.sub(r"\s+", " ", cut)
    if level == 4:
        cut = re.sub(r"^(?:[\s.\-:،]*(?:باب|أبواب)[\s.\-:،]*\d*)+", "", cut).strip(" -:،.")
        cut = ("باب " + n if n else "باب") + (": " + cut if cut else "")
    truncated = False
    if len(cut) > TITLE_MAX:
        cut = cut[:TITLE_MAX].rsplit(" ", 1)[0] + "…"
        truncated = True
    keep = strip_noise(re.sub(r"[*{}\[\]]", " ", raw)) if (truncated or len(full) > len(cut) + 15) else None
    return cut, (keep if keep and len(keep) > 2 else None)


def main(src):
    t = Path(src).read_text(encoding="utf-8-sig")
    body = t[t.index("#META#Header#End#") + len("#META#Header#End#"):]

    # كتل: كل ترويسة ### تبدأ كتلة
    blocks = []                      # [level, raw_header, [paragraphs]]
    cur = [0, "", []]
    blocks.append(cur)
    para = None
    for ln in body.split("\n"):
        ln = ln.rstrip()
        if not ln.strip():
            continue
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
                cur[1] += " " + ln[2:].strip()   # تكملة سطر الترويسة (تلتفّ على عدة أسطر)
            continue
        if ln.startswith("#"):
            if para:
                cur[2].append(para)
            para = ln.lstrip("#").strip()
            # المجلد ١٧ لا ترويسة له في المصدر: نفتحه عند فقرة بدايته
            if re.match(r"^أما بعد:?\s*فهذا هو المجلد السابع عشر", para):
                cur = [1, "[المجلد السابع عشر]", []]
                blocks.append(cur)
            continue
    if para:
        cur[2].append(para)

    vol, kitab = "المجلد الأول", ""
    entries, files = [], []
    next_id = 1

    def emit(title, group, paras):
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
            t_ = title if len(chunks) == 1 else f"{title} ({k}/{len(chunks)})"
            entries.append({"id": next_id, "t": t_, "g": group})
            files.append((next_id, {"t": t_, "p": ch}))
            next_id += 1

    for level, raw, paras in blocks:
        title, keep = ("", None) if level == 0 else make_title(raw, level)
        group_vol = vol
        if level and VOL_RE.search(clean_title(raw)[:40]) and level <= 2:
            vol = VOL_RE.search(clean_title(raw)).group(0).strip()
            kitab = ""
            group_vol = vol
            title = ""
        elif level == 2 and title:
            kitab = title
        group = vol + (" › " + kitab if kitab else "")
        if level == 0:
            title = "مقدمة المؤلف"
        elif not title or title in ("أبواب", "أبواب *"):
            title = ("مقدمة " if not title else "أبواب — ") + (vol if level <= 2 else (kitab[:50] or vol))
        if keep and paras is not None:
            paras = [keep] + paras
        emit(title, group, paras)

    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir()
    for fid, d in files:
        sub = OUT / str(math.ceil(fid / 100))
        sub.mkdir(exist_ok=True)
        (sub / f"{fid}.json").write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    (OUT / "index.json").write_text(json.dumps(entries, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    vols = []
    for e in entries:
        v = e["g"].split(" › ")[0]
        if v not in vols:
            vols.append(v)
    print("مقاطع:", len(entries), "| مجلدات:", len(vols))
    print(vols)


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
