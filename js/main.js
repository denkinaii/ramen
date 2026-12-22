// The flow of an evening: curtain, order, cooking, serving.
import {BROTHS, TOPPINGS, ORDERS, emptyBowl, addTopping, removeTopping, canServe, checkOrder, nextOrder, hintFor} from './kitchen.js';
import {createProgress} from './progress.js';
import {donateLink, parseDonors} from './donors.js';
import {DONATE_URL, PRICE_TEXT, YOUTUBE_URL, TIKTOK_URL} from './config.js';
import {say, drawBowl, petCat, mood, setSecret, toppingIcon, followPointer, drawDonors, confetti} from './scene.js';
import {startRain, setMuted, play} from './sound.js';
import {hangCurtain} from './curtain.js';
import {openTv, setUpTv, channels, channel} from './tv.js';
import {setUpBoard} from './board.js';
import {createJar, dayOf} from './fortune.js';
import {bowlName, drawReceipt} from './receipt.js';

const $ = id => document.getElementById(id);
const pick = list => list[Math.floor(Math.random() * list.length)];
let storage = null;
try { storage = window.localStorage; } catch { /* some in-app browsers forbid it */ }
const progress = createProgress(storage), jar = createJar(storage);

const SECRETS = {
  hat:'a red hat for the cat', edit1:'a Gachiakuta channel on the TV', sign:'a periwinkle sign',
  edit2:'a mixtape channel on the TV', goldbowl:'the golden bowl', birthday:'a birthday party for the cat',
};
const QUIPS = {
  noodles:'long noodles, long life', egg:'the best part. dont argue', nori:'crunchy... for 9 seconds',
  naruto:'no, not THAT naruto', chashu:'i saw that first', chili:'you are brave. or lost',
};
const FREE_LINES = ['interesting. illegal, but interesting', 'i would eat that. i eat everything', 'chef. CHEF.', 'bold. very bold', 'my grandma would cry. happy tears'];

let phase = 'curtain', bowl = emptyBowl(), order = null, invited = false, sentBack = false, tvTimer;
const quipped = new Set();
let night = progress.done(); // orders served tonight. "Play again" starts a new night and keeps the secrets
const isFull = () => night.length === ORDERS.length;

// A double tap must not press a button on the panel that has just appeared.
let swapped = 0;
const swap = () => { swapped = performance.now(); };
document.querySelector('.work').addEventListener('click', e => {
  if (performance.now() - swapped < 350) { e.stopPropagation(); e.preventDefault(); }
}, true);

/* counter */
$('broths').innerHTML = BROTHS.map(b => `<button class="broth" data-id="${b.id}" aria-pressed="false"><i style="background:${b.color}"></i>${b.name}</button>`).join('');
$('toppings').innerHTML = TOPPINGS.map(t => `<div><button class="topping" data-id="${t}">${toppingIcon(t)}<span>${t}</span><b></b></button><button class="less" data-id="less-${t}" aria-label="Take out one ${t}">&minus;</button></div>`).join('');

function refresh() {
  drawBowl(bowl);
  for (const b of $('broths').children) b.setAttribute('aria-pressed', b.dataset.id === bowl.broth);
  for (const b of $('toppings').querySelectorAll('.topping')) {
    const n = bowl.toppings[b.dataset.id];
    b.lastChild.textContent = n || '';
    b.classList.toggle('used', n > 0);
    b.nextSibling.disabled = !n;
    b.setAttribute('aria-label', `${b.dataset.id}, ${n} in the bowl`);
  }
  $('serve').disabled = !canServe(bowl);
  $('serve').textContent = canServe(bowl) ? 'Serve it' : bowl.broth ? 'Add a topping' : 'Pick a broth';
  // the very first order points at what to tap, and so does any order the cat sent back
  const hint = order && (sentBack || order.id === 1 && !progress.done().includes(1)) ? hintFor(order, bowl) : null;
  for (const b of $('kitchen').querySelectorAll('[data-id]')) b.classList.toggle('hint', b.dataset.id === hint);
  $('serve').classList.toggle('hint', hint === 'serve');
}

