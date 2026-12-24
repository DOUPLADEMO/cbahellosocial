from figs import *
import sys
B=60/112
SUN=(247,181,0)
def end(c,t,line='Hamarosan.',y=760,w=600):
    if t<=0: return
    logo(c,540,y,w*back(t/.35))
    a=eo((t-.35)/.3); text(c,540,y+400+30*(1-a),line,104,a=a); chains(c,540,y+545,58,eo((t-.6)/.3))
def ailab(c): text(c,540,1530,'AI-val készült képekkel',34,'Medium',GREY)
STILL=None
def R(name,total,frame,ev): return render(name,total,frame,ev,stills=STILL)

def epul():
    L=['H','e','l1','l2','o','ex']; T0=4.1
    def f(c,t):
        tf={}; pop_=lambda a:(back((t-a)/.3) if t>a else 0,0,0,1)
        tf['d2']=pop_(.2); tf['d1']=pop_(.5); tf['bub']=(back((t-.9)/.4,1.4) if t>.9 else 0,0,0,1); tf['smile']=pop_(1.6)
        for i,p in enumerate(L):
            q=cl((t-T0-i*.15)/.3); tf[p]=(1 if q>0 else 0,0,-160*(1-back(q,1.3)) if q>0 else 0,cl(q*4))
        cy=800-60*eio((t-5.5)/.4); rot=0
        if 2.7<t<3.7: rot=.07*math.sin((t-2.7)*2*math.pi/1.0)
        if 5.05<t<5.5: rot=.04*math.sin((t-5.05)*14)*(5.5-t)/.45
        logo(c,540,cy,680,tf=tf,rot=rot)
        if 2.1<t<4.2:
            y=cy-45-900*(1-eo((t-2.1)/.35)) if t<2.6 else cy-45+(-26*math.sin(math.pi*cl((t-2.45)/.2)) if t<2.65 else 0)
            r=rot
            if t>3.7: u=(t-3.7)/.45; y-=1500*u*u; r+=u*.9
            glasses(c,540+(260*(cl((t-3.7)/.45))**1 if t>3.7 else 0),y,450,r)
        a=eo((t-5.8)/.3); text(c,540,1160,'Hamarosan.',104,a=a); chains(c,540,1305,58,eo((t-6.1)/.3))
    ev=[(.2,pop(500)),(.5,pop(420)),(.95,pop(240,.7)),(1.6,mar(784)),(2.4,snap(.5)),(2.4,bass(130.8)),(3.7,whoosh(.45,.2))]+[(T0+.12+i*.15,mar(x,a=.45)) for i,x in enumerate((523.3,587.3,659.3,784,880,1046.5))]+sting(5.5)
    return R('01_epul_a_logo',7.8,f,ev)

def gepeles():
    # (kezdet, szöveg) szakaszok
    seq=[]; t=.5; ev=[]
    for w in('Szia','Csá','Jó napot'):
        for i in range(1,len(w)+1): seq.append((t,w[:i])); ev.append((t,key(.35))); t+=.10
        t+=.55
        for i in range(len(w)-1,-1,-1): seq.append((t,w[:i])); ev.append((t,key(.16))); t+=.045
        t+=.22
    tD=t; tE=tD+1.5
    ev+=[(tD+.15*i+.45*j,pop(500+60*i,.18)) for j in range(3) for i in range(3)]+[(tE,pop(240,.7))]+sting(tE+.12)
    def f(c,t):
        s=''
        for a,w in seq:
            if t>=a: s=w
        if t<tE:
            c.select_font_face('Fira Sans Black'); c.set_font_size(130); tw=c.text_extents(s)[4]; w=max(300,tw+190); x=540-w/2; y=690; h=250
            q=back(t/.35) ; c.save(); c.translate(540,815); c.scale(q,q); c.translate(-540,-815)
            c.new_sub_path(); r=92
            for ax,ay,a0 in((x+w-r,y+r,-90),(x+w-r,y+h-r,0),(x+r,y+h-r,90),(x+r,y+r,180)): c.arc(ax,ay,r,math.radians(a0),math.radians(a0+90))
            c.close_path(); c.set_source_rgb(1,1,1); c.fill(); dot(c,x+75,y+h+34,28,WHITE); dot(c,x+30,y+h+88,16,WHITE)
            if t<tD:
                text(c,x+95,818,s,130,al='l')
                if (t*1.9)%1<.55 or s: c.set_source_rgb(*rgb(RED)); c.rectangle(x+95+tw+8,760,8,112); c.fill()
            else:
                for i in range(3): dot(c,540+(i-1)*62,815-22*max(0,math.sin((t-tD)*2*math.pi/.45*.5-i*.7)),20,INK)
            c.restore()
        else: end(c,t-tE,'Hamarosan.')
    return R('02_gepeles',tE+2.6,f,ev)

