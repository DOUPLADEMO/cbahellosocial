"""Kódból animált teaser-videók: T02 (köszönések), T03 (napszemüveg rajzolás), T09 (napszemüvegek a sötétben)."""
import sys, math, subprocess, numpy as np, cairocffi as cairo
from PIL import Image, ImageDraw
from hs import font, logo, sunglasses, _lens, draw_on, CREAM, INK, RED

W, H, FPS = 1080, 1920, 30
ROOT = '/home/claude/cbahellosocial/content/'
SR = 44100


def ease_out(t):
    t = min(max(t, 0), 1)
    return 1 - (1 - t) ** 3


def back_out(t, s=1.7):
    t = min(max(t, 0), 1) - 1
    return t * t * ((s + 1) * t + s) + 1


def text_layer(s, f, color, scale=1.0):
    d = ImageDraw.Draw(Image.new('L', (1, 1)))
    bb = d.textbbox((0, 0), s, font=f)
    w, h = bb[2] - bb[0] + 40, bb[3] - bb[1] + 40
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    ImageDraw.Draw(im).text((20 - bb[0], 20 - bb[1]), s, font=f, fill=color)
    if scale != 1.0:
        im = im.resize((max(1, int(w * scale)), max(1, int(h * scale))), Image.LANCZOS)
    return im


def put(base, im, cx, cy, alpha=1.0):
    if alpha < 1:
        a = im.split()[3].point(lambda v: int(v * alpha))
        im = im.copy()
        im.putalpha(a)
    base.paste(im, (int(cx - im.width / 2), int(cy - im.height / 2)), im)


# ---------------- hang: egyszerű szintetizált pengetés + suhanás ----------------
def pluck(freq, dur=0.35, amp=0.35):
    n = int(SR * dur)
    N = int(SR / freq)
    buf = np.random.uniform(-1, 1, N)
    out = np.zeros(n)
    for i in range(n):
        out[i] = buf[i % N]
        buf[i % N] = 0.996 * 0.5 * (buf[i % N] + buf[(i + 1) % N])
    return out * amp


def whoosh(dur=0.5, amp=0.25):
    n = int(SR * dur)
    x = np.random.uniform(-1, 1, n)
    env = np.sin(np.linspace(0, math.pi, n)) ** 2
    # egyszerű aluláteresztés mozgó átlaggal
    k = 30
    x = np.convolve(x, np.ones(k) / k, 'same')
    return x * env * amp * 4


def click(amp=0.4):
    n = int(SR * 0.03)
    return np.random.uniform(-1, 1, n) * np.exp(-np.linspace(0, 8, n)) * amp


def mix(total, events):
    out = np.zeros(int(SR * total) + SR)
    for t, snd in events:
        i = int(t * SR)
        out[i:i + len(snd)] += snd[:len(out) - i]
    out = out[:int(SR * total)]
    fade = int(SR * 0.4)
    out[-fade:] *= np.linspace(1, 0, fade)
    out /= max(1e-6, np.abs(out).max()) / 0.8
    return (out * 32767).astype(np.int16)


def write(id, frames_fn, total, audio):
    path = ROOT + f'video/{id}.mp4'
    wav = f'/home/claude/work/{id}.wav'
    import wave
    with wave.open(wav, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(audio.tobytes())
    p = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}',
                          '-r', str(FPS), '-i', '-', '-i', wav, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20',
                          '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-shortest', '-movflags', '+faststart', path],
                         stdin=subprocess.PIPE)
    n = int(total * FPS)
    for i in range(n):
        im = frames_fn(i / FPS)
        p.stdin.write(np.asarray(im.convert('RGB')).tobytes())
        if i == int(n * 0.8):
            im.convert('RGB').save(f'/home/claude/work/{id}_key.jpg', quality=90)
    p.stdin.close(); p.wait()
    print('ok', path)


# ---------------- T02 ----------------
WORDS = ['Szia.', 'Csá.', 'Jó napot!', 'Szervusz.', 'Csókolom.', 'Üdv!']
STEP = 0.85


