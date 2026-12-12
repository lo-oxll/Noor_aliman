import re,statistics
TASH=re.compile('[ً-ٰٟـ‎‏​ؐ-ؚۖ-ۭ]')
AR='ء-ي'
ALLOWED=re.compile(r'[^ء-ي0-9٠-٩ .،:؛؟!()«»"\-/]')
def clean_line(ln):
    s=TASH.sub('',ln)
    s=s.replace('ـ','')
    s=re.sub(r'(?<!\d)٠(?!\d)','،',s)          # ٠ منفردة = فاصلة غالباً
    s=ALLOWED.sub(' ',s)
    s=re.sub(r'\.{2,}','.',s)
    s=re.sub(r'\s+',' ',s).strip()
    toks=s.split(' ')
    # احذف رموز منفردة في الأطراف (حرف مفرد غير و، أو أرقام)
    def junk(t): return len(t)==1 and t not in 'و' and not t in '.،:؛؟!()«»"-/' 
    while toks and junk(toks[0]): toks.pop(0)
    while toks and junk(toks[-1]): toks.pop()
    return ' '.join(toks).strip()
def is_garbage(s):
    letters=re.findall('['+AR+']',s)
    if len(letters)<3: return True
    toks=[t for t in re.split(r'\s+',s) if re.search('['+AR+']',t)]
    if not toks: return True
    mean=sum(len(re.findall('['+AR+']',t)) for t in toks)/len(toks)
    if mean<2.3: return True
    short=sum(1 for t in toks if len(re.findall('['+AR+']',t))<=2)
    if len(toks)>=4 and short/len(toks)>0.6: return True
    nonsp=len(s.replace(' ',''))
    if len(letters)/max(nonsp,1)<0.6 and len(s)<40: return True
    return False
END=re.compile(r'[.:؟!»)؛]\s*$|[.:؟!»)؛]\s*\d*\s*$')
def page_paragraphs(body):
    lines=[clean_line(l) for l in body.split('\n')]
    lines=[l for l in lines if l and not is_garbage(l)]
    if not lines: return []
    lens=sorted(len(l) for l in lines)
    ref=lens[int(len(lens)*0.8)] if len(lens)>=4 else max(lens)
    paras=[[]]
    for l in lines:
        paras[-1].append(l)
        if len(l)<0.78*ref: paras.append([])
    return [' '.join(p) for p in paras if p]
def join_pages(pages_paras):
    """pages_paras: list of (page, [paras], ended_full_last_line) -> merged paragraphs"""
    out=[]
    carry=False
    for paras in pages_paras:
        if not paras: continue
        if carry and out:
            out[-1]=out[-1]+' '+paras[0]; rest=paras[1:]
        else: rest=paras
        out.extend(rest)
        # إن لم تنتهِ الفقرة الأخيرة بعلامة وقف نكمل في الصفحة التالية
        carry=not END.search(out[-1])
    return out
