// ASCII buttons and the animated drawings. No colour changes: everything moves in ASCII.

// ---- ASCII buttons: on hover or focus the border "runs" and the label gets arrows ----
document.querySelectorAll('.abtn').forEach(a => {
  const pre = a.querySelector('pre'), t = a.dataset.t, rest = pre.textContent;
  const [top, , bottom] = rest.split('\n'), n = top.length - 2;   // inner width; labels may be padded
  const l = Math.floor((n - t.length - 2) / 2);
  const mid = '|' + ' '.repeat(l) + '>' + t + '<' + ' '.repeat(n - t.length - 2 - l) + '|';
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let timer = null, ph = 0;
  const frame = () => {
    const run = Array.from({ length: n }, (_, i) => ((i + ph) % 4 === 0 ? '=' : '-')).join('');
    const back = Array.from({ length: n }, (_, i) => ((i - ph + 400) % 4 === 0 ? '=' : '-')).join('');
    pre.textContent = '+' + run + '+\n' + mid + '\n+' + back + '+'; ph++;
  };
  const on = () => { if (timer) return; if (still) { pre.textContent = [top, mid, bottom].join('\n'); return; } frame(); timer = setInterval(frame, 90); };
  const off = () => { clearInterval(timer); timer = null; pre.textContent = rest; };
  a.addEventListener('mouseenter', on); a.addEventListener('mouseleave', off);
  a.addEventListener('focus', on); a.addEventListener('blur', off);
});

// ---- animated drawings (drone through a gate, conveyor under a camera); only while on screen ----
const ANIM = {};
ANIM.drone = (t) => {
  // side view: a drone flies left to right through a gate, then loops
  const W = 40, H = 9, gx = 20;
  const g = Array.from({ length: H }, () => Array(W).fill(' '));
  const put = (r, c, s) => { for (let i = 0; i < s.length; i++) { const x = c + i; if (x >= 0 && x < W && s[i] !== '~') g[r][x] = s[i]; } };
  const x = (t % 52) - 10;                     // drone position
  // trail
  for (let i = 3; i < 12; i += 3) if (x - i >= 0) put(4, x - i, '.');
  // gate back post
  for (let r = 1; r < 8; r++) put(r, gx + 3, '|');
  // drone
  put(3, x, '-o-+-o-'); put(4, x + 2, '[=]');
  // gate front post and top bar (drawn last so the drone passes through it)
  put(0, gx, '+====+'); for (let r = 1; r < 8; r++) put(r, gx, '|');
  put(8, 0, '_'.repeat(W));
  return g.map(r => r.join('')).join('\n');
};
ANIM.tesla = (t) => {
  // a conveyor carries plastic parts under a polarisation camera; parts with a defect get flagged
  const W = 38, base = t % 9, shift = Math.floor(t / 9);
  const belt = Array(W).fill(' ');
  let flagged = false;
  for (let n = 0; n < 6; n++) {
    const x = n * 9 + base - 8, id = n - shift, bad = [1, 3].includes(((id % 5) + 5) % 5);
    const s = bad ? '(_x)' : '(__)';
    for (let j = 0; j < 4; j++) if (x + j >= 0 && x + j < W) belt[x + j] = s[j];
    if (bad && x >= 12 && x <= 16) flagged = true;
  }
  const rollers = Array.from({ length: W }, (_, i) => ((i - base + 45) % 9 === 0 ? 'o' : '_')).join('');
  return [
    '            +-----+',
    '            | [o] |  polarised',
    '            +--+--+  camera',
    '               |',
    '              / \\' + (flagged ? '   <- defect!' : ''),
    ' ' + belt.join(''),
    '|' + rollers + '|',
  ].join('\n');
};

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const pres = [...document.querySelectorAll('pre[data-anim]')]; let t = 0;
  const io = new IntersectionObserver(es => es.forEach(e => { e.target.dataset.vis = e.isIntersecting ? '1' : ''; }));
  pres.forEach(p => io.observe(p));
  if (pres.length) setInterval(() => { t++; pres.forEach(p => { if (p.dataset.vis) p.textContent = ANIM[p.dataset.anim](t); }); }, 110);
}
