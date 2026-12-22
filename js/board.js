// The wall: one sticker and one note of your own, plus the notes denki pins by hand in data/notes.json.
import {TIKTOK_URL} from './config.js';
import {play} from './sound.js';
const KEY = 'denki-ramen-board';
const $ = id => document.getElementById(id);
export const STICKERS = [
  {id:'ten', label:'watched it 10 times', color:'#ffd27a', reply:'only ten? rookie numbers'},
  {id:'cried', label:'i cried', color:'#8fd6f2', reply:'same. right into the broth'},
  {id:'more', label:'need more edits', color:'#fff', reply:'i tell denki every day. EVERY day'},
  {id:'hurt', label:'who hurt denki', color:'#7683f5', reply:'nobody. that is just the lighting'},
];
const tidy = (text, most) => typeof text === 'string' ? [...text.replace(/\s+/g, ' ').trim()].slice(0, most).join('') : '';

export function createBoard(storage) {
  let saved = null;
  try { saved = JSON.parse(storage.getItem(KEY)); } catch { /* memory only */ }
  let sticker = STICKERS.some(s => s.id === saved?.sticker) ? saved.sticker : null, note = tidy(saved?.note, 90);
  const save = () => { try { storage.setItem(KEY, JSON.stringify({sticker, note})); } catch { /* memory only */ } };
  return {
    sticker: () => sticker,
    note: () => note,
    stick(id) { sticker = sticker === id ? null : id; save(); },
    pin(text) { const clean = tidy(text, 90); if (clean) { note = clean; save(); } return !!clean; },
    takeDown() { note = ''; save(); },
  };
}
export function parseNotes(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.map(n => ({from:tidy(n?.from, 20) || 'someone kind', text:tidy(n?.text, 90), gold:n?.gold === true}))
    .filter(n => n.text).sort((a, b) => b.gold - a.gold);
}

async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* some in-app browsers forbid it */ }
  const field = $('board-text'), hidden = $('board-form').hidden;
  $('board-form').hidden = false; field.value = text; field.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { /* by hand then */ }
  field.value = ''; $('board-form').hidden = hidden;
  return ok;
}

export function setUpBoard(storage, onClose) {
  const board = createBoard(storage);
  let notes = [], answer = '';
  const paper = (text, from, kind, color) => {
    const li = document.createElement('li'), small = document.createElement('small');
    li.className = kind; li.textContent = text; small.textContent = from; li.append(small);
    if (color) li.style.background = color;
    return li;
  };
  function draw() {
    const mine = STICKERS.find(s => s.id === board.sticker()), note = board.note(), papers = [];
    if (mine) papers.push(paper(mine.label, 'your sticker', 'mine', mine.color));
    if (note) papers.push(paper(note, 'you. only you see it for now', 'mine'));
    papers.push(...notes.map(n => paper(n.text, n.from, n.gold ? 'gold' : '')));
    if (!notes.some(n => n.gold)) papers.push(paper('a golden note', 'yours after a ramen for denki', 'slot'));
    if (!notes.length && !note) papers.push(paper('an empty spot', 'be the first to say something', 'slot'));
    $('papers').replaceChildren(...papers);
    for (const b of $('stickers').children) b.setAttribute('aria-pressed', b.dataset.id === board.sticker());
    $('board-form').hidden = !!note; $('board-send').hidden = !note;
    $('board-cat').textContent = answer || 'so? how are the edits';
    $('wall-hi').style.display = mine || note || notes.length ? 'none' : '';
    $('wall-papers').innerHTML = [mine && mine.color, note && '#fff', ...notes.map(n => n.gold ? '#ffd27a' : '#fff')].filter(Boolean).slice(0, 4)
      .map((color, i) => `<g transform="translate(${336 + i % 2 * 27} ${322 + (i >> 1) * 33}) rotate(${[-6, 5, 4, -5][i]})"><path d="M0 0h22v26H0Z" fill="${color}" stroke="#000" stroke-width="2.5"/><path d="M5 9h12M5 15h8" stroke="#000" stroke-width="2"/></g>`).join('');
  }
  $('stickers').innerHTML = STICKERS.map(s => `<button data-id="${s.id}" aria-pressed="false" style="--paper:${s.color}">${s.label}</button>`).join('');
  $('stickers').onclick = e => {
    const id = e.target.closest('button')?.dataset.id; if (!id) return;
    board.stick(id); answer = board.sticker() ? STICKERS.find(s => s.id === id).reply : 'changed your mind? cats do that too';
    play('stamp'); draw(); $('papers').scrollTop = 0;
  };
  $('board-form').onsubmit = e => {
    e.preventDefault();
    if (!board.pin($('board-text').value)) { answer = 'that paper is empty. write something'; draw(); $('board-text').focus(); return; }
    $('board-text').value = ''; answer = 'nice handwriting. now send it to denki'; play('paper'); draw(); $('papers').scrollTop = 0; $('board-copy').focus();
  };
  $('board-copy').href = TIKTOK_URL;
  $('board-copy').onclick = async () => { // the link itself opens TikTok
    const ok = await copy(board.note());
    answer = ok ? 'copied! paste it in the comments under any edit' : 'write it in the comments under any edit'; draw();
  };
  $('board-down').onclick = () => { board.takeDown(); answer = 'gone. nobody saw it'; play('out'); draw(); $('board-text').focus(); };
  $('board').addEventListener('close', onClose);
  fetch('data/notes.json').then(r => r.json()).then(parseNotes).catch(() => []).then(list => { notes = list; draw(); });
  draw();
  return () => { answer = ''; draw(); $('board').showModal(); };
}
