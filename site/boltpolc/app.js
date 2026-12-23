const P = (id, name, sub, g, img, h, ean) => ({ id, name, sub, g, img: 'img/' + img, h: h + 'px', ean });
const aisles = [
 { title: '1. sor · Liszt és dara', muki: 'img/muki_eper.webp', items: [
  P('finom', 'Búzafinomliszt BL-55', '1 kg', 1000, 'finomliszt.webp', 250, '5999578190136'),
  P('retes', 'Búzarétesliszt BFF-55', '1 kg', 1000, 'retesliszt.webp', 250, '5999578190143'),
  P('dara', 'Étkezési búzadara', '1 kg', 1000, 'buzadara.webp', 250, '5999578190150') ] },
 { title: '2. sor · Száraztészta, 8 tojásos', muki: 'img/muki_kukorica.webp', items: [
  P('cerna', 'Cérnácska', '200 g', 200, 'cernacska.webp', 270, '5999578190495'),
  P('eperszalag', 'Eperszalag', '200 g', 200, 'eperszalag.webp', 270),
  P('eperlevel', 'Eperlevél', '200 g', 200, 'eperlevel.webp', 270),
  P('boglyas', 'Boglyas metélt', '200 g', 200, 'boglyas.webp', 270),
  P('csiga', 'Csiga', '200 g', 200, 'csiga.webp', 270),
  P('tarhonya', 'Dörzstarhonya', '200 g', 200, 'tarhonya.webp', 270) ] },
 { title: '3. sor · Konzerv és üveges', muki: 'img/muki_eper.webp', items: [
  P('kuk', 'Csemegekukorica', '340 g / 285 g', 340, 'kukorica.webp', 190, '5999578190280'),
  P('szuper', 'Szuperédes csemegekukorica', '340 g / 285 g', 340, 'szuper.webp', 190, '5999578190303'),
  P('borso', 'Zöldborsó, finom', '680 g / 450 g', 680, 'borso.webp', 260, '5999578190242'),
  P('pari', 'Sűrített paradicsom', '360 g', 360, 'paradicsom.webp', 210, '5999578190266') ] }
];
aisles[2].muki = 'img/muki_keksz.webp';
const soon = ['Asztali só', 'Paradicsompüré', 'Citromízesítő', 'Tyúkhúsleveskocka', 'Marhahúsleveskocka', 'Pörköltszaftkocka', 'Zsenge zöldborsó'];
const all = aisles.flatMap(a => a.items);
const $ = s => document.querySelector(s);
const KEY = 'hello-boltpolc';
let cart = {};
try { cart = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
const norm = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const kg = g => (g / 1000).toFixed(g % 1000 ? 2 : 0).replace('.', ',') + ' kg';

function shelves() {
  const q = norm($('#q').value.trim());
  const html = aisles.map(a => {
    const items = a.items.filter(p => !q || norm(p.name + ' ' + a.title).includes(q));
    if (!items.length) return '';
    return `<section class="aisle"><div class="head"><h2>${a.title}</h2><img src="${a.muki}" alt=""></div>
<div class="scroll"><div class="row">${items.map(p => `<div class="item">
<button class="pic" data-open="${p.id}"><img src="${p.img}" style="height:${p.h}" alt="${p.name}, ${p.sub}"></button>
<div class="plank"></div>
<div class="tag"><b>${p.name}</b><div><small>${p.sub}</small><button class="plus" data-add="${p.id}" aria-label="${p.name} a kosárba">+</button></div></div>
</div>`).join('')}<div class="fill" aria-hidden="true"><div></div><div class="plank"></div></div></div></div></section>`;
  }).join('');
  $('#aisles').innerHTML = html || '<p style="padding:40px 32px;font-size:20px">Ilyen most nincs a polcon. Próbáld másképp!</p>';
}

function totals() {
  const lines = all.filter(p => cart[p.id] > 0);
  const n = lines.reduce((s, p) => s + cart[p.id], 0);
  const w = kg(lines.reduce((s, p) => s + cart[p.id] * p.g, 0));
  $('#open').textContent = `Kosár · ${n} db · ${w}`;
  $('#sum').textContent = `Összesen: ${n} db · ${w}`;
  $('#lines').innerHTML = lines.map(p => `<div class="cl"><img src="${p.img}" alt=""><div><b>${p.name}</b><small>${p.sub}</small></div>
<button class="minus" data-dec="${p.id}" aria-label="Eggyel kevesebb">−</button><b>${cart[p.id]}</b><button class="plus" data-add="${p.id}" aria-label="Eggyel több">+</button></div>`).join('') || '<p>Még üres. Vegyél le valamit a polcról!</p>';
}

function change(id, d) {
  cart[id] = (cart[id] || 0) + d;
  if (cart[id] <= 0) delete cart[id];
  try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) {}
  totals();
}

document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const { add, dec, open } = b.dataset;
  if (add) change(add, 1);
  if (dec) change(dec, -1);
  if (open) {
    const p = all.find(x => x.id === open);
    $('#product').innerHTML = `<img class="big" src="${p.img}" alt="${p.name}"><h2>${p.name}</h2><p>${p.sub}</p>
${p.ean ? `<small>EAN ${p.ean}</small><p><a href="https://rebrand.ly/${p.ean}" target="_blank" rel="noopener">Termékoldal megnyitása</a></p>` : ''}
<div class="btns"><button class="line" data-close>Vissza a polchoz</button><button class="red" data-add="${p.id}">Kosárba</button></div>`;
    $('#product').showModal();
  }
  if (b.id === 'open') $('#cart').showModal();
  if ('close' in b.dataset) b.closest('dialog').close();
});
document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));
$('#q').addEventListener('input', shelves);
$('#soon').innerHTML = soon.map(s => `<span>${s}</span>`).join('');
shelves();
totals();
