import pickle,re,sys
sys.path.insert(0,'bin')
from clean import TASH
V=pickle.load(open('work/vocab.pkl','rb')); KF=V['kf']; BEST=V['best']
def fold(w): return w.replace('أ','ا').replace('إ','ا').replace('آ','ا').replace('ٱ','ا').replace('ى','ي').replace('ؤ','و').replace('ئ','ي')
AL='ابتثجحخدذرزسشصضطظعغفقكلمنهوية'
def edits1(w):
    sp=[(w[:i],w[i:]) for i in range(len(w)+1)]
    dels=[a+b[1:] for a,b in sp if b]
    trs=[a+b[1]+b[0]+b[2:] for a,b in sp if len(b)>1]
    reps=[a+c+b[1:] for a,b in sp if b for c in AL]
    ins=[a+c+b for a,b in sp for c in AL]
    return set(dels+trs+reps+ins)
_cache={}
def correct_word(w):
    """w بلا تشكيل. يعيد الصيغة المصححة أو نفسها"""
    k=fold(w)
    if len(k)<3 or k in KF:
        return w
    if k in _cache: return _cache[k]
    cand=[(KF[e],e) for e in edits1(k) if e in KF and KF[e]>=3]
    res=w
    if cand and len(k)>=4:
        c,e=max(cand)
        # لا نصحح إلا إذا كان المرشح أشيع بوضوح
        res=BEST[e]
    _cache[k]=res
    return res
def hit_rate(line):
    toks=re.findall(r'[ء-ي]+',TASH.sub('',line))
    if not toks: return 0
    return sum(1 for t in toks if fold(t) in KF or len(t)<3)/len(toks)
def correct_line(line):
    def rep(m): return correct_word(m.group(0))
    return re.sub(r'[ء-ي]+',rep,line)
