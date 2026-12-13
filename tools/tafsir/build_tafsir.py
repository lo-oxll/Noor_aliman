#!/usr/bin/env python3
"""يحوّل نصوص OCR (من ocr_books.py) إلى ملفات التفسير بصيغة المشروع.

الاستعمال (من جذر المشروع):
  pip install rapidfuzz
  python3 tools/tafsir/build_tafsir.py --ocr "D:/ocr" [--books mizan,majma,noor,amthal] [--out .]

الناتج:
  tafsir/<id>-<g>/<رقم السورة>.json   حيث g = 1 للسور 1-57 و2 للسور 58-114 (≤57 ملفاً في كل مجلد)
  صيغة الملف: [[منآية, إلىآية, "النص"], ...]  (الفقرات مفصولة بسطر جديد)
  tools/tafsir/report.md              تقرير تغطية الآيات والآيات المشكوك فيها لمراجعتها

طريقة العمل: يُقرأ نص كل صفحة، تُحذف الترويسات والحواشي، ويُحدَّد اسم السورة من ترويسة الصفحة،
ثم تُكتشف بدايات كل مقطع تفسيري بمطابقة نص الآية المنقولة في الكتاب (مطابقة تقريبية تتحمل أخطاء
OCR) مع نص الآيات في quran/<n>.json بشرط التقدم المتزايد داخل السورة، فيصير كل مقطع صفاً بنطاق آيات.
ما لم يُطابَق يبقى ضمن المقطع السابق ويُذكر في التقرير؛ والآيات التي لا مقطع لها تظهر في الواجهة
«لا يوجد … كلام على هذه الآية بمفردها».
"""
import argparse
import json
import re
import sys
from pathlib import Path

from rapidfuzz import fuzz

ROOT = Path(__file__).resolve().parents[2]
BOOK_ID = {"mizan": "mizan", "majma": "majma", "noor": "noor", "amthal": "amthal-mukhtasar"}
BOOK_TITLE = {"mizan": "الميزان", "majma": "مجمع البيان", "noor": "النور", "amthal": "الأمثل (مختصر)"}

BIDI = re.compile("[\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]")
DIAC = re.compile("[\u064b-\u065f\u0670\u06d6-\u06ed\u0640]")
DIG = str.maketrans("٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹", "01234567890123456789")
MAPCH = str.maketrans({"أ": "ا", "إ": "ا", "آ": "ا", "ٱ": "ا", "ى": "ي", "ة": "ه", "ؤ": "و", "ئ": "ي",
                       "ک": "ك", "ی": "ي", "ء": ""})


