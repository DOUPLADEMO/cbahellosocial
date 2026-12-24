import cv2,numpy as np,sys
def cut(img,name,thr=14,noshadow=True,snow=False,gc=True,fill=0,base=0,ell=None):
    k=900/ img.shape[0]; im=cv2.resize(img,None,fx=k,fy=k,interpolation=cv2.INTER_AREA)
    h,w=im.shape[:2]; lab=cv2.cvtColor(im,cv2.COLOR_BGR2LAB).astype(np.float32)
    # háttér: oldalsávokból soronként interpolálva
    L=lab[:,:30].mean(1);R=lab[:,-30:].mean(1);t=np.linspace(0,1,w)[None,:,None]
    d=lab-(L[:,None]*(1-t)+R[:,None]*t)
    ch=np.hypot(d[...,1],d[...,2]); 
    m=(ch>thr)|(d[...,0]<-60) if not snow else (d[...,2]<-5)&(ch>4)
    m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_OPEN,np.ones((5,5)))
    n,lb,st,_=cv2.connectedComponentsWithStats(m); i=1+st[1:,4].argmax(); m=(lb==i).astype(np.uint8)
    cn,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); m[:]=0; cv2.drawContours(m,cn,-1,1,-1)
    if gc:
        g=np.full((h,w),cv2.GC_BGD,np.uint8); g[cv2.dilate(m,np.ones((19,19)))>0]=cv2.GC_PR_BGD; g[m>0]=cv2.GC_PR_FGD; g[cv2.erode(m,np.ones((25,25)))>0]=cv2.GC_FGD
        cv2.grabCut(im,g,None,np.zeros((1,65)),np.zeros((1,65)),6,cv2.GC_INIT_WITH_MASK); m=((g==1)|(g==3)).astype(np.uint8)
        n,lb,st,_=cv2.connectedComponentsWithStats(m); m=(lb==1+st[1:,4].argmax()).astype(np.uint8)
    if fill:
        cn,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); H_=cv2.morphologyEx(m,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(fill,fill))); cn,_=cv2.findContours(H_,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); m[:]=0; cv2.drawContours(m,cn,-1,1,-1)
    if base:
        y=np.where(m.any(1))[0]; y=int(y[0]+(y[-1]-y[0])*.94); S=cv2.cvtColor(im,cv2.COLOR_BGR2HSV); m[y:]&=((S[y:,:,1]>base)&(S[y:,:,2]>70)).astype(np.uint8)
        m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((9,9))); m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((9,9)))
        o=cv2.morphologyEx(np.pad(m,40),cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(61,61)))[40:-40,40:-40]; m[y:]=o[y:]
        n,lb,st,_=cv2.connectedComponentsWithStats(m); m=(lb==1+st[1:,4].argmax()).astype(np.uint8)
    if ell:
        m[:]=0
        for x,yy,rx,ry in ell: cv2.ellipse(m,(int(x*w),int(yy*h)),(int(rx*w),int(ry*h)),0,0,360,1,-1)
    a=cv2.resize(m*255,(img.shape[1],img.shape[0]),interpolation=cv2.INTER_CUBIC); s=img.shape[0]/900
    a=cv2.GaussianBlur(a,(0,0),2.2*s); a=np.clip((a.astype(np.float32)-140)*2.6,0,255).astype(np.uint8)
    ys,xs=np.where(a>8); y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1
    # perem-szín visszahúzása a tárgy belsejéből
    e=cv2.erode((a>250).astype(np.uint8),np.ones((3,3)),iterations=int(3*s)); 
    blur=cv2.GaussianBlur(img.astype(np.float32)*e[...,None],(0,0),5*s)/np.maximum(cv2.GaussianBlur(e.astype(np.float32),(0,0),5*s),1e-3)[...,None]
    w_=cv2.GaussianBlur(e.astype(np.float32),(0,0),1.2*s)[...,None]; c=img*w_+blur*(1-w_)
    o=np.dstack([c.clip(0,255).astype(np.uint8),a])[y0:y1,x0:x1]
    if o.shape[0]>1150: q=1150/o.shape[0]; o=cv2.resize(o,None,fx=q,fy=q,interpolation=cv2.INTER_AREA)
    cv2.imwrite(f's_{name}.png',o); print(name,o.shape)
if __name__=='__main__':
    im=cv2.imread('obj.png'); H,W=im.shape[:2]
    for i,n in enumerate(['citrom','pirítós'.replace('í','i').replace('ó','o'),'krumpli','hoember','hagyma','korte']):
        r,c=divmod(i,3); q=im[r*H//2:(r+1)*H//2,c*W//3:(c+1)*W//3]; q=q[30:-30,30:-30]; cv2.imwrite(f'raw_{n}.png',q)
        if n!='hoember': cut(q,n,thr=16 if n=='piritos' else 22,fill=61 if n=='piritos' else 0,base={'citrom':170,'hagyma':150,'krumpli':115,'korte':120}.get(n,0))

    im=cv2.imread('figs.png')
    for (x0,x1),n,f in zip([(440,1150),(1200,2000),(2060,2680)],['eper','keksz','kukorica'],[0,31,0]): cut(im[300:1200,x0:x1],n,thr=20,fill=f)
    a=cv2.imread('s_piritos.png',-1); cv2.imwrite('s_piritos.png',a[:-16])
    a=cv2.imread('s_eper.png',-1); A=a[...,3].copy(); h=A.shape[0]; b=(A[int(h*.24):]>128).astype(np.uint8); cn,_=cv2.findContours(b,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); c=max(cn,key=cv2.contourArea); hull=np.zeros_like(b); 
    k=cv2.morphologyEx(np.pad(b,120),cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(151,151)))[120:-120,120:-120]; add=(k>0)&(A[int(h*.24):]<250)
    rgb=a[...,:3].copy(); valid=(A>250).astype(np.uint8); fillc=cv2.inpaint(rgb,1-valid,5,cv2.INPAINT_TELEA); reg=np.zeros_like(A,bool); reg[int(h*.30):]=add[int(h*.30)-int(h*.24):]
    a[...,:3][reg]=fillc[reg]; al=A.copy(); al[reg]=255; al2=cv2.GaussianBlur(al,(0,0),1); al[reg]=al2[reg]; a[...,3]=al; cv2.imwrite('s_eper.png',a)
