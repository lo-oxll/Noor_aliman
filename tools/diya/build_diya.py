"""يبني diya/index.json وملفات الفصول من نتائج OCR. مدخلات: work/all.json, work/seg.json, work/emit.npy, work/{c,d}/*.json"""
import json,re,glob,math,sys,os,numpy as np
sys.path.insert(0,'bin')
from clean import *
from fix import *
OUT=sys.argv[1]; os.makedirs(OUT,exist_ok=True)
P0=21
seg=json.load(open('work/seg.json')); toc=seg['toc']; grp=seg['grp']; st={int(k):v for k,v in seg['state'].items()}
emit=np.load('work/emit.npy')
ocr={}
for f in glob.glob('work/[cd]/0*.json'):
    d=json.load(open(f)); ocr[d['p']]=d
AI=str.maketrans('0123456789','٠١٢٣٤٥٦٧٨٩')
def ar(n): return str(n).translate(AI)
def hits(t):
    toks=re.findall(r'[ء-ي]+',TASH.sub('',t))
    return sum(1 for x in toks if fold(x) in KF or len(x)<3)/max(len(toks),1)
def page_text(p):
    d=ocr[p]; return d['raw'] if hits(d['raw'])>hits(d['dia'])+0.02 else d['dia']
def paras(p):
    lines=[clean_line(l) for l in page_text(p).split('\n')]
    lines=[correct_line(l) for l in lines if l]
    lines=[l for l in lines if l and not is_garbage(l)]
    if not lines: return []
    lens=sorted(len(l) for l in lines)
    ref=lens[int(len(lens)*0.8)] if len(lens)>=4 else max(lens)
    out=[[]]
    for l in lines:
        out[-1].append(l)
        if len(l)<0.78*ref: out.append([])
    return [' '.join(x) for x in out if x]
SHORT={'في','من','ذي','عن','بن','يا','مع','او','لا','ما','ال','أبو','ابو','بنت','ثم','كل','لي','له','ان','إن','أن','به','هو','ذو','ام','أم','أو'}
FIX=[('اللياليوالايام','الليالي والأيام'),('فيأدعيةالأسم','في أدعية الاسم'),('الأسم','الاسم'),('صياح','صباح'),('الكثير','الغدير'),('الغثير','الغدير'),('الجارية','النهارية'),('الهارية','النهارية'),('الاقطار','الإفطار'),('المخلص','المختص'),('ليلة السيد','ليلة السبت'),('السيبكت','السبت'),('ليلة الميت','ليلة الخميس'),('ليلة الال','ليلة الأحد'),('يوم الأمين','يوم الاثنين'),('السم يوم','طلسم يوم'),('تعوذ','تعويذ'),('السورة للأمير','الدورة للأمير'),('صلاقيوم','صلاة يوم'),('مواليا','مواليد'),('تبوي','نبوي'),('وقيائهم','ووفياتهم'),('ليإلي القر','ليالي القدر'),('ايضا من اعمال','أيضاً من أعمال'),('يرأ زيارة','زيارة'),('مولد التي','مولد النبي'),('الثآلث','الثالث'),('الثأمن','الثامن'),('أدعية الاخر','أدعية السحر'),('ليلة منة','ليلة من'),('الحجة أرحم','الحجة الحرام'),('الأيام الا','الأيام'),('قي ادعية','في أدعية'),('عيد المفر','عيد الفطر'),('عمال مسجد','أعمال مسجد'),('شهر رجل','شهر رجب'),('احج','الحج'),('علا علقمة','دعاء علقمة'),('دعاء غرفا يوم عرفة','أدعية وصلاة يوم عرفة'),('غرفي','عرفة'),('وووفياتهم','ووفياتهم'),('جمادي الاخر','جمادى الآخرة'),('ادعاء اليوم','دعاء اليوم'),('خعاءيوم','دعاء يوم')]
def fix_title(t):
    for a,b in FIX: t=t.replace(a,b)
    t=re.sub(r'(?<![ء-ي])عش(?![ء-ي])','عشر',t)
    t=re.sub(r'(?<![ء-ي])لين(?![ء-ي])|(?<![ء-ي])يكو(?![ء-ي])','',t)
    t=re.sub(r'\)\s+[ء-ي ]+$',')',t) if t.count(')') else t
    t=re.sub(r'(?<![ء-ي])(اذى|للد)$','',t).strip()
    t=re.sub(r'^(إن|ان|ا) ','',t)
    t=re.sub(r'\s+(مع|ع)$',' (ع)',t); t=re.sub(r'\s+عج$',' (عج)',t); t=re.sub(r'\s+وا\s',' ',t)
    t=t.replace('دعاء يوم ال','دعاء اليوم ال').replace('والعشرون','والعشرين').replace('الثلاثون','الثلاثين')
    t=t.replace('الصباح والسماء','الصباح والمساء').replace('الناجية','الناحية')
    if t.count('(')>t.count(')'): t=t+')'
    return re.sub(r'\s+',' ',t).strip()
