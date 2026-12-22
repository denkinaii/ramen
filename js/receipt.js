// The picture people keep: 1080 by 1920, made for stories.
import {BROTHS, TOPPINGS} from './kitchen.js';
import {bowlSvg} from './scene.js';

const MOODS = ['Overconfident', 'Suspicious', 'Emotional', 'Legendary', 'Sleepy', 'Dramatic'];
const LOUD = '"Dela Gothic One", Impact, sans-serif', HAND = '"Yusei Magic", cursive';

export function bowlName(bowl) {
  const total = TOPPINGS.reduce((sum, t) => sum + bowl.toppings[t], 0);
  const mood = bowl.toppings.chili === 3 ? 'Regrettable' : MOODS[total % MOODS.length];
  const word = BROTHS.find(b => b.id === bowl.broth).word;
  return `The ${mood} ${word[0].toUpperCase()}${word.slice(1)}`;
}

const picture = svg => new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => resolve(img); img.onerror = reject;
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
});

export async function drawReceipt(canvas, {bowl, date, gold = false}) {
  canvas.width = 1080; canvas.height = 1920;
  const c = canvas.getContext('2d');
  const [art] = await Promise.all([picture(bowlSvg(bowl, gold)),
    document.fonts.load(`80px ${LOUD}`, 'denki零').catch(() => {}), document.fonts.load(`50px ${HAND}`).catch(() => {})]);
  await document.fonts.ready;

  c.fillStyle = '#d90d12'; c.fillRect(0, 0, 1080, 1920);
  c.fillStyle = '#a30008';
  for (let y = 0; y < 1920; y += 30) for (let x = 0; x < 1080; x += 30) { c.beginPath(); c.arc(x + 15, y + 15, 6, 0, 7); c.fill(); }

  // paper with a torn top and bottom, inside the area stories leave free
  const left = 130, right = 950, top = 250, bottom = 1610, tooth = 41;
  c.beginPath(); c.moveTo(left, top);
  for (let x = left, up = true; x < right; x += tooth, up = !up) c.lineTo(x + tooth, up ? top - 26 : top);
  c.lineTo(right, bottom);
  for (let x = right, up = true; x > left; x -= tooth, up = !up) c.lineTo(x - tooth, up ? bottom + 26 : bottom);
  c.closePath(); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 10; c.strokeStyle = '#000'; c.stroke();

  const text = (value, y, size, font, color = '#000', align = 'center', x = 540, max = 740) => {
    c.font = `${size}px ${font}`; c.fillStyle = color; c.textAlign = align; c.fillText(value, x, y, max);
  };
  c.fillStyle = '#000'; c.fillRect(270, 320, 540, 150);
  text('denki零', 430, 110, LOUD, '#ffd27a');
  text('ramen shop. staff: one cat', 540, 42, HAND);
  c.drawImage(art, 170, 560, 740, 473);
  const [first, mood, color] = bowlName(bowl).split(' ');
  text(`${first} ${mood}`, 1130, 72, LOUD); text(color, 1214, 72, LOUD);
  const used = TOPPINGS.filter(t => bowl.toppings[t]);
  used.forEach((t, i) => {
    const column = i % 2, y = 1306 + Math.floor(i / 2) * 58;
    text(`${t} x${bowl.toppings[t]}`, y, 44, HAND, '#000', 'left', column ? 600 : 230, 330);
  });
  text(date.toLocaleDateString('en-GB', {day:'numeric', month:'long', year:'numeric'}), 1550, 42, HAND);
  text('@denkinaii', 1745, 84, LOUD, '#fff');
}
