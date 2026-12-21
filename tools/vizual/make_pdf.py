import json, datetime as dt
from reportlab.lib.pagesizes import A4, landscape
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.utils import ImageReader
from reportlab.platypus import Paragraph, Frame, Table, TableStyle
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib import colors

FD = '/usr/share/fonts/truetype/google-fonts/ofl/firasans/'
for n in ('Regular', 'Medium', 'Bold', 'Black'):
    pdfmetrics.registerFont(TTFont('Fira-' + n, FD + f'FiraSans-{n}.ttf'))
R = '/home/claude/cbahellosocial/content/'
posts = json.load(open('/home/claude/work/stage.json'))
W, H = landscape(A4)
RED = colors.HexColor('#B21B23'); INK = colors.HexColor('#1D1D1B'); GREY = colors.HexColor('#6E6860')
DAYS = ['hétfő', 'kedd', 'szerda', 'csütörtök', 'péntek', 'szombat', 'vasárnap']
MON = ['', 'január', 'február', 'március', 'április', 'május']


def hu(d):
    t = dt.date.fromisoformat(d)
    return f'{t.year}. {MON[t.month]} {t.day}.'


def deadline(d):
    return (dt.date.fromisoformat(d) - dt.timedelta(days=7))


st = lambda size=9, font='Fira-Regular', color=INK, lead=None: ParagraphStyle('x', fontName=font, fontSize=size, leading=lead or size * 1.35, textColor=color)
LAB = st(7, 'Fira-Bold', GREY)
BODY = st(9.2)
TITLE = st(17, 'Fira-Bold', lead=21)
SUBT = st(8.5, color=GREY)


import re
EMO = re.compile('[\U0001F000-\U0001FFFF\u2600-\u27BF\uFE0F\u200D]')


def esc(s):
    s = EMO.sub('', s or '').replace(' \n', '\n')
    return s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;').replace('\n', '<br/>')


c = canvas.Canvas('/home/claude/work/upload/00_ELONEZET_v2.pdf', pagesize=(W, H))
c.setTitle('HELLO! social – előnézet: teaser, bemutatkozás, termékek (v2)')
c.setAuthor('DOUPLA')
TOTAL = len(posts) + 1


def footer(n):
    c.setFont('Fira-Regular', 7); c.setFillColor(GREY)
    c.drawString(36, 20, 'Visszajelzés: jóváhagyási tábla, a poszt sorában')
    c.drawRightString(W - 36, 20, f'HELLO! social 2027 · v2 · {n}. oldal')


# ---- borító ----
c.setFillColor(INK); c.setFont('Fira-Bold', 34); c.drawString(40, H - 80, 'HELLO! social 2027')
c.setFont('Fira-Regular', 13); c.setFillColor(GREY)
c.drawString(40, H - 104, 'Előnézet: teaser, bemutatkozás, termékek'); c.drawString(40, H - 120, 'jan. 18. – márc. 13.')
c.setFont('Fira-Regular', 9); c.drawString(40, H - 138, f'CBA · Príma · Privát · {len(posts)} tétel · v2 · DOUPLA, 2026. december 21.')
intro = [
    ('Mi változott a v1-hez képest?', 'Lassabban építünk. A teaserben csak a HELLO! szóval, a köszönéssel és a rajzolt napszemüveggel játszunk: nincs termék, és nem kötjük a saját márkához. Utána két hét bemutatkozás (kik vannak a napszemüveg mögött, mi az a saját márka), és csak ezután jön a három termék, hetente egy, külön posztban. A képi világ letisztult: egy főszereplő, sok levegő, kis felirat. A dec. 31-i poszt, a hűségposztok és a borítókép-csere egyelőre kimaradt.'),
    ('A dátumokról', 'A dátumok tervezettek. A kezdést januárban közösen rögzítjük, és az egész ív egyben tolódik.'),
    ('Hogyan nézd át?', 'Oldalanként egy poszt: balra a vizuál, jobbra a dátum, a lánc, a platform és a poszt szövege. Videóknál a kulcskép és a jelenetek leírása látszik; a kész videók a havi mappákban vannak.'),
    ('Hová írd a visszajelzést?', 'A jóváhagyási táblába, a poszt sorába (Státusz + CBA visszajelzés oszlop).'),
    ('Határidő', 'A megjelenés előtt 7 nappal.'),
    ('Jelölések', 'EXTRA: kereten felüli javaslat. KULCSKÉP: a videó első köre, a kész videó a kulcskép jóváhagyása után készül.'),
]
y = H - 170
for t, b in intro:
    p = Paragraph(f'<font name="Fira-Bold">{t}</font><br/>{esc(b)}', st(9))
    w, h = p.wrap(330, 200); p.drawOn(c, 40, y - h); y -= h + 10
rows = [['Dátum', 'Kód', 'Lánc · formátum', 'Téma']]
for p in posts:
    rows.append([p['date'][5:].replace('-', '.') + '.', p['id'], f"{p['chain']} · {p['format']}", EMO.sub('', p['title'])[:46]])