def clean_title(t):
    t=TASH.sub('',t)
    if 'الصفحة' in t: t=t.split('الصفحة')[-1]
    t=t.replace('(ض)','(ص)')
    toks=t.split(); out=[]; junk_run=0
    for k,x in enumerate(toks):
        paren=re.fullmatch(r'\(.{1,3}\)',x) is not None
        L=len(re.findall('[ء-ي]',x))
        bad=(not paren) and ((L==1 and x!='و') or (L==2 and x not in SHORT) or L==0)
        if bad:
            junk_run+=1
            if junk_run>=2 and out: break
            continue
        junk_run=0
        out.append(x if paren else correct_line(x))
    s=' '.join(out).strip(' -.')
    return fix_title(s)
GROUPS=[(6,'مقدمة'),(7,'سور قرآنية'),(17,'صلاة الليل'),(22,'شهر رجب'),(47,'شهر شعبان'),(71,'شهر رمضان وعيد الفطر'),(212,'شهر ذي القعدة'),(218,'شهر ذي الحجة'),(271,'زيارات المناسبات'),(292,'الزيارات'),(385,'صلوات وأدعية'),(419,'أدعية أيام الأسبوع'),(502,'زيارات وأدعية مأثورة'),(553,'أدعية أيام الشهر'),(645,'التعقيبات وأدعية متفرقة'),(665,'مناسك الحج والزيارات'),(742,'أدعية وأعمال متفرقة')]
def group_of(p):
    g=GROUPS[0][1]
    for a,n in GROUPS:
        if p>=a: g=n
    return g
import collections
heads_all={d['p']:d['head'] for d in json.load(open('work/all.json'))}
def head_title(pp):
    import difflib
    cands=[]
    for p in pp:
        h=TASH.sub('',heads_all.get(p,''))
        h=re.sub(r'[^ء-ي ]','',h); h=correct_line(re.sub(r'\s+',' ',h).strip())
        L=len(re.findall('[ء-ي]',h)); toks=h.split()
        if 8<=L<=45 and toks and all((fold(t) in KF and len(t)>=2) or t in ('ع','ص') for t in toks): cands.append(h)
    if not cands: return None
    need=2 if len(pp)>=3 else 1
    def sup(c): return sum(1 for o in cands if difflib.SequenceMatcher(None,c,o).ratio()>=0.9)
    ok=[c for c in set(cands) if sup(c)>=need]
    if not ok: return None
    best=max(ok,key=lambda c:(sup(c),len(c)))
    return re.sub(r'(?<![ء-ي])ع(?![ء-ي])','(ع)',re.sub(r'(?<![ء-ي])ص(?![ء-ي])','(ص)',best))
# ---- runs
runs=[]; cur=None
for p in range(P0,813):
    if cur and st[p]==cur['i']: cur['pp'].append(p)
    else: cur={'i':st[p],'pp':[p]}; runs.append(cur)
for r in runs:
    vals=[emit[p-P0,r['i']]+.55 for p in r['pp'] if emit[p-P0,r['i']]>-.1 and emit[p-P0,r['i']]!=0]
    r['m']=float(np.mean(vals)) if vals else 0
