import '@fontsource/cormorant-garamond/latin-500.css';
import '@fontsource-variable/inter/wght.css';
import './style.css';
import { cars, seedBookings, cities } from './data.js';

const $ = (s, r = document) => r.querySelector(s);
const eur = (n) => n.toLocaleString('en-US') + ' MAD';
const KEY = 'aurelia.bookings';
const bookings = () => JSON.parse(localStorage.getItem(KEY) || 'null') || seedBookings;
const save = (b) => localStorage.setItem(KEY, JSON.stringify(b));

// Stylised SVG car (no image requests, zero CLS)
const BODY = {
  hatch: { b: 'M42 112c0-14 6-20 22-24l46-10c14-22 38-32 76-32 40 0 66 10 86 30l34 8c16 4 26 12 26 28z', w: ['M122 76c12-16 30-24 62-24l4 26z', 'M196 52c34 0 54 8 70 26l-70 0z'], x: [112, 306], r: 21, h: 132 },
  sedan: { b: 'M30 112c0-14 8-20 24-24l60-10c16-20 40-30 82-30 40 0 66 8 88 28l50 10c18 4 28 12 28 26z', w: ['M128 78c14-16 34-24 68-24l2 24z', 'M206 54c34 0 56 8 74 24l-74 0z'], x: [108, 318], r: 21, h: 132 },
  suv: { b: 'M32 116c0-16 8-22 24-26l46-8 14-26c10-14 30-20 84-20 54 0 80 6 94 24l10 22 38 8c14 4 22 12 22 26z', w: ['M128 80l12-22c8-6 22-10 54-10l2 32z', 'M206 48c40 0 62 6 76 18l10 14-86 0z'], x: [110, 310], r: 24, h: 134 },
  coupe: { b: 'M30 112c0-12 10-20 28-24l66-10c20-20 54-30 92-28 34 2 62 16 80 32l48 10c16 4 26 12 26 20z', w: ['M134 78c18-16 40-22 72-22l2 22z', 'M214 56c30 4 50 14 62 22l-62 0z'], x: [110, 316], r: 22, h: 132 },
};
const carSvg = (c, body = 'hatch', uid = '') => { const B = BODY[body] || BODY.hatch, id = 'g' + uid + c.slice(1);
  return `<svg viewBox="0 0 400 160" role="img" aria-label="${body}" fill="none"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}"/><stop offset=".55" stop-color="${c}"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient><linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
  <ellipse cx="205" cy="${B.h + 8}" rx="170" ry="8" fill="#000" opacity=".55"/><path d="${B.b}" fill="url(#${id})" stroke="#fff" stroke-opacity=".18"/>
  ${B.w.map((d) => `<path d="${d}" fill="#0a1018" opacity=".92"/>`).join('')}<path d="${B.b}" fill="url(#${id}s)" opacity=".5" style="mix-blend-mode:overlay"/>
  <rect x="${B.x[1] + 44}" y="92" width="20" height="6" rx="3" fill="#fff6d8"/><rect x="${B.x[0] - 74}" y="94" width="14" height="6" rx="3" fill="#ff3b3b"/>
  ${B.x.map((x) => `<circle cx="${x}" cy="${B.h - 20}" r="${B.r + 3}" fill="#0b0b0c"/><circle cx="${x}" cy="${B.h - 20}" r="${B.r - 6}" fill="#cfd2d8"/><circle cx="${x}" cy="${B.h - 20}" r="${B.r - 13}" fill="#3a3d44"/>`).join('')}</svg>`; };

// ---------- Hero: poster first, 3D lazily ----------
const stage = $('#stage'), poster = $('#poster'), canvas = $('#gl'), btn = $('#stageBtn');
let color = '#b3121f', api = null, loading = null;
poster.innerHTML = carSvg(color, 'hatch', 'h');
const swatches = [['#b3121f', 'Red'], ['#1f3a5f', 'Blue'], ['#d9d9dc', 'Silver'], ['#0e5c4a', 'Green'], ['#e2882f', 'Orange']];
$('#swatches').innerHTML = swatches.map(([c, n], i) => `<li><button type="button" style="background:${c}" aria-label="${n}" aria-pressed="${i === 0}" data-c="${c}"></button></li>`).join('');
$('#swatches').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  color = b.dataset.c; document.querySelectorAll('#swatches button').forEach((x) => x.setAttribute('aria-pressed', x === b));
  poster.innerHTML = carSvg(color, 'hatch', 'h'); api?.setColor(color);
});
const lowPower = () => matchMedia('(prefers-reduced-motion:reduce)').matches || navigator.connection?.saveData || (navigator.hardwareConcurrency || 4) < 3;
function load3d() {
  return loading ||= import('./car3d.js').then(({ createCar }) => {
    api = createCar(canvas, color); canvas.hidden = false; poster.classList.add('off'); btn.textContent = 'Drag to rotate'; api.start(); return api;
  }).catch(() => { loading = null; });
}
btn.addEventListener('click', load3d);
new IntersectionObserver(([e]) => {
  if (e.isIntersecting) { if (!api && !lowPower()) load3d(); api?.start(); } else api?.stop();
}, { threshold: 0.25 }).observe(stage);

