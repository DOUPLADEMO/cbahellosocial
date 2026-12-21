"""HELLO! social újratervezés Adri 2026.12.21-i visszajelzése alapján.
Teaser (jan. 18 – febr. 6) → Bemutatkozás (febr. 8–20) → Termékek egyenként (febr. 22 – márc. 13) → márc. 15-től a meglévő terv.
A kivett posztok a content/parked.json-ba kerülnek (nem látszanak a felületen)."""
import json, re, datetime as dt

ROOT = '/home/claude/cbahellosocial/content/'
posts = json.load(open(ROOT + 'posts.json'))
by = {p['id']: p for p in posts}
DAYS = ['hétfő', 'kedd', 'szerda', 'csütörtök', 'péntek', 'szombat', 'vasárnap']
STAT = ['Facebook', 'Instagram']
REEL = ['Instagram Reels', 'Facebook Reels', 'TikTok']
CHECK_DATE = 'A dátum tervezett: a teaser kezdetét a CBA-val januárban véglegesítjük, a teljes ív egyben tolódik.'


def when(p, d):
    p['date'] = d
    t = dt.date.fromisoformat(d)
    p['day'] = DAYS[t.weekday()]
    p['month'] = t.month
    return p


def new(id, date, chain, fmt, pillar, title, headline, sub, caption, hashtags, **kw):
    p = dict(id=id, chain=chain, format=fmt,
             platforms=STAT if fmt == 'statik' else REEL,
             size='1080×1350 (4:5)' if fmt == 'statik' else kw.pop('size', '1080×1920 (9:16)'),
             pillar=pillar, product=kw.pop('product', '–'), title=title, headline=headline, sub=sub,
             caption=caption, hashtags=hashtags)
    p.update(kw)
    return when(p, date)


# ---------- 1. TEASER: csak a HELLO! szó, a köszönés és a napszemüveg ----------
T = []
T.append(new('T01', '2027-01-18', 'Közös', 'statik', 'Teaser', 'Napszemüveg (teaser 1.)',
    '', '',
    'Január van, mínusz kettő, és valaki már napszemüvegben jár. 😎\n\nHamarosan megtudod, ki az.',
    '#hamarosan',
    image='img/posts/T01.jpg', thumb='img/thumbs/T01.jpg',
    imageNote='Kódból rajzolva (nincs kreditköltség): egy lapos, rajzolt napszemüveg krémszínű háttéren, semmi más.',
    status='Kép kész, szöveg jóváhagyásra'))
T.append(new('T02', '2027-01-21', 'CBA', 'videó', 'Teaser', 'Te hogy köszönsz? (teaser 2.)',
    'Szia. Csá. Jó napot! … HELLO!', 'Te hogy köszönsz?',
    'Szia, csá, jó napot, csókolom… Mindenkinek megvan a sajátja. 👋\n\nNálad melyik a befutó? Írd meg kommentben!',
    '#hamarosan #CBA', size='1080×1920 (9:16), 10 mp',
    storyboard=[
        {'t': '0–5,5 mp', 's': 'Krémszínű háttér, középen egymás után, a zene ütemére váltakozó köszönések: „Szia.” „Csá.” „Jó napot!” „Szervusz.” „Csókolom.” „Üdv!”'},
        {'t': '5,5–6,5 mp', 's': 'Csend, üres háttér. Egy rajzolt napszemüveg becsúszik felülről.'},
        {'t': '6,5–10 mp', 's': 'A napszemüveg alatt megjelenik a HELLO! logó, alatta kicsiben: „Te hogy köszönsz?”'}],
    videoPrompt='Kódból animált tipográfia (Fira Sans), rajzolt napszemüveg, HELLO! logó. Nincs AI-kép, nincs kreditköltség. Zene: rövid, pattogó loop.',
    image='img/posts/T02.jpg', thumb='img/thumbs/T02.jpg', video='video/T02.mp4',
    imageNote='Kódból animálva, nincs kreditköltség.', status='Videó kész, jóváhagyásra'))
