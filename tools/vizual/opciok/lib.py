"""HELLO! közös rajzkészlet: vektoros logó részekre bontva, lapos napszemüveg, rajzolt végtagok, hang, videóírás."""
import re, math, os, subprocess, wave, numpy as np, cairocffi as cairo
HERE = os.path.dirname(os.path.abspath(__file__)) + '/'
CREAM=(246,241,233); INK=(29,29,27); RED=(167,28,32); WHITE=(255,255,255); GREY=(118,112,103)
ASSETS='/home/claude/cbahellosocial/site/assets/'
def rgb(c): return [v/255 for v in c]
def cl(t): return 0. if t<0 else 1. if t>1 else t
def eo(t): return 1-(1-cl(t))**3
def eio(t): t=cl(t); return t*t*(3-2*t)
def back(t,s=1.9): t=cl(t)-1; return max(.002,t*t*((s+1)*t+s)+1)
# ---- logó
def _parse():
    svg=open('/home/claude/work/red.svg').read(); out=[]
    for d in re.findall(r' d="([^"]+)"',svg):
        tk=d.split(); i=0; ops=[]
        while i<len(tk):
            k=tk[i]; n={'M':2,'L':2,'C':6,'Z':0}[k]; ops.append((k,[float(v) for v in tk[i+1:i+1+n]])); i+=1+n
        out.append(ops)
    return out
_P=_parse()
def _bb(o):
    v=[a for k,a in o if a]; xs=[x for a in v for x in a[0::2]]; ys=[y for a in v for y in a[1::2]]
    return min(xs),min(ys),max(xs),max(ys)
BOX=[_bb(o) for o in _P]
# indexek: 0 buborék, 1 nagy pötty, 2 '!' szára, 3 e, 4 o, 5 l2, 6 l1, 7 H, 8 mosoly, 9 '!' pont, 10 kis pötty
NAME=dict(bub=[0],d1=[1],d2=[10],H=[7],e=[3],l1=[6],l2=[5],o=[4],ex=[2,9],smile=[8])
ALL=list(NAME)
LCX,LCY=(BOX[0][0]+BOX[0][2])/2,(BOX[0][1]+BOX[0][3])/2; LW=BOX[0][2]-BOX[0][0]
def path(c,ops):
    for k,a in ops:
        if k=='M': c.move_to(*a)
        elif k=='L': c.line_to(*a)
        elif k=='C': c.curve_to(*a)
        else: c.close_path()
def logo(c,cx,cy,w,parts=ALL,inv=False,tf=None,rot=0,red=RED,ink=WHITE,alpha=1):
    """tf: {rész:(skála, dx, dy, alfa)} — dx, dy logó-egységben"""
    c.save(); c.translate(cx,cy); c.rotate(rot); s=w/LW; c.scale(s,s); c.translate(-LCX,-LCY)
    for p in ALL:
        if p not in parts: continue
        sc,dx,dy,al=(tf or {}).get(p,(1,0,0,1))
        if sc<=0.001 or al<=0: continue
        b=[BOX[i] for i in NAME[p]]; mx=(min(q[0] for q in b)+max(q[2] for q in b))/2; my=(min(q[1] for q in b)+max(q[3] for q in b))/2
        c.save(); c.translate(mx+dx,my+dy); c.scale(sc,sc); c.translate(-mx,-my)
        col=red if p in('bub','d1','d2') else ink
        c.set_source_rgba(*rgb(col),al*alpha)
        for i in NAME[p]: path(c,_P[i])
        c.fill(); c.restore()
    c.restore()
# ---- napszemüveg (ugyanaz, mint a tools/vizual/hs.py-ban)
def _lens(c,x0,s):
    P=lambda x,y:(x0+s*x,y)
    c.move_to(*P(-.035,-.03)); c.line_to(*P(.475,-.03)); c.curve_to(*P(.475,.11),*P(.455,.23),*P(.37,.27))
    c.curve_to(*P(.29,.30),*P(.17,.30),*P(.105,.265)); c.curve_to(*P(.03,.225),*P(-.02,.10),*P(-.035,-.03)); c.close_path()
def _frame(c):
    c.move_to(-.045,-.075); c.curve_to(.05,-.05,.3,-.045,.5,-.045); c.curve_to(.7,-.045,.95,-.05,1.045,-.075)
    c.line_to(1.034,-.02); c.line_to(.56,.052); c.line_to(.44,.052); c.line_to(-.034,-.02); c.close_path()
