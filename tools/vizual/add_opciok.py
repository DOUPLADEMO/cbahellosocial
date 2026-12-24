"""Új teaser-anyagok beillesztése a posts.json-ba (2026. dec. 24.)."""
import json, shutil, datetime as dt, sys
from PIL import Image
R='/home/claude/cbahellosocial/content/'; X='/home/claude/hx/'
D=['hétfő','kedd','szerda','csütörtök','péntek','szombat','vasárnap']
REEL=['Instagram Reels','Facebook Reels','TikTok']; FEED=['Facebook','Instagram']
CHK='A dátum tervezett: a teaser kezdetét a CBA-val januárban véglegesítjük, a teljes ív egyben tolódik.'
JAN='Ezzel januárra is kijön láncenként a 8 poszt, fele kép, fele videó.'
HANG='A hang ideiglenes, a végleges zenét a jóváhagyás után tesszük alá.'
def sb(s): return [dict(zip('ts',x.split(': ',1))) for x in s.split('\n')]
N=[
dict(id='T10',date='2027-01-19',chain='Közös',title='Ki az? Kukucskáló napszemüveg',headline='Ki az?',src='04_kukucs_loop',sec=6,
 caption='Valaki kukucskál. 👀\n\nTippek?',hashtags='#hamarosan',storyboard=sb('0–2 mp: Krémszínű háttér, alul piros mező „Ki az?” felirattal. A bal oldalon félig felbukkan egy napszemüveg, aztán visszabújik.\n2–5 mp: Jobb oldalon egészen feljön, jobbra-balra dönti a fejét.\n5–6 mp: Lebukik. A videó vége visszaér az elejére, így megállás nélkül pörög.')),
dict(id='T11',date='2027-01-22',chain='Közös',title='Nap + szemüveg',headline='Nap. Szemüveg. Napszemüveg.',src='06_nap_szemuveg',sec=9,
 caption='Nap. ☀️ Szemüveg. 🕶️\nA kettő együtt már majdnem mi vagyunk.\n\nHamarosan. 😎',hashtags='#hamarosan',storyboard=sb('0–2 mp: Felkel egy sárga korong. Felirat: „Nap.”\n2–3,4 mp: Eltűnik, a helyére napszemüveg esik. Felirat: „Szemüveg.”\n3,4–6,7 mp: A nap visszajön, a szemüveg ráugrik, a nap elmosolyodik. Felirat: „Napszemüveg.”\n6,7–9 mp: Végkép: HELLO! logó, „Hamarosan.”, a három lánc logója.')),
dict(id='T12',date='2027-01-27',chain='Közös',title='Szemüvegtánc',headline='Hamarosan.',src='05_szemuveg_tanc',sec=11,
 caption='Próbálunk. Nagyon komolyan vesszük. 🕺😎\n\nHamarosan.',hashtags='#hamarosan',storyboard=sb('0–2 mp: Egy napszemüveg ütemre billeg.\n2–4 mp: Három lesz belőle.\n4–8,5 mp: Egész falnyi napszemüveg táncol együtt, soronként eltolva.\n8,5–11 mp: Összeugranak középre. Végkép: HELLO! logó, „Hamarosan.”, a három lánc logója.')),
dict(id='T13',date='2027-01-29',chain='Közös',title='Köszönünk.',headline='Köszönünk.',img=['koszonunk'],
 caption='Köszönünk.\nMármint nektek. Mármint úgy, hogy helló. 👋😎',hashtags='#hamarosan'),
dict(id='T14',date='2027-02-02',chain='Közös',extra=1,ai=1,title='Vándor szemüveg',headline='Hamarosan.',src='03_vandor_szemuveg',sec=9,
 caption='Citrom, pirítós, krumpli, hagyma, körte. Kinek áll a legjobban? 😎\n\nÍrd meg kommentben!',hashtags='#HELLO #hamarosan',storyboard=sb('0–6,5 mp: A napszemüveg középen marad, alatta ütemre cserélődnek a tárgyak: citrom, pirítós, krumpli, hagyma, körte.\n6,5–9 mp: Végkép: HELLO! logó, „Hamarosan.”, a három lánc logója.')),
dict(id='T15',date='2027-02-03',chain='Közös',extra=1,title='Épül a logó',headline='HELLO!',src='01_epul_a_logo',sec=8,
 caption='Két pötty, egy buborék, egy mosoly… 🤔\n\nMár csak a köszönés hiányzik. Megvan! 👋',hashtags='#HELLO #hamarosan',storyboard=sb('0–2 mp: Két piros pötty, buborék, mosoly, egymás után.\n2–4 mp: Napszemüveg kerül rá, a kész arc jobbra-balra billen.\n4–5,5 mp: A szemüveg elrepül, a helyére betűnként beesik a HELLO!\n5,5–8 mp: „Hamarosan.”, a három lánc logója.')),
dict(id='T16',date='2027-02-05',chain='Közös',extra=1,story=1,title='Három nap, három story (febr. 5., 6., 7.)',headline='3 · 2 · 1',sub='Már csak ennyit alszunk. / Holnap találkozunk.',img=['visszaszamlalo_3','visszaszamlalo_2','visszaszamlalo_1'],
 caption='Storyba, naponta egy:\nfebr. 5., péntek: 3\nfebr. 6., szombat: 2\nfebr. 7., vasárnap: 1\n\nA szöveg a képen van, külön poszt nem kell hozzá.',hashtags=''),
dict(id='T17',date='2027-02-07',chain='Közös',extra=1,title='Ki kicsoda?',headline='Ki kicsoda?',img=['sziluett'],
 caption='Hárman vannak. Felismered őket? 🤔\n\nHolnap kiderül.',hashtags='#HELLO #hamarosan'),
dict(id='J1K-B',date='2027-02-08',chain='Közös',extra=1,ai=1,pillar='Bemutatkozás',title='Helló, ismerős! – rajzolós változat (alternatíva)',headline='Helló, ismerős!',src='12_hello_ismeros',sec=8,
 caption='Helló, ismerős! 👋\n\nEddig csak köszöntünk, most már arcunk is van. Eper, keksz, kukorica: örülünk, hogy megismertél. 😎',hashtags='#HELLO #helloismerős #CBA #Príma #Privát',note='Ugyanaz a bemutatkozás kész videóval: a J1K-C és a J1K-P helyett is mehet.',storyboard=sb('0–1 mp: Lepottyan egy eper, egy keksz és egy szem kukorica.\n1–4,5 mp: Mindháromra rajzolódik napszemüveg, mosoly, kéz és láb.\n4,5–8 mp: Együtt integetnek és ugrálnak. Felirat: „Helló, ismerős!”, HELLO! logó, a három lánc logója.')),
dict(id='B07',date='2027-02-16',chain='Közös',extra=1,ai=1,pillar='Bemutatkozás',title='Így készül az eper (lapozós)',headline='Végy egy epret. / Szemüveget rá! / Kezet, lábat is. / Helló, eper!',img=['eper_epul_1','eper_epul_2','eper_epul_3','eper_epul_4'],
 caption='Egy eper, egy szemüveg, két kéz, két láb. Ennyi. 🍓😎\n\nLapozz végig! 👉',hashtags='#HELLO #CBA #Príma #Privát'),
dict(id='B05-B',date='2027-02-18',chain='CBA',extra=1,ai=1,pillar='Bemutatkozás',title='Ő a keksz. – rajzolós változat (alternatíva)',headline='Ő a keksz.',src='10_keksz_rajzolva',sec=7,
 caption='Ő a keksz. 🍪\n\nCsokidarabos, laza, és már integet is. 👋\n\nIntegess vissza kommentben!',hashtags='#HELLO #CBA',note='Kész videó, a B05 helyett is mehet.',storyboard=sb('0–1 mp: Lepottyan egy keksz.\n1–4 mp: Rajzolódik rá a napszemüveg, a mosoly, a kéz és a láb.\n4–7 mp: Ugrál és integet. Felirat: „Ő a keksz.”, HELLO! logó.')),
dict(id='B06-B',date='2027-02-20',chain='Príma',extra=1,ai=1,pillar='Bemutatkozás',title='Ő a kukorica. – rajzolós változat (alternatíva)',headline='Ő a kukorica.',src='11_kukorica_rajzolva',sec=7,
 caption='Ő a kukorica. 🌽\n\nEgy szem, de micsoda szem! 😎\n\nIntegess vissza kommentben!',hashtags='#HELLO #Príma',note='Kész videó, a B06 helyett is mehet.',storyboard=sb('0–1 mp: Lepottyan egy szem kukorica.\n1–4 mp: Rajzolódik rá a napszemüveg, a mosoly, a kéz és a láb.\n4–7 mp: Ugrál és integet. Felirat: „Ő a kukorica.”, HELLO! logó.')),
]
posts=json.load(open(R+'posts.json')); ids={n['id'] for n in N}; posts=[p for p in posts if p['id'] not in ids]; stage=[]
def th(a,b):
    im=Image.open(a).convert('RGB'); im.resize((480,round(im.height*480/im.width)),Image.LANCZOS).save(b,quality=85)