T.append(new('T03', '2027-01-23', 'Príma', 'videó', 'Teaser', 'Egy vonal, még egy (teaser 3.)',
    'HELLO!', '',
    'Egy vonal, még egy, és kész a napszemüveg. 😎\n\nMár csak egy köszönés hiányzik.',
    '#hamarosan #Príma', size='1080×1920 (9:16), 8 mp',
    storyboard=[
        {'t': '0–4 mp', 's': 'Krémszínű papír. Egy fekete filc vonalról vonalra megrajzolja a napszemüveget (keret, lencsék, szárak). Halk filcsercegés.'},
        {'t': '4–6 mp', 's': 'A napszemüveg alá ugyanaz a filc kézírással odaírja: „HELLO!”'},
        {'t': '6–8 mp', 's': 'A kézírás átvált a HELLO! logóra. Príma logó kicsiben.'}],
    videoPrompt='Kódból animált vonalrajz (filc-hatás), a végén a HELLO! logó. Nincs kreditköltség.',
    imageNote='Kódból animálva (a kulcskép a napszemüveg-rajz).', status='Terv: szöveg kész, animáció januárban'))
T.append(new('T04', '2027-01-25', 'Közös', 'statik', 'Teaser', 'A tojás is napszemüveget kapott (teaser 4.)',
    '', '',
    'Ma reggel a tojás is napszemüveget kapott. 😎🥚\n\nSzerintetek mi legyen a következő? Írjátok meg kommentben!',
    '#hamarosan',
    image='img/posts/T04.jpg', thumb='img/thumbs/T04.jpg',
    imageNote='OpenArt (1 kép, tiszta tárgyfotó napszemüveg nélkül), a napszemüveget kódból rajzoljuk rá, hogy mindig ugyanaz legyen.',
    imagePrompt='One single fresh brown hen egg standing upright on a clean pale stone kitchen counter, seen straight on at egg height, soft morning window light from the left, gentle natural shadow | very minimal composition, the egg small in the lower middle of the frame, large calm empty warm cream background above | no other objects, no text, no logos, no faces, no drawings | premium minimalist food photography, soft warm color grade, crisp texture | vertical 4:5',
    status='Kép kész (OpenArt), szöveg jóváhagyásra'))
T.append(new('T05', '2027-01-28', 'CBA', 'statik', 'Teaser', 'Te hogy köszönsz? Szavazás (teaser 5.)',
    'Te hogy köszönsz?', 'Szia · Csá · Jó napot! · Csókolom · Szervusz · HELLO!',
    'Reggel a boltban, a lépcsőházban, a buszmegállóban: ki hogy köszön? 👋\n\nSzavazz kommentben! Mi már tudjuk, nálunk melyik nyer. 😎',
    '#hamarosan #CBA',
    image='img/posts/T05.jpg', thumb='img/thumbs/T05.jpg',
    imageNote='Kódból komponálva, nincs kreditköltség.', status='Kép kész, szöveg jóváhagyásra'))
T.append(new('T06', '2027-01-30', 'Príma', 'statik', 'Teaser', 'Szombat reggel, napszemüvegben (teaser 6.)',
    'HELLO, hétvége!', '',
    'Szombat reggel, első kávé. A bögre már napszemüvegben van. ☕😎\n\nHELLO, hétvége!',
    '#hamarosan #Príma',
    image='img/posts/T06.jpg', thumb='img/thumbs/T06.jpg',
    imageNote='OpenArt (1 kép, tiszta tárgyfotó), a napszemüveg kódból rajzolva.',
    imagePrompt='A plain matte white ceramic coffee mug full of black coffee with a little steam rising, standing on a light oak wooden table, seen straight on at mug height, the smooth blank front of the mug faces the camera | soft warm Saturday morning window light, gentle shadow | very minimal composition, the mug in the lower middle of the frame, large calm empty warm cream wall behind | no other objects, no text, no logos, no print on the mug, no drawings | premium minimalist lifestyle photography, warm color grade | vertical 4:5',
    status='Kép kész (OpenArt), szöveg jóváhagyásra'))