// ---------- Reveal ----------
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12 });
const observeReveals = () => document.querySelectorAll('.reveal:not(.in)').forEach((el) => io.observe(el));

// ---------- Catalog + filters ----------
const today = new Date(), iso = (d) => d.toISOString().slice(0, 10);
const from = $('#from'), to = $('#to');
from.min = to.min = iso(today);
from.value = iso(new Date(today.getTime() + 864e5 * 2)); to.value = iso(new Date(today.getTime() + 864e5 * 5));
const days = () => Math.max(1, Math.round((new Date(to.value) - new Date(from.value)) / 864e5));
const free = (c) => !c.busy.some(([a, b]) => from.value <= b && to.value >= a);

function render() {
  const cat = $('#cat').value, max = +$('#price').value, fuel = $('#fuel').value;
  const list = cars.filter((c) => (cat === 'all' || c.cat === cat) && (max >= 2000 || c.price <= max) && (fuel === 'all' || c.fuel === fuel)).sort((a, b) => a.price - b.price);
  $('#count').textContent = `${list.length} vehicle${list.length === 1 ? '' : 's'} · ${days()} day${days() > 1 ? 's' : ''}`;
  $('#grid').innerHTML = list.map((c) => {
    const ok = free(c);
    return `<article class="card car reveal ${ok ? '' : 'unavail'}"><div class="pic">${carSvg(c.color, c.body, c.id)}<button type="button" class="inbtn" data-inside="${c.id}" aria-label="See inside ${c.name}">◉ See inside</button></div><div class="body"><div class="cat">${c.cat}</div><h3>${c.name}</h3>
    <ul class="spec"><li>${c.trans}</li><li>${c.fuel}</li><li>${c.seats} seats</li><li>${c.bags} bags</li></ul>
    <div class="row"><div class="price"><b>${eur(c.price)}</b> <span>/ day</span></div>${ok ? `<button class="btn btn-sm" data-book="${c.id}">Book</button>` : '<span class="tag">Unavailable</span>'}</div></div></article>`;
  }).join('') || '<p class="muted">No vehicle matches. Try widening your filters.</p>';
  observeReveals();
}
$('#searchForm').addEventListener('input', (e) => { if (e.target.id === 'price') $('#priceOut').textContent = +e.target.value >= 2000 ? 'Any' : eur(+e.target.value); if (to.value < from.value) to.value = from.value; render(); });
$('#searchForm').addEventListener('submit', (e) => { e.preventDefault(); render(); $('#fleet').scrollIntoView(); });
render();

// ---------- Booking flow ----------
const dlg = $('#booking'), body = $('#bkBody');
let bk = null;
const extras = { chauffeur: ['Chauffeur', 800], delivery: ['Delivery to hotel / address', 150], insurance: ['Zero-excess cover', 120], seat: ['Child seat', 50] };
$('#grid').addEventListener('click', (e) => { const b = e.target.closest('[data-book]'); if (b) openBooking(cars.find((c) => c.id === b.dataset.book)); });
$('#bkClose').addEventListener('click', () => dlg.close());
function openBooking(car) { bk = { car, step: 0, extras: [], name: '', email: '', phone: '', place: cities[0] }; step(); dlg.showModal(); }
const perDay = (k) => k === 'chauffeur' || k === 'insurance' || k === 'seat';
const total = () => bk.car.price * days() + bk.extras.reduce((s, k) => s + extras[k][1] * (perDay(k) ? days() : 1), 0);
function step() {
  [...$('#steps').children].forEach((li, i) => li.classList.toggle('on', i <= bk.step));
  if (bk.step === 0) body.innerHTML = `<h3>${bk.car.name}</h3><p class="muted">${from.value} → ${to.value} · ${days()} day(s)</p>
    <label>Pick-up location<select id="place">${cities.map((p) => `<option ${p === bk.place ? 'selected' : ''}>${p}</option>`).join('')}</select></label>
    ${Object.entries(extras).map(([k, [n, p]]) => `<label class="check"><input type="checkbox" value="${k}" ${bk.extras.includes(k) ? 'checked' : ''}> ${n} — ${eur(p)}${perDay(k) ? '/day' : ''}</label>`).join('')}
    <button class="btn" type="button" id="next">Continue · ${eur(total())}</button>`;
  if (bk.step === 1) body.innerHTML = `<h3>Driver details</h3><label>Full name<input id="n" required autocomplete="name" value="${bk.name}"></label>
    <div class="two"><label>Email<input id="em" type="email" required autocomplete="email" value="${bk.email}"></label><label>Phone<input id="ph" type="tel" required autocomplete="tel" value="${bk.phone}"></label></div>
    <button class="btn" type="button" id="next">Review</button>`;
  if (bk.step === 2) body.innerHTML = `<h3>Confirm reservation</h3><div class="sum"><div><span>${bk.car.name}</span><span>${eur(bk.car.price)} × ${days()}</span></div>
    ${bk.extras.map((k) => `<div><span>${extras[k][0]}</span><span>${eur(extras[k][1] * (perDay(k) ? days() : 1))}</span></div>`).join('')}
    <div><span>Pick-up</span><span>${bk.place}</span></div><div><span>Refundable deposit (hold)</span><span>${eur(bk.car.deposit)}</span></div><div><span>Included</span><span>Insurance · 250 km/day · VAT</span></div><div class="t"><span>Total</span><span>${eur(total())}</span></div></div>
    <button class="btn" type="button" id="next">Confirm booking</button><p class="muted small">Demo only — no payment is taken.</p>`;
  if (bk.step === 3) {
    const ref = 'AUR-' + Math.floor(4900 + Math.random() * 999);
    save([{ ref, name: bk.name, car: bk.car.name, from: from.value, to: to.value, total: total(), status: 'Confirmed' }, ...bookings()]);
    $('#steps').hidden = true;
    body.innerHTML = `<div class="done"><p class="eyebrow">Reservation confirmed</p><div class="ref">${ref}</div><p class="lede" style="margin:1rem auto">Thank you, ${bk.name.split(' ')[0]}. Your ${bk.car.name} will be waiting at ${bk.place}. A confirmation was sent to ${bk.email}.</p><button class="btn" type="button" id="fin">Done</button></div>`;
    renderAdmin();
  }
}
body.addEventListener('click', (e) => {
  if (e.target.id === 'fin') { $('#steps').hidden = false; return dlg.close(); }
  if (e.target.id !== 'next') return;
  if (bk.step === 0) { bk.extras = [...body.querySelectorAll('input:checked')].map((i) => i.value); bk.place = $('#place').value; }
  if (bk.step === 1) {
    const f = [$('#n'), $('#em'), $('#ph')]; if (f.some((i) => !i.checkValidity())) return f.find((i) => !i.checkValidity()).reportValidity();
    [bk.name, bk.email, bk.phone] = f.map((i) => i.value);
  }
  bk.step++; step();
});

