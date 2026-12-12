import sys, os, subprocess, json, glob
import numpy as np, cv2
PDF=sys.argv[1]; OUT=sys.argv[2]; A=int(sys.argv[3]); B=int(sys.argv[4])
os.makedirs(OUT,exist_ok=True)
def inner_frame(g):
    h,w=g.shape
    dark=(g<128)
    # thin inner border: lines where dark fraction is high along the middle band
    col=dark[int(h*.3):int(h*.7),:].mean(0); row=dark[:,int(w*.3):int(w*.7)].mean(1)
    def pick(p,n,lo,hi):
        idx=[i for i in range(lo,hi) if p[i]>0.85]
        return idx
    xs=pick(col,w,0,w); ys=pick(row,h,0,h)
    L=[x for x in xs if x<w*.3]; R=[x for x in xs if x>w*.7]
    T=[y for y in ys if y<h*.3]; Bt=[y for y in ys if y>h*.7]
    return (max(L)+6 if L else int(w*.15), min(R)-6 if R else int(w*.85),
            max(T)+6 if T else int(h*.12), min(Bt)-6 if Bt else int(h*.88))
def banner(g,t):
    h,w=g.shape
    y0=int(h*.04); y1=max(t,int(h*.11))
    strip=g[y0:y1,:]
    _,wb=cv2.threshold(strip,170,255,cv2.THRESH_BINARY)
    n,lab,st,_=cv2.connectedComponentsWithStats(wb,connectivity=4)
    best=None
    for i in range(1,n):
        x,y,ww,hh,a=st[i]
        if ww>w*.12 and hh>(y1-y0)*.3 and ww<w*.8:
            if best is None or a>best[4]: best=(x,y,ww,hh,a)
    if not best: return None
    x,y,ww,hh,a=best
    return strip[y+4:y+hh-4, x+6:x+ww-6]
def ocr(img,psm):
    cv2.imwrite(OUT+'/_t.png',img)
    return subprocess.run(['tesseract',OUT+'/_t.png','-','-l','ara','--psm',str(psm)],capture_output=True,text=True).stdout
for p in range(A,B+1):
    f=f'{OUT}/{p:04d}.json'
    if os.path.exists(f): continue
    pre=f'{OUT}/_r{A}'
    subprocess.run(['pdftoppm','-f',str(p),'-l',str(p),'-r','300','-gray','-png',PDF,pre],check=True)
    fn=glob.glob(pre+'-*.png')[0]
    g=cv2.imread(fn,0); os.remove(fn)
    h,w=g.shape
    l,r,t,b=inner_frame(g)
    # header banner = strip above inner frame top, between ornaments
    ht=banner(g,t)
    body=g[t:b,l:r]
    _,bt=cv2.threshold(body,150,255,cv2.THRESH_BINARY)
    head=''
    if ht is not None and ht.size>0:
        _,hb=cv2.threshold(ht,150,255,cv2.THRESH_BINARY); head=ocr(hb,7).strip()
    json.dump({'p':p,'frame':[l,r,t,b,w,h],'head':head,'body':ocr(bt,6)},open(f,'w'),ensure_ascii=False)
