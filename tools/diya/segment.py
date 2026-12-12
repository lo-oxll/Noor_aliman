import json,re,difflib,numpy as np
pg={d['p']:d for d in json.load(open('work/all.json'))}
TASH=re.compile('[ً-ٰٟـ‎‏ؐ-ؚ]')
def norm(s):
    s=TASH.sub('',s)
    s=s.replace('أ','ا').replace('إ','ا').replace('آ','ا').replace('ى','ي').replace('ة','ه').replace('ؤ','و').replace('ئ','ي')
    return re.sub(r'[^ء-ي]','',s)
# --- TOC titles
toc2=json.load(open('work/toc2.json'))
def fixparen(t):
    t=re.sub(r'\(\s*[^\u0621-\u064A)]{0,3}\s*\)','(ع)',t)
    t=re.sub(r'\(\s*[مغ]\s*\)','(ع)',t)
    t=re.sub(r'\(\s*ع\s*\)','(ع)',t)
    return t
lines=[]
for p in range(813,832):
    for ln in toc2[str(p)].split('\n'):
        raw=TASH.sub('',ln)
        leader=bool(re.search(r'\.{2,}|(\. ){2,}',raw))
        t=re.sub(r'\.{2,}.*$','',raw)
        t=re.sub(r'[^\u0621-\u064A\u0600-\u06FF ()/\-]','',t)
        t=re.sub(r'[\u0660-\u0669\u06F0-\u06F9]','',t)
        t=re.sub(r'\s+',' ',t).strip(' -')
        t=fixparen(t)
        if len(norm(t))<5: continue
        if re.match(r'^(الموضوع|الصفحه|الصفحة)',t) or 'محتويات' in t: continue
        lines.append([t,leader])
toc=[]; grp=[]; g=None
i=0
while i<len(lines):
    t,l=lines[i]
    if not l and re.match(r'^(ا|أ)عمال ',t) or (not l and i+1<len(lines) and False):
        g=t; toc.append((t,True)); grp.append(g); i+=1; continue
    if not l and i+1<len(lines) and lines[i+1][0].startswith('و'):
        t=t+' '+lines[i+1][0]; i+=1
    toc.append((t,False)); grp.append(g); i+=1
print(len(toc))
TN=[norm(t) for t,_ in toc]
def sim(h,t):
    if not h or not t: return 0
    return difflib.SequenceMatcher(None,h,t,autojunk=False).ratio()
P0,P1=21,812
N=len(toc)
emit=np.zeros((P1-P0+1,N))
heads={}
for p in range(P0,P1+1):
    h=norm(pg[p]['head'])
    heads[p]=h
    if len(h)<5: continue
    for i,t in enumerate(TN):
        if abs(len(h)-len(t))>max(len(h),len(t))*.6: emit[p-P0,i]=-.15; continue
        emit[p-P0,i]=sim(h,t)-.55
np.save('work/emit.npy',emit)
PEN=0.012
dp=emit[0].copy(); back=[]
idx=np.arange(N)
for r in range(1,emit.shape[0]):
    A=dp+PEN*idx
    M=np.maximum.accumulate(A)
    # argmax prefix
    arg=np.zeros(N,int); cur=0
    for i in range(N):
        if A[i]>=A[cur]: cur=i
        arg[i]=cur
    dp=M-PEN*idx+emit[r]
    back.append(arg)
st=[int(np.argmax(dp))]
for arg in reversed(back): st.append(int(arg[st[-1]]))
st=st[::-1]
res={p:st[p-P0] for p in range(P0,P1+1)}
json.dump({'toc':toc,'grp':grp,'state':res},open('work/seg.json','w'),ensure_ascii=False)
prev=None
for p in range(P0,P1+1):
    if res[p]!=prev:
        print(p,res[p],toc[res[p]][0],'| hdr:',heads[p][:30]); prev=res[p]
