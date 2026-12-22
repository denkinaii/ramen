// The TV: denki's edits from YouTube, or a sliced poster when a video is missing or blocked.
import {BROTHS} from './kitchen.js';
import {VIDEOS} from './config.js';
import {duck, play, isMuted} from './sound.js';
const $ = id => document.getElementById(id);
// Four fandoms, and the hidden edits once they are unlocked.
export const channels = isOn => [...BROTHS, ...['edit1', 'edit2'].filter(isOn).map(id => ({id, ...VIDEOS[id]}))];
export const channel = key => channels(() => true).find(c => c.id === key);
const poster = key => {
  const {name, color} = channel(key);
  const word = `<b style="font-size:${Math.min(104, 480 / name.length)}px">${name}</b>`;
  return `<div class="poster" style="background:${color}">${word.repeat(9)}</div>`;
};

const YOUTUBE = 'https://www.youtube-nocookie.com';
export const embedUrl = (id, quiet) => `${YOUTUBE}/embed/${id}?${new URLSearchParams({autoplay:1, playsinline:1, rel:0, loop:1, playlist:id, enablejsapi:1, mute:quiet ? 1 : 0})}`;

export function openTv(key) {
  const {youtube, full} = VIDEOS[key], screen = $('screen');
  $('full').href = full;
  $('full').textContent = `See this ${channel(key).name} edit on TikTok`;
  screen.innerHTML = poster(key); // stays as the wall behind the video
  if (youtube) {
    const player = document.createElement('iframe');
    Object.assign(player, {src:embedUrl(youtube, isMuted()), title:'Edit by denki', allow:'autoplay; encrypted-media; fullscreen; picture-in-picture', allowFullscreen:true, referrerPolicy:'strict-origin-when-cross-origin'});
    player.onload = () => player.contentWindow?.postMessage('{"event":"listening","id":1}', YOUTUBE); // ask it to report errors
    screen.append(player);
  }
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cuts = Array.from({length:calm ? 0 : 4}, (_, i) => {
    const cut = document.createElement('i');
    cut.className = 'cut'; cut.style.cssText = `top:${i * 25}%;animation-delay:${i * .06}s`;
    screen.append(cut); return cut;
  });
  setTimeout(() => cuts.forEach(cut => cut.remove()), 850);
  play('switch'); play('static'); duck(true);
  if (!$('tv').open) $('tv').showModal();
}
export const closeTv = () => $('tv').close();
export function setUpTv(onClose) {
  $('tv').addEventListener('close', () => {
    if ($('tv').open) return; // reopened before the event arrived
    $('screen').innerHTML = ''; duck(false); onClose(); });
  $('tv-close').onclick = closeTv;
  addEventListener('message', e => { // removed or blocked on YouTube: leave the poster
    const player = $('screen').querySelector('iframe');
    if (!player || e.source !== player.contentWindow || e.origin !== YOUTUBE) return;
    try { if (JSON.parse(e.data).event === 'onError') player.remove(); } catch { /* not for us */ }
  });
}
