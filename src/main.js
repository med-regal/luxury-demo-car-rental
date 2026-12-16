import '@fontsource/cormorant-garamond/latin-500.css';
import '@fontsource-variable/inter/wght.css';
import './style.css';
import { cars, seedBookings } from './data.js';

const $ = (s, r = document) => r.querySelector(s);
const eur = (n) => '€' + n.toLocaleString('en-US');
const KEY = 'aurelia.bookings';
const bookings = () => JSON.parse(localStorage.getItem(KEY) || 'null') || seedBookings;
const save = (b) => localStorage.setItem(KEY, JSON.stringify(b));

// Stylised SVG car (no image requests, zero CLS)
const carSvg = (c) => `<svg viewBox="0 0 400 140" role="img" aria-label="${c}" fill="none"><defs><linearGradient id="g${c.slice(1)}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient></defs><ellipse cx="200" cy="124" rx="170" ry="9" fill="#000" opacity=".5"/><path d="M30 100c0-12 6-18 20-22l60-14c14-3 30-26 60-30 40-4 78 4 100 26 30 4 70 10 84 24 6 6 6 14 4 18H40c-8 0-10-2-10-2z" fill="url(#g${c.slice(1)})"/><path d="M135 66c14-14 28-24 56-26 32-2 62 6 82 26z" fill="#07090c" opacity=".85"/><circle cx="105" cy="104" r="19" fill="#0a0a0a"/><circle cx="105" cy="104" r="9" fill="#c9ccd2"/><circle cx="305" cy="104" r="19" fill="#0a0a0a"/><circle cx="305" cy="104" r="9" fill="#c9ccd2"/></svg>`;

// ---------- Hero: poster first, 3D lazily ----------
const stage = $('#stage'), poster = $('#poster'), canvas = $('#gl'), btn = $('#stageBtn');
let color = cars[1].color, api = null, loading = null;
poster.innerHTML = carSvg(color);
const swatches = [['#b3121f', 'Rosso'], ['#1f3a5f', 'Blu'], ['#d9d9dc', 'Argento'], ['#0e5c4a', 'Verde'], ['#f2b705', 'Giallo']];
$('#swatches').innerHTML = swatches.map(([c, n], i) => `<li><button type="button" style="background:${c}" aria-label="${n}" aria-pressed="${i === 0}" data-c="${c}"></button></li>`).join('');
$('#swatches').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  color = b.dataset.c; document.querySelectorAll('#swatches button').forEach((x) => x.setAttribute('aria-pressed', x === b));
  poster.innerHTML = carSvg(color); api?.setColor(color);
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
  const cat = $('#cat').value, max = +$('#price').value;
  const list = cars.filter((c) => (cat === 'all' || c.cat === cat) && c.price <= max);
  $('#count').textContent = `${list.length} vehicle${list.length === 1 ? '' : 's'} · ${days()} day${days() > 1 ? 's' : ''}`;
  $('#grid').innerHTML = list.map((c) => {
    const ok = free(c);
    return `<article class="card car reveal ${ok ? '' : 'unavail'}"><div class="pic">${carSvg(c.color)}</div><div class="body"><div class="cat">${c.cat}</div><h3>${c.name}</h3>
    <ul class="spec"><li>${c.trans}</li><li>${c.fuel}</li><li>${c.seats} seats</li><li>${c.hp} hp</li></ul>
    <div class="row"><div class="price"><b>${eur(c.price)}</b> <span>/ day</span></div>${ok ? `<button class="btn btn-sm" data-book="${c.id}">Book</button>` : '<span class="tag">Unavailable</span>'}</div></div></article>`;
  }).join('') || '<p class="muted">No vehicle matches. Try widening your filters.</p>';
  observeReveals();
}
$('#searchForm').addEventListener('input', (e) => { if (e.target.id === 'price') $('#priceOut').textContent = eur(+e.target.value); if (to.value < from.value) to.value = from.value; render(); });
$('#searchForm').addEventListener('submit', (e) => { e.preventDefault(); render(); $('#fleet').scrollIntoView(); });
render();

// ---------- Booking flow ----------
const dlg = $('#booking'), body = $('#bkBody');
let bk = null;
const extras = { chauffeur: ['Chauffeur', 250], delivery: ['Hotel delivery', 60], insurance: ['Zero-excess cover', 40] };
$('#grid').addEventListener('click', (e) => { const b = e.target.closest('[data-book]'); if (b) openBooking(cars.find((c) => c.id === b.dataset.book)); });
$('#bkClose').addEventListener('click', () => dlg.close());
function openBooking(car) { bk = { car, step: 0, extras: [], name: '', email: '', phone: '', place: 'Mohammed V Airport' }; step(); dlg.showModal(); }
const total = () => bk.car.price * days() + bk.extras.reduce((s, k) => s + extras[k][1] * (k === 'chauffeur' ? days() : 1), 0);
function step() {
  [...$('#steps').children].forEach((li, i) => li.classList.toggle('on', i <= bk.step));
  if (bk.step === 0) body.innerHTML = `<h3>${bk.car.name}</h3><p class="muted">${from.value} → ${to.value} · ${days()} day(s)</p>
    <label>Pick-up location<select id="place">${['Mohammed V Airport', 'Marrakech Menara Airport', 'Fès-Saïs Airport', 'Your hotel / address'].map((p) => `<option ${p === bk.place ? 'selected' : ''}>${p}</option>`).join('')}</select></label>
    ${Object.entries(extras).map(([k, [n, p]]) => `<label class="check"><input type="checkbox" value="${k}" ${bk.extras.includes(k) ? 'checked' : ''}> ${n} — ${eur(p)}${k === 'chauffeur' ? '/day' : ''}</label>`).join('')}
    <button class="btn" type="button" id="next">Continue · ${eur(total())}</button>`;
  if (bk.step === 1) body.innerHTML = `<h3>Driver details</h3><label>Full name<input id="n" required autocomplete="name" value="${bk.name}"></label>
    <div class="two"><label>Email<input id="em" type="email" required autocomplete="email" value="${bk.email}"></label><label>Phone<input id="ph" type="tel" required autocomplete="tel" value="${bk.phone}"></label></div>
    <button class="btn" type="button" id="next">Review</button>`;
  if (bk.step === 2) body.innerHTML = `<h3>Confirm reservation</h3><div class="sum"><div><span>${bk.car.name}</span><span>${eur(bk.car.price)} × ${days()}</span></div>
    ${bk.extras.map((k) => `<div><span>${extras[k][0]}</span><span>${eur(extras[k][1] * (k === 'chauffeur' ? days() : 1))}</span></div>`).join('')}
    <div><span>Pick-up</span><span>${bk.place}</span></div><div><span>Refundable deposit (hold)</span><span>${eur(bk.car.price > 1000 ? 5000 : 2000)}</span></div><div><span>Included</span><span>Insurance · 250 km/day · VAT</span></div><div class="t"><span>Total</span><span>${eur(total())}</span></div></div>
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