for n in N:
    i=n['id']; vid='src' in n; d=dt.date.fromisoformat(n['date'])
    p=dict(id=i,date=n['date'],day=D[d.weekday()],month=d.month,chain=n['chain'],format='videó' if vid else 'statik',
      platforms=REEL if vid else (['Instagram story','Facebook story'] if n.get('story') else FEED),
      size=f"1080×1920 (9:16), {n['sec']} mp" if vid else ('1080×1920 (9:16)' if n.get('story') else '1080×1350 (4:5)'),
      pillar=n.get('pillar','Teaser'),product='HELLO! figurák' if n.get('pillar') else '–',title=n['title'],headline=n['headline'],sub=n.get('sub',''),caption=n['caption'],hashtags=n['hashtags'])
    fs=[]
    if vid:
        p['storyboard']=n['storyboard']; p['video']=f'video/{i}.mp4'; shutil.copy(X+f"video/{n['src']}.mp4",R+p['video']); shutil.copy(X+f"page/p/{n['src']}.jpg",R+f'img/posts/{i}.jpg')
    else:
        for k,s in enumerate(n['img']):
            q=i if k==0 else f'{i}_{k+1}'; shutil.copy(X+f'img/{s}.jpg',R+f'img/posts/{q}.jpg'); th(X+f'img/{s}.jpg',R+f'img/thumbs/{q}.jpg'); fs.append(f'img/posts/{q}.jpg')
        if len(fs)>1: p['slides']=fs
    p['image']=f'img/posts/{i}.jpg'; p['thumb']=f'img/thumbs/{i}.jpg'; th(R+p['image'],R+p['thumb'])
    p['imageNote']='Kódból rajzolva (tools/vizual/opciok). '+('A tárgyfotók OpenArt-képek, AI-jelöléssel.' if n.get('ai') else 'Nincs AI-kép.')
    note=' '.join(x for x in (n.get('note'),None if n.get('extra') else JAN,HANG if vid else None) if x)
    p['check']='\n'.join(x for x in (note,CHK) if x); p['status']='Videó kész, jóváhagyásra' if vid else 'Kép kész, szöveg jóváhagyásra'
    if n.get('extra'): p['extra']=True
    posts.append(p); s=dict(p,note=note,files={}); U='/home/claude/work/up/'; b=f"{n['date']}_{i}_v1"
    if len(fs)>1:
        ims=[Image.open(R+f).convert('RGB') for f in fs]; h=1350; ims=[x.resize((round(x.width*h/x.height),h),Image.LANCZOS) for x in ims]
        o=Image.new('RGB',(sum(x.width for x in ims)+24*(len(ims)-1),h),'white'); x0=0
        for x in ims: o.paste(x,(x0,0)); x0+=x.width+24
        o.save(U+b+'_osszes.jpg',quality=88); s['files']['img']=b+'_osszes.jpg'; s['pdfimg']=U+b+'_osszes.jpg'
        for k,f in enumerate(fs): shutil.copy(R+f,U+f'{b}_{k+1}.jpg'); s['files'][f's{k+1}']=f'{b}_{k+1}.jpg'
    else: shutil.copy(R+p['image'],U+b+'.jpg'); s['files']['img']=b+'.jpg'
    if vid: shutil.copy(R+p['video'],U+b+'_elonezet.mp4'); s['files']['vid']=b+'_elonezet.mp4'
    stage.append(s)
posts.sort(key=lambda p:p['date'])
json.dump(posts,open(R+'posts.json','w'),ensure_ascii=False,indent=2); json.dump(stage,open('/home/claude/work/stage_opc.json','w'),ensure_ascii=False,indent=1)
from collections import Counter
print(Counter((c,p['format']) for p in posts if p['month']==1 and not p.get('extra') for c in (['CBA','Príma'] if p['chain']=='Közös' else [p['chain']])))
