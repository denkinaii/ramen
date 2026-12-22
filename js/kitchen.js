// The rules of the kitchen. No drawing here.
export const BROTHS = [
  {id:'kuroko',   name:'Kuroko',    color:'#8fd6f2', word:'blue'},
  {id:'haikyuu',  name:'Haikyuu',   color:'#ff8a1f', word:'orange'},
  {id:'bluelock', name:'Blue Lock', color:'#f5d400', word:'yellow'},
  {id:'jjk',      name:'JJK',       color:'#8b4fd8', word:'purple'},
];
export const TOPPINGS = ['noodles','egg','nori','naruto','chashu','chili'];
const MAX = 3;

export const emptyBowl = () => ({broth:null, toppings:Object.fromEntries(TOPPINGS.map(t => [t, 0]))});

const change = (bowl, topping, by) =>
  ({...bowl, toppings:{...bowl.toppings, [topping]:Math.max(0, Math.min(MAX, bowl.toppings[topping] + by))}});
export const addTopping = (bowl, topping) => change(bowl, topping, 1);
export const removeTopping = (bowl, topping) => change(bowl, topping, -1);

export const canServe = bowl => bowl.broth !== null && TOPPINGS.some(t => bowl.toppings[t] > 0);

const exactly = (topping, n) => ({topping, min:n, max:n});
const some = topping => ({topping, min:1, max:MAX});

export const ORDERS = [
  {id:1, broth:'kuroko', secret:'hat', say:'something blue. noodles. one egg. easy',
    rules:[some('noodles'), exactly('egg', 1)]},
  {id:2, broth:'haikyuu', secret:'edit1', say:'orange like a sunset spike. two eggs. NO nori',
    rules:[exactly('nori', 0), exactly('egg', 2)]},
  {id:3, broth:'bluelock', secret:'sign', say:'yellow. three naruto. dont ask why',
    rules:[exactly('naruto', 3)]},
  {id:4, broth:'jjk', secret:'edit2', say:'purple. and make it hurt. all the chili',
    rules:[exactly('chili', 3)]},
  {id:5, broth:'kuroko', secret:'goldbowl', say:'blue again. chashu, nori, one of each. no eggs, im full of eggs',
    rules:[exactly('egg', 0), exactly('chashu', 1), exactly('nori', 1)]},
  {id:6, broth:null, secret:'birthday', say:'everything. one of everything. any broth. its my birthday',
    rules:TOPPINGS.map(t => exactly(t, 1))},
];

// Whatever an order does not mention must stay out of the bowl.
const rulesOf = order => [...order.rules, ...TOPPINGS.filter(t => !order.rules.some(r => r.topping === t)).map(t => ({...exactly(t, 0), extra:true}))];

const wordOf = id => BROTHS.find(b => b.id === id)?.word ?? 'nothing';

export function checkOrder(order, bowl) {
  const no = complaint => ({ok:false, complaint});
  if (order.broth && bowl.broth !== order.broth)
    return no(`that is ${wordOf(bowl.broth)}. i wanted ${wordOf(order.broth)}.`);
  for (const {topping, min, max, extra} of rulesOf(order)) {
    const n = bowl.toppings[topping];
    if (extra && n > 0) return no(`who asked for ${topping}? not me. take it out.`);
    if (max === 0 && n > 0) return no(`i said NO ${topping}. there is ${topping}.`);
    if (n < min || n > max) return no(`i count ${n} ${topping}. i wanted ${min}.`);
  }
  return {ok:true, complaint:null};
}

// null when the cat has had everything.
export const nextOrder = served => ORDERS.find(o => !served.includes(o.id)) ?? null;

// What to tap next: a broth id, a topping, 'less-' and a topping, or 'serve'.
export function hintFor(order, bowl) {
  if (order.broth && bowl.broth !== order.broth) return order.broth;
  const wrong = rulesOf(order).find(r => bowl.toppings[r.topping] < r.min || bowl.toppings[r.topping] > r.max);
  if (!wrong) return 'serve';
  return bowl.toppings[wrong.topping] > wrong.max ? `less-${wrong.topping}` : wrong.topping;
}