def T02():
    fW = font('Black', 150)
    layers = [text_layer(w, fW, INK) for w in WORDS]
    lg = logo('hello.png', 360)
    q = text_layer('Te hogy köszönsz?', font('Bold', 64), INK)
    cba = logo('cba.png', 130)
    total = 10.0

    def frame(t):
        im = Image.new('RGB', (W, H), CREAM)
        k = int(t // STEP)
        if k < len(WORDS):
            lt = t - k * STEP
            sc = 0.75 + 0.25 * back_out(lt / 0.18)
            L = layers[k]
            put(im, L.resize((int(L.width * sc), int(L.height * sc))), W / 2, H / 2)
            return im
        t2 = t - len(WORDS) * STEP  # ~5.1 mp-től
        if t2 < 0.5:
            return im
        y = -200 + (H / 2 - 150 + 200) * ease_out((t2 - 0.5) / 0.45)
        im = draw_on(im, lambda c: sunglasses(c, W / 2, y, 520))
        if t2 > 1.15:
            s = back_out((t2 - 1.15) / 0.3)
            L = lg.resize((max(1, int(lg.width * s)), max(1, int(lg.height * s))))
            put(im, L, W / 2, H / 2 + 170)
        if t2 > 2.0:
            put(im, q, W / 2, H / 2 + 470, min(1, (t2 - 2.0) / 0.3))
            put(im, cba, W - 130, H - 140, min(1, (t2 - 2.0) / 0.3))
        return im

    notes = [392, 440, 494, 523, 587, 659]
    ev = [(i * STEP, pluck(f)) for i, f in enumerate(notes)]
    t0 = len(WORDS) * STEP
    ev += [(t0 + 0.45, whoosh(0.5)), (t0 + 0.95, click(0.6)),
           (t0 + 1.15, pluck(784, 1.2, 0.3)), (t0 + 1.15, pluck(988, 1.2, 0.22)), (t0 + 1.15, pluck(1175, 1.2, 0.18))]
    write('T02', frame, total, mix(total, ev))


# ---------------- T03 ----------------
def glasses_path_pieces(ctx, cx, cy, w):
    ctx.translate(cx, cy); ctx.scale(w, w); ctx.translate(-0.5, -0.12)


def T03():
    total = 8.0
    lg = logo('hello.png', 380)
    pr = logo('prima.png', 140)
    GW = 640

    def frame(t):
        im = Image.new('RGB', (W, H), CREAM)
        s = cairo.ImageSurface(cairo.FORMAT_RGB24, W, H)
        c = cairo.Context(s)
        c.set_source_rgb(*[v / 255 for v in CREAM]); c.paint()
        prog = min(1, t / 3.2)
        fill = min(1, max(0, (t - 3.2) / 0.5))
        c.save(); glasses_path_pieces(c, W / 2, H / 2 - 120, GW)
        c.set_source_rgb(0, 0, 0)
        # körvonal-rajzolás: két lencse + keret, egymás után
        pieces = []
        c.new_path(); _lens(c, 0.0, False); pieces.append(c.copy_path())
        c.new_path(); _lens(c, 1.0, True); pieces.append(c.copy_path())
        c.new_path()
        c.move_to(-0.045, -0.075); c.curve_to(0.05, -0.05, 0.3, -0.045, 0.5, -0.045)
        c.curve_to(0.7, -0.045, 0.95, -0.05, 1.045, -0.075); c.line_to(1.03, 0.035); c.line_to(0.5, 0.06); c.line_to(-0.03, 0.035); c.close_path()
        pieces.append(c.copy_path()); c.new_path()
        c.set_line_width(0.012); c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_line_join(cairo.LINE_JOIN_ROUND)
        L = 1.4  # becsült kerület egységben
        for i, pth in enumerate(pieces):
            local = min(1, max(0, prog * 3 - i))
            if local <= 0:
                continue
            c.append_path(pth)
            if fill > 0:
                c.set_source_rgba(0, 0, 0, fill); c.fill_preserve(); c.set_source_rgb(0, 0, 0)
            c.set_dash([L * local, L * 2])
            c.stroke()
        if fill > 0.5:
            c.set_dash([]); c.set_line_width(0.03)
            c.move_to(-0.03, -0.01); c.line_to(-0.10, 0.02); c.move_to(1.03, -0.01); c.line_to(1.10, 0.02); c.stroke()
        c.restore()
        s.flush()
        arr = np.ndarray((H, s.get_stride() // 4, 4), np.uint8, s.get_data())[:, :W, [2, 1, 0]]
        im = Image.fromarray(arr.copy())
        if t > 4.3:
            sc = back_out((t - 4.3) / 0.3)
            put(im, lg.resize((max(1, int(lg.width * sc)), max(1, int(lg.height * sc)))), W / 2, H / 2 + 230)
        if t > 5.3:
            put(im, pr, W - 140, H - 140, min(1, (t - 5.3) / 0.3))
        return im

    # filcsercegés: zajcsomók a rajzolás alatt
    ev = []
    tt = 0.0
    while tt < 3.2:
        ev.append((tt, whoosh(0.18, 0.06)))
        tt += 0.22
    ev += [(3.25, click(0.5)), (4.3, pluck(659, 1.2, 0.3)), (4.3, pluck(784, 1.2, 0.22)), (4.3, pluck(988, 1.4, 0.2))]
    write('T03', frame, total, mix(total, ev))


# ---------------- T09 ----------------
def T09():
    total = 7.0
    BG = (34, 32, 30)
    lg = logo('hello.png', 300)
    pr = logo('prima.png', 140)
    hetfo = text_layer('Hétfőn.', font('Black', 140), CREAM)
    pos = [(300, 820, 320, -0.08), (770, 700, 360, 0.06), (560, 1100, 280, 0.0)]

    def frame(t):
        im = Image.new('RGB', (W, H), BG)
        blink = 3.1 < t < 3.35 or 3.6 < t < 3.75
        def draw(c):
            for i, (x, y, w, a) in enumerate(pos):
                if t < 0.5 + i * 0.7 or blink:
                    continue
                sunglasses(c, x, y, w, a, color=(8, 8, 8))
                # halvány perem, hogy látsszon a sötétben
                c.save(); c.translate(x, y); c.rotate(a); c.scale(w, w); c.translate(-0.5, -0.12)
                c.set_source_rgba(0.96, 0.94, 0.9, 0.85); c.set_line_width(0.013)
                _lens(c, 0.0, False); c.stroke(); _lens(c, 1.0, True); c.stroke(); c.restore()
        im = draw_on(im, draw)
        if t > 4.4:
            put(im, hetfo, W / 2, 1450, min(1, (t - 4.4) / 0.3))
        if t > 5.0:
            put(im, lg, W / 2, 1650, min(1, (t - 5.0) / 0.3))
            put(im, pr, W - 140, H - 120, min(1, (t - 5.0) / 0.3))
        return im

    ev = [(0.5, pluck(220, 0.8, 0.4)), (1.2, pluck(262, 0.8, 0.4)), (1.9, pluck(330, 0.8, 0.4)),
          (3.1, click(0.4)), (3.6, click(0.4)), (4.4, pluck(440, 1.5, 0.3)), (4.4, pluck(554, 1.5, 0.22))]
    write('T09', frame, total, mix(total, ev))


if __name__ == '__main__':
    for n in sys.argv[1:]:
        globals()[n]()