t1k = by['T1K']
t1k.update(title='JAA… HELLO! (teaser 7.)', pillar='Teaser',
    headline='Mit is kellett venni…? Hogy is hívják…? JAA… HELLO!', sub='Hamarosan.',
    caption='Mit is kellett venni…? Hogy is hívják…? Jó napot? Szia? Csá? 🤯\n\nOtt van a nyelvünk hegyén. Hamarosan a CBA, a Príma és a Privát boltokban. 😎',
    hashtags='#HELLO #hamarosan #CBA #Príma #Privát',
    check='Végkártya és narráció cserélendő: a „Saját márkás termékek” kimarad (a teaserben még nem kötjük a saját márkához), a végén csak HELLO! + „Hamarosan.” + a három logó. Új kreditköltség nincs, csak vágás.')
when(t1k, '2027-02-01')
t1kb = by['T1K-B']
t1kb.update(title='JAA… HELLO! – napszemüveges vég (teaser 7., alternatíva)', pillar='Teaser',
    caption=t1k['caption'], hashtags=t1k['hashtags'],
    check='Javasoljuk ezt a változatot: a napszemüveg itt már összeköti a teasert a figurákkal. Végkártya ugyanúgy cserélendő, mint a T1K-nál.')
when(t1kb, '2027-02-01')
T += [t1k, t1kb]
T.append(new('T08', '2027-02-04', 'CBA', 'statik', 'Teaser', 'Hétfőn bemutatkozunk (teaser 8.)',
    'Hétfőn bemutatkozunk.', '',
    'Eddig csak köszöntünk. Hétfőn be is mutatkozunk. 😎\n\nAddig tippelj: ki lehet a napszemüveg mögött?',
    '#HELLO #hamarosan #CBA',
    image='img/posts/T08.jpg', thumb='img/thumbs/T08.jpg',
    imageNote='Kódból komponálva, nincs kreditköltség.', status='Kép kész, szöveg jóváhagyásra'))
T.append(new('T09', '2027-02-06', 'Príma', 'videó', 'Teaser', 'Napszemüvegek a sötétben (teaser 9.)',
    'Hétfőn.', '',
    'Hárman vannak, napszemüvegben, és hétfőn előjönnek. 😎\n\nTippek?',
    '#HELLO #hamarosan #Príma', size='1080×1920 (9:16), 7 mp',
    storyboard=[
        {'t': '0–3 mp', 's': 'Sötét háttér. Három különböző magasságban, egymás után felvillan egy-egy rajzolt napszemüveg.'},
        {'t': '3–5 mp', 's': 'Mindhárom egyszerre „pislog” (eltűnik, visszajön).'},
        {'t': '5–7 mp', 's': 'Felirat: „Hétfőn.” + HELLO! logó, Príma logó.'}],
    videoPrompt='Kódból animálva, nincs kreditköltség.',
    imageNote='Kódból animálva.', status='Terv: szöveg kész, animáció januárban'))

# ---------- 2. BEMUTATKOZÁS ----------
B = []
for vid, ch in (('J1K-C', 'CBA'), ('J1K-P', 'Príma')):
    p = by[vid]
    p.update(pillar='Bemutatkozás', product='HELLO! figurák',
        title=f'Helló, ismerős! – bemutatkozás ({ch}-verzió)',
        caption='Helló, ismerős! 👋\n\nEddig csak köszöntünk, most bemutatkozunk: mi vagyunk a HELLO! Valódi étel, rajzolt kéz és láb, napszemüveg. Ha meglátsz minket a CBA, a Príma vagy a Privát boltokban, integess vissza!\n\nÖrülünk, hogy megismertél. 😎',
        check='A storyboardban a tál-figurák (liszt, rétesliszt, búzadara) feltűnnek, de a terméknevek még nem hangzanak el: a termékek a következő hetekben egyenként jönnek.')
    if p.get('storyboard'):
        for s in p['storyboard']:
            s['s'] = re.sub(r'\bmukik?\b', 'figura', s['s'])
            s['s'] = s['s'].replace('Felirat: „Az első három.”', '').replace('„Új év.”', '„Helló!”')
    when(p, '2027-02-08')
    B.append(p)

