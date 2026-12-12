import sys,os,json,subprocess,glob
import numpy as np,cv2
sys.path.insert(0,'bin')
from dediac import strip_marks
PDF=sys.argv[1]; OUT=sys.argv[2]; pages=[int(x) for x in sys.argv[3].split(',')] if ',' in sys.argv[3] else list(range(int(sys.argv[3]),int(sys.argv[4])+1))
os.makedirs(OUT,exist_ok=True)
old={}
for f in glob.glob('work/all.json'): old={d['p']:d for d in json.load(open(f))}
tag=os.path.basename(OUT)
def tess(img):
    fn=f'{OUT}/_t.png'; cv2.imwrite(fn,img)
    return subprocess.run(['tesseract',fn,'-','-l','ara','--psm','6'],capture_output=True,text=True).stdout
for p in pages:
    f=f'{OUT}/{p:04d}.json'
    if os.path.exists(f): continue
    l,r,t,b,w,h=old[p]['frame']
    pre=f'{OUT}/_r'
    subprocess.run(['pdftoppm','-f',str(p),'-l',str(p),'-r','300','-gray','-png',PDF,pre],check=True)
    fn=glob.glob(pre+'-*.png')[0]; g=cv2.imread(fn,0); os.remove(fn)
    body=g[t:b,l:r]
    raw=tess(cv2.threshold(body,150,255,cv2.THRESH_BINARY)[1])
    d=tess(strip_marks(cv2.threshold(cv2.GaussianBlur(body,(3,3),0),150,255,cv2.THRESH_BINARY)[1]))
    json.dump({'p':p,'raw':raw,'dia':d},open(f,'w'),ensure_ascii=False)