def norm(s):
    s = BIDI.sub("", s)
    s = DIAC.sub("", s).translate(MAPCH)
    s = re.sub(r"[^\u0621-\u064a ]", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def diac_ratio(s):
    s = BIDI.sub("", s)
    letters = len(re.findall("[\u0621-\u064a]", s))
    return len(DIAC.findall(s)) / letters if letters else 0.0


# ---------------------------------------------------------------- القرآن
QURAN, NAMES = {}, {}


def load_quran():
    idx = json.loads((ROOT / "quran/index.json").read_text(encoding="utf-8"))
    alias = {1: ["الحمد", "فاتحة الكتاب", "الفاتحة"], 9: ["براءة", "التوبة"], 17: ["بني إسرائيل", "الإسراء"],
             40: ["غافر", "المؤمن"], 41: ["فصلت", "حم السجدة"], 47: ["محمد", "القتال"], 76: ["الإنسان", "الدهر"],
             112: ["الإخلاص", "التوحيد"], 111: ["المسد", "تبت"], 110: ["النصر"], 96: ["العلق", "اقرأ"]}
    for it in idx:
        n = it["n"]
        v = json.loads((ROOT / f"quran/{n}.json").read_text(encoding="utf-8"))["a"]
        QURAN[n] = {"raw": v, "norm": [norm(x) for x in v]}
        NAMES[n] = sorted({norm(it["t"])} | {norm(a) for a in alias.get(n, [])})
    # تجميعات الآيات المتجاورة (مخزنة مؤقتاً)


_cat = {}


def cat(sura, v, k):
    key = (sura, v, k)
    if key not in _cat:
        _cat[key] = " ".join(QURAN[sura]["norm"][v - 1:v - 1 + k])[:700]
    return _cat[key]


# ---------------------------------------------------------------- الصفحات
BOOKWORDS = re.compile(r"تفسير النور|مختصر الامثل|مختصر الأمثل|مجمع البيان|الميزان في|تفسير كتاب الله")
FOOT = re.compile(r"^[^\w\u0621-\u064a]*[\d٠-٩]+[^\w\u0621-\u064a]*(?:سورة|راجع|المصدر|ص\s*[\d٠-٩])")


def find_sura(line, cur):
    """يقرأ اسم السورة من سطر ترويسة؛ يعيد رقماً أو None (مع قيد التقدم من cur)."""
    n = norm(line)
    if not n or len(n) > 80:
        return None
    words = [w for w in n.split() if w not in ("سوره", "صوره", "الايه", "الايات", "الايتان", "تفسير", "النور", "من")]
    best = (0, None)
    for s, names in NAMES.items():
        if cur and not (cur <= s <= cur + 1):
            continue
        for nm in names:
            k = len(nm.split())
            for i in range(0, max(1, len(words) - k + 1)):
                cand = " ".join(words[i:i + k])
                if not cand:
                    continue
                if len(nm) < 4:
                    sc = 100 if cand == nm and ("سور" in n or "صور" in n) else 0
                else:
                    sc = fuzz.ratio(cand, nm)
                if sc > best[0]:
                    best = (sc, s)
    return best[1] if best[0] >= 86 else None


def _digits(line):
    """أرقام عربية-هندية يعيدها OCR بترتيب بصري معكوس (١٠ تأتي «٠١») فنعكس كل سلسلة منها."""
    line = re.sub(r"[٠-٩۰-۹]+", lambda m: m.group(0)[::-1], line)
    return line.translate(DIG)


def find_range(line):
    line = re.sub(r"(?:تفسير\s*النور|مختصر\s*الأمثل)\s*[\(\)\[\]]*\s*[\d٠-٩]*\s*[\(\)\[\]]*", " ", line)
    t = _digits(line)
    m = re.search(r"(\d{1,3})\s*[-–—]\s*(\d{1,3})", t)
    if m:
        a, b = sorted((int(m.group(1)), int(m.group(2))))
        return a, b
    m = (re.search(r"[(\[)\]]\s*(\d{1,3})\s*[)\](\[]", t) or re.search(r"[:：]\s*(\d{1,3})\b", t)
         or re.search(r"(?<!\d)(\d{1,3})(?!\d)", t))
    if m:
        return int(m.group(1)), int(m.group(1))
    return None


HDR_START = re.compile(r"^[^\u0621-\u064a]*(?:سورة|صورة|سوره)")
HDR_NOOR = re.compile(r"^[\u0621-\u064a ]{3,22}\s*[:：]\s*[^\u0621-\u064a]{0,4}[\d٠-٩]")


def read_page(path, cur):
    """يعيد (سورة الترويسة أو None، السطور المحتفظ بها، نطاق آيات الترويسة أو None)."""
    return _read_page(path, cur)


def _read_page(path, cur):
    raw = BIDI.sub("", Path(path).read_text(encoding="utf-8", errors="replace"))
    lines = [l.strip() for l in raw.splitlines()]
    lines = [l for l in lines if l]
    sura = None
    rng = None
    keep = []
    for i, l in enumerate(lines):
        edge = i < 3 or i >= len(lines) - 2
        if edge and len(norm(l)) <= 80:
            is_hdr = bool(BOOKWORDS.search(l) or HDR_START.match(l) or HDR_NOOR.match(l))
            if is_hdr:
                l2 = re.sub(r"مختصر\s*الأمثل.*?المنزل|تفسير\s*النور|الميزان\s*في\s*تفسير\s*القرآن|مجمع\s*البيان(?:\s*في\s*تفسير\s*القرآن)?",
                            " ", l)
                s = find_sura(l2, cur) if len(norm(l2)) >= 4 else None
                if s and sura is None:
                    sura = s
                    rng = find_range(l.split(":")[-1] if ":" in l else l)
                continue
        if FOOT.match(l) and len(l) < 90:
            continue
        keep.append(l)
    return sura, keep, rng


def to_paragraphs(lines):
    """يدمج أسطر OCR في فقرات: سطر ينتهي بنقطة/نقطتين أو يليه سطر قصير = نهاية فقرة."""
    paras, cur = [], []
    for l in lines:
        cur.append(l)
        if re.search(r"[\.؟!:»\)\]]\s*$", l) and len(l) < 55:
            paras.append(" ".join(cur))
            cur = []
    if cur:
        paras.append(" ".join(cur))
    return paras


# ---------------------------------------------------------------- المطابقة
COUNT_WORDS = {"آية": 1, "اية": 1, "آيتان": 2, "ايتان": 2, "ثلاث": 3, "أربع": 4, "اربع": 4, "خمس": 5, "ست": 6,
               "سبع": 7, "ثمان": 8, "تسع": 9, "عشر": 10}


def declared_count(p):
    m = re.search(r"[«\(\"#]\s*(?:(\d{1,2})\s*)?(آية|اية|آيتان|ايتان|آيات|ايات)\s*[»\)\"]", p.translate(DIG))
    if not m:
        return None
    if m.group(2) in ("آية", "اية"):
        return 1
    if m.group(2) in ("آيتان", "ايتان"):
        return 2
    if m.group(1):
        return int(m.group(1))
    m2 = re.search(r"(ثلاث|اربع|أربع|خمس|ست|سبع|ثمان|تسع|عشر)\w*\s+(?:آيات|ايات)", p)
    return COUNT_WORDS.get(m2.group(1)) if m2 else None


def match_quote(q, sura, ptr, kfixed=None, thr=62, partial=False):
    """يطابق نص مقتبس q مع آيات sura؛ يعيد (من, إلى, نسبة) أو None."""
    if len(q) < 8:
        return None
    n = len(QURAN[sura]["raw"])
    best = None
    passes = ((15, max(thr, 78)),) if partial else ((60, thr), (n, thr + 8))
    for window, th in passes:
        scores = []
        for v in range(max(1, ptr), min(n, ptr + window) + 1):
            for k in (kfixed,) if kfixed else range(1, 11):
                if v + k - 1 > n:
                    break
                t = cat(sura, v, k)
                if partial:
                    if len(t) < 14:
                        continue
                    if len(t) > len(q) * 1.15 + 6:
                        break
                    sc = fuzz.partial_ratio(t, q)
                else:
                    sc = fuzz.ratio(q[:len(t) + 4], t)
                scores.append((sc - 0.12 * max(0, v - ptr), sc, v, k))
        if not scores:
            continue
        top = max(scores)
        if top[1] < th:
            continue
        # أكبر k قريب من الأفضل لنفس البداية
        same = [s for s in scores if s[2] == top[2] and s[1] >= top[1] - 4]
        pick = max(same, key=lambda s: s[3])
        best = (pick[2], pick[2] + pick[3] - 1, pick[1])
        break
    return best


def quote_of(book, para):
    """يستخرج النص المرشح ليكون آية منقولة من فقرة، أو None إن لم تصلح مرشحة."""
    kfixed = None
    p = para
    if book in ("majma", "mizan") and re.match(r"^[^\u0621-\u064a]*(?:و?قوله\s+(?:تعالى|سبحانه)|و?قال\s+تعالى)", p):
        body = re.split(r"[:：]", p, 1)
        body = body[1] if len(body) > 1 else p
        kfixed = declared_count(p) if book == "majma" else None
        return norm(body)[:600], kfixed
    if book in ("noor", "amthal", "mizan") and diac_ratio(p) >= 0.22 and len(p.split()) >= 3 and len(p) < 900:
        return norm(p)[:600], "partial"
    return None


def match_fragment(q, sura, ptr, span=25, thr=88):
    """للميزان: آية منقولة جزئياً (جملة من وسط الآية)؛ يعيد (v, v, نسبة) لأبكر آية تحتويها."""
    frag = q[:45]
    if len(frag) < 14:
        return None
    n = len(QURAN[sura]["raw"])
    best = None
    for v in range(max(1, ptr), min(n, ptr + span) + 1):
        sc = fuzz.partial_ratio(frag, QURAN[sura]["norm"][v - 1])
        if sc >= thr and (best is None or sc > best[2] + 3):
            best = (v, v, sc)
    return best


# ---------------------------------------------------------------- البناء
def clean_text(t):
    t = BIDI.sub("", t)
    t = re.sub(r"^[©•●]\s*", "", t)
    t = re.sub(r"\s+", " ", t).strip()
    return t


def build_book(book, ocr_dir, report):
    bdir = Path(ocr_dir) / book
    vols = sorted((int(p.name), p) for p in bdir.iterdir() if p.is_dir())
    cur, ptr = 0, 1
    pending = {}     # سورة مرشحة بعيدة عن المتوقع -> عدد الصفحات المتتالية التي ظهرت فيها
    rows = {}        # sura -> list of [a, b, [paras]]
    pre = {}         # sura -> فقرات قبل أول مقطع
    stats = {"pages": 0, "anchors": 0, "unmatched": []}
    for vol, vd in vols:
        for pf in sorted(vd.glob("*.txt")):
            stats["pages"] += 1
            s, lines, hrng = read_page(pf, cur)
            if s and s != cur:
                if cur == 0 or s == cur + 1:
                    cur, ptr, pending = s, 1, {}
                else:                       # قفزة غير متوقعة: لا تُقبل إلا إن تكررت في ٣ صفحات متتالية
                    pending = {s: pending.get(s, 0) + 1}
                    if pending[s] >= 3:
                        cur, ptr, pending = s, 1, {}
            elif s == cur:
                pending = {}
            if not cur:
                continue
            page_anchor0 = stats["anchors"]
            if hrng and book in ("mizan", "noor") and cur in QURAN:
                n_ = len(QURAN[cur]["raw"])
                a_, b_ = hrng
                lst_ = rows.setdefault(cur, [])
                if 1 <= a_ <= b_ <= n_ and a_ >= ptr and (not lst_ or a_ > lst_[-1][1]) and b_ - a_ < 12:
                    hdr_hint = (a_, b_)
                else:
                    hdr_hint = None
            else:
                hdr_hint = None
            first_para = True
            for para in to_paragraphs(lines):
                para = clean_text(para)
                if not para:
                    continue
                if first_para and hdr_hint:
                    first_para = False
                    lst_ = rows.setdefault(cur, [])
                    lst_.append([hdr_hint[0], hdr_hint[1], [], 0])
                    ptr = hdr_hint[1] + 1
                    stats["anchors"] += 1
                    stats.setdefault("hdr", []).append((cur, f"{vol}/{pf.stem}", hdr_hint))
                first_para = False
                cand = quote_of(book, para)
                hit = None
                if cand and cand[0]:
                    if cand[1] == "partial":
                        hit = match_quote(cand[0], cur, ptr, None, 85 if book == "amthal" else 78, True)
                    else:
                        hit = match_quote(cand[0], cur, ptr, cand[1])
                        if not hit and cand[1]:
                            hit = match_quote(cand[0], cur, ptr)
                    if not hit and book == "mizan" and re.match(r"^[^\u0621-\u064a]*و?قوله", para):
                        hit = match_fragment(cand[0], cur, ptr)
                    if not hit and re.match(r"^[^\u0621-\u064a]*و?قوله", para) and len(cand[0]) > 20:
                        stats["unmatched"].append((cur, f"{vol}/{pf.stem}", para[:70]))
                lst = rows.setdefault(cur, [])
                if hit and (not lst or hit[0] > lst[-1][1] or (hit[0] > lst[-1][0] and hit[1] > lst[-1][1])):
                    a, b, sc = hit
                    if lst and a <= lst[-1][1]:
                        lst[-1][1] = a - 1
                    lst.append([a, b, [para], round(sc)])
                    ptr = b + 1 if b < len(QURAN[cur]["raw"]) else b
                    stats["anchors"] += 1
                elif lst:
                    lst[-1][2].append(para)
                else:
                    pre.setdefault(cur, []).append(para)
    out = {}
    for s, lst in rows.items():
        lst = [r for r in lst if r[0] <= r[1]]
        if not lst:
            continue
        a0 = lst[0][0]
        if a0 > 1 and sum(len(x) for x in QURAN[s]["norm"][:a0 - 1]) < 15:
            lst[0][0] = 1           # فواتح مثل «الم» و«طه» لا تُطابَق نصاً
        if pre.get(s):
            lst[0][2] = pre[s] + lst[0][2]
        out[s] = [[r[0], r[1], "\n".join(r[2])] for r in lst]
    return out, stats


def write_book(book, data, outroot):
    bid = BOOK_ID[book]
    for s, rws in data.items():
        d = Path(outroot) / "tafsir" / f"{bid}-{1 if s <= 57 else 2}"
        d.mkdir(parents=True, exist_ok=True)
        (d / f"{s}.json").write_text(json.dumps(rws, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--ocr", required=True)
    ap.add_argument("--out", default=str(ROOT))
    ap.add_argument("--books", default="mizan,majma,noor,amthal")
    a = ap.parse_args()
    load_quran()
    rep = ["# تقرير بناء التفسير\n", "راجع أولاً: السور الناقصة، ثم الآيات غير المغطاة، ثم المقاطع غير المطابقة.\n"]
    for book in a.books.split(","):
        if not (Path(a.ocr) / book).is_dir():
            rep.append(f"\n## {BOOK_TITLE[book]}\nلا يوجد مجلد OCR.\n")
            continue
        data, st = build_book(book, a.ocr, rep)
        write_book(book, data, a.out)
        missing = [s for s in range(1, 115) if s not in data]
        rep.append(f"\n## {BOOK_TITLE[book]}\n- صفحات مقروءة: {st['pages']} — مقاطع مكتشفة: {st['anchors']}")
        rep.append(f"- سور بلا أي مقطع ({len(missing)}): {missing}")
        gaps = []
        for s, rws in sorted(data.items()):
            cov = set()
            for r in rws:
                cov.update(range(r[0], r[1] + 1))
            miss = [v for v in range(1, len(QURAN[s]['raw']) + 1) if v not in cov]
            if miss:
                gaps.append(f"{s}: {len(miss)}/{len(QURAN[s]['raw'])}")
        rep.append(f"- سور فيها آيات غير مغطاة (سورة: غير مغطى/كل الآيات): {'، '.join(gaps) or 'لا شيء'}")
        rep.append(f"- مقاطع «قوله تعالى» لم تُطابَق مع آية ({len(st['unmatched'])}):")
        for s, where, txt in st["unmatched"][:200]:
            rep.append(f"  - سورة {s} — {where}: {txt}")
        print(book, "سور:", len(data), "مقاطع:", st["anchors"], "غير مطابق:", len(st["unmatched"]))
    (Path(__file__).parent / "report.md").write_text("\n".join(rep), encoding="utf-8")
    print("كُتب التقرير: tools/tafsir/report.md")


if __name__ == "__main__":
    sys.exit(main())
