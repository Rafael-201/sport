import cv2, numpy as np, json
im=cv2.imread('src.png'); H,W=im.shape[:2]
hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV); V=hsv[...,2]
def fix(m, band):
    y0,y1=band; k=cv2.getStructuringElement(cv2.MORPH_RECT,(3,25))
    part=m[y0:y1].copy(); part=cv2.morphologyEx(part,cv2.MORPH_CLOSE,k); m=m.copy(); m[y0:y1]|=part; return m
front=fix(cv2.imread('front.png',0),(390,490)); mirror=fix(cv2.imread('mirror.png',0),(340,460))
cv2.imwrite('front.png',front); cv2.imwrite('mirror.png',mirror)
def poly(pts):
    m=np.zeros((H,W),np.uint8); cv2.fillPoly(m,[np.array(pts,np.int32)],255); return m
def mirror_x(pts,c): return [(2*c-x,y) for x,y in pts]
C=835
R={}
# --- face ---
dl=[(712,168),(772,160),(790,196),(776,262),(722,262),(708,215)]
R['f_delts']=(poly(dl)|poly(mirror_x(dl,C)))&front
ch=[(776,172),(894,172),(906,200),(900,258),(835,266),(770,258),(764,200)]
R['f_chest']=poly(ch)&front
bi=[(700,250),(774,256),(772,334),(700,334)]
R['f_biceps']=(poly(bi)|poly(mirror_x(bi,C)))&front
fa=[(688,334),(757,334),(757,445),(688,445)]
R['f_forearms']=(poly(fa)|poly(mirror_x(fa,C)))&front
legs=np.zeros((H,W),np.uint8); legs[455:,:]=255
skin=cv2.imread('skin.png',0)
yy=np.arange(H)[:,None]; xx=np.arange(W)[None,:]
legs=((yy>=466)&((yy>495)|(skin>0))&((yy>=520)|((xx>=748)&(xx<=922)))).astype(np.uint8)*255
R['f_legs']=legs&front
# --- miroir (dos) ---
CM=1259
rd=[(1180,205),(1222,200),(1230,240),(1224,262),(1180,262),(1176,240)]
R['m_delts']=(poly(rd)|poly(mirror_x(rd,CM)))&mirror
bk=[(1222,196),(1296,196),(1312,240),(1306,300),(1302,356),(1216,356),(1212,300),(1206,240)]
R['m_back']=poly(bk)&mirror
tr=[(1168,262),(1216,262),(1214,338),(1168,338)]
R['m_triceps']=(poly(tr)|poly(mirror_x(tr,CM)))&mirror
mf=[(1158,338),(1205,338),(1204,432),(1158,432)]
R['m_forearms']=(poly(mf)|poly(mirror_x(mf,CM)))&mirror
ml=np.zeros((H,W),np.uint8); ml[432:,:]=255
ml=((yy>=436)&((yy>455)|(skin>0))&((yy>=470)|((xx>=1205)&(xx<=1315)))).astype(np.uint8)*255
R['m_legs']=ml&mirror
for k,v in R.items(): cv2.imwrite(f'r_{k}.png',v)
SESS={'pecs':['f_chest','f_delts','m_triceps'],'dos':['m_back','m_delts','f_biceps','f_forearms','m_forearms'],'jambes':['f_legs','m_legs']}
COL={'pecs':(80,120,255),'dos':(255,160,60),'jambes':(90,230,120)}
ov=im.copy()
for s,ks in SESS.items():
    m=np.zeros((H,W),np.uint8)
    for k in ks: m|=R[k]
    cv2.imwrite(f's_{s}.png',m)
    ov[m>0]=(0.45*ov[m>0]+0.55*np.array(COL[s])).astype(np.uint8)
cv2.imwrite('reg_front.png',cv2.resize(ov[30:880,660:1010],None,fx=1.2,fy=1.2))
cv2.imwrite('reg_mirror.png',cv2.resize(ov[100:700,1140:1400],None,fx=1.6,fy=1.6))