def glasses(c,cx,cy,w,rot=0,color=(0,0,0),draw=None,sx=1):
    """draw=0..1: kirajzolás filccel, None: kész"""
    c.save(); c.translate(cx,cy); c.rotate(rot); c.scale(w*sx,w); c.translate(-.5,-.12)
    c.set_source_rgb(*rgb(color)); c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_line_join(cairo.LINE_JOIN_ROUND)
    fs=[lambda:_lens(c,0.,1),lambda:_lens(c,1.,-1),lambda:_frame(c)]
    if draw is None:
        for f in fs: f(); c.fill()
        t=1
    else:
        c.set_line_width(.022)
        for i,f in enumerate(fs):
            l=cl(draw*3.6-i)
            if l<=0: continue
            f(); c.set_dash([2.4*l,9]); c.stroke(); c.set_dash([])
            fl=cl((draw-.75)/.2)
            if fl>0: f(); c.set_source_rgba(*rgb(color),fl); c.fill(); c.set_source_rgb(*rgb(color))
        t=cl((draw-.85)/.15)
    if t>0:
        c.set_line_width(.03)
        for a,b in((-.03,-.10),(1.03,1.10)): c.move_to(a,-.01); c.line_to(a+(b-a)*t,-.01+.03*t); c.stroke()
    c.restore()
# ---- filcvonal
def ink(c,pts,p=1,w=11,color=INK):
    """Catmull-Rom görbe p arányig kirajzolva"""
    if p<=0: return
    P=[pts[0]]+list(pts)+[pts[-1]]; out=[]
    for i in range(1,len(P)-2):
        a,b,d,e=[np.array(q,float) for q in P[i-1:i+3]]
        for t in np.linspace(0,1,18,endpoint=False):
            out.append(.5*((2*b)+(-a+d)*t+(2*a-5*b+4*d-e)*t*t+(-a+3*b-3*d+e)*t**3))
    out.append(np.array(pts[-1],float)); out=np.array(out)
    L=np.r_[0,np.cumsum(np.hypot(*np.diff(out,axis=0).T))]; m=L<=L[-1]*p+1e-6
    c.set_source_rgb(*rgb(color)); c.set_line_width(w); c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_line_join(cairo.LINE_JOIN_ROUND)
    q=out[m]; c.move_to(*q[0]); [c.line_to(*v) for v in q[1:]]
    if len(q)==1: c.line_to(*q[0])
    c.stroke()
def dot(c,x,y,r,color=INK,a=1): c.set_source_rgba(*rgb(color),a); c.arc(x,y,max(r,.01),0,7); c.fill()
# ---- szöveg
FAM={'Black':('Fira Sans Black',0),'Bold':('Fira Sans',1),'Medium':('Fira Sans Medium',0)}
def text(c,x,y,s,size,wt='Black',color=INK,al='c',a=1,scale=1):
    """y = a kisbetűk közepe táján (x-magasság közép)"""
    f,b=FAM[wt]; c.select_font_face(f,cairo.FONT_SLANT_NORMAL,cairo.FONT_WEIGHT_BOLD if b else cairo.FONT_WEIGHT_NORMAL)
    c.set_font_size(size); e=c.text_extents(s); w=e[4]
    c.save(); c.translate(x,y); c.scale(scale,scale); c.move_to({'c':-w/2,'l':0,'r':-w}[al],size*.33)
    c.set_source_rgba(*rgb(color),a); c.show_text(s); c.restore(); return w
# ---- képek
_C={}
def sprite(f):
    if f not in _C:
        if f.endswith('.png'): _C[f]=cairo.ImageSurface.create_from_png(f)
        else: raise ValueError(f)
    return _C[f]
def put(c,f,cx,cy,h,rot=0,a=1,sx=1,sy=1):
    s=sprite(f); k=h/s.get_height()
    c.save(); c.translate(cx,cy); c.rotate(rot); c.scale(k*sx,k*sy); c.translate(-s.get_width()/2,-s.get_height()/2)
    c.set_source_surface(s); c.get_source().set_filter(cairo.FILTER_BEST if k<.6 else cairo.FILTER_GOOD); c.paint_with_alpha(a); c.restore()
def shadow(c,x,y,rx,a=.16):
    c.save(); c.translate(x,y); c.scale(rx,rx*.13); g=cairo.RadialGradient(0,0,0,0,0,1)
    for t in(0,.5,1): g.add_color_stop_rgba(t,.35,.28,.2,a*(1-t)**1.4)
    c.set_source(g); c.arc(0,0,1,0,7); c.fill(); c.restore()
def chains(c,cx,y,h=52,a=1):
    n=[('cba',158),('prima',165),('privat',265)]; k=h/96; g=44; W=sum(w*k for _,w in n)+2*g; x=cx-W/2
    for f,w in n: put(c,ASSETS+f+'.png',x+w*k/2,y,h,a=a); x+=w*k+g
def surf(W,H,bg=CREAM):
    s=cairo.ImageSurface(cairo.FORMAT_RGB24,W,H); c=cairo.Context(s); c.set_antialias(cairo.ANTIALIAS_BEST)
    c.set_source_rgb(*rgb(bg)); c.paint(); return s,c