def targyak():
    O=[('citrom',760,.50,.68),('piritos',720,.47,.62),('krumpli',760,.42,.70),('hagyma',680,.52,.62),('korte',830,.47,.50)]; D=2*B; n=len(O); T=.35
    GY=820
    tE=T+n*D+D
    def f(c,t):
        k=(t-T)/D; 
        for i,(o,h,gy,gw) in enumerate(O):
            u=k-i
            if u<-.0 or u>1.25: continue
            s_=sprite(f'{HERE}s_{o}.png'); 
            x=540+1100*(1-back(u/.32,1.1)) if u<1 else 540-1200*((u-1)/.25)**2
            sq=1-.05*math.sin(math.pi*cl((u-.22)/.22)); y=GY+(.5-gy)*h
            shadow(c,x,y+h/2+4,h*.36,.3); put(c,f'{HERE}s_{o}.png',x,y+h/2*(1-sq),h,sx=2-sq,sy=sq)
        W=[o[1]*o[3]*sprite(f'{HERE}s_{o[0]}.png').get_width()/sprite(f'{HERE}s_{o[0]}.png').get_height()*1.42 for o in O]
        i=min(max(int(k),0),n-1); w=W[i] if i==0 else W[i-1]+(W[i]-W[i-1])*eio((k-i)/.3)
        if k>=n: w=W[-1]+(560-W[-1])*eio((k-n)/.4)
        bump=0
        if 0<=k<n+.3: u=k-int(k); bump=-46*math.sin(math.pi*cl((u-.08)/.26))
        y0=GY-900*(1-eo(t/.35)) if t<.35 else GY
        if t<tE+.25: 
            u=cl((t-tE+.05)/.3); 
            glasses(c,540,y0+bump-1300*u*u,w,.05*math.sin(t*2*math.pi/(2*D)))
        if t<tE: ailab(c)
        else: end(c,t-tE-.05)
    ev=groove(tE,end=tE-.05)+[(T+i*D+.02,whoosh(.25,.12)) for i in range(n+1)]+[(T+i*D+.17,pop(360+40*i,.5)) for i in range(n)]+sting(tE+.1)
    return R('03_vandor_szemuveg',tE+2.4,f,ev)

def kukucs():
    N=12; total=N*B; E=1040
    def f(c,t):
        b=t/B
        def h():  # kiemelkedés 0..1
            if b<1: return 0
            if b<3: return .55*back((b-1)/.6)
            if b<4: return .55*(1-eo((b-3)/.4))
            if b<10: return back((b-5)/.6) if b>5 else 0
            return 1-eo((b-10)/.45) 
        k=h(); x=540; r=0
        if b<4.5: x=330
        elif b<10.6:
            x=700; r=.0
            if b>6.5: r=-.13*back((b-6.5)/.4)
            if b>7.5: r=-.13+.26*back((b-7.5)/.4)
            if b>8.5: r=.13-.13*back((b-8.5)/.4)
        glasses(c,x,E+130-265*k,470,r)
        c.set_source_rgb(*rgb(RED)); c.rectangle(0,E,1080,1920-E); c.fill()
        text(c,540,1290,'Ki az?',170,color=WHITE)
    ev=[(t,x) for t,x in groove(total+1,end=total-.01) if t<total]+[(1*B,pop(520,.5)),(3*B,pop(260,.4)),(5*B,pop(560,.6)),(6.5*B,mar(784)),(7.5*B,mar(988)),(8.5*B,mar(880)),(10*B,whoosh(.3,.2))]
    return R('04_kukucs_loop',total,f,ev)

def tanc():
    tE=16*B
    def gl(c,x,y,w,b,ph,col=(0,0,0)):
        u=b%1; side=1 if int(b)%2==ph%2 else -1
        glasses(c,x,y-abs(math.sin(math.pi*u))*w*.13,w,side*.16*math.cos(math.pi*cl(u*1.6)/2)**.5 if u<.62 else 0,color=col)
    def f(c,t):
        b=t/B
        if b<4: gl(c,540,840,620*back(t/.3),b,0)
        elif b<8:
            q=back((b-4)/.5,1.2)
            for i in(-1,0,1): gl(c,540,840+i*330*q,620-100*q,b,i+1)
        elif b<16:
            z=eo((b-8)/.5); u=eio((b-15.2)/.8)
            for r in range(9):
                for k in range(4):
                    X=540+(k-1.5)*262*z; Y=880+(r-4)*205*z
                    if b<12: ph=(r+k)%2
                    else: ph=r%2
                    w=520+(180-520)*z; dly=(k+r)*.0
                    X+= (0 if b<12 else 36*math.sin(math.pi*(b-12)/2)*(1 if r%2 else -1))
                    X+=(540-X)*u; Y+=(800-Y)*u; w*=1-u*.6
                    gl(c,X,Y,max(w,1),b,ph,(0,0,0))
        if t>=tE: end(c,t-tE)
    ev=groove(tE,end=tE)+[(i*B,snap(.28)) for i in range(16) if i%2]+[(4*B,pop(420)),(8*B,pop(520)),(10*B,mar(1046.5)),(12*B,pop(620)),(15.2*B,whoosh(.42,.22))]+sting(tE)
    return R('05_szemuveg_tanc',tE+2.4,f,ev)

