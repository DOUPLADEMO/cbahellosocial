import json, shutil, hashlib, os
R='/home/claude/cbahellosocial/content/'
L=[p for p in json.load(open(R+'posts.json')) if p['date']<='2027-03-13']
REUSED={'T1K','T1K-B','J1K-C','J1K-P','J1C','J1P','J3K-C','J3P','J3C','J2P','J2C','J4C'}
out=[]
for p in L:
    v='v2' if p['id'] in REUSED else 'v1'
    p['ver']=v
    m=p['date'][5:7]; p['folder']={'01':'01','02':'02','03':'03'}[m]
    files={}
    if p.get('image'):
        kind='_kulcskep' if p['format']=='videó' and not p.get('video') else ''
        n=f"{p['date']}_{p['id']}_{v}{kind}.jpg"; shutil.copy(R+p['image'],'upload/'+n); files['img']=n
    if p.get('video'):
        n=f"{p['date']}_{p['id']}_{v}_elonezet.mp4"; shutil.copy(R+p['video'],'upload/'+n); files['vid']=n
    p['files']=files; out.append(p)
json.dump(out,open('stage.json','w'),ensure_ascii=False,indent=1)
for p in out:
    for k,n in p['files'].items():
        h=hashlib.sha256(open('upload/'+n,'rb').read()).hexdigest()
        print(p['folder'],k,n,h,os.path.getsize('upload/'+n))
