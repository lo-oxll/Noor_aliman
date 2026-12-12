import sys,subprocess,glob,os,json
import cv2
PDF=sys.argv[1]; out={}
for p in range(813,832):
    pre=f'work/_toc{p}'
    subprocess.run(['pdftoppm','-f',str(p),'-l',str(p),'-r','300','-gray','-png',PDF,pre],check=True)
    fn=glob.glob(pre+'-*.png')[0]; g=cv2.imread(fn,0); os.remove(fn)
    h,w=g.shape
    c=g[int(h*.11):int(h*.89), int(w*.12):int(w*.88)]
    _,b=cv2.threshold(c,150,255,cv2.THRESH_BINARY)
    cv2.imwrite('work/_t.png',b)
    out[p]=subprocess.run(['tesseract','work/_t.png','-','-l','ara','--psm','6'],capture_output=True,text=True).stdout
json.dump(out,open('work/toc2.json','w'),ensure_ascii=False)
print(out[824][:900])