def nap():
    tE=6.7
    def f(c,t):
        if t<tE:
            if t<1.9 or t>3.4:
                y=780+1300*(1-back((t-.1)/.6,1.1)) if t<1.9 else 780
                k=1 if t<1.9 else back((t-3.4)/.35)
                if t<1.9 and t>1.6: k=1-eo((t-1.6)/.3)
                dot(c,540,y,310*k,SUN)
            if t>1.9:
                y=740-1000*(1-back((t-1.9)/.4,1.1)) if t<2.4 else 740
                if 3.4<t<4.4: y=740-330*math.sin(math.pi*cl((t-3.4)/.55))
                r=-.05+(.09*math.sin((t-4.9)*2*math.pi/.6) if 4.9<t<6.1 else 0)
                u=cl((t-tE+.35)/.35)
                glasses(c,540,y,590,r)
            if t>4.2: ink(c,[(445,925),(505,966),(580,966),(640,912)],eio((t-4.2)/.3),18)
            for a,b,s in((.55,1.75,'Nap.'),(2.2,3.4,'Szemüveg.'),(4.0,9,'Napszemüveg.')):
                if a<t<b: q=eo((t-a)/.2); text(c,540,1310+30*(1-q),s,138,a=q)
        else: end(c,t-tE)
    ev=[(.25,whoosh(.4,.15)),(.55,mar(523.3)),(.55,bass(130.8)),(2.05,snap(.5)),(2.2,mar(659.3)),(2.2,bass(110)),(3.4,pop(300)),(3.95,snap(.6)),(3.95,bass(130.8,a=.7)),(4.0,mar(784)),(4.12,mar(1046.5)),(4.25,felt(.3))]+[(4.9+i*.3,mar(x,a=.3)) for i,x in enumerate((659.3,784,880,784,1046.5,880))]+sting(tE)
    return R('06_nap_szemuveg',tE+2.4,f,ev)

def zoom():
    tE=6.9
    def f(c,t):
        # nagyítás a bal lencse közepére
        if t<1.5: z=0
        elif t<2.2: z=eio((t-1.5)/.7)
        elif t<5.0: z=1
        else: z=1-eio((t-5.0)/.7)
        w=600*(26**z); fx=(.22-.5)*w; fy=(.12-.12)*w
        k=z**.5; r=0 if t>1.5 else .08*math.sin(t*2*math.pi/1.07)
        y0=800-1000*(1-back(t/.45,1.1)) if t<.45 else 800
        glasses(c,540-fx*k-(0),y0,w,r)
        for a,b,s in((2.35,3.45,['Itt még','sötét van.']),(3.65,4.95,['De már','nem sokáig.'])):
            if a<t<b:
                q=eo((t-a)/.25)*(1-eo((t-b+.15)/.15))
                for i,l in enumerate(s): text(c,540,800+i*150+24*(1-q),l,138,color=CREAM,a=q)
        if t>5.7: ink(c,[(430,1010),(500,1060),(585,1060),(655,1000)],eio((t-5.7)/.3)*(1 if t<tE else 0),22)
        if t>=tE:
            c.set_source_rgb(*rgb(CREAM)); c.paint(); end(c,t-tE)
    ev=[(.3,snap(.5)),(1.5,whoosh(.8,.3)),(2.35,bass(65.4,1.2,.7)),(2.4,mar(329.6)),(3.65,mar(392)),(3.65,bass(73.4,1.2,.6)),(5.0,whoosh(.7,.3)),(5.7,mar(784)),(5.85,mar(988))]+sting(tE)
    return R('07_sotet_lencse',tE+2.4,f,ev)

