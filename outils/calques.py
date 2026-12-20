# Calques de la scène sport : image de base, version sombre, muscles éclairés par séance,
# mannequin de face pour la séance dos (posé au-dessus de la ligne), contours cliquables.
# À lancer après regions.py (qui écrit s_<séance>.png, front.png, mirror.png).
import cv2, numpy as np, json, sys
from PIL import Image
OUT=sys.argv[1] if len(sys.argv)>1 else 'assets/'
im=cv2.imread('src.png'); H,W=im.shape[:2]; rgb=cv2.cvtColor(im,cv2.COLOR_BGR2RGB)
def save(arr,name,q=84,alpha=None):
    if alpha is None: Image.fromarray(arr).save(OUT+name,quality=q,method=6)
    else: Image.fromarray(np.dstack([arr,alpha]),'RGBA').save(OUT+name,quality=q,method=6,alpha_quality=90)
save(rgb,'mannequin.webp',86)
hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV).astype(np.float32); hsv[...,1]*=0.55; hsv[...,2]*=0.30
sombre=cv2.cvtColor(cv2.cvtColor(hsv.astype(np.uint8),cv2.COLOR_HSV2BGR),cv2.COLOR_BGR2RGB)
save(sombre,'mannequin-sombre.webp',80)
sil=cv2.GaussianBlur(cv2.imread('front.png',0)|cv2.imread('mirror.png',0),(0,0),1.1).astype(np.float32)/255
lit={}
for s in ('pecs','dos','jambes'):
    m=cv2.imread(f's_{s}.png',0)
    soft=cv2.GaussianBlur(cv2.dilate(m,np.ones((9,9),np.uint8)),(0,0),5).astype(np.float32)/255  # coupures douces à l'intérieur du corps
    a=np.clip(soft*sil*1.15,0,1)                                                                  # bord extérieur net (silhouette)
    lit[s]=a; save(rgb,f'muscles-{s}.webp',86,(a*255).astype(np.uint8))
front=cv2.GaussianBlur(cv2.imread('front.png',0),(0,0),1.0).astype(np.float32)/255
a=lit['dos'][...,None]
state=(rgb*a+sombre*(1-a)).astype(np.uint8)
save(state,'dos-devant.webp',86,(front*255).astype(np.uint8))