def arr(s):
    s.flush(); W,H=s.get_width(),s.get_height()
    return np.ndarray((H,s.get_stride()//4,4),np.uint8,s.get_data())[:,:W,2::-1]
def save(s,name,q=93):
    from PIL import Image; Image.fromarray(np.ascontiguousarray(arr(s))).save(HERE+f'img/{name}.jpg',quality=q,subsampling=0)
def ai(c,W,H,s='AI-val készült kép',color=GREY): text(c,56,H-60,s,30,'Medium',color,'l')
# ---- hang
SR=44100
def mar(f,d=.9,a=.5):
    t=np.arange(int(SR*d))/SR
    return a*(np.sin(2*np.pi*f*t)*np.exp(-t*6)+.35*np.sin(2*np.pi*f*3.93*t)*np.exp(-t*18)+.12*np.sin(2*np.pi*f*9.5*t)*np.exp(-t*40))
def bass(f,d=.45,a=.5):
    t=np.arange(int(SR*d))/SR; return a*np.tanh(1.6*np.sin(2*np.pi*f*t))*np.exp(-t*5)*np.minimum(1,t*200)
def pop(f=420,a=.55):
    t=np.arange(int(SR*.12))/SR; return a*np.sin(2*np.pi*(f*t+f*3*t*t))*np.exp(-t*30)
def snap(a=.3):
    n=int(SR*.09); x=np.random.default_rng(3).normal(0,1,n); x=np.diff(x,prepend=0); return a*x*np.exp(-np.arange(n)/SR*70)*.6
def shk(a=.07):
    n=int(SR*.05); x=np.diff(np.random.default_rng(5).normal(0,1,n),prepend=0); return a*x*np.exp(-np.arange(n)/SR*90)
def felt(d=.4,a=.10):
    n=int(SR*d); x=np.random.default_rng(9).normal(0,1,n); x=np.convolve(x,np.ones(6)/6,'same'); e=.6+.4*np.sin(np.arange(n)/SR*2*np.pi*11)
    return a*x*e*np.minimum(1,np.minimum(np.arange(n),n-np.arange(n))/900)
def key(a=.25): return snap(a)*.8
def whoosh(d=.35,a=.12):
    n=int(SR*d); x=np.convolve(np.random.default_rng(2).normal(0,1,n),np.ones(12)/12,'same'); return a*2*x*np.sin(np.linspace(0,np.pi,n))**2
CH=[(130.8,(523.3,659.3,784)),(110,(440,523.3,659.3)),(87.3,(440,523.3,698.5)),(98,(493.9,587.3,784))]
def groove(total,bpm=112,t0=0,end=None,lead=True):
    b=60/bpm; ev=[]; end=end or total-.6; i=0
    while t0+i*b/2<end:
        t=t0+i*b/2; r,ch=CH[(i//8)%4]
        if i%4==0: ev.append((t,bass(r,a=.42)))
        if i%8==6: ev.append((t,bass(r*1.5,a=.3)))
        if i%4==2: ev.append((t,snap(.2)))
        ev.append((t,shk(.05 if i%2==0 else .09)))
        if lead and i%8 in(0,3,6): ev.append((t,mar(ch[(0,3,6).index(i%8)],a=.2)))
        i+=1
    return ev
def sting(t): return [(t,mar(f,1.6,.32)) for f in(523.3,659.3,784)]+[(t,bass(130.8,.9,.5)),(t+.14,mar(1046.5,1.6,.3))]
def render(name,total,frame,events,W=1080,H=1920,fps=30,bg=CREAM,stills=None):
    if stills is not None:
        out=[]
        for t in stills:
            s,c=surf(W,H,bg); frame(c,t); out.append(np.ascontiguousarray(arr(s)))
        return out
    a=np.zeros(int(SR*total)+3*SR)
    for t,x in events: i=int(t*SR); a[i:i+len(x)]+=x[:max(0,len(a)-i)]
    a=a[:int(SR*total)]; f=int(SR*.35); a[-f:]*=np.linspace(1,0,f); a=np.tanh(a/max(1e-6,np.abs(a).max())*1.3)*.82
    wv=HERE+f'tmp/{name}.wav'
    with wave.open(wv,'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((a*32767).astype('<i2').tobytes())
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(fps),'-i','-','-i',wv,'-af','loudnorm=I=-16:TP=-1.5','-ar','44100',
      '-c:v','libx264','-preset','fast','-crf','19','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-vf','scale=out_color_matrix=bt709','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',HERE+f'video/{name}.mp4'],stdin=subprocess.PIPE)
    for i in range(round(total*fps)):
        s,c=surf(W,H,bg); frame(c,i/fps); p.stdin.write(np.ascontiguousarray(arr(s)).tobytes())
    p.stdin.close(); p.wait(); print('ok',name,p.returncode)
