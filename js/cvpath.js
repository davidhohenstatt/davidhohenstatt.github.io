// CV path: a new random meandering ASCII line on every visit (click the robot to draw another).
// Port of the build-time generator; the HTML ships with one pre-drawn path as the no-JS fallback.
(function () {
  const pre = document.querySelector('pre.tl-d');
  if (!pre || !pre.dataset.cv) return;
  const BENDS = JSON.parse(pre.dataset.cv);            // [[date, org, role], ...]
  const LT = 47, G = 4, PW = 38, PL = LT + G, RT = PL + PW + G, TOTAL = RT + 47;
  const MID = PL + Math.floor(PW / 2) - 5;
  const MIN_GAP = 5;                                    // rows between milestones; labels are 3 lines tall
  const ROBOT = ['  .---.', ' ( o o )', '  |=_=|', ' /|___|\\', '  d   b'];
  const CURL_S = ['|   .-.', ' \\ /   \\', '  X     |', ' / \\   /', "|   '-'"];
  const CURL_L = ['|    .--.', ' \\  /    \\', '  \\/      |', '  /\\      |', ' /  \\    /', "|    '--'"];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const rint = (a, b) => Math.floor(rnd(a, b + 1));
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  function mirror(rows) {
    const sw = { '/': '\\', '\\': '/', '(': ')', ')': '(' };
    const w = Math.max(...rows.map(r => r.length));
    return [rows.map(r => [...r.padEnd(w)].reverse().map(c => sw[c] || c).join('')), w - 1];
  }

  function draw() {
    // random shape: three sines with unrelated periods, random gaps, 2-4 curls at random spots
    const A = [rnd(7, 10), rnd(2, 3.5), rnd(0.4, 0.9)], P = [rnd(24, 34), rnd(14, 20), rnd(9, 14)];
    const PH = [rnd(0, 6.283), rnd(0, 6.283), rnd(0, 6.283)];
    const meander = s => MID + A.reduce((acc, a, k) => acc + a * Math.sin(2 * Math.PI * s / P[k] + PH[k]), 0);
    const gaps = BENDS.map((_, k) => k === 0 ? rint(2, 4) : rint(MIN_GAP, 8));
    const ms = []; gaps.reduce((acc, g) => { ms.push(acc + g); return acc + g; }, 0);
    const S_END = ms[ms.length - 1] + 12;   // slack; trimmed after the last milestone
    const loops = new Map();
    const nLoops = rint(2, 4);
    for (let tries = 0; loops.size < nLoops && tries < 50; tries++) {
      const s = rint(2, S_END - 3);
      if ([...loops.keys()].some(t => Math.abs(t - s) < 7)) continue;
      loops.set(s, Math.random() < 0.5 ? CURL_S : CURL_L);
    }
    // rows: ['c', text, x] for curl rows, ['m', s, x] for meander rows
    const rows = []; let off = 0;
    for (let s = 0; s <= S_END; s++) {
      if (loops.has(s) && rows.length) {
        let stamp = loops.get(s), shift = 0;
        const x = rows[rows.length - 1][2];
        off = x - Math.round(meander(s));
        if (x > MID + 5) [stamp, shift] = mirror(stamp);
        stamp.forEach(line => rows.push(['c', line, x - shift]));
      }
      let x = Math.round(meander(s)) + off;
      x = Math.min(PL + PW - 2, Math.max(PL + 2, x));
      rows.push(['m', s, x]);
    }
    // milestones: nearest near-vertical meander row, at least MIN_GAP rows below the previous one
    const idx = new Map(); rows.forEach((r, i) => { if (r[0] === 'm') idx.set(r[1], i); });
    const vertical = i => rows[i + 1] && rows[i + 1][0] === 'm' && Math.abs(rows[i + 1][2] - rows[i][2]) <= 1;
    const ok = (i, prev, strict) => i >= 1 && i >= prev + MIN_GAP && i < rows.length - 4 && rows[i][0] === 'm' && (!strict || vertical(i));
    const at = []; let prev = -9;
    ms.forEach(want => {
      want = idx.get(want); let i = -1;
      for (const strict of [true, false]) {
        for (let dk = 0; dk <= 8 && i < 0; dk++) for (const c of [want + dk, want - dk]) if (i < 0 && ok(c, prev, strict)) i = c;
        if (i >= 0) break;
      }
      if (i < 0) i = prev + MIN_GAP;
      at.push(i); prev = i;
    });
    let end = Math.min(rows.length, prev + 4);
    while (end < rows.length && rows[end - 1][0] === 'c') end++;   // never cut a curl in half
    rows.length = end;
    const n = rows.length;
    const grid = rows.map(() => Array.from({ length: TOTAL }, () => [' ', null]));
    const put = (i, x, str, cls) => { [...str].forEach((ch, k) => { if (x + k >= 0 && x + k < TOTAL) grid[i][x + k] = [ch, cls]; }); };
    rows.forEach((row, i) => {
      if (row[0] === 'c') { put(i, row[2], row[1], 'p'); return; }
      const a = row[2];
      let b = i + 1 < n ? rows[i + 1][2] : a;
      if (i + 1 < n && rows[i + 1][0] === 'c') b = a;
      const d = b - a;
      if (d === 0) put(i, a, '|', 'p');
      else if (d === 1) put(i, a, '\\', 'p');
      else if (d === -1) put(i, a, '/', 'p');
      else if (d > 1) put(i, a, "'" + '-'.repeat(d - 1) + '.', 'p');
      else put(i, b, '.' + '-'.repeat(-d - 1) + "'", 'p');
    });
    put(n - 1, 0, ' '.repeat(TOTAL), null); put(n - 1, rows[n - 1][2], '|', 'p');
    BENDS.forEach(([date, org, role], k) => {
      const i = at[k];
      const x = rows[i][2];
      put(i, x, 'o', 's');
      const lines = (date ? [[date, 'd'], [org, 'n'], [role, 'a']] : [[org, 'n'], [role, 'a']]).filter(l => l[0]);
      const run = i + 1 < n && rows[i + 1][0] === 'm' ? rows[i + 1][2] - x : 0;   // a flat run leaves on one side
      const left = run > 1 ? true : run < -1 ? false : x < MID + 5;
      if (left) {
        put(i, LT + 1, ' ' + '.'.repeat(Math.max(0, x - LT - 3)) + ' ', 'a'); put(i, x, 'o', 's');
        lines.forEach(([t, c], j) => { if (i + j < n) put(i + j, LT - t.length, t, c); });
      } else {
        put(i, x + 1, ' ' + '.'.repeat(Math.max(0, RT - x - 3)) + ' ', 'a');
        lines.forEach(([t, c], j) => { if (i + j < n) put(i + j, RT, t, c); });
      }
    });
    const line = cells => {
      let out = '', cur = null, buf = '';
      for (const [ch, cls] of [...cells, ['', 'END']]) {
        if (cls !== cur) { if (buf) out += cur ? `<span class="${cur}">${esc(buf)}</span>` : esc(buf); cur = cls; buf = ''; }
        buf += ch;
      }
      return out.replace(/\s+$/, '');
    };
    const blank = () => Array.from({ length: TOTAL }, () => [' ', null]);
    const row = (x, s, cls = 'p') => { const c = blank(); [...s].forEach((ch, k) => { if (ch !== ' ') c[x + k] = [ch, cls]; }); return c; };
    const x0 = rows[0][2], xe = rows[n - 1][2], box = '+' + '-'.repeat(11) + '+';
    const top = row(xe - 6, box); top[xe] = ['+', 'p'];
    const out = [
      ...ROBOT.map(r => line(row(x0 - 4, r, 'p robot'))),
      ...grid.map(line),
      line(top), line(row(xe - 6, '|   today   |')), line(row(xe - 6, box)),
    ];
    pre.innerHTML = out.join('\n');
  }

  draw();
  pre.addEventListener('click', e => { if (e.target.closest('.robot')) draw(); });
})();
