// Sculpts the graph's tree with Sculta (https://github.com/wrong-nebula/sculta, MIT) and writes data/tree.js.
// Run `node tree/build.mjs` after adding or removing topics or skills in data/catalog.js.
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = new URL('..', import.meta.url), window = {};
new Function('window', readFileSync(new URL('data/catalog.js', root), 'utf8'))(window);
const { discs } = window.CATALOG, N = discs.length, TAU = Math.PI * 2, GOLD = 2.39996;
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, wob = a => (rnd() - .5) * 2 * a;
const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), sub = (a, b) => add(a, b, -1), len = a => Math.hypot(...a), unit = a => { const l = len(a) || 1; return a.map(v => v / l); };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), smooth = t => t * t * (3 - 2 * t);
const bez = (a, b, c, d, t) => mix(mix(mix(a, b, t), mix(b, c, t), t), mix(mix(b, c, t), mix(c, d, t), t), t);

// z is up. Every branch: a path, a radius at each point, and when each point appears (0 to 1) as the tree grows
const branches = [], place = { d: [], s: {} }, TRUNK = 205;
const axis = z => [26 * Math.sin(z / 92) - z * .1, 15 * Math.sin(z / 75 + 1), z]; // the trunk leans and bends
const girth = z => 27 + 40 * Math.exp(-z / 34) + 15 * Math.max(0, z / TRUNK - .55);
const grow = (path, from, to) => { let l = 0; const at = path.map((p, i) => i ? l += len(sub(p, path[i - 1])) : 0); return at.map(v => from + (to - from) * v / l); };

branches.push({ id: 255, path: Array.from({ length: 14 }, (_, i) => axis(i / 13 * TRUNK * .98 - 4)), rad: Array.from({ length: 14 }, (_, i) => 27 - i * .9), g: Array.from({ length: 14 }, (_, i) => i / 13 * .3), sides: 10 });
discs.forEach((d, i) => {
  const f = (i + .5) / N, phi = i * GOLD, R = 400 * Math.sqrt(f), tip = [R * Math.cos(phi) * 1.12, R * Math.sin(phi), 520 - 235 * f ** 1.4 + wob(22)];
  place.d.push(tip);
  const inner = i % 3 === 0 ? .72 : 1, fork = TRUNK * (.72 + .28 * (1 - f)), turn = z => phi + 2.1 * (1 - z / fork), trunk = [];
  for (let k = 0; k <= 13; k++) { const z = k / 13 * fork, c = axis(z), r = girth(z) * inner; trunk.push([c[0] + r * Math.cos(turn(z)), c[1] + r * Math.sin(turn(z)), z]); }
  // the root: out from the foot of the trunk, arching, then down into the ground
  const a0 = turn(0), reach = 120 + rnd() * 190, out = [Math.cos(a0), Math.sin(a0), 0], side = [-out[1], out[0], 0], bend = wob(70), roots = [];
  for (let k = 1; k <= 11; k++) { const t = k / 11; roots.push(add(add(add(trunk[0], out, reach * t), side, bend * t * t + 9 * Math.sin(t * 9 + i)), [0, 0, 13 * Math.sin(t * Math.PI * 2.2) * (1 - t) - 7 * t])); }
  const end = trunk.at(-1), rise = unit(sub(end, trunk.at(-2))), limb = [], far = len(sub(tip, end)), nx = wob(3), ny = wob(3);
  for (let k = 1; k <= 20; k++) { const t = k / 20, p = bez(end, add(end, rise, far * .42), add(tip, [Math.cos(phi) * -far * .3, Math.sin(phi) * -far * .3, -far * .1]), tip, t), w = Math.sin(t * Math.PI) * 11; limb.push(add(p, [w * Math.sin(t * 9 + nx), w * Math.cos(t * 8 + ny), w * .8 * Math.sin(t * 11 + nx)])); }
  const path = [...roots.reverse(), ...trunk, ...limb], g = [...grow([trunk[0], ...[...roots].reverse()], 0, .34).slice(1).reverse(), ...grow(trunk, 0, .3), ...grow([end, ...limb], .3, .66).slice(1)];
  const rad = [...roots.map((_, k) => 1.2 + 9.5 * ((k + 1) / 11) ** .8), ...trunk.map((_, k) => 13.5 - k * .22), ...limb.map((_, k) => 10.6 - 6.4 * ((k + 1) / 20) ** .7)];
  branches.push({ id: i, path, rad, g, sides: 9 });

  // skills fan out from the topic, away from the trunk
  const away = unit([tip[0], tip[1], 70 + 190 * (1 - f)]), u = unit([-away[1], away[0], 0]), v = [away[1] * u[2] - away[2] * u[1], away[2] * u[0] - away[0] * u[2], away[0] * u[1] - away[1] * u[0]];
  d.s.forEach((s, j) => {
    const a = j / d.s.length * TAU + i, L = 100 + rnd() * 42, dir = unit(add(add(away, u, .95 * Math.cos(a)), v, .8 * Math.sin(a))), top = add(tip, dir, L); place.s[s.id] = top;
    const from = limb[17], start = unit(sub(tip, limb[16])), twig = Array.from({ length: 9 }, (_, k) => { const t = k / 8, w = Math.sin(t * Math.PI) * 5; return add(bez(from, add(from, start, L * .4), add(top, dir, -L * .35), top, t), [w * Math.sin(t * 8 + j), w * Math.cos(t * 7 + j), 0]); });
    branches.push({ id: i, path: twig, rad: twig.map((_, k) => 3.5 - 2.5 * (k / 8) ** .8), g: grow(twig, .6, .84), sides: 6 });
    for (let q = 0; q < 4; q++) { // small twigs that hold the leaves
      const k = 4 + q, p = twig[k], e = unit([dir[0] + wob(1.1), dir[1] + wob(1.1), dir[2] + wob(.9)]), l = 26 + rnd() * 26, sm = [0, .33, .66, 1].map(t => add(add(p, e, l * t), [0, 0, 5 * Math.sin(t * 3)]));
      branches.push({ id: i, path: sm, rad: [1.5, 1.15, .8, .4], g: grow(sm, .6 + .24 * k / 8, .92), sides: 4 });
    }
  });
});

