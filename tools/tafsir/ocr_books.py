#!/usr/bin/env python3
"""OCR متوازٍ ومستأنَف لكتب التفسير (PDF ممسوحة) إلى ملفات نصية لكل صفحة.

المتطلبات (على جهازك):
  pip install pymupdf
  تثبيت Tesseract + نموذج ara السريع (tessdata_fast) — هو الذي بُنيت عليه نتائج النور:
    https://github.com/tesseract-ocr/tessdata_fast/raw/main/ara.traineddata
  ضعه في مجلد tessdata ثم مرّر مساره بـ --tessdata (أو متغير TESSDATA_PREFIX).

الاستعمال:
  python3 tools/tafsir/ocr_books.py --src "D:/books" --out "D:/ocr" --tessdata "C:/Program Files/Tesseract-OCR/tessdata" --jobs 6
  (يمكن إيقافه وإعادة تشغيله: يتخطى الصفحات المنجزة)

البنية المتوقعة لمجلد --src: ملفات PDF بأسمائها الأصلية (الميزان ج01.pdf، تفسير الطبرسي ج1.pdf،
تفسير النور ... الجزء 1.pdf، مختصر الامثل ... ج1.pdf) في المجلد نفسه أو في مجلدات فرعية.
الناتج: <out>/<book>/<vol>/<page>.txt  حيث book ∈ mizan, majma, noor, amthal
"""
import argparse
import os
import re
import subprocess
import sys
import tempfile
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import fitz  # PyMuPDF

# (book, regex لاسم الملف, رقم الجزء من الاسم, دقة التصيير)
BOOKS = [
    ("mizan", r"الميزان.*?ج\s*0*(\d+)", 150),
    ("majma", r"تفسير الطبرسي.*?ج\s*0*(\d+)", 150),
    ("noor", r"تفسير النور.*?الجزء\s*0*(\d+)", 150),
    ("amthal", r"مختصر الامثل.*?ج\s*0*(\d+)", 150),
]


def find_pdfs(src):
    found = []
    for p in sorted(Path(src).rglob("*.pdf")):
        for book, rx, dpi in BOOKS:
            m = re.search(rx, p.name)
            if m:
                found.append((book, int(m.group(1)), p, dpi))
                break
    return found


def ocr_page(args):
    pdf, page_no, dpi, out, tessdata, psm = args
    if os.path.exists(out):
        return 0
    try:
        doc = fitz.open(pdf)
        pix = doc[page_no - 1].get_pixmap(dpi=dpi, colorspace=fitz.csGRAY)
        with tempfile.TemporaryDirectory() as td:
            img = os.path.join(td, "p.png")
            pix.save(img)
            env = dict(os.environ, OMP_THREAD_LIMIT="1")
            if tessdata:
                env["TESSDATA_PREFIX"] = tessdata
            r = subprocess.run(["tesseract", img, "stdout", "-l", "ara", "--psm", str(psm)],
                               capture_output=True, env=env)
        txt = r.stdout.decode("utf-8", "replace")
        Path(out).write_text(txt, encoding="utf-8")
        return 1
    except Exception as e:  # noqa: BLE001
        print("خطأ", pdf, page_no, e, file=sys.stderr)
        return 0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--tessdata", default=None)
    ap.add_argument("--jobs", type=int, default=max(1, (os.cpu_count() or 2) - 1))
    ap.add_argument("--psm", type=int, default=4)
    ap.add_argument("--books", default="mizan,majma,noor,amthal")
    a = ap.parse_args()
    want = set(a.books.split(","))
    tasks = []
    for book, vol, pdf, dpi in find_pdfs(a.src):
        if book not in want:
            continue
        n = len(fitz.open(str(pdf)))
        d = Path(a.out) / book / str(vol)
        d.mkdir(parents=True, exist_ok=True)
        for p in range(1, n + 1):
            tasks.append((str(pdf), p, dpi, str(d / f"{p:04d}.txt"), a.tessdata, a.psm))
    todo = [t for t in tasks if not os.path.exists(t[3])]
    print(f"الصفحات الكلية {len(tasks)} — المتبقي {len(todo)} — عمليات متوازية {a.jobs}")
    done = 0
    with ProcessPoolExecutor(a.jobs) as ex:
        for r in ex.map(ocr_page, todo, chunksize=4):
            done += r
            if done % 100 == 0:
                print(f"أُنجز {done}/{len(todo)}", flush=True)
    print("انتهى.")


if __name__ == "__main__":
    main()
