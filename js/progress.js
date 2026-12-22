// Which orders are done and which secrets are switched on. Works even when the browser refuses to remember.
import {ORDERS} from './kitchen.js';
const KEY = 'denki-ramen';
const secretOf = id => ORDERS.find(o => o.id === id)?.secret;

function load(storage) {
  try {
    const saved = JSON.parse(storage.getItem(KEY));
    const done = Array.isArray(saved?.done) ? [...new Set(saved.done)].filter(secretOf) : [];
    const off = Array.isArray(saved?.off) ? saved.off : [];
    return {done, off};
  } catch { return {done:[], off:[]}; }
}

export function createProgress(storage) {
  let {done, off} = load(storage);
  const save = () => { try { storage.setItem(KEY, JSON.stringify({done, off})); } catch { /* memory only */ } };
  return {
    done: () => [...done],
    complete(id) { if (!done.includes(id)) { done = [...done, id]; save(); } },
    isOn: secret => done.some(id => secretOf(id) === secret) && !off.includes(secret),
    toggle(secret) { off = off.includes(secret) ? off.filter(s => s !== secret) : [...off, secret]; save(); },
  };
}
