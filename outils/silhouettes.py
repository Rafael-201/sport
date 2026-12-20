# Silhouettes du mannequin de face (front.png) et de son reflet (mirror.png), par GrabCut à partir du masque de peau.
import cv2, numpy as np
im=cv2.imread('src.png'); skin=cv2.imread('skin.png',0)
def fill(m):
    ff=m.copy(); h,w=m.shape; mm=np.zeros((h+2,w+2),np.uint8); cv2.floodFill(ff,mm,(0,0),255); return m|(~ff)
def cut(box, shorts):
    x0,y0,x1,y1=box
    sub=im[y0:y1,x0:x1]; sk=skin[y0:y1,x0:x1]
    m=np.full(sk.shape,cv2.GC_BGD,np.uint8)
    dil=cv2.dilate(sk,np.ones((31,31),np.uint8))
    sx0,sy0,sx1,sy1=[shorts[0]-x0,shorts[1]-y0,shorts[2]-x0,shorts[3]-y0]
    pr=dil.copy(); pr[sy0-8:sy1+8,sx0-8:sx1+8]=255
    m[pr>0]=cv2.GC_PR_FGD
    ero=cv2.erode(sk,np.ones((7,7),np.uint8)); m[ero>0]=cv2.GC_FGD
    m[sy0+8:sy1-8,sx0+14:sx1-14]=cv2.GC_FGD
    bg=np.zeros((1,65),np.float64); fg=np.zeros((1,65),np.float64)
    cv2.grabCut(sub,m,None,bg,fg,8,cv2.GC_INIT_WITH_MASK)
    out=np.where((m==cv2.GC_FGD)|(m==cv2.GC_PR_FGD),255,0).astype(np.uint8)
    out=cv2.morphologyEx(out,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
    n,lab,st,_=cv2.connectedComponentsWithStats(out)
    keep=[i for i in range(1,n) if st[i,4]>400]; out=np.isin(lab,keep).astype(np.uint8)*255
    out=fill(out)
    full=np.zeros(skin.shape,np.uint8); full[y0:y1,x0:x1]=out; return full
front=cut((660,30,1010,880),(752,410,913,470))
mirror=cut((1140,100,1400,700),(1210,392,1320,438))
cv2.imwrite('front.png',front); cv2.imwrite('mirror.png',mirror)
