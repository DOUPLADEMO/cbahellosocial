// Minden hang kódból szól, nincs hangfájl
let ac, out, mus, on = true, timer, step = 0, next = 0, tempo = 112, mode = 0;
try { on = localStorage.getItem('hj-hang') !== '0'; } catch (e) {}
const CH = [[130.8, [523.3, 659.3, 784]], [110, [440, 523.3, 659.3]], [87.3, [440, 523.3, 698.5]], [98, [493.9, 587.3, 784]]];
export function wake() {
  if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = on ? .8 : 0; const c = ac.createDynamicsCompressor(); out.connect(c); c.connect(ac.destination); mus = ac.createGain(); mus.gain.value = .34; mus.connect(out); }
  if (ac.state === 'suspended') ac.resume();
}
export const isOn = () => on;
export function toggle() { on = !on; try { localStorage.setItem('hj-hang', on ? '1' : '0'); } catch (e) {} wake(); out.gain.setTargetAtTime(on ? .8 : 0, ac.currentTime, .03); return on; }
export const hush = q => { if (ac) q ? ac.suspend() : ac.resume(); };
function tone(f, t, d, a, type = 'sine', to = out, f2) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + .005); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g); g.connect(to); o.start(t); o.stop(t + d + .02); }
const mar = (f, t, a = .4, to) => { tone(f, t, .5, a, 'sine', to); tone(f * 3.93, t, .13, a * .3, 'sine', to); };
let nb; function noise(t, d, a, hp = 2000, to = out) { if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const x = nb.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; } const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; f.type = 'highpass'; f.frequency.value = hp; g.gain.setValueAtTime(a, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(f); f.connect(g); g.connect(to); s.start(t, Math.random() * .5, d + .05); }
const PEN = [523.3, 587.3, 659.3, 784, 880, 1046.5, 1174.7, 1318.5, 1568, 1760];
export const sfx = new Proxy({
  tap: t => tone(420, t, .09, .35, 'sine', out, 900), move: t => noise(t, .12, .08, 1200), jump: t => tone(300, t, .2, .3, 'sine', out, 760), land: t => tone(150, t, .1, .3, 'sine', out, 70), duck: t => tone(500, t, .16, .2, 'sine', out, 200),
  coin: (t, n = 0) => mar(PEN[n % PEN.length], t, .3), good: (t, n = 0) => { mar(PEN[Math.min(n, 9)], t, .34); mar(PEN[Math.min(n, 9)] * 1.5, t + .06, .2); }, pop: (t, n = 0) => { tone(420 + n * 70, t, .12, .38, 'sine', out, 1200 + n * 120); mar(PEN[Math.min(n, 9)], t + .03, .26); },
  bad: t => { tone(190, t, .28, .4, 'triangle', out, 80); noise(t, .16, .16, 500); }, hello: t => [523.3, 659.3, 784, 1046.5, 1318.5].forEach((f, i) => mar(f, t + i * .07, .4)), win: t => [523.3, 659.3, 784, 659.3, 784, 1046.5].forEach((f, i) => mar(f, t + i * .11, .4)), lose: t => [523.3, 440, 349.2, 261.6].forEach((f, i) => mar(f, t + i * .16, .36)),
  boom: t => { noise(t, .3, .3, 200); tone(120, t, .3, .5, 'sine', out, 45); }, glass: t => { mar(1568, t, .3); mar(2093, t + .06, .25); noise(t, .06, .1, 5000); }, swap: t => tone(600, t, .08, .16, 'sine', out, 760)
}, { get: (o, k) => (...a) => { if (ac && on && ac.state === 'running') o[k](ac.currentTime + .005, ...a); } });
export function music(m = 0, bpm = 112) { mode = m; tempo = bpm; if (timer || !ac) return; next = ac.currentTime + .1; timer = setInterval(sched, 60); }
export const speed = b => { tempo = b; };
export function stopMusic() { clearInterval(timer); timer = 0; }
function sched() {
  if (!ac || ac.state !== 'running') return; if (next < ac.currentTime - .5) next = ac.currentTime + .05;
  while (next < ac.currentTime + .18) {
    const b = 60 / tempo / 2, t = next + (step % 2 ? b * .14 : 0), bar = (step >> 3) % 4, s = step % 8, [ba, no] = CH[bar];
    if (mode < 3) { if (s === 0 || s === 3 || s === 6) tone(ba * (s === 6 ? 1.5 : 1), t, .34, .55, 'triangle', mus); if (s === 2 || s === 6) noise(t, .09, .3, 1500, mus); noise(t, .035, s % 2 ? .06 : .12, 6500, mus); }
    if (s === 0 || s === 4) tone(110, t, .13, .7, 'sine', mus, 42);
    if ([[0, 3, 5], [0, 2, 3, 6], [1, 3, 4, 6], [0, 1, 2, 3, 4, 5, 6, 7]][mode].includes(s)) mar(no[(s + bar) % 3] * (mode === 3 ? 2 : 1), t, .24, mus);
    step++; next += b;
  }
}
