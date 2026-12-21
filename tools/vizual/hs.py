"""HELLO! social - letisztult komponálás: rajzolt lapos napszemüveg, tipográfia, logók."""
import math, cairocffi as cairo, numpy as np
from PIL import Image, ImageDraw, ImageFont

FD = '/usr/share/fonts/truetype/google-fonts/ofl/firasans/'
def font(w, size):
    return ImageFont.truetype(FD + f'FiraSans-{w}.ttf', size)

CREAM = (246, 241, 233)
INK = (29, 29, 27)
RED = (178, 27, 35)
ASSETS = '/home/claude/cbahellosocial/site/assets/'


def _lens(ctx, x0, mirror):
    s = -1 if mirror else 1
    def P(x, y):
        return (x0 + s * x, y)
    ctx.move_to(*P(-0.035, -0.03))
    ctx.line_to(*P(0.475, -0.03))
    ctx.curve_to(*P(0.475, 0.11), *P(0.455, 0.23), *P(0.37, 0.27))
    ctx.curve_to(*P(0.29, 0.30), *P(0.17, 0.30), *P(0.105, 0.265))
    ctx.curve_to(*P(0.03, 0.225), *P(-0.02, 0.10), *P(-0.035, -0.03))
    ctx.close_path()


def sunglasses(ctx, cx, cy, w, angle=0.0, color=(0, 0, 0), temples=True):
    """Lapos, rajzolt wayfarer napszemüveg szárral. w = teljes szélesség px."""
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(angle)
    ctx.scale(w, w)
    ctx.translate(-0.5, -0.12)
    ctx.set_source_rgb(*[c / 255 for c in color])
    _lens(ctx, 0.0, False)
    ctx.fill()
    _lens(ctx, 1.0, True)
    ctx.fill()
    # vastag felső keret, felfelé kunkorodó végekkel + híd
    ctx.move_to(-0.045, -0.075)
    ctx.curve_to(0.05, -0.05, 0.3, -0.045, 0.5, -0.045)
    ctx.curve_to(0.7, -0.045, 0.95, -0.05, 1.045, -0.075)
    ctx.line_to(1.03, 0.035)
    ctx.line_to(0.5, 0.06)
    ctx.line_to(-0.03, 0.035)
    ctx.close_path()
    ctx.fill()
    if temples:
        ctx.set_line_width(0.03)
        ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        ctx.move_to(-0.03, -0.01)
        ctx.line_to(-0.10, 0.02)
        ctx.move_to(1.03, -0.01)
        ctx.line_to(1.10, 0.02)
        ctx.stroke()
    ctx.restore()


def surface_from_pil(im):
    im = im.convert('RGBA')
    a = np.array(im)
    bgra = a[:, :, [2, 1, 0, 3]].copy()
    # premultiply
    al = bgra[:, :, 3:4].astype(np.uint16)
    bgra[:, :, :3] = (bgra[:, :, :3].astype(np.uint16) * al // 255).astype(np.uint8)
    h, w = a.shape[:2]
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, w, h)
    buf = surf.get_data()
    stride = surf.get_stride()
    arr = np.ndarray((h, stride // 4, 4), np.uint8, buf)
    arr[:, :w] = bgra
    surf.mark_dirty()
    return surf


def pil_from_surface(surf):
    surf.flush()
    w, h = surf.get_width(), surf.get_height()
    arr = np.ndarray((h, surf.get_stride() // 4, 4), np.uint8, surf.get_data())[:, :w]
    rgba = arr[:, :, [2, 1, 0, 3]].copy()
    al = rgba[:, :, 3:4].astype(np.uint16)
    nz = al > 0
    rgba[:, :, :3] = np.where(nz, (rgba[:, :, :3].astype(np.uint16) * 255 // np.maximum(al, 1)).clip(0, 255), 0).astype(np.uint8)
    return Image.fromarray(rgba, 'RGBA')


def draw_on(im, fn):
    """fn(ctx) rajzol a PIL kép fölé."""
    s = surface_from_pil(im)
    ctx = cairo.Context(s)
    ctx.set_antialias(cairo.ANTIALIAS_BEST)
    fn(ctx)
    return pil_from_surface(s).convert('RGB')


def logo(name, width):
    im = Image.open(ASSETS + name).convert('RGBA')
    h = round(im.height * width / im.width)
    return im.resize((width, h), Image.LANCZOS)


def paste(base, im, x, y):
    base.paste(im, (int(x), int(y)), im)


def text(draw, xy, s, f, fill=INK, anchor='la', spacing=8):
    draw.multiline_text(xy, s, font=f, fill=fill, anchor=anchor, spacing=spacing)


def ai_label(im, x=56, y=None):
    d = ImageDraw.Draw(im)
    f = font('Medium', 22)
    y = im.height - 72 if y is None else y
    d.text((x, y), 'AI-val készült kép', font=f, fill=(120, 116, 108))


def chain_logo(im, chain, w=150):
    if chain not in ('CBA', 'Príma'):
        return
    lg = logo('cba.png' if chain == 'CBA' else 'prima.png', w)
    paste(im, lg, im.width - w - 56, im.height - lg.height - 50)


def thumb(src, dst):
    im = Image.open(src).convert('RGB')
    im.resize((480, round(im.height * 480 / im.width)), Image.LANCZOS).save(dst, quality=85)
