import cv2,numpy as np,sys,subprocess,re
def strip_marks(bw, k_len=None):
    """bw: 0=ink,255=paper. remove small elongated/diagonal strokes (harakat) but keep dots."""
    inv=(bw==0).astype(np.uint8)
    n,lab,st,cen=cv2.connectedComponentsWithStats(inv,connectivity=8)
    h,w=bw.shape
    out=bw.copy()
    areas=st[1:,cv2.CC_STAT_AREA]
    if len(areas)==0: return bw
    big=np.percentile(areas,90)
    for i in range(1,n):
        x,y,ww,hh,a=st[i]
        if a>big*0.35: continue
        fill=a/(ww*hh)
        ar=ww/hh
        # نقطة: مربعة تقريباً ومعبأة ؛ حركة: مائلة/ممتدة أو متعددة
        is_dot = 0.6<=ar<=1.7 and fill>0.55 and max(ww,hh)<26
        if not is_dot and a<230 and hh<27 and ww<44:
            out[lab==i]=255
    return out
if __name__=='__main__':
    im=cv2.imread(sys.argv[1],0)
    _,b=cv2.threshold(im,150,255,cv2.THRESH_BINARY)
    o=strip_marks(b); cv2.imwrite(sys.argv[2],o)
