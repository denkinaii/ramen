// The fortune jar: one random paper a day for each visitor.
import {TOPPINGS} from './kitchen.js';
const KEY = 'denki-ramen-fortune';
export const FORTUNES = [
  'today you are the main character. walk like it',
  'someone will send you a very good edit. watch it twice',
  'a small cat will judge you. it means love',
  'your next idea is the good one. write it down before the shower ends',
  'drink water. this is not a fortune, this is an order',
  'you will say "one more episode" and it will be a lie',
  'the beat drops exactly when you need it',
  'a plot twist is coming. a nice one',
  'your favourite character is safe today. just today',
  'you will find money in an old pocket. buy noodles',
  'someone you miss is about to text first',
  'the render will finish on the first try',
  'today is a filler episode. rest',
  'your comeback arc has already started',
  'be careful around stairs and season finales',
  'you will win an argument in your head. twice',
  'new hyperfixation loading. please wait',
  'your playlist knows something you dont',
  'someone thinks you are cool and is too shy to say it',
  'the answer is yes. what was the question',
  'a red thing will bring you luck. red is a good colour',
  'you will nap and wake up in a different century',
  'stop scrolling at midnight. ok, at one',
  'your rival is also tired. be kind',
  'you will be right about the ending. dont spoil it',
  'today even your shadow has good timing',
  'the last piece will be yours. say thank you first',
  'something you made will make a stranger happy',
  'you will meet a cat outside. bow politely',
  'big power up soon. side effect: hunger',
  'the zone is near. put your phone down to enter',
  'one kind comment from you will save someone\'s day',
  'your future smells like broth. this is excellent',
  'expect a surprise. act surprised',
  'you are not late. everyone else is early',
  'a tiny good deed today, a huge bowl tomorrow',
];
export const dayOf = date => `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;

export function createJar(storage) {
  let saved = null; // {day, n, lucky}
  try { saved = JSON.parse(storage.getItem(KEY)); } catch { /* memory only */ }
  if (!FORTUNES[saved?.n] || !TOPPINGS.includes(saved.lucky)) saved = null;
  const today = day => saved?.day === day ? {text:FORTUNES[saved.n], lucky:saved.lucky} : null;
  return {
    today,
    pull(day, random = Math.random) {
      if (today(day)) return today(day);
      const fresh = FORTUNES.map((_, n) => n).filter(n => n !== saved?.n);
      saved = {day, n:fresh[Math.floor(random() * fresh.length)], lucky:TOPPINGS[Math.floor(random() * TOPPINGS.length)]};
      try { storage.setItem(KEY, JSON.stringify(saved)); } catch { /* memory only */ }
      return today(day);
    },
  };
}
