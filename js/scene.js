// Draws the shop: the cat, the bowl and what the cat says.
import {BROTHS, TOPPINGS} from './kitchen.js';
const $ = id => document.getElementById(id);

const wave = (x, y, n, w) => `M${x} ${y}q${w / 2}-12 ${w} 0` + `t${w} 0`.repeat(n - 1);
const noodle = d => `<path d="${d}" fill="none" stroke="#000" stroke-width="8"/><path d="${d}" fill="none" stroke="#fff0b8" stroke-width="4.5"/>`;
const egg = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="18" ry="11" fill="#fff" stroke="#000" stroke-width="4"/><ellipse cx="${x}" cy="${y}" rx="8.5" ry="5.5" fill="#ff9a1f"/>`;
const naruto = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="16" ry="10" fill="#fff" stroke="#000" stroke-width="4"/><path d="M${x - 8} ${y}q2-6 9-5t5 6-7 2" fill="none" stroke="#ef5a9a" stroke-width="3"/>`;
const nori = (x, y, r) => `<path transform="rotate(${r} ${x} ${y})" d="M${x - 17} ${y}v-50h34v50Z" fill="#103c2c" stroke="#000" stroke-width="4"/>`;
const chashu = (x, y) => `<circle cx="${x}" cy="${y}" r="20" fill="#c96a4a" stroke="#000" stroke-width="4"/><path d="M${x - 10} ${y + 2}a10 10 0 1 1 11 9 6 6 0 0 1-3-11" fill="none" stroke="#ffd9c4" stroke-width="4" stroke-linecap="round"/>`;
const chili = (x, y, r) => `<g transform="rotate(${r} ${x} ${y})"><path d="M${x - 15} ${y + 3}q12 7 26-7l5 4q-8 17-31 3Z" fill="#ff2a1f" stroke="#000" stroke-width="3" stroke-linejoin="round"/><path d="M${x + 13} ${y - 4}l6-6" stroke="#1d7a3a" stroke-width="4" stroke-linecap="round"/></g>`;

// Three places in the bowl for each topping. "back" ones stand up behind the rim.
const ART = {
  noodles:{icon:'126 422 150 34', at:[noodle(wave(142, 440, 4, 29)), noodle(wave(150, 448, 4, 25)), noodle(wave(150, 432, 4, 25))]},
  egg:    {icon:'144 420 52 32', at:[egg(170, 435), egg(149, 442), egg(190, 429)]},
  nori:   {icon:'218 384 50 60', back:true, at:[nori(243, 440, 8), nori(262, 442, 18), nori(222, 438, -2)]},
  naruto: {icon:'196 428 44 26', at:[naruto(218, 442), naruto(241, 437), naruto(196, 447)]},
  chashu: {icon:'126 392 48 48', back:true, at:[chashu(150, 418), chashu(177, 412), chashu(132, 432)]},
  chili:  {icon:'181 415 44 30', at:[chili(202, 432, 0), chili(176, 449, -12), chili(240, 449, 10)]},
};
export const toppingIcon = t => `<svg viewBox="${ART[t].icon}" aria-hidden="true">${ART[t].at[0]}</svg>`;

export const say = text => { $('say').textContent = text; };

let shown = {};
export function drawBowl(bowl) {
  const layer = back => TOPPINGS.filter(t => !!ART[t].back === back).map(t =>
    ART[t].at.slice(0, bowl.toppings[t]).map((svg, i) => `<g${i >= (shown[t] ?? 0) ? ' class="drop"' : ''}>${svg}</g>`).join('')).join('');
  $('bowl-back').innerHTML = layer(true);
  $('bowl-front').innerHTML = layer(false);
  const broth = BROTHS.find(b => b.id === bowl.broth);
  $('broth').setAttribute('fill', broth?.color ?? '#000');
  $('steam').setAttribute('visibility', broth ? 'visible' : 'hidden');
  shown = {...bowl.toppings};
}

