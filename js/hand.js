// The greeting hand on the start page. Original ASCII art for this site.
// ASCII robot hand: each digit has its own state, so any gesture can blend into any other.
// Finger levels: 0 extended, 1 half-bent, 2 curled, 3 pinch (index only, meets the thumb).
// Thumb states: 'out' (spread), 'tuck' (transition), 'across' (folded over palm), 'up' (thumbs-up), 'pinch'.
const W = 24, H = 16, P = 8;                 // grid size, palm top row
const COL = [7, 10, 13, 16];                 // index, middle, ring, pinky (3 chars wide)
const TOP = [2, 1, 2, 4];                    // fingertip row when extended
function render(s) {
  const g = Array.from({ length: H }, () => Array(W).fill(' '));
  const put = (r, c, str) => { for (let i = 0; i < str.length; i++) if (str[i] !== '·') g[r][c + i] = str[i]; };
  // fingers
  s.f.forEach((L, i) => {
    const c = COL[i];
    if (L === 0) {
      put(TOP[i], c, ' _ ');
      for (let r = TOP[i] + 1; r <= P; r++) put(r, c, (r === TOP[i] + 2 || r === P - 1) ? '|o|' : '| |');
    } else if (L === 1) {
      put(P - 3, c, ' _ '); put(P - 2, c, '|o|'); put(P - 1, c, '| |'); put(P, c, '| |');
    } else if (L === 2) {
      put(P - 1, c, ' _ '); put(P, c, '(_)');
    } else if (L === 3) {               // pinch: index curls down and meets the thumb tip (OK sign)
      put(P - 4, 5, ',--.'); put(P - 3, 4, '/    \\'); put(P - 2, 4, '|    |'); put(P - 1, 4, '\\    /'); put(P, 5, '\\__/|');
    }
  });
  // palm and wrist cuff (no forearm)
  for (let r = P + 1; r <= P + 4; r++) { put(r, 7, '|'); put(r, 18, '|'); }
  put(P + 2, 11, '(o)');
  put(P + 5, 8, '\\'); put(P + 5, 17, '/');
  put(P + 6, 9, '[======]');
  // thumb
  switch (s.t) {
    case 'out':   put(P - 1, 2, ' _'); put(P, 2, '| \\'); put(P + 1, 3, '\\ \\'); put(P + 2, 4, '\\ \\'); put(P + 3, 5, '\\_|'); break;
    case 'tuck':  put(P + 1, 5, '_'); put(P + 2, 4, '| \\'); put(P + 3, 5, '\\_|'); break;
    case 'across':put(P + 3, 7, '\\_____)'); put(P + 2, 7, '|'); break;
    case 'up':    put(P - 4, 4, ' _'); put(P - 3, 4, '| |'); put(P - 2, 4, '| |'); put(P - 1, 4, '|o|'); put(P, 4, '| |'); put(P + 1, 4, '| |'); put(P + 2, 4, '| |'); put(P + 3, 5, '\\_|'); break;
    case 'pinch': put(P + 1, 6, '\\'); put(P + 2, 7, '\\'); break;
  }
  return g.map(r => r.join('').replace(/\s+$/, '')).join('\n');
}
const GESTURES = {
  wave:      { t: 'out',    f: [0, 0, 0, 0], move: 'wave',   label: 'hello' },
  peace:     { t: 'across', f: [0, 0, 2, 2], move: 'tilt',   label: 'peace' },
  thumbsUp:  { t: 'up',     f: [2, 2, 2, 2], move: 'bounce', label: 'it works!' },
  point:     { t: 'across', f: [0, 2, 2, 2], move: 'tilt',   label: 'this way' },
  rock:      { t: 'across', f: [0, 2, 2, 0], move: 'bounce', label: 'rock on' },
  ok:        { t: 'pinch',  f: [3, 0, 0, 0], move: 'none',   label: 'precision grasp' },
  shaka:     { t: 'out',    f: [2, 2, 2, 0], move: 'tilt',   label: 'hang loose' },
  fist:      { t: 'across', f: [2, 2, 2, 2], move: 'none',   label: 'power grasp' },
};