p = by['J1C']
p.update(pillar='Bemutatkozás', product='–', title='Mi az a saját márka? (edukáció)',
    headline='Mi az a saját márka?', sub='Röviden: a bolt saját termékcsaládja.',
    caption='Mi az a saját márka? 🤔\n\nRöviden: a bolt saját termékcsaládja. A HELLO! a CBA, a Príma és a Privát boltok saját márkája, a csomagokon a napszemüveges figurákkal.\n\nKérdésed van? Írd meg kommentben, válaszolunk!',
    hashtags='#HELLO #sajátmárka #CBA',
    carousel=['1. Mi az a saját márka?', '2. A bolt saját termékcsaládja.', '3. A HELLO! a CBA, a Príma és a Privát boltoké.'],
    image='img/posts/J1C.jpg', thumb='img/thumbs/J1C.jpg',
    imageNote='Új, letisztult kép: a kukorica figura krémszínű háttéren (OpenArt, 1 kép), felirat kódból. A korábbi nagyítós, „nézd meg a hátoldalt” kép kikerült.',
    imagePrompt='Character: ONLY the yellow corn kernel exactly as in @pose (real photographic corn kernel, flat black wayfarer sunglasses with short temples, drawn smile, thin black single-stroke doodle arms and legs with small solid black ball hands, never gloves) | full body, standing relaxed and waving hello with one doodle hand | small, in the lower middle of the frame, about 30% of the frame height | background: one flat uniform warm cream colour #F6F1E9 seamless studio backdrop, soft contact shadow under the feet | large calm empty space above for text added later | no other characters, no objects, no text, no letters, no logos | crisp high-key studio photography | vertical 4:5',
    status='Kép kész (OpenArt), szöveg jóváhagyásra')
p.pop('check', None)
when(p, '2027-02-11'); B.append(p)

p = by['J1P']
p.update(pillar='Bemutatkozás', product='Eper figura', title='Ő az eper. (bemutatkozás)',
    headline='Ő az eper.', sub='',
    caption='Ő az eper. 🍓\n\nValódi eper, rajzolt kéz és láb, és egy napszemüveg, amit sosem vesz le. A HELLO! figurák mind így készülnek.\n\nSzerinted ki jön utána?',
    hashtags='#HELLO #Príma',
    imageNote='A meglévő kép, a „Muki-anatómia” és az „1. lecke” felirat nélkül, letisztult címmel.',
    status='Kép kész, szöveg jóváhagyásra')
when(p, '2027-02-13'); B.append(p)

B.append(new('B04', '2027-02-15', 'Közös', 'videó', 'Hűségprogram', 'HELLO! Hűségprogram (a kész videó)',
    'HELLO! Hűségprogram', 'hellopont.hu',
    'Megérkezett a HELLO! Hűségprogram. 🎉\n\nA részleteket és a résztvevő boltokat a hellopont.hu-n találod.',
    '#HELLO #hellopont #hűségprogram', product='HELLO! Hűségprogram',
    check='A hűségprogramhoz már elkészült videó megy ki, nem gyártunk újat. A pontos időpontot és a szöveget a CBA-val egyeztetjük. A többi hűségposzt egyelőre parkolópályán.',
    imageNote='A CBA-val egyeztetett, kész hűségprogram-videó.', status='Egyeztetendő'))
