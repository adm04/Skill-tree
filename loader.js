// The loading screen: a seed of light falls, and a glowing tree grows out of it. app.js calls SPROUT(progress 0 to 1, time in ms).
window.SPROUT = (() => {
'use strict';
const cv = document.querySelector('#sprout'), x = cv.getContext('2d'), TAU = Math.PI * 2, clamp = v => Math.max(0, Math.min(1, v)), ease = v => 1 - (1 - v) ** 3;
let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, off = a => (rnd() - .5) * 2 * a;
const wood = [], leaves = [], motes = Array.from({ length: 110 }, () => [rnd() * TAU, .5 + rnd(), rnd(), .6 + rnd() * 1.6]); // the tree stands on 0, 0 and is about 400 tall
function branch(px, py, ang, len, w, born, depth) {
  const n = 5, took = .1; let bend = off(.09);
  for (let i = 0; i < n; i++) {
    const nx = px + Math.cos(ang) * len / n, ny = py + Math.sin(ang) * len / n, w2 = w * (1 - .34 / n);
    wood.push([px, py, nx, ny, w, born + took * i / n, took / n]); px = nx; py = ny; w = w2; bend += off(.07); ang += bend;
    if (depth > 1 && i === 2 && rnd() < .4) branch(px, py, ang + (rnd() < .5 ? -1 : 1) * (.5 + rnd() * .5), len * .55, w * .5, born + took * .5, Math.min(7, depth + 2));
  }
  if (depth >= 6 || w < 1) { for (let k = 0; k < 6; k++) leaves.push([px + off(24), py + off(20), 1.5 + rnd() * 3, .6 + rnd() * .32, rnd()]); return; }
  const kids = rnd() < .34 ? 3 : 2, wide = .5;
  for (let k = 0; k < kids; k++) { const a = ang + (k / (kids - 1) - .5) * 2 * wide + off(.13); branch(px, py, a + (Math.sin(a) > -.12 ? (Math.cos(a) > 0 ? -.35 : .35) : 0), len * (.77 + off(.09)), w * (kids === 2 ? .68 : .56), born + took * .92, depth + 1); }
}
for (let j = 0; j < 7; j++) { // the trunk: strands that twist round each other, then part into limbs
  const at = h => { const a = j / 7 * TAU + h * 2.6, R = 11 + 20 * (1 - h) ** 5 + 5 * h * h; return [Math.cos(a) * R + 5 * Math.sin(h * 4), -h * 128 + Math.sin(a) * 4]; };
  for (let i = 0; i < 16; i++) wood.push([...at(i / 16), ...at((i + 1) / 16), 10.5 - i * .2, .13 + .17 * i / 16, .17 / 16]);
  branch(...at(1), -Math.PI / 2 + (Math.cos(j / 7 * TAU + 2.6) * 1.15) + off(.08), 66, 7.4, .3, 1);
}
for (let k = 0; k < 9; k++) { const s = k % 2 ? 1 : -1; let px = s * 3, py = -3, a = s > 0 ? .15 + rnd() * .5 : Math.PI - .15 - rnd() * .5, w = 9; const l = 9 + rnd() * 9; for (let i = 0; i < 9; i++) { const nx = px + Math.cos(a) * l, ny = py + Math.sin(a) * l * .5; wood.push([px, py, nx, ny, w, .12 + i * .018, .02]); px = nx; py = ny; w *= .77; a += off(.4); } }
const xs = leaves.map(l => l[0]), left = Math.min(...xs), right = Math.max(...xs), mid = (left + right) / 2;
const glow = document.createElement('canvas'); glow.width = glow.height = 64; { const q = glow.getContext('2d'), f = q.createRadialGradient(32, 32, 0, 32, 32, 32); f.addColorStop(0, 'rgba(255,250,225,1)'); f.addColorStop(.18, 'rgba(255,214,120,.75)'); f.addColorStop(.5, 'rgba(240,140,30,.2)'); f.addColorStop(1, 'rgba(220,110,10,0)'); q.fillStyle = f; q.fillRect(0, 0, 64, 64); }
const dot = (px, py, r, a) => { if (a > .01) { x.globalAlpha = Math.min(1, a); x.drawImage(glow, px - r, py - r, r * 2, r * 2); } };

return (p, now) => {
  const vw = innerWidth, vh = innerHeight, dpr = Math.min(2, devicePixelRatio || 1), t = now / 1000, W = Math.round(vw * dpr), H = Math.round(vh * dpr);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const k = Math.min(vh / 640, vw / (right - left + 50), 1.35), X = vw / 2 - mid * k * .6, Y = vh / 2 + 165 * k;
  x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, vw, vh); x.translate(X, Y); x.scale(k, k); x.lineCap = 'round'; x.globalCompositeOperation = 'lighter';
  const land = clamp((p - .1) / .08);
  dot(0, -190, 420, .16 * ease(clamp((p - .2) / .8))); x.save(); x.scale(1, .24); dot(0, 0, 330, .75 * land); x.restore(); // light in the crown and on the ground
  if (p < .14) { const f = clamp(p / .11), y = -360 * (1 - f * f); for (let i = 0; i < 9; i++) dot(Math.sin(t * 5 + i * .3) * 3, y - i * 11 * f, 24 - i * 2, 1 - i / 9); } // the seed
  for (let i = 0; i < 3; i++) { const r = clamp((p - .1 - i * .07) / .42); if (r > 0 && r < 1) { x.globalAlpha = (1 - r) * .75; x.strokeStyle = '#ffc766'; x.lineWidth = 1.8 * (1 - r) + .3; x.beginPath(); x.ellipse(0, 0, 330 * ease(r), 80 * ease(r), 0, 0, TAU); x.stroke(); } }
  for (let i = 0; i < 90; i++) { const a = -Math.PI / 2 + i / 90 * TAU, on = i / 90 < p, head = Math.abs(i / 90 - p) < .012; x.globalAlpha = on ? .95 : .16; x.fillStyle = '#ffd58a'; x.beginPath(); x.arc(Math.cos(a) * 214, Math.sin(a) * 52, on ? 1.7 : 1.1, 0, TAU); x.fill(); if (head) dot(Math.cos(a) * 214, Math.sin(a) * 52, 20, 1); } // the ring fills as the page loads
  const tips = [];
  for (const [soft, col] of [[1, '#8a430c'], [.42, '#ffcf7d']]) {
    x.strokeStyle = col; x.globalCompositeOperation = soft === 1 ? 'source-over' : 'lighter';
    for (const s of wood) {
      const g = (p - s[5]) / s[6]; if (g <= 0) continue; const q = Math.min(1, g), ex = s[0] + (s[2] - s[0]) * q, ey = s[1] + (s[3] - s[1]) * q, full = .35 + .65 * clamp((p - s[5]) / .22); // thickens after it sprouts
      const run = soft === .42 ? .3 + .7 * Math.max(0, Math.sin(s[5] * 26 - t * 7)) ** 6 : 1;
      x.globalAlpha = run; x.lineWidth = Math.max(.6, s[4] * full * soft); x.beginPath(); x.moveTo(s[0], s[1]); x.lineTo(ex, ey); x.stroke();
      if (g < 1 && soft === 1) tips.push([ex, ey, s[4]]);
    }
  }
  x.globalCompositeOperation = 'lighter'; for (const [a, b, w] of tips) dot(a, b, 7 + w * .9, .9);
  for (const [a, b, r, born, f] of leaves) { const g = clamp((p - born) / .08); if (!g) continue; const pop = g < 1 ? 1 + Math.sin(g * Math.PI) * 1.3 : 1, sway = Math.sin(t * 1.6 + f * 9) * 1.6; dot(a + sway, b, r * 3.1 * pop * ease(g), (.45 + .45 * Math.sin(t * 4 + f * 40)) * .8 + (g < 1 ? .4 : .1)); }
  for (const [a, s, h, r] of motes) { const R = (120 + 210 * s) * (1.25 - .55 * p), c = a + t * (1.5 - s * .6), up = (h + t * .16 * s) % 1; dot(Math.cos(c) * R, Math.sin(c) * R * .24 - up * 400, r * 3.4, Math.sin(up * Math.PI) * clamp(p * 5) * .85); } // sparks circling up
  x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
};
})();
