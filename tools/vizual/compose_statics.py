import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from hs import *

OUT = '/home/claude/cbahellosocial/content/img/posts/'
TH = '/home/claude/cbahellosocial/content/img/thumbs/'
W, H = 1080, 1350
M = 80


def save(im, id):
    im.save(OUT + f'{id}.jpg', quality=92)
    thumb(OUT + f'{id}.jpg', TH + f'{id}.jpg')
    print('ok', id)


def canvas(bg=CREAM):
    return Image.new('RGB', (W, H), bg)


def corner_logo(im, w=150):
    lg = logo('hello.png', w)
    paste(im, lg, W - M - w + 10, M - 20)


def headline(im, s, sub=None, y=M + 10, size=84, color=INK):
    d = ImageDraw.Draw(im)
    f = font('Black', size)
    d.multiline_text((M, y), s, font=f, fill=color, spacing=6)
    if sub:
        bb = d.multiline_textbbox((M, y), s, font=f, spacing=6)
        d.text((M, bb[3] + 22), sub, font=font('Medium', 38), fill=(110, 104, 96))


def T01():
    im = canvas()
    im = draw_on(im, lambda c: sunglasses(c, W / 2, H / 2 - 20, 560))
    save(im, 'T01')


def T05():
    im = canvas()
    headline(im, 'Te hogy köszönsz?')
    corner_logo(im)
    d = ImageDraw.Draw(im)
    items = ['Szia', 'Csá', 'Jó napot!', 'Csókolom', 'Szervusz', 'HELLO!']
    f = font('Bold', 56)
    cw, ch, gx, gy = 420, 150, 40, 40
    x0 = (W - 2 * cw - gx) / 2
    y0 = 420
    for i, s in enumerate(items):
        cx = x0 + (i % 2) * (cw + gx)
        cy = y0 + (i // 2) * (ch + gy)
        last = s == 'HELLO!'
        d.rounded_rectangle((cx, cy, cx + cw, cy + ch), radius=75,
                            fill=RED if last else (255, 255, 255),
                            outline=None if last else (225, 216, 203), width=3)
        d.text((cx + cw / 2, cy + ch / 2), s, font=f, fill=(255, 255, 255) if last else INK, anchor='mm')
    # a nyertes fölé egy kis napszemüveg
    lx, ly = x0 + cw + gx + cw - 70, y0 + 2 * (ch + gy) - 6
    im = draw_on(im, lambda c: sunglasses(c, lx, ly, 120, 0.18))
    d = ImageDraw.Draw(im)
    d.text((W / 2, 1090), 'Szavazz kommentben!', font=font('Medium', 40), fill=(110, 104, 96), anchor='mm')
    chain_logo(im, 'CBA', 120)
    save(im, 'T05')


def T08():
    im = canvas()
    im = draw_on(im, lambda c: sunglasses(c, W / 2, 470, 430))
    lg = logo('hello.png', 300)
    paste(im, lg, (W - 300) / 2, 600)
    d = ImageDraw.Draw(im)
    d.text((W / 2, 1000), 'Hétfőn bemutatkozunk.', font=font('Black', 72), fill=INK, anchor='mm')
    chain_logo(im, 'CBA', 120)
    save(im, 'T08')


def pack_post(id, src, line1):
    im = canvas()
    headline(im, line1, '1 kg', size=76)
    corner_logo(im)
    p = Image.open(src).convert('RGBA').crop((329, 401, 1471, 2149))
    ph = 860
    pw = round(p.width * ph / p.height)
    p = p.resize((pw, ph), Image.LANCZOS)
    x, y = (W - pw) // 2, H - ph - 95
    # puha árnyék
    sh = Image.new('L', (W, H), 0)
    ImageDraw.Draw(sh).ellipse((x + 40, y + ph - 30, x + pw - 40, y + ph + 30), fill=110)
    sh = sh.filter(ImageFilter.GaussianBlur(22))
    dark = Image.new('RGB', (W, H), (150, 140, 128))
    im = Image.composite(dark, im, sh)
    paste(im, p, x, y)
    save(im, id)


def J1P():
    src = '/home/claude/work/J1P_orig.jpg'
    im = Image.open(src).convert('RGB')
    a = np.array(im).astype(np.float32)
    for x0, x1, y0, y1 in ((24, 840, 24, 262), (24, 270, 262, 368)):
        L = a[y0:y1, 12:22].mean(axis=1)
        R = a[y0:y1, x1 + 4:x1 + 14].mean(axis=1)
        t = np.linspace(0, 1, x1 - x0)[None, :, None]
        a[y0:y1, x0:x1] = L[:, None, :] * (1 - t) + R[:, None, :] * t
    im = Image.fromarray(a.clip(0, 255).astype(np.uint8))
    d = ImageDraw.Draw(im)
    d.text((M, M + 10), 'Ő az eper.', font=font('Black', 84), fill=INK)
    save(im, 'J1P')


def overlay_sunglasses(id, src, cx, cy, w, ang=0.0, chain=None):
    im = Image.open(src).convert('RGB').resize((W, H), Image.LANCZOS)
    im = draw_on(im, lambda c: sunglasses(c, cx, cy, w, ang))
    corner_logo(im)
    ai_label(im)
    chain_logo(im, chain, 120)
    save(im, id)


def J1C(src):
    im = Image.open(src).convert('RGB').resize((W, H), Image.LANCZOS)
    headline(im, 'Mi az a saját márka?', 'Röviden: a bolt saját termékcsaládja.', size=70)
    corner_logo(im)
    ai_label(im)
    chain_logo(im, 'CBA', 120)
    save(im, 'J1C')


if __name__ == '__main__':
    for n in sys.argv[1:]:
        if n == 'packs':
            pack_post('P01', 'pack_liszt.png', 'Az első:\nBúzafinomliszt.')
            pack_post('P04', 'pack_retes.png', 'A második:\nBúzarétesliszt.')
            pack_post('P07', 'pack_dara.png', 'A harmadik:\nÉtkezési búzadara.')
        else:
            globals()[n]()


def wrap(d, s, f, maxw):
    words, lines, cur = s.split(), [], ''
    for w in words:
        t = (cur + ' ' + w).strip()
        if d.textlength(t, font=f) <= maxw or not cur:
            cur = t
        else:
            lines.append(cur); cur = w
    lines.append(cur)
    return '\n'.join(lines)


def clean_post(id, src, head, sub, chain):
    im = Image.open(src).convert('RGB').resize((W, H), Image.LANCZOS)
    d = ImageDraw.Draw(im)
    f = font('Black', 76)
    headline(im, head if '\n' in head else wrap(d, head, f, W - 2 * M - 190), sub, size=76)
    corner_logo(im)
    ai_label(im)
    chain_logo(im, chain, 120)
    save(im, id)