tb = Table(rows, colWidths=[38, 42, 80, 220], rowHeights=13.6)
tb.setStyle(TableStyle([('FONT', (0, 0), (-1, -1), 'Fira-Regular', 7.6), ('FONT', (0, 0), (-1, 0), 'Fira-Bold', 7.6),
                        ('TEXTCOLOR', (0, 1), (0, -1), RED), ('LINEBELOW', (0, 0), (-1, -1), 0.3, colors.HexColor('#E5DED3')),
                        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE')]))
c.setFont('Fira-Bold', 12); c.setFillColor(INK); c.drawString(420, H - 80, 'Tartalom')
tw, th = tb.wrap(0, 0); tb.drawOn(c, 420, H - 92 - th)
footer(1); c.showPage()

# ---- posztok ----
for i, p in enumerate(posts, start=2):
    dl = deadline(p['date'])
    c.setFillColor(RED); c.setFont('Fira-Black', 20); c.drawString(36, H - 44, p['id'])
    c.setFillColor(INK); c.setFont('Fira-Regular', 11)
    c.drawString(36 + c.stringWidth(p['id'], 'Fira-Black', 20) + 12, H - 43, f"{hu(p['date'])} {p['day']} · {p['chain']} · {p['format']}")
    if p.get('extra'):
        x = 36 + c.stringWidth(p['id'], 'Fira-Black', 20) + 20 + c.stringWidth(f"{hu(p['date'])} {p['day']} · {p['chain']} · {p['format']}", 'Fira-Regular', 11)
        c.setFillColor(RED); c.roundRect(x, H - 47, 40, 15, 3, fill=1, stroke=0)
        c.setFillColor(colors.white); c.setFont('Fira-Bold', 8); c.drawCentredString(x + 20, H - 43, 'EXTRA')
    c.setFillColor(GREY); c.setFont('Fira-Regular', 7); c.drawRightString(W - 36, H - 34, 'Jóváhagyási határidő')
    c.setFillColor(INK); c.setFont('Fira-Bold', 11); c.drawRightString(W - 36, H - 47, f'{dl.year}. {MON[dl.month] if dl.month <= 5 else "december"} {dl.day}.')
    c.setStrokeColor(colors.HexColor('#E5DED3')); c.line(36, H - 58, W - 36, H - 58)
    # kép
    box_w, box_h = 330, H - 110
    if p.get('image'):
        im = ImageReader(R + p['image']); iw, ih = im.getSize()
        s = min(box_w / iw, box_h / ih); dw, dh = iw * s, ih * s
        c.drawImage(im, 36 + (box_w - dw) / 2, H - 70 - dh, dw, dh)
        if p['format'] == 'videó':
            lab = 'KULCSKÉP' if not p.get('video') else 'VIDEÓ KÉSZ (első kulcskép)'
            c.setFont('Fira-Bold', 7); c.setFillColor(INK); c.drawString(36 + (box_w - dw) / 2, H - 80 - dh, lab)
    else:
        c.setFillColor(colors.HexColor('#EFE9DF')); c.rect(36, H - 70 - box_h, box_w, box_h, fill=1, stroke=0)
        c.setFillColor(GREY); c.setFont('Fira-Medium', 10); c.drawCentredString(36 + box_w / 2, H / 2, 'A már elkészült hűségprogram-videó')
    # szöveg
    parts = [Paragraph(esc(p['title']), TITLE), Paragraph(esc(' / '.join(p['platforms']) + ' · ' + p['size']), SUBT)]
    def sec(lbl, txt):
        if txt:
            parts.append(Paragraph(lbl, LAB)); parts.append(Paragraph(esc(txt), BODY))
    sec('A KÉPEN', '\n'.join(x for x in (p.get('headline'), p.get('sub')) if x))
    if p.get('carousel'):
        sec('KARUSSZEL', '\n'.join(p['carousel']))
    sec('POSZT SZÖVEGE', p['caption'])
    sec('HASHTAGEK', p.get('hashtags'))
    if p.get('storyboard'):
        sec('JELENETEK', '\n'.join(f"{s['t']}: {s['s']}" for s in p['storyboard']))
    if p['id'] == 'B04':
        sec('MEGJEGYZÉS', 'A hűségprogramhoz már elkészült videó megy ki, nem gyártunk újat. Az időpontot és a szöveget egyeztetjük.')
    if p['id'] == 'P07':
        sec('MEGJEGYZÉS', 'Nőnap ugyanerre a napra esik: javasoljuk storyban köszönteni, a feed-poszt maradjon a termékbemutató.')
    if p['id'] == 'T1K-B':
        sec('MEGJEGYZÉS', 'Ugyanaz a videó napszemüveges befejezéssel. Ezt javasoljuk a T1K helyett, mert összeköti a teasert a figurákkal.')
    for f in (11, 10, 9):
        for q in parts:
            if q.style is BODY:
                q.style = st(f * 0.84 + 0.8)
        fr = Frame(390, 34, W - 36 - 390, H - 70 - 34, showBoundary=0, leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)
        tot = sum(q.wrap(W - 36 - 390, 999)[1] + 6 for q in parts)
        if tot < H - 110:
            break
    y = H - 70
    for q in parts:
        w, h = q.wrap(W - 36 - 390, 999)
        q.drawOn(c, 390, y - h); y -= h + (3 if q.style is LAB else 7)
    footer(i); c.showPage()
c.save()
print('ok')
