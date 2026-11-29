#!/usr/bin/env python3
"""يحسب بصمة لملفات الواجهة ويكتبها رقماً لنسخة الكاش في sw.js.

شغّله قبل كل نشر:   python3 tools/bump_sw.py
- إن تغيّر أي ملف من قائمة SHELL في sw.js يتغيّر الرقم، فيثبّت المتصفح النسخة الجديدة كاملة ويعرض للمستخدم «تحديث الآن».
- إن لم يتغيّر شيء يبقى الرقم كما هو (لا تحديث بلا داعٍ).
"""
import hashlib
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SW = ROOT / "sw.js"

src = SW.read_text(encoding="utf-8")
m = re.search(r"var SHELL = \[(.*?)\];", src, re.S)
if not m:
    sys.exit("لم أجد تعريف SHELL في sw.js")
files = re.findall(r"'([^']+)'", m.group(1))
opt = re.search(r"var OPTIONAL = \[(.*?)\];", src, re.S)
if opt:
    files += re.findall(r"'([^']+)'", opt.group(1))

h = hashlib.sha256()
for f in sorted(set(files)):
    p = ROOT / ("index.html" if f == "./" else f)
    if not p.exists():
        if f in re.findall(r"'([^']+)'", opt.group(1) if opt else ""):
            continue  # الأيقونات اختيارية
        sys.exit(f"ملف مذكور في SHELL غير موجود: {f}")
    h.update(f.encode() + b"\0" + p.read_bytes() + b"\0")

# منطق sw.js نفسه (دون سطر الرقم) جزء من البصمة
h.update(re.sub(r"var SHELL_V = '[^']*';", "", src).encode("utf-8"))
ver = "nooralimaan-shell-" + h.hexdigest()[:8]

new = re.sub(r"var SHELL_V = '[^']*';", f"var SHELL_V = '{ver}';", src, count=1)
if new != src:
    SW.write_text(new, encoding="utf-8")
    print("تم التحديث:", ver)
else:
    print("لا تغيير:", ver)
