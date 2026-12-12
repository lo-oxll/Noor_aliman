import json,glob,re,collections,pickle,sys
sys.path.insert(0,'bin')
from clean import TASH
ROOT='/home/claude/proj/Noor_aliman-main/'
def strs(o):
    if isinstance(o,str): yield o
    elif isinstance(o,list):
        for x in o: yield from strs(x)
    elif isinstance(o,dict):
        for k,v in o.items():
            if k in ('id','c','m','j','n'): continue
            yield from strs(v)
def fold(w):
    return w.replace('أ','ا').replace('إ','ا').replace('آ','ا').replace('ٱ','ا').replace('ى','ي').replace('ؤ','و').replace('ئ','ي')
surf=collections.Counter()
files=[f for d in ('quran','duas','sahifa','ziyarat','mafatih','nahj','ghurar','adab') for f in glob.glob(ROOT+d+'/*.json') if not f.endswith('index.json')]
for f in files:
    try: d=json.load(open(f))
    except Exception: continue
    for s in strs(d):
        s=TASH.sub('',s)
        for w in re.findall(r'[ء-ي]+',s): surf[w]+=1
print(len(files),'files',sum(surf.values()),'tokens',len(surf),'types')
keys=collections.defaultdict(collections.Counter)
for w,c in surf.items(): keys[fold(w)][w]+=c
kf={k:sum(v.values()) for k,v in keys.items()}
best={k:v.most_common(1)[0][0] for k,v in keys.items()}
pickle.dump({'kf':kf,'best':best},open('work/vocab.pkl','wb'))
print(len(kf),'folded types'); print(sorted(kf.items(),key=lambda x:-x[1])[:10])
