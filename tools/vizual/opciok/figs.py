from lib import *
K=dict(eper=dict(hw=.33,gy=-.05,gw=.60,my=.17,mw=.075,ay=.06,ly=.38,lx=.075,bot=.5),
 keksz=dict(hw=.47,gy=-.10,gw=.74,my=.17,mw=.10,ay=.10,ly=.44,lx=.13,bot=.49),
 kukorica=dict(hw=.37,gy=-.12,gw=.68,my=.13,mw=.085,ay=.06,ly=.44,lx=.11,bot=.49))
def figure(c,kind,cx,cy,h,g=1,m=1,al=1,ar=1,legs=1,wave=0,rot=0,sx=1,sy=1,step=0,lw=None,sil=None):
    """cy = a test közepe; legs=0..1 láb hossza; a talaj a test alatt (LEG*h)"""
    k=K[kind]; w=(lw or 11)/h*1.0; col=INK if not sil else sil
    c.save(); c.translate(cx,cy); c.rotate(rot); c.scale(h*sx,h*sy); hw=k['hw']
    if legs>0:
        L=.27*legs; y=k['ly']
        for s in(-1,1):
            x=s*k['lx']; b=k['bot']+L; lift=max(0,s*step)*.07
            ink(c,[(x,y),(x+s*.015,(y+b)/2),(x+s*.005,b-.02-lift)],1,w,col)
            if legs>.6: ink(c,[(x+s*.005,b-.02-lift),(x+s*.05,b-.045-lift),(x+s*.115,b-.02-lift),(x+s*.09,b+.008-lift),(x+s*.005,b-.005-lift)],1,w,col)
    if al>0:
        ink(c,[(-hw+.05,k['ay']),(-hw-.13,k['ay']+.09),(-hw-.10,k['ay']+.19),(-hw+.035,k['ay']+.20)],al,w,col)
    if ar>0:
        q=.10*wave; X,Y=hw+.17+q,k['ay']-.27+abs(q)*.3
        ink(c,[(hw-.05,k['ay']+.02),(hw+.11,k['ay']+.03),(hw+.15+q*.4,k['ay']-.1),(X,Y)],ar,w,col)
        if ar>.95: dot(c,X,Y,w*1.9,col)
    c.restore()
    if al>=1 and not sil:
        c.save(); c.translate(cx,cy); c.rotate(rot); c.scale(h*sx,h*sy); c.restore()
    put(c,f'{HERE}s_{kind}.png',cx,cy,h,rot,sx=sx,sy=sy)
    c.save(); c.translate(cx,cy); c.rotate(rot); c.scale(h*sx,h*sy)
    if al>=.95: dot(c,-hw+.045,k['ay']+.20,w*1.9,col)
    if g>0: glasses(c,0,k['gy'],k['gw'],rot=-.05,draw=None if g>=1 else g)
    if m>0: a=k['mw']; ink(c,[(-a,k['my']),(-a*.45,k['my']+a*.5),(a*.35,k['my']+a*.52),(a,k['my']-a*.1)],m,w,col)
    c.restore()