B.append(new('B05', '2027-02-18', 'CBA', 'videó', 'Bemutatkozás', 'Ő a keksz. (bemutatkozás)',
    'Ő a keksz.', 'Szelfi nélkül el sem indul.',
    'Ő a keksz. 🍪\n\nSzelfi nélkül el sem indul, a napszemüveg pedig rajta marad a képen is.\n\nTe kit fotóznál le vele?',
    '#HELLO #CBA', product='Keksz figura', size='1080×1920 (9:16), 8 mp',
    storyboard=[
        {'t': '0–3 mp', 's': 'Krémszínű háttér, a keksz figura besétál, megáll középen, előkapja a rajzolt telefont.'},
        {'t': '3–6 mp', 's': 'Szelfit lő, villanás. Felirat: „Ő a keksz.”'},
        {'t': '6–8 mp', 's': 'Integet a kamerának, HELLO! logó kicsiben.'}],
    videoPrompt='Image-to-video a meglévő keksz-figura kulcsképből, tiszta krémszínű háttér, egyetlen szereplő. Olcsó modell (Veo 3.1 Lite), előbb kulcskép-ellenőrzés.',
    imageNote='Kulcskép a figura-referenciából januárban.', status='Terv: szöveg kész, kulcskép januárban'))
B.append(new('B06', '2027-02-20', 'Príma', 'videó', 'Bemutatkozás', 'Ő a kukorica. (bemutatkozás)',
    'Ő a kukorica.', 'Gördeszkán érkezik.',
    'Ő a kukorica. 🌽\n\nGördeszkán érkezik, és szombaton sem veszi le a napszemüveget.\n\nVele már találkoztál?',
    '#HELLO #Príma', product='Kukorica figura', size='1080×1920 (9:16), 8 mp',
    storyboard=[
        {'t': '0–3 mp', 's': 'Krémszínű háttér, a kukorica figura rajzolt gördeszkán begurul balról.'},
        {'t': '3–6 mp', 's': 'Fékez, a deszka felpattan a kezébe. Felirat: „Ő a kukorica.”'},
        {'t': '6–8 mp', 's': 'Integet, HELLO! logó kicsiben.'}],
    videoPrompt='Image-to-video a meglévő kukorica-figura kulcsképből, tiszta háttér. Olcsó modell, előbb kulcskép-ellenőrzés.',
    imageNote='Kulcskép a figura-referenciából januárban.', status='Terv: szöveg kész, kulcskép januárban'))

# ---------- 3. TERMÉKEK EGYENKÉNT ----------
P = []
PACK = {
    'liszt': ('HELLO! Búzafinomliszt BL-55', 'Búzafinomliszt BL-55', 'palacsintához, pogácsához, linzerhez'),
    'retes': ('HELLO! Búzarétesliszt BFF-55', 'Búzarétesliszt BFF-55', 'réteshez, nokedlihez, házi metélthez'),
    'dara': ('HELLO! Étkezési búzadara BD', 'Étkezési búzadara BD', 'tejbegrízhez, grízgaluskához, grízes tésztához'),
}


def reveal(id, date, key, intro):
    prod, short, use = PACK[key]
    return new(id, date, 'Közös', 'statik', 'Termék', f'{intro} {short}',
        f'{intro} {short.split(" ")[0]}.', '1 kg',
        f'{intro} HELLO! {short}, 1 kg. 😎\n\nJó társ {use}. Keresd a CBA, a Príma és a Privát boltok polcán!',
        '#HELLO #CBA #Príma #Privát', product=prod,
        image=f'img/posts/{id}.jpg', thumb=f'img/thumbs/{id}.jpg',
        imageNote='Az eredeti kivágott packshot (Drive, CBA_Hello_Termekek), krémszínű háttéren, egyedül. A csomagot nem generáljuk, nincs kreditköltség.',
        status='Kép kész, szöveg jóváhagyásra')


