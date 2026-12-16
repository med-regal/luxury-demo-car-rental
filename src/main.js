import '@fontsource/cormorant-garamond/latin-500.css';
import '@fontsource-variable/inter/wght.css';
import './style.css';
import { cars, seedBookings, cities } from './data.js';
import { photo, creditList } from './img.js';

const $ = (s, r = document) => r.querySelector(s);
const eur = (n) => n.toLocaleString('en-US') + ' MAD';
const KEY = 'aurelia.bookings';
const bookings = () => JSON.parse(localStorage.getItem(KEY) || 'null') || seedBookings;
const save = (b) => localStorage.setItem(KEY, JSON.stringify(b));

// Stylised SVG car (no image requests, zero CLS)
// ---------- Hero: real photo; "Step inside" opens the 3D cabin of the featured car ----------
const heroCar = cars.find((c) => c.id === 'evoque');
$('#heroPic').innerHTML = photo('evoque', 'Range Rover Evoque', '(max-width:900px) 94vw, 52vw', true);
$('#ksarPic').innerHTML = photo('ksar', 'Aït Benhaddou, Morocco', '100vw');
$('#heroName').textContent = heroCar.name;
$('#heroInside').addEventListener('click', () => openInside(heroCar));
$('#heroPrice').textContent = eur(heroCar.price) + ' / day';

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
    return `<article class="card car reveal ${ok ? '' : 'unavail'}"><div class="pic">${photo(c.id, c.name)}<button type="button" class="inbtn" data-inside="${c.id}" aria-label="See inside ${c.name}">◉ See inside</button></div><div class="body"><div class="cat">${c.cat}</div><h3>${c.name}</h3>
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

// ---------- Photo credits (free-licence images) ----------
$('#credits').innerHTML = creditList().map((c) => `<li><a href="${c.page}" target="_blank" rel="noopener">${c.title.replace(/_/g, ' ').slice(0, 60)}</a> · ${c.author || 'Wikimedia Commons'} · ${c.license}</li>`).join('');