// ---------- Contact + admin ----------
$('#contactForm').addEventListener('submit', (e) => { e.preventDefault(); $('#contactOk').hidden = false; e.target.reset(); });
function renderAdmin() {
  $('#adminTable tbody').innerHTML = bookings().map((b, i) => `<tr><td>${b.ref}</td><td>${b.name}</td><td>${b.car}</td><td>${b.from} → ${b.to}</td><td>${eur(b.total)}</td>
  <td><select data-i="${i}">${['Confirmed', 'Completed', 'Cancelled'].map((s) => `<option ${s === b.status ? 'selected' : ''}>${s}</option>`).join('')}</select></td></tr>`).join('');
}
$('#adminTable').addEventListener('change', (e) => { const b = bookings(); b[+e.target.dataset.i].status = e.target.value; save(b); });
const route = () => { $('#admin').hidden = location.hash !== '#admin'; if (!$('#admin').hidden) { renderAdmin(); $('#admin').scrollIntoView(); } };
addEventListener('hashchange', route); route(); observeReveals();
$('#news').addEventListener('submit', (e) => { e.preventDefault(); $('#nlOk').hidden = false; e.target.reset(); });
observeReveals();

// ---------- Interior viewer (lazy 3D cabin) ----------
const inside = $('#inside'); let cabin = null, insCar = null;
async function openInside(car) {
  insCar = car; $('#inName').textContent = car.name; $('#inCat').textContent = car.cat + ' · ' + car.seats + ' seats'; $('#inInfo').textContent = 'Loading cabin…';
  inside.showModal();
  try {
    const { openCabin } = await import('./interior.js');
    cabin?.destroy();
    cabin = openCabin($('#cabin'), car, $('#inOv'), (k, t) => { $('#inInfo').innerHTML = '<b></b><span></span>'; $('#inInfo').firstChild.textContent = k; $('#inInfo').lastChild.textContent = t; });
    cabin.start(); $('#inInfo').textContent = 'Drag to look around · tap a hotspot';
  } catch { $('#inInfo').textContent = '3D is not available on this device.'; }
}
function closeInside() { cabin?.destroy(); cabin = null; inside.close(); }
$('#grid').addEventListener('click', (e) => { const b = e.target.closest('[data-inside]'); if (b) openInside(cars.find((c) => c.id === b.dataset.inside)); });
$('#inClose').addEventListener('click', closeInside); inside.addEventListener('cancel', () => { cabin?.destroy(); cabin = null; });
document.querySelector('.in-views').addEventListener('click', (e) => { const v = e.target.dataset.v; if (v) cabin?.view(v); });
$('#inBook').addEventListener('click', () => { const c = insCar; closeInside(); if (free(c)) openBooking(c); });
// Deep link: #inside-clio5 opens that car's cabin directly (handy for sharing demos)
{ const m = location.hash.match(/^#inside-(\w+)/); const c = m && cars.find((x) => x.id === m[1]); if (c) openInside(c); }