P.append(reveal('P01', '2027-02-22', 'liszt', 'Az első:'))
p = by['J3K-C']
p.update(pillar='Termék', title='Palacsintaest', headline='Palacsintaest.', sub='HELLO! Búzafinomliszt BL-55',
    caption='Csütörtök este a hűtő félig üres, de a hangulat félig tele: palacsintaest. 🥞\n\nLiszt, tej, tojás, egy csipet só, és már pöröghet a serpenyő. A dobásnál ne nézz senkire, csak a palacsintára!\n\nLekvár vagy kakaó?',
    check='Letisztult vizuál: egy serpenyő, egy palacsinta, sok levegő. A csomag csak a végén, egyedül látszik.')
if p.get('storyboard'):
    for s in p['storyboard']:
        s['s'] = re.sub(r'liszt muki', 'liszt figura', s['s']).replace('„HELLO! Palacsintaest.”', '„Palacsintaest.”')
when(p, '2027-02-25'); P.append(p)
p = by['J3P']
p.update(pillar='Termék', headline='Vendég jön? Pogácsa megy.', sub='HELLO! Búzafinomliszt BL-55',
    caption='Szombat, vendégjárás: jó ok egy tepsi sajtos pogácsára. 🧀\n\nHajtogasd legalább háromszor, és ne spórold a sajtot a tetejéről!\n\nNálatok ki veszi ki az elsőt a sütőből?',
    check='A képet letisztultabban újrakomponáljuk: egy tál pogácsa, sok levegő, kis felirat, piros szövegdoboz nélkül.')
when(p, '2027-02-27'); P.append(p)

P.append(reveal('P04', '2027-03-01', 'retes', 'A második:'))
p = by['J3C']
p.update(pillar='Termék', headline='Paprikás csirke? Nokedlivel.', sub='HELLO! Búzarétesliszt BFF-55',
    check='Ez volt a „túlzsúfolt” példa. Újragyártjuk letisztultan: egy tányér, felülről vagy szemből, semleges háttér, a csomag nincs a képen, a felirat kicsi és nincs piros doboz.',
    imageNote='Újragyártandó, letisztult kép (OpenArt, 1 kép januárban).', status='Szöveg jóváhagyásra, kép újragyártás alatt')
when(p, '2027-03-04'); P.append(p)
p = by['J2P']
p.update(pillar='Termék')
if p.get('storyboard'):
    for s in p['storyboard']:
        s['s'] = s['s'].replace('rétes muki', 'rétesliszt figura')
when(p, '2027-03-06'); P.append(p)

P.append(reveal('P07', '2027-03-08', 'dara', 'A harmadik:'))
P[-1]['check'] = 'Nőnap ugyanerre a napra esik: javasoljuk storyban köszönteni, a feed-poszt a termékbemutató marad.'
p = by['J2C']
p.update(pillar='Termék', headline='Csütörtök este? Tejbegríz.',
    caption='Csütörtök este, kevés energia, nagy étvágy: tejbegríz. 🥣\n\nFél liter tej egy csipet sóval, amikor forr, mehet bele kb. 5 dkg (4 púpozott evőkanál) HELLO! búzadara. Kevergesd, amíg besűrűsödik, a tetejére kakaó, a közepére egy kocka vaj.\n\nTe mivel szórod meg?')
if p.get('storyboard'):
    for s in p['storyboard']:
        s['s'] = s['s'].replace('dara muki', 'búzadara figura').replace('„Hétköznap este.”', '„Csütörtök este.”')
when(p, '2027-03-11'); P.append(p)
p = by['J4C']
p.update(chain='Príma', pillar='Termék', headline='Szombat? Grízes tészta.',
    caption='Szombati gyors ebéd: grízes tészta. 🍝\n\nA metélt kifőzve, a búzadara egy kis vajon aranybarnára pirítva, a kettő összeforgatva. Porcukor és baracklekvár a tetejére, és már ehetitek is.\n\nLekvárral vagy csak porcukorral?',
    hashtags='#HELLO #grízestészta #Príma')