def szamlalo():
    D=2*B; tE=3*D
    def f(c,t):
        i=int(t/D)
        if i<3:
            u=t-i*D; n=3-i; s=back(u/.28); text(c,540,880,str(n),1150,color=RED,scale=s)
            if u>.3:
                y=615; q=back((u-.3)/.25,1.2); glasses(c,540,y-900*(1-q),680,{3:-.05,2:.05,1:-.03}[n]+.05*math.sin(max(0,u-.55)*9))
        else: end(c,t-tE)
    ev=groove(tE,end=tE,lead=False)+[(i*D,pop(300+90*i,.7)) for i in range(3)]+[(i*D+.42,snap(.5)) for i in range(3)]+[(i*D,mar((523.3,659.3,784)[i])) for i in range(3)]+sting(tE)
    return R('08_harom_ketto_egy',tE+2.5,f,ev)

NEV=dict(eper=('Ő az eper.','09_eper_rajzolva'),keksz=('Ő a keksz.','10_keksz_rajzolva'),kukorica=('Ő a kukorica.','11_kukorica_rajzolva'))
def anim(c,kind,x,G,h,t,lw=14):
    """közös felépülés: lepottyan, szemüveg, mosoly, kéz, láb, integet"""
    if t<0: return
    k=K[kind]; fall=cl(t/.3); drop=-1500*(1-fall)**1*(1-fall*.0) if t<.3 else 0
    sq=1
    if .3<t<.62: sq=1-.16*math.sin(math.pi*(t-.3)/.32)*(1 if t<.46 else .6)
    lg=back((t-3.35)/.4,1.6) if t>3.35 else 0
    jump=0; wave=0; rot=0; step=0
    if t>4.2:
        v=t-4.2; wave=math.sin(v*2*math.pi/.5); rot=.04*math.sin(v*2*math.pi/1.07)
        for a in(0,1.07): 
            if 0<v-a<.42: jump=-90*math.sin(math.pi*(v-a)/.42)
        step=math.sin(v*2*math.pi/.535)*.5
    cy=G-(k['bot']+.27*lg)*h+drop+jump
    shadow(c,x,G+4,h*(.36 if lg<.1 else .27)*(1+jump/400)*(.3+.7*fall),.32)
    figure(c,kind,x,cy+h*k['bot']*(1-sq),h,g=cl((t-.8)/1.0) if t<1.8 else 1,m=eio((t-1.9)/.3),al=eio((t-2.35)/.35),ar=eio((t-2.8)/.35),legs=lg,wave=wave if t>4.2 else 0,rot=rot,sx=2-sq,sy=sq,step=step,lw=lw)
def fev(o=0,p=1): return [(o+.3,bass(98,.5,.7)),(o+.3,pop(220,.5)),(o+.8,felt(.95,.12)),(o+1.75,snap(.45)),(o+1.9,mar(784*p)),(o+2.35,felt(.3,.1)),(o+2.8,felt(.3,.1)),(o+3.38,pop(500*p,.6)),(o+3.38,mar(1046.5*p))]
def fig(kind):
    tx,nm=NEV[kind]; h=dict(eper=630,keksz=555,kukorica=585)[kind]
    def f(c,t):
        anim(c,kind,540,1345,h,t)
        a=eo((t-4.2)/.3); text(c,540,345+30*(1-a),tx,132,a=a)
        if t>4.7: logo(c,540,1530,230*back((t-4.7)/.3))
        text(c,540,1735,'AI-val készült képpel',34,'Medium',GREY)
    return R(nm,7.4,f,fev()+groove(7.4,t0=4.2,end=6.9)+[(4.7,mar(1318.5,a=.3))])
eper=lambda:fig('eper'); keksz=lambda:fig('keksz'); kukorica=lambda:fig('kukorica')
def trio():
    def f(c,t):
        for i,(k,x,h) in enumerate((('eper',200,310),('keksz',535,262),('kukorica',868,290))): 
            u=t-i*.28; anim(c,k,x,1180,h,u if u<4.2 else 4.2+(t-4.76) if t>4.76 else 4.2,lw=9)
        a=eo((t-4.8)/.3); text(c,540,560+30*(1-a),'Helló, ismerős!',120,a=a)
        if t>5.3: logo(c,540,1450,300*back((t-5.3)/.3)); chains(c,540,1610,50,eo((t-5.6)/.3))
        else: ailab(c)
        if t>5.3: text(c,540,1735,'AI-val készült képekkel',34,'Medium',GREY)
    ev=[]
    for i in range(3): ev+=[(a,x*.6) for a,x in fev(i*.28,(1,1.26,1.5)[i])]
    return R('12_helló_ismeros'.replace('ó','o'),8.2,f,ev+groove(8.2,t0=4.8,end=7.7))
ALLV=['epul','gepeles','targyak','kukucs','tanc','nap','zoom','szamlalo','eper','keksz','kukorica','trio']
if __name__=='__main__':
    for n in sys.argv[1:] or ALLV: globals()[n]()