function cook(newOrder) {
  clearTimeout(tvTimer); swap(); phase = 'cook'; sentBack = false; order = newOrder; bowl = emptyBowl(); refresh();
  $('hello').hidden = true; $('kitchen').hidden = false; $('done').hidden = true;
  $('ticket').textContent = order ? `The cat wants: ${order.say}` : 'your kitchen, your rules';
  $('mode').textContent = order ? 'Cook my own' : isFull() ? 'The end' : 'Take an order';
  say(order ? order.say : isFull() ? 'im full. but i can watch you cook' : 'ok chef. surprise me');
}
const takeOrder = () => cook(nextOrder(night));

$('broths').onclick = e => {
  const b = e.target.closest('button'); if (!b || phase !== 'cook') return;
  bowl = {...bowl, broth:b.dataset.id}; refresh(); play('pour');
};
$('toppings').onclick = e => {
  const b = e.target.closest('button'); if (!b || phase !== 'cook') return;
  if (b.className.startsWith('less')) { takeOut(b); return; }
  const t = b.dataset.id;
  if (bowl.toppings[t] === 3) { say(`three ${t} is the max. use the minus to take one out`); play('wrong'); return; }
  bowl = addTopping(bowl, t); refresh(); play(t);
  if (!quipped.has(t)) { quipped.add(t); say(QUIPS[t]); }
};
function takeOut(b) {
  bowl = removeTopping(bowl, b.dataset.id.slice(5)); refresh(); play('out');
  if (b.disabled) b.previousSibling.focus({preventScroll:true}); // the last one is out, keep the keyboard here
}
$('mode').onclick = () => order ? cook(null) : isFull() ? showEnding() : takeOrder();
$('next').onclick = () => { if (order && isFull()) { showEnding(); return; } takeOrder(); $('ticket').focus(); };
$('own').onclick = () => { cook(null); $('ticket').focus(); };

$('serve').onclick = () => {
  if (phase !== 'cook' || !canServe(bowl)) return;
  const result = order ? checkOrder(order, bowl) : {ok:true};
  if (!result.ok) { sentBack = true; refresh(); say(result.complaint); mood('grumpy'); play('wrong'); play('grumble', .25); return; }
  phase = 'done';
  const secret = order && !progress.done().includes(order.id) ? order.secret : null;
  if (order) { progress.complete(order.id); night = [...new Set([...night, order.id])]; }
  play('serve'); play('yay', .35); mood('happy');
  const praise = order ? '...perfect.' : `${pick(FREE_LINES)}.`;
  if (order && !invited) { invited = true; say(`${praise} that one's on the house. denki likes ramen too, you know`); }
  else say(praise);
  afterServe({order, secret, bowl});
};

// The one place where the TV and the receipt join in.
function afterServe({order, secret, bowl}) {
  swap(); $('kitchen').hidden = true; $('done').hidden = false;
  $('result').textContent = secret ? `You unlocked ${SECRETS[secret]}` : 'Served';
  $('next').textContent = !isFull() ? 'Next order' : order ? 'Finish the night' : 'Cook another';
  $('own').hidden = isFull();
  $('found').textContent = `${progress.done().length} of ${ORDERS.length} secrets found`;
  $('heard').textContent = `${$('result').textContent}. ${$('found').textContent}`;
  showSecrets(); $('next').focus({preventScroll:true});
  if (secret === 'birthday') { party(); say('a birthday bowl. for ME. best night ever'); }
  reward = bowl.broth;
  if (secret?.startsWith('edit')) fresh = secret; // the TV shows its new channel first
  tvTimer = setTimeout(offerReward, 1700);
}

/* reward: the visitor opens the box, only then the TV starts */
let reward = null, opening;
function offerReward() {
  clearTimeout(tvTimer);
  if (document.querySelector('dialog[open]')) return;
  $('reward').classList.remove('opened');
  $('reward-text').textContent = `The cat packed you a ${channel(reward).name} edit, made by denki`;
  $('reward').showModal(); $('reward-yes').focus(); play('knock', .35);
}
function openReward() {
  if ($('reward').classList.contains('opened')) return;
  $('reward').classList.add('opened'); play('tada');
  opening = setTimeout(() => { openTv(reward); $('reward').close(); }, 900);
}
$('reward-open').onclick = offerReward;
$('reward-yes').onclick = $('reward-box').onclick = openReward;
$('reward').addEventListener('close', () => { clearTimeout(opening); if (!$('tv').open) $('next').focus({preventScroll:true}); });
const party = () => { confetti(); play('birthday', .9); };
function showSecrets() {
  for (const name of Object.keys(SECRETS)) setSecret(name, progress.isOn(name));
  $('secrets-open').textContent = `Secrets ${progress.done().length}/${ORDERS.length}`;
  $('tiles').innerHTML = ORDERS.map(({id, secret}) => {
    if (!progress.done().includes(id)) return `<button class="tile" disabled><b>?</b><span>Cook order ${id}</span></button>`;
    const edit = secret.startsWith('edit'), on = progress.isOn(secret);
    return `<button class="tile found" data-secret="${secret}"${edit ? '' : ` aria-pressed="${on}"`}><b>${edit ? 'Play' : on ? 'On' : 'Off'}</b><span>${SECRETS[secret]}</span></button>`;
  }).join('');
}
$('tiles').onclick = e => {
  const name = e.target.closest('[data-secret]')?.dataset.secret; if (!name) return;
  play('switch');
  if (name.startsWith('edit')) { $('secrets').close(); openTv(name); return; }
  progress.toggle(name); showSecrets(); $('tiles').querySelector(`[data-secret="${name}"]`).focus();
};

