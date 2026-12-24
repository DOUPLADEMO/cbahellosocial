from figs import *
from lib import _P
import cv2
W,H=1080,1350
def corner(c,W=W): logo(c,W-130,112,150)
def build(c,n,cx=540,cy=600,w=640):
    P=[['d2','d1'],['d2','d1','bub'],['d2','d1','bub','smile'],['d2','d1','bub','smile'],['d2','d1','bub','smile','H','l1','l2','ex'],ALL][n]
    logo(c,cx,cy,w,P)
    if n==3: glasses(c,cx,cy-40*w/640,w*.66)
def main():
    for n in range(6):
        s,c=surf(W,H); build(c,n,cy=620); save(s,f'epul_{n+1}')
    # piros arc
    s,c=surf(W,H,RED); glasses(c,540,520,720); c.save(); c.translate(540,905); c.scale(4.6,4.6); c.translate(-167,-164); c.set_source_rgb(1,1,1); path(c,_P[8]); c.fill(); c.restore(); save(s,'piros_arc')
    # óriás, kifutó szemüveg
    s,c=surf(W,H); glasses(c,840,560,1750,-.06); save(s,'kifuto')
    # köszönések
    s,c=surf(W,H)
    for i,t in enumerate(['Szia.','Csá.','Jó napot.']):
        y=330+i*190; w=text(c,110,y,t,150,al='l'); r=np.random.default_rng(i+4).uniform(-7,7,5)
        ink(c,[(92,y+18+r[0]),(110+w*.3,y+6+r[1]),(110+w*.65,y+16+r[2]),(128+w,y+4+r[3])],1,13,RED)
    logo(c,330,985,440); save(s,'koszonesek')
    # tárgyak
    G=dict(citrom=(.492,.50,.43,0),piritos=(.50,.47,.46,-.05),krumpli=(.508,.47,.46,.04),hoember=(.494,.335,.31,0),hagyma=(.50,.50,.50,-.04),korte=(.508,.45,.335,.05))
    for n,(x,y,w,r) in G.items():
        im=cv2.cvtColor(cv2.resize(cv2.imread(f'raw_{n}.png'),(1356,1366),interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2BGRA)
        x0=int(x*1356-540); im=np.ascontiguousarray(im[8:1358,x0:x0+1080]); im[...,3]=255
        q=cairo.ImageSurface(cairo.FORMAT_RGB24,W,H,im,W*4); s,c=surf(W,H); c.set_source_surface(q); c.paint()
        glasses(c,540,y*1366-8,w*1356/1.2,r); corner(c); ai(c,W,H); save(s,f'targy_{n}')
    # egy kilóg
    s,c=surf(W,H); text(c,80,150,'Egy kilóg a sorból.',84,al='l'); corner(c)
    for i,(n,h) in enumerate([('hagyma',270),('citrom',285),('korte',320),('krumpli',285),('piritos',265),('hagyma',270),('citrom',285),('korte',320),('krumpli',285)]):
        x=220+320*(i%3); b=545+345*(i//3); shadow(c,x+6,b-3,120,.3); put(c,f'{HERE}s_{n}.png',x,b-h/2,h)
        if i==4: glasses(c,x,b-160,205,-.05)
    ai(c,W,H); save(s,'egy_kilog')
    # lapozós: egy szemüveg három dián át
    for i,t in enumerate(['Valaki','hamarosan','köszön.']):
        s,c=surf(W,H); glasses(c,1620-i*1080,520,2500,0); text(c,540,1130,t,120); save(s,f'lapozos_{i+1}')
    # visszaszámláló story
    for n in(3,2,1):
        s,c=surf(1080,1920); text(c,540,820,str(n),1000,color=RED); 
        glasses(c,{3:545,2:530,1:560}[n],{3:600,2:600,1:600}[n],620,{3:-.05,2:.05,1:-.03}[n],color=(0,0,0))
        text(c,540,1330,'Már csak ennyit alszunk.' if n>1 else 'Holnap találkozunk.',64,'Bold'); logo(c,540,1530,210); save(s,f'visszaszamlalo_{n}')
    # sziluettek
    s,c=surf(W,H); text(c,80,150,'Ki kicsoda?',92,al='l'); corner(c)
    for k,x,h in(('eper',190,280),('keksz',535,235),('kukorica',885,262)):
        t=cairo.ImageSurface(cairo.FORMAT_ARGB32,W,H); d=cairo.Context(t); yb=1000-(.27+K[k]['bot'])*h; figure(d,k,x,yb,h,sil=INK,g=0,m=0,lw=9)
        c.set_source_rgb(*rgb(INK)); c.mask_surface(t); shadow(c,x,1005,120,.3)
        c.save(); c.translate(x,yb); glasses(c,0,K[k]['gy']*h,K[k]['gw']*h,-.05,color=CREAM); c.restore()
    save(s,'sziluett')
    # figura-építős lapozó
    for i,t in enumerate(['Végy egy epret.','Szemüveget rá!','Kezet, lábat is.','Helló, eper!']):
        s,c=surf(W,H); text(c,80,150,t,92,al='l'); h=560; G=1180
        L=(.27 if i>1 else 0)
        cy=G-(K['eper']['bot']+L)*h; shadow(c,540,G+4,190 if i<2 else 150,.32)
        figure(c,'eper',540,cy,h,g=i>0,m=i>0,al=i>1,ar=i>1,legs=i>1,wave=.6 if i==3 else -.5,rot=.05 if i==3 else 0,lw=13)
        corner(c); ai(c,W,H); save(s,f'eper_epul_{i+1}')
def glass_set():
    SUN=(247,181,0)
    # Köszönünk: az ö-k pöttyei helyén szemüveg
    s,c=surf(W,H); c.select_font_face('Fira Sans Black'); c.set_font_size(395)
    for n,(word,rot) in enumerate((('ko',-.07),('szo',.05),('nunk.',-.04))):
        y=430+n*360; c.set_source_rgb(*rgb(RED)); c.move_to(70,y); c.show_text(word); k=len(word)-1 if n<2 else 1
        a=c.text_extents(word[:k])[4]; b=c.text_extents(word[:k+1])[4]; glasses(c,70+(a+b)/2,y-272,222,rot)
    save(s,'koszonunk')
    # Nap + szemüveg = napszemüveg
    for i,t in enumerate(['Nap.','Szemüveg.','Napszemüveg.']):
        s,c=surf(W,H)
        if i!=1: dot(c,540,560,300,SUN)
        if i>0: glasses(c,540,520,560,-.05)
        if i==2: ink(c,[(450,700),(505,738),(575,738),(630,690)],1,17)
        text(c,540,1100,t,130); save(s,f'nap_szemuveg_{i+1}')
    # minta
    s,c=surf(W,H)
    for r in range(8):
        for q in range(5):
            X=108+216*q; Y=90+168*r; me=(r,q)==(4,3)
            glasses(c,X,Y,140,(-.55 if me else 0))
    save(s,'minta')
    # szmájli
    s,c=surf(W,H); c.save(); c.translate(540,640); c.rotate(-math.pi/2+math.pi/2)
    c.restore(); glasses(c,440,640,520,math.pi/2,color=INK); c.set_line_cap(1); c.set_line_width(62); c.set_source_rgb(*rgb(INK)); c.arc(560,640,235,-.95,.95); c.stroke(); save(s,'szmajli')
    # apró a nagy térben
    s,c=surf(W,H); glasses(c,540,1010,150); c.set_source_rgb(*rgb(INK)); c.set_line_width(5); c.move_to(0,1032); c.line_to(1080,1032); c.stroke(); text(c,540,1140,'Figyelünk ám.',58,'Bold'); save(s,'apro')
    # páros: mindenkinek jut
    s,c=surf(W,H); 
    for i,(w_,r) in enumerate([(200,-.08),(330,.05),(470,-.04),(640,.03),(860,0)]): glasses(c,540,150+[0,120,280,480,745][i],w_,r)
    text(c,540,1240,'Közeledünk.',90); save(s,'kozeledunk')
    # matrica átlátszó háttérrel
    for n,col in(('fekete',(0,0,0)),):
        t=cairo.ImageSurface(cairo.FORMAT_ARGB32,1400,560); d=cairo.Context(t); glasses(d,700,235,1120,color=col); t.write_to_png(HERE+f'img/matrica_{n}.png')
if __name__=='__main__': 
    from lib import _P
    main()
    glass_set()