let moodTimer;
export function mood(name) { // 'happy' or 'grumpy'
  const cat = $('cat');
  cat.classList.remove('happy', 'grumpy'); void cat.getBoundingClientRect();
  cat.classList.add(name); clearTimeout(moodTimer);
  moodTimer = setTimeout(() => cat.classList.remove(name), name === 'happy' ? 1400 : 2600);
}
export const petCat = () => mood('happy');

export const setSecret = (name, on) => document.body.classList.toggle(`has-${name}`, on);

export function followPointer(event) {
  const r = $('cat').getBoundingClientRect();
  const dx = event.clientX - (r.left + r.width / 2), dy = event.clientY - (r.top + r.height * .4);
  const length = Math.hypot(dx, dy) || 1, reach = Math.min(1, length / 120);
  $('pupils').setAttribute('transform', `translate(${dx / length * 8 * reach} ${dy / length * 4 * reach})`);
}

// The whole bowl as a standalone picture for the receipt.
export function bowlSvg(bowl, gold) {
  const china = gold ? '#ffc21a' : '#fff', broth = BROTHS.find(b => b.id === bowl.broth);
  const layer = back => TOPPINGS.filter(t => !!ART[t].back === back).map(t => ART[t].at.slice(0, bowl.toppings[t]).join('')).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="740" height="473" viewBox="100 374 200 128">${layer(true)}
    <ellipse cx="200" cy="436" rx="86" ry="23" fill="${china}" stroke="#000" stroke-width="5"/><ellipse cx="200" cy="438" rx="74" ry="17" fill="${broth?.color ?? '#000'}"/>${layer(false)}
    <path d="M114 438C116 478 150 494 168 496V500H232V496C250 494 284 478 286 438 270 466 130 466 114 438Z" fill="${china}" stroke="#000" stroke-width="5" stroke-linejoin="round"/>
    <path d="M131 470l14-9 14 14 14-9 14 12 13-9 13 9 14-12 14 9 14-14 14 9" fill="none" stroke="#d90d12" stroke-width="5"/></svg>`;
}

// Ten bowls of real supporters. Each one uncovers a slice of the figure.
export function drawDonors(names) {
  const n = names.length;
  $('seats').innerHTML = Array.from({length:10}, (_, i) =>
    `<path d="M${i * 20 + 1} 5h17c0 7-4 11-6 11h-5c-2 0-6-4-6-11Z" fill="${i < n ? '#ffd27a' : 'none'}" stroke="#ffd27a" stroke-width="2"/>`).join('');
  $('count').textContent = `${n} of 10 ramen to denki's figure`;
  $('figure-slices').innerHTML = Array.from({length:n}, (_, i) =>
    `<clipPath id="fs${i}"><rect x="260" y="${186 - 7.7 * (i + 1)}" width="100" height="7.8"/></clipPath><g clip-path="url(#fs${i})"><use href="#figure-art" x="${n < 10 ? (i % 2 ? 3 : -3) : 0}"/></g>`).join('');
  $('figure-mark').style.display = n < 10 ? '' : 'none';
  $('guests').replaceChildren(...Array.from({length:10}, (_, i) => {
    const li = document.createElement('li');
    li.textContent = names[i] ?? 'free seat'; li.classList.toggle('free', i >= n);
    return li;
  }));
}

// Birthday confetti: falls once and is gone.
export function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const colors = ['#fff', '#ffd27a', '#7683f5', '#000'], sky = document.createElement('div');
  sky.className = 'confetti'; sky.setAttribute('aria-hidden', 'true');
  sky.innerHTML = Array.from({length:44}, (_, n) =>
    `<i style="left:${Math.random() * 100}%;background:${colors[n % 4]};--turn:${Math.random() * 900 - 450}deg;animation-delay:${Math.random() * .7}s;animation-duration:${1.5 + Math.random()}s"></i>`).join('');
  $('shop').append(sky); setTimeout(() => sky.remove(), 3400);
}