/* receipt */
let receiptFile = null;
$('receipt-open').onclick = async () => {
  clearTimeout(tvTimer);
  const button = $('receipt-open'), served = bowl;
  if (button.disabled) return;
  button.disabled = true; button.textContent = 'Printing...'; play('printer');
  const canvas = document.createElement('canvas'), name = bowlName(served);
  try {
    await drawReceipt(canvas, {bowl:served, date:new Date(), gold:progress.isOn('goldbowl')});
    $('receipt-image').src = canvas.toDataURL('image/png'); $('receipt-image').alt = `Receipt for ${name}`;
    const blob = await new Promise(done => canvas.toBlob(done, 'image/png'));
    receiptFile = new File([blob], 'denki-ramen.png', {type:'image/png'});
    if (phase === 'done' && bowl === served && !document.querySelector('dialog[open]')) $('receipt').showModal();
  } catch { say('the printer ate it. try again'); }
  button.disabled = false; button.textContent = 'Get my receipt';
};
$('receipt-save').onclick = async () => {
  if (navigator.canShare?.({files:[receiptFile]})) {
    try { await navigator.share({files:[receiptFile]}); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const link = document.createElement('a'), url = URL.createObjectURL(receiptFile);
  link.href = url; link.download = receiptFile.name; link.click(); setTimeout(() => URL.revokeObjectURL(url), 5000);
};

/* the end of the night */
$('feast-bowls').innerHTML = ORDERS.map((o, i) => {
  const y = 212 - i * 30, x = 58 + (i % 2 ? 5 : -4), color = BROTHS.find(b => b.id === o.broth)?.color ?? '#ffd27a';
  return `<g class="stacked" style="--i:${i}"><path d="M${x - 42} ${y - 8}h84c-2 20-14 28-26 30h-32c-12-2-24-10-26-30Z" fill="#fff" stroke="#000" stroke-width="4" stroke-linejoin="round"/><path d="M${x - 30} ${y + 4}h60" stroke="${color}" stroke-width="7"/></g>`;
}).join('');
function showEnding() {
  clearTimeout(tvTimer); $('ending').showModal(); play('tada'); play('purr', .9);
}
$('ending-cook').onclick = () => { $('ending').close(); cook(null); $('ticket').focus(); };
$('ending-again').onclick = () => { $('ending').close(); night = []; takeOrder(); $('ticket').focus(); };
$('ending-secrets').onclick = () => { $('ending').close(); $('secrets').showModal(); };
$('ending-note').onclick = () => { $('ending').close(); openBoard(); };

/* windows */
$('secrets-open').onclick = () => { clearTimeout(tvTimer); $('secrets').showModal(); };
$('fund').onclick = () => { clearTimeout(tvTimer); $('shelf').showModal(); };
for (const b of document.querySelectorAll('[data-close]')) b.onclick = () => b.closest('dialog').close();
setUpTv(() => { if (phase === 'done') $('next').focus({preventScroll:true}); });
let full = false;
fetch('data/donors.json').then(r => r.json()).then(parseDonors).catch(() => []).then(names => { full = names.length === 10; drawDonors(names); });

/* always there */
const donate = donateLink(DONATE_URL);
for (const a of document.querySelectorAll('[data-donate]')) { a.textContent = donate.label; if (donate.href) a.href = donate.href; }
addEventListener('click', e => { if (e.target.closest?.('a[href]')) clearTimeout(tvTimer); }); // they are leaving, keep the TV off
if (donate.href) { $('price').textContent = PRICE_TEXT; }
$('tiktok').href = TIKTOK_URL;
if (YOUTUBE_URL) { $('youtube').href = YOUTUBE_URL; $('youtube').hidden = false; }
let quiet = false;
$('rain').onclick = () => { quiet = !quiet; setMuted(quiet); $('rain').textContent = `Sound: ${quiet ? 'off' : 'on'}`; };

/* things to poke */
function poke(id, action) {
  const thing = $(id), act = () => {
    thing.classList.remove('poked'); void thing.getBoundingClientRect(); // start the jump again
    thing.classList.add('known', 'poked'); action();
  };
  thing.onanimationend = e => { if (e.animationName === 'poked') thing.classList.remove('poked'); };
  thing.onclick = act;
  thing.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } };
}
const PURRS = ['purrrr', 'meeowmeow', 'hihih, that tickles', 'ok. one more. just one', 'im working, you know'];
let pets = 0;
poke('cat', () => { petCat(); play(['purr', 'meow', 'purr', 'chirp'][pets % 4]); say(PURRS[pets++ % PURRS.length]); });
poke('sign', () => { const off = $('shop').classList.toggle('negative'); play('neon'); say(off ? 'who touched the lights' : 'ahh. better'); });
poke('figure', () => { play('figure'); say(full ? 'we did it. LOOK at them' : 'secret figure! 10 ramen and she gets it'); });
let turn = 0, fresh = null;
poke('tvset', () => {
  clearTimeout(tvTimer);
  const list = channels(progress.isOn);
  openTv(fresh ?? list[turn++ % list.length].id); fresh = null;
});
const openBoard = setUpBoard(storage, () => { if (phase === 'done') $('next').focus({preventScroll:true}); });
poke('wall', () => { clearTimeout(tvTimer); play('paper'); openBoard(); });
function showPaper(paper) {
  $('fortune').classList.toggle('pulled', !!paper);
  $('fortune-text').textContent = paper?.text ?? 'one paper a day. the jar knows if you cheat';
  $('fortune-lucky').textContent = paper ? `Lucky topping: ${paper.lucky}. New paper tomorrow` : '';
  $('fortune-lucky').hidden = !paper;
  $('fortune-pull').hidden = !!paper;
}
let shaking;
function pull() {
  if ($('fortune').classList.contains('pulled') || $('fortune').classList.contains('shaking')) return;
  $('fortune').classList.add('shaking'); play('jar');
  shaking = setTimeout(() => { $('fortune').classList.remove('shaking'); play('paper'); showPaper(jar.pull(dayOf(new Date()))); $('fortune-text').focus(); }, 850);
}
poke('jar', () => { clearTimeout(tvTimer); showPaper(jar.today(dayOf(new Date()))); play('knock'); $('fortune').showModal(); });
$('fortune-pull').onclick = $('fortune-jar').onclick = pull;
$('fortune').addEventListener('close', () => { if ($('fortune').open) return; clearTimeout(shaking); $('fortune').classList.remove('shaking'); });
addEventListener('pointermove', followPointer);
addEventListener('pointerdown', followPointer);

/* hello */
function hello() {
  if (isFull()) { cook(null); say(full ? 'we did it. LOOK at them' : 'you again! im still full. the kitchen is yours'); $('ticket').focus({preventScroll:true}); return; }
  if (progress.done().length) { takeOrder(); say(full ? 'we did it. LOOK at them' : 'you again! good. im starving'); $('ticket').focus({preventScroll:true}); return; }
  say('oh! a customer. hi hi. welcome to denki ramen'); mood('happy'); play('meow', .7);
  let met = false;
  $('hello-next').onclick = () => {
    if (met) { takeOrder(); $('ticket').focus({preventScroll:true}); return; }
    met = true; swap();
    $('heard').textContent = [...$('how').children].map(li => li.textContent).join('. ');
    say('you cook, i judge. get my order right and you win a secret');
    $('hello-title').textContent = 'How it works'; $('how').hidden = false; $('hello-next').textContent = 'Give me an order';
  };
  $('hello-next').focus({preventScroll:true});
}

refresh(); showSecrets();
hangCurtain($('curtain'), () => { $('shop').inert = false; startRain(); play('swish'); hello(); });