const pt = p => `(${p.map(v => v.toFixed(2)).join(',')})`;
// each strand is a gnarled ring swept along its path, thinning as it goes
const ring = (n, k) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, r = n > 6 ? 1 + .2 * Math.sin(a * 3 + k) + .08 * Math.cos(a * 4 + k) : 1; return `(${(r * Math.cos(a)).toFixed(3)},${(r * Math.sin(a)).toFixed(3)})`; });
const code = branches.map((b, i) => `b${i} = sweep([${ring(b.sides, i)}], [${b.path.map(pt)}], scales=[${b.rad.map(r => r.toFixed(2))}], twist=${b.sides > 6 ? 200 : 0})`).join('\n');
writeFileSync(new URL('tree/tree.sculta', root), `# Written by build.mjs: every strand of the tree as a Sculta sweep\n${code}\n`);
const glbFile = join(mkdtempSync(join(tmpdir(), 'tree-')), 'tree.glb');
console.log(execFileSync('npx', ['-y', 'sculta-3d@0.6.0', 'eval', '--scene', '--out', glbFile, new URL('tree/tree.sculta', root).pathname], { encoding: 'utf8', maxBuffer: 1e8 }).split('\n')[0]);

const glb = readFileSync(glbFile), jl = glb.readUInt32LE(12), J = JSON.parse(glb.subarray(20, 20 + jl)), bin = glb.subarray(28 + jl);
const read = n => { const a = J.accessors[n], v = J.bufferViews[a.bufferView], w = { SCALAR: 1, VEC3: 3 }[a.type], T = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array }[a.componentType], o = (v.byteOffset || 0) + (a.byteOffset || 0), n1 = a.count * w; return new T(bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + n1 * T.BYTES_PER_ELEMENT)); };
const verts = [], index = [], S = 40; // positions are stored as 1/40 units
for (const node of J.nodes) {
  const b = /^b\d+$/.test(node.name || '') && branches[+node.name.slice(1)]; if (!b || node.mesh === undefined) continue; b.done = true;
  for (const pr of J.meshes[node.mesh].primitives) {
    const P = read(pr.attributes.POSITION), I = read(pr.indices), seen = new Map(), map = [];
    for (let i = 0; i < P.length; i += 3) {
      const p = [P[i], -P[i + 2], P[i + 1]], key = p.map(v => v.toFixed(2)).join(); // glTF is y-up, the paths are z-up
      if (!seen.has(key)) {
        let best = 1e9, c, g, rad; // the closest point of the path is the centre this vertex grows out of
        for (let k = 1; k < b.path.length; k++) { const a = b.path[k - 1], ab = sub(b.path[k], a), t = Math.max(0, Math.min(1, sub(p, a).reduce((s, v, q) => s + v * ab[q], 0) / (len(ab) ** 2 || 1))), at = add(a, ab, t), d = len(sub(p, at)); if (d < best) { best = d; c = at; g = b.g[k - 1] + (b.g[k] - b.g[k - 1]) * t; rad = b.rad[k - 1] + (b.rad[k] - b.rad[k - 1]) * t; } }
        const n = unit(sub(p, c)); seen.set(key, verts.length);
        verts.push([p[0], p[2], -p[1], g, best, n[0], n[2], -n[1], best / rad, b.id]);
      }
      map.push(seen.get(key));
    }
    for (let i = 0; i < I.length; i += 3) { const t = [map[I[i]], map[I[i + 1]], map[I[i + 2]]]; if (new Set(t).size === 3) index.push(...t); }
  }
}
const lost = branches.filter(b => !b.done).length; if (lost) throw new Error(`${lost} branches are missing from the model`);
if (verts.length > 65535) throw new Error('Too many vertices for a 16-bit index');
const buf = Buffer.alloc(verts.length * 16); // x y z, grow, radius (int16), direction from the centre, bark height (int8), branch (uint8), padding
verts.forEach((v, i) => { const o = i * 16; for (let k = 0; k < 3; k++) buf.writeInt16LE(Math.round(v[k] * S), o + k * 2); buf.writeInt16LE(Math.round(v[3] * 32767), o + 6); buf.writeInt16LE(Math.round(v[4] * S), o + 8); for (let k = 0; k < 3; k++) buf.writeInt8(Math.round(v[5 + k] * 127), o + 10 + k); buf.writeInt8(Math.max(-127, Math.min(127, Math.round((v[8] - 1) * 254))), o + 13); buf.writeUInt8(v[9], o + 14); });
const up = p => [p[0], p[2], -p[1]].map(v => Math.round(v * 10) / 10);
writeFileSync(new URL('data/tree.js', root), `window.TREE_DATA=${JSON.stringify({ scale: S, discs: place.d.map(up), skills: Object.fromEntries(Object.entries(place.s).map(([k, p]) => [k, up(p)])), verts: buf.toString('base64'), index: Buffer.from(new Uint16Array(index).buffer).toString('base64') })};\n`);
console.log(`${branches.length} branches, ${verts.length} vertices, ${index.length / 3} triangles`);
