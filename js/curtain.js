// The sliced curtain at the door.
export function hangCurtain(button, onOpen) {
  const lengths = [84, 88, 82, 89, 85], shifts = [0, -60, 34, -28, 46], strips = [];
  lengths.forEach((length, i) => {
    const strip = document.createElement('span'), white = i % 2;
    strip.className = 'strip';
    strip.style.cssText = `--i:${i};--out:${Math.abs(i - 2)};left:${i * 20}%;height:${length}%;background:${white ? '#fff' : '#d90d12'}`;
    strip.innerHTML = `<svg aria-hidden="true" style="left:${-i * 100}%" viewBox="0 0 400 760" preserveAspectRatio="xMidYMid slice"><g class="word" transform="translate(0 ${shifts[i]})" fill="${white ? '#000' : '#fff'}" font-family="Dela Gothic One,Impact" text-anchor="middle"><text x="200" y="455" font-size="390">零</text><text x="200" y="610" font-size="118">denki</text></g></svg>`;
    button.append(strip); strips.push(strip);
  });
  let startX = null, side = 1, pulled = 0, open = false;
  const pull = amount => strips.forEach((strip, i) => {
    const way = i < 2 ? -1 : i > 2 ? 1 : side, far = i === 2 ? 330 : 230 + Math.abs(i - 2) * 20;
    strip.style.transform = `translateX(${way * amount * far}%) rotate(${-way * Math.sin(amount * 3.1) * 7}deg)`;
  });
  const enter = () => {
    if (open) return;
    open = true; button.classList.remove('drag'); pull(1); button.classList.add('open'); onOpen();
  };
  setTimeout(() => button.classList.add('hung'), 2000); // later swipes must not drop it again
  const letGo = () => { startX = null; button.classList.remove('drag'); };
  button.onpointerdown = e => { startX = e.clientX; button.setPointerCapture(e.pointerId); button.classList.add('drag', 'hung'); };
  button.onpointermove = e => {
    if (startX === null) return;
    const dx = e.clientX - startX; side = dx < 0 ? -1 : 1; pulled = Math.min(1, Math.abs(dx) / 260); pull(pulled);
  };
  button.onpointerup = () => {
    if (startX === null) return;
    letGo(); if (pulled > .12 || pulled < .06) enter(); else pull(0); pulled = 0;
  };
  button.onpointercancel = () => { letGo(); pulled = 0; if (!open) pull(0); };
  button.onclick = e => { if (e.detail === 0) enter(); }; // keyboard and screen readers
}