if p.get('storyboard'):
    for s in p['storyboard']:
        s['s'] = s['s'].replace('„Csütörtök? Grízes tészta.”', '„Szombat? Grízes tészta.”')
when(p, '2027-03-13'); P.append(p)

# ---------- 4. MÁRC. 15-TŐL: meglévő terv, a „muki” szó nélkül, hűségposztok parkolóban ----------
NEW_IDS = {p['id'] for p in T + B + P}
PARK = {'T1C', 'T1P', 'FBC', 'HL1', 'HL2', 'HL3', 'HL4', 'J2K', 'J3K-P', 'J4K', 'J4P', 'U1',
        'F1K', 'F1C', 'F1P', 'F2K', 'U2', 'F2C', 'F2P', 'F3K', 'U3', 'F3C', 'F3P', 'F4K', 'F4C', 'F4P',
        'M1K', 'M1C', 'M1P', 'M2K', 'M2C', 'M2P', 'A2C', 'Ma2K', 'Ma3C'}
PARK_WHY = {
    'FBC': 'Adri: a borítókép később jön, amikor már több termék van.',
    'J2K': 'Adri: az első három terméket külön posztokban mutatjuk be (P01, P04, P07).',
}
rest = [p for p in posts if p['id'] not in NEW_IDS and p['id'] not in PARK]
parked = [p for p in posts if p['id'] in PARK]
for p in parked:
    p['parkedWhy'] = PARK_WHY.get(p['id'], 'Adri 2026.12.21-i visszajelzése: hűségposztok egyelőre nem, a teaser lassabban épít, a farsangi és márc. eleji posztok kiestek az új ívből.' if not p['id'].startswith(('HL', 'F1K', 'F3P', 'F4C', 'A2C', 'Ma2K', 'Ma3C', 'M2P')) else 'Adri: a hűségposztokkal egyelőre ne foglalkozzunk.')

REPL = [
    (r'\bMukik\b', 'A figurák'), (r'\bmukik\b', 'figurák'), (r'\bmukiktól\b', 'figuráktól'),
    (r'\bmukiját\b', 'figuráját'), (r'\bmukija\b', 'figurája'), (r'eper muki\b', 'eper'),
    (r'\bmuki\b', 'figura'),
]


def clean(s):
    for a, b in REPL:
        s = re.sub(a, b, s)
    return s


final = T + B + P + rest
for p in final:
    for k in ('title', 'headline', 'sub', 'caption', 'product', 'pillar'):
        if isinstance(p.get(k), str):
            p[k] = clean(p[k])
    if p.get('pillar') == 'Muki-világ':
        p['pillar'] = 'HELLO! figurák'
    if p.get('storyboard'):
        for s in p['storyboard']:
            s['s'] = clean(s['s'])
    if p['id'] in NEW_IDS or p['date'] < '2027-03-15':
        p['check'] = (p.get('check', '') + ('\n' if p.get('check') else '') + CHECK_DATE).strip()

# A2K szavazás: a figurák névsora maradjon termékfüggetlen
if 'A2K' in by:
    by['A2K']['title'] = 'Szavazás: kedvenc figura'
    by['A2K']['caption'] = by['A2K']['caption'].replace('melyik figura a kedvenced', 'melyik HELLO! figura a kedvenced')

final.sort(key=lambda p: (p['date'], {'Közös': 0, 'CBA': 1, 'Príma': 2}.get(p['chain'], 3), p['id']))
json.dump(final, open(ROOT + 'posts.json', 'w'), ensure_ascii=False, indent=2)
json.dump(parked, open(ROOT + 'parked.json', 'w'), ensure_ascii=False, indent=2)
print(len(final), 'poszt,', len(parked), 'parkolóban')
left = [p['id'] for p in final if re.search('muki', json.dumps({k: p.get(k) for k in ('title', 'headline', 'sub', 'caption', 'product', 'storyboard')}, ensure_ascii=False), re.I)]
print('maradt muki:', left)