chapters=[]   # (title, group, a, b)
def add(title,group,a,b): chapters.append((title,group,a,b))
add('المقدمة','مقدمة',6,6)
add('سور قرآنية','سور قرآنية',7,16)
add('صلاة الليل','صلاة الليل',17,20)
for r in runs:
    a,b=r['pp'][0],r['pp'][-1]
    g=group_of(a)
    t=clean_title(toc[r['i']][0])
    ht=head_title(r['pp'])
    if ht: ht=fix_title(ht)
    import difflib
    def nn(x): return re.sub(r'[^ء-ي]','',fold(x))
    if ht: t=ht
    elif r['m']<0.58 or len(re.findall('[ء-ي]',t))<5:
        t=(f'{g} — ص{ar(a)}–{ar(b)}' if a!=b else f'{g} — ص{ar(a)}')
    if 581<=a<=602 and re.search(r'اليوم (الثالث|السادس|الثامن|التاسع)$',t): t+=' عشر'
    if 553<=a<=580: t='أدعية الأيام العشرة الأولى من الشهر'
    n=b-a+1
    parts=math.ceil(n/12) if n>18 else 1
    for k in range(parts):
        aa=a+k*math.ceil(n/parts); bb=min(b,aa+math.ceil(n/parts)-1)
        add(t if parts==1 else f'{re.sub(chr(32)+chr(8212)+chr(32)+"ص.*$","",t)} — الجزء {ar(k+1)}',group_of(aa),aa,bb)
OVR={19:'زيارة أمير المؤمنين (ع) يوم شهادته',34:'زيارة الحسين (ع) ليلة عرفة ويومها',39:'زيارة أمير المؤمنين (ع) يوم الغدير',41:'زيارة الحسين (ع) ليلة عاشوراء ويومها',45:'زيارة الدورة للأمير (ع)',49:'زيارة الحسين (ع) المطلقة',50:'زيارة الحسين (ع) في أول رجب ونصف شعبان',51:'زيارة الحسين (ع) في النصف من رجب',68:'احتجاب الأمير (ع)',79:'دعاء السجاد (ع) يوم الاثنين',84:'دعاء السجاد (ع) يوم الثلاثاء',98:'دعاء السجاد (ع) يوم الجمعة',104:'دعاء عند حلق الرأس',106:'صلاة يوم أول كل شهر',139:'فصل في زيارة أئمة البقيع (ع)',142:'أعمال مسجد السهلة ومسجد زيد ومسجد صعصعة',20:'في أعمال الليالي والأيام'}
PAGE_OVR={322:49,225:34,255:39,271:41,292:45,339:50,342:51,403:68,447:79,467:84,523:98,547:104,552:106,700:139,728:142,122:19,127:20}
chapters=[(OVR[PAGE_OVR[c[2]]] if c[2] in PAGE_OVR else c[0],c[1],c[2],c[3]) for c in chapters]
# دمج الفصول المتجاورة المتطابقة العنوان
merged=[]
for c in chapters:
    if merged and merged[-1][0]==c[0] and merged[-1][1]==c[1] : merged[-1]=(c[0],c[1],merged[-1][2],c[3])
    else: merged.append(c)
chapters=merged
index=[]
for n,(t,g,a,b) in enumerate(chapters,1):
    if t=='سور قرآنية':
        ps=['تضم النسخة المطبوعة في الصفحات (٧–١٦) مختارات من السور القرآنية، منها: الأعلى، الشمس، التين، الزلزال، الكافرون، النصر، الإخلاص، الفلق، التكاثر، الناس، وأجزاء من المدثر.','لم يُنقل نصها بالتعرف الآلي حفاظاً على سلامة الآيات؛ تجدها بنصها المضبوط في قسم «القرآن الكريم» من الموقع.']
    else:
        ps=join_pages([paras(p) for p in range(a,b+1) if p in ocr])
    os.makedirs(f'{OUT}/{(n+99)//100}',exist_ok=True)
    json.dump({'t':t,'p':ps},open(f'{OUT}/{(n+99)//100}/{n}.json','w'),ensure_ascii=False,separators=(',',':'))
    g=group_of(a)
    index.append({'id':str(n),'t':t,'g':f'{g} · ص{ar(a)}–{ar(b)}' if a!=b else f'{g} · ص{ar(a)}'})
json.dump(index,open(f'{OUT}/index.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(index),'chapters')
