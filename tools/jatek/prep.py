"""Brandfotókból textúra + sziluettprofil a 3D testekhez. Futtatás: python3 tools/jatek/prep.py"""
from PIL import Image
import numpy as np, cv2, json, os
H=os.path.dirname(os.path.abspath(__file__)); R=H+'/../../'
O=R+'tools/vizual/opciok/'; B=R+'site/boltpolc/img/'; K=R+'content/img/brand/'
prof={}
def load(p,mx):
    im=Image.open(p).convert('RGBA'); a=np.array(im); m=a[...,3]>128
    ys,xs=np.where(m); a=a[ys.min():ys.max()+1,xs.min():xs.max()+1]
    k=min(1,mx/max(a.shape[:2])); return cv2.resize(a,(round(a.shape[1]*k),round(a.shape[0]*k)),interpolation=cv2.INTER_AREA)
def bleed(a):
    """szélszín kifuttatása az átlátszó részre, hogy ne legyen csík a test oldalán"""
    m=(a[...,3]>235).astype(np.uint8); m=cv2.erode(m,np.ones((5,5),np.uint8))
    d,lab=cv2.distanceTransformWithLabels(1-m,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL)
    ys,xs=np.where(m>0); lut=np.zeros((lab.max()+1,2),int); lut[lab[ys,xs]]=np.c_[ys,xs]
    s=lut[lab]; return a[s[...,0],s[...,1],:3]
def rows(m,n=48):
    h,w=m.shape; out=[]
    for j in range(n+1):
        y=min(h-1,int(round(j/n*(h-1)))); x=np.where(m[y])[0]
        out.append([x.min()/w,(x.max()+1)/w] if len(x) else [.5,.5])
    o=np.array(out); 
    for _ in range(2): o[1:-1]=(o[:-2]+2*o[1:-1]+o[2:])/4
    return [[round(float(v),4) for v in r] for r in o]
def save(name,rgb,q=86): Image.fromarray(rgb).save(f'{H}/tex/{name}.webp',quality=q,method=6)
def body(name,path,mx=512,crop=None):
    a=load(path,mx)
    if crop is not None: a=a[int(crop*a.shape[0]):]
    rgb=bleed(a); m=a[...,3]>128; save(name,rgb); h,w=m.shape; prof[name]=dict(a=round(w/h,4),r=rows(m)); print(name,w,h)
for n in['keksz','kukorica','citrom','hagyma','krumpli','piritos']: body(n,O+f's_{n}.png')
body('korte',O+'s_korte.png')
# eper: levél le, a test tetejét a lentebbi héjból tükrözzük
a=load(O+'s_eper.png',620); h,w=a.shape[:2]; rgb=bleed(a).copy(); cut=int(.215*h); end=int(.315*h)
hsv=cv2.cvtColor(rgb,cv2.COLOR_RGB2HSV); 
for y in range(cut,end): rgb[y]=rgb[min(h-1,2*end-y)]
g=cv2.inRange(hsv,(22,60,20),(95,255,255)); g[:end]=0; g[int(.45*h):]=0
g=cv2.morphologyEx(g,cv2.MORPH_OPEN,np.ones((9,9),np.uint8)); g=cv2.dilate(g,np.ones((9,9),np.uint8))
rgb=cv2.inpaint(rgb,g,7,cv2.INPAINT_TELEA); m=a[...,3]>128; m=m[cut:]; rgb=rgb[cut:]
r=np.array(rows(m)); n=len(r)-1; wide=r[int(.34*n)]
for j in range(int(.34*n)):
    t=1-j/(.34*n); s=max(0,1-t**2.3)**.5; c=wide.mean(); r[j]=[c-(c-wide[0])*s,c+(wide[1]-c)*s]
save('eper',rgb); prof['eper']=dict(a=round(m.shape[1]/m.shape[0],4),r=[[round(float(v),4) for v in q] for q in r])
for n in['finomliszt','retesliszt','buzadara']: body(n,K+f'pack-{n}.png',640)
# álló kivágások (polcra, gyűjteni): alfával
for n in['boglyas','cernacska','csiga','eperlevel','eperszalag','tarhonya','borso','paradicsom','kukorica','szuper','finomliszt','retesliszt','buzadara']:
    a=load(B+n+'.webp',400); rgb=bleed(a); al=a[...,3:]
    Image.fromarray(np.concatenate([rgb,al],2)).save(f'{H}/tex/p_{n}.webp',quality=84,method=6)
    prof['p_'+n]=dict(a=round(a.shape[1]/a.shape[0],4),r=rows(a[...,3]>128))
# logó
for s,d in(('hello','logo'),('hello-feher','logow')):
    a=Image.open(R+f'site/assets/{s}.png').convert('RGBA'); a=a.crop(a.getbbox()); a.save(f'{H}/tex/{d}.webp',lossless=True); prof[d]=dict(a=round(a.width/a.height,4))
json.dump(prof,open(H+'/tex/prof.json','w'),separators=(',',':'))