// Sequences: gestures that are a short series of poses rather than one pose.
const SEQUENCES = {
  count: { label: 'counting', poses: [
    { t: 'across', f: [2, 2, 2, 2] }, { t: 'across', f: [0, 2, 2, 2] }, { t: 'across', f: [0, 0, 2, 2] },
    { t: 'across', f: [0, 0, 0, 2] }, { t: 'across', f: [0, 0, 0, 0] }, { t: 'out', f: [0, 0, 0, 0] } ], hold: 380 },
  ripple: { label: 'piano fingers', poses: [
    { t: 'out', f: [0, 0, 0, 2] }, { t: 'out', f: [0, 0, 2, 1] }, { t: 'out', f: [0, 2, 1, 0] },
    { t: 'out', f: [2, 1, 0, 0] }, { t: 'tuck', f: [1, 0, 0, 0] }, { t: 'out', f: [0, 0, 0, 0] } ], hold: 60 },
};

// One step of every digit toward the target, staggered from pinky to thumb.
function stepToward(cur, tgt, tick) {
  const next = { t: cur.t, f: cur.f.slice() };
  let moved = false;
  for (let i = 3; i >= 0; i--) {
    const delay = 3 - i;                       // pinky moves first, index last
    if (tick < delay) continue;
    const L = cur.f[i], T = tgt.f[i];
    if (L === T) continue;
    let n;
    if (L === 3) n = 1;                        // leave the pinch through half-bent
    else if (T === 3) n = (L === 1) ? 3 : 1;   // enter the pinch through half-bent
    else n = L + Math.sign(T - L);
    next.f[i] = n; moved = true;
  }
  if (tick >= 4 && cur.t !== tgt.t) { next.t = (cur.t === 'tuck') ? tgt.t : 'tuck'; moved = true; }
  const done = cur.t === tgt.t && cur.f.every((v, i) => v === tgt.f[i]);
  return done ? null : next;
}



// ---- the greeting: hello -> one random gesture -> point down-right, then rest ----
(() => {
  const el = document.getElementById('hand');
  if (!el) return;
  const rot = document.getElementById('rot'), box = document.getElementById('handbox');
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const TICK = 70, HOLD = 2600;
  let cur = { t: 'out', f: [0, 0, 0, 0] }, running = false, lastRandom = null;
  const draw = () => { el.textContent = render(cur); };
  const setMove = m => { el.className = 'hand' + (m && m !== 'none' ? ' ' + m : ''); };
  async function goTo(p) { let k = 0, n; while ((n = stepToward(cur, p, k++))) { cur = n; draw(); await sleep(TICK); } }
  async function play(key) {
    setMove('none');
    if (SEQUENCES[key]) { for (const p of SEQUENCES[key].poses) { await goTo(p); await sleep(SEQUENCES[key].hold); } }
    else { await goTo(GESTURES[key]); setMove(GESTURES[key].move); }
  }
  const KEYS = [...Object.keys(GESTURES), ...Object.keys(SEQUENCES)].filter(k => !['wave', 'point', 'fist'].includes(k));

  async function greet() {
    if (running) return; running = true;
    if (rot.classList.contains('down')) { rot.classList.remove('down'); await sleep(900); }
    // 1. hello
    await play('wave'); await sleep(HOLD + 600);
    // 2. one random gesture (never hello or point, and not the same as last time)
    let k; do { k = KEYS[Math.floor(Math.random() * KEYS.length)]; } while (k === lastRandom);
    lastRandom = k; await play(k); await sleep(HOLD);
    // 3. point, then turn (165 degrees on desktop, 180 on mobile) so the index points at the content, and rest there
    await play('point'); setMove('none'); rot.classList.add('down');
    running = false;
  }

  draw();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;   // one static frame, no motion
  box.addEventListener('click', greet);                                // a click replays the greeting
  greet();
})();
