// Draws the glowing tree behind the graph with plain WebGL. The mesh is sculpted by tree/build.mjs and stored in data/tree.js.
window.TREE = (() => {
'use strict';
const D = window.TREE_DATA, MID = 300, FAR = 1900, eye = { yaw: 0, pitch: .1 }; // y is up; the view turns around a point MID above the ground
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
let gl, tree, leaf, glow, count, leaves;
// a point of the tree on the flat map: x, y, scale, and how near it is
function at([x, y, z], yaw = eye.yaw, pitch = eye.pitch) {
  const c = Math.cos(yaw), s = Math.sin(yaw), X = x * c + z * s, Z = z * c - x * s, Y = y - MID, cp = Math.cos(pitch), sp = Math.sin(pitch), near = Y * sp + Z * cp, k = FAR / (FAR - near);
  return [X * k, -(Y * cp - Z * sp) * k, k, near];
}
const VIEW = `precision highp float;uniform vec4 eye;uniform vec3 cam;uniform vec2 view;uniform float grow,time,focus;
vec3 turn(vec3 p){float X=p.x*eye.x+p.z*eye.y,Z=p.z*eye.x-p.x*eye.y;return vec3(X,p.y*eye.z-Z*eye.w,p.y*eye.w+Z*eye.z);}
vec4 put(vec3 p,out float k){vec3 q=turn(p-vec3(0.,${MID}.,0.));k=${FAR}./(${FAR}.-q.z);vec2 s=vec2(q.x,-q.y)*k*cam.z+cam.xy;return vec4(s.x/view.x*2.-1.,1.-s.y/view.y*2.,-q.z/1600.,1.)/k;}
float pick(float id){return focus<0.?1.:abs(id-focus)<.5?1.25:.2;}
`;
const SHADERS = {
  tree: [`attribute vec3 pos,dir;attribute float born,rad,ridge,id;varying vec3 n;varying float g,h,a,near;
void main(){float vis=clamp((grow*1.08-born)/.08,0.,1.),k;vec3 p=pos/${D?.scale}.;gl_Position=put(p-dir*(rad/${D?.scale}.)*(1.-vis),k);n=turn(dir);g=born;h=ridge;a=pick(id)*(id>254.?.6:1.);near=k;}`,
  `precision highp float;uniform float grow,time;varying vec3 n;varying float g,h,a,near;
void main(){if(g>grow*1.08)discard;vec3 N=normalize(n);float lit=max(0.,dot(N,normalize(vec3(-.35,.75,.55)))),rim=pow(1.-clamp(N.z,0.,1.),2.2),ridge=smoothstep(-.15,.45,h);
float flow=pow(.5+.5*sin(g*46.-time*1.7),14.)*ridge,tip=exp(-max(0.,grow*1.08-g)*26.)*step(grow,.999);
vec3 c=vec3(.17,.07,.016)+vec3(.78,.40,.10)*lit*(.3+.7*ridge)+vec3(1.,.62,.20)*rim*.95+vec3(1.,.76,.36)*pow(ridge,3.)*.5+vec3(1.,.82,.48)*(flow*.55+tip*1.4);
gl_FragColor=vec4(c*a*clamp((near-.72)*2.4,.35,1.15),1.);}`],
  leaf: [`attribute vec3 pos;attribute vec4 look;attribute float id;uniform float dpr;varying vec4 v;varying float r;
void main(){float k,on=clamp((grow*1.06-look.z)/.05,0.,1.);vec3 p=pos+vec3(sin(time*.7+look.y*9.),sin(time*.9+look.y*7.),cos(time*.6+look.y*8.))*1.6;gl_Position=put(p,k);
float hot=step(.9,look.x);gl_PointSize=min(64.,(hot>0.?15.:5.2+look.x*3.4)*k*sqrt(cam.z)*on*dpr);
float tw=.62+.38*sin(time*(1.+look.x)+look.y*40.);v=vec4(mix(vec3(.80,.40,.09),vec3(1.,.78,.36),hot>0.?1.:look.x*.7),(hot>0.?tw:.34+.3*look.x)*pick(id)*clamp((k-.72)*2.4,.25,1.));r=look.y*6.283*(1.-hot)+hot*9.;}`,
  `precision highp float;varying vec4 v;varying float r;
void main(){vec2 p=gl_PointCoord*2.-1.;float a;if(r>8.){float d=length(p);a=exp(-d*d*5.)*.6+exp(-d*d*60.);a*=1.-smoothstep(.8,1.,d);}else{p=mat2(cos(r),sin(r),-sin(r),cos(r))*p;a=1.-smoothstep(.55,1.,length(p*vec2(1.,2.3)));}
gl_FragColor=vec4(v.rgb*v.a*a,0.);}`],
  glow: [`attribute vec2 pos;uniform float kind;varying vec2 p;varying float f;
void main(){float k;p=pos;f=kind;if(kind<.5)gl_Position=put(vec3(pos.x*720.,-4.,pos.y*720.),k);else{vec4 o=put(vec3(0.,330.,0.),k);gl_Position=vec4(o.xy/o.w+pos*vec2(1240.,860.)*cam.z/view,0.,1.);}}`,
  `precision highp float;uniform float grow,time,focus;varying vec2 p;varying float f;
void main(){float d=length(p),e=1.-smoothstep(.55,1.,d),o=focus<0.?1.:.35;vec3 c;
if(f<.5){float w=sin(p.x*34.+sin(p.y*21.+time*.4)*1.6)*sin(p.y*46.+sin(p.x*17.-time*.3)*1.8);c=vec3(1.,.55,.16)*(exp(-d*d*26.)*.5+pow(max(0.,w),2.5)*.2*exp(-d*3.2)+exp(-d*4.)*.1)*smoothstep(0.,.35,grow);}
else c=vec3(1.,.50,.13)*exp(-d*d*3.6)*.2*smoothstep(.3,1.,grow);
gl_FragColor=vec4(c*e*o,0.);}`]
};
function program([vs, fs]) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VIEW + vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; for (const n of ['eye', 'cam', 'view', 'grow', 'time', 'focus', 'dpr', 'kind']) u[n] = gl.getUniformLocation(p, n);
  return { p, u };
}
const buffer = (data, type = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(type, b); gl.bufferData(type, data, gl.STATIC_DRAW); return b; };
function use(o, buf, stride, parts) {
  gl.useProgram(o.p); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  for (let i = 0; i < 8; i++) gl.disableVertexAttribArray(i);
  for (const [name, n, type, norm, off] of parts) { const l = gl.getAttribLocation(o.p, name); if (l >= 0) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, type, norm, stride, off); } }
}
function setup() {
  tree = program(SHADERS.tree); leaf = program(SHADERS.leaf); glow = program(SHADERS.glow);
  const ix = bytes(D.index); count = ix.length / 2; tree.buf = buffer(bytes(D.verts)); tree.ix = buffer(ix, gl.ELEMENT_ARRAY_BUFFER);
  const L = [], each = innerWidth < 760 ? 130 : 270, bell = () => (Math.random() + Math.random() + Math.random()) * 2 / 3 - 1;
  window.CATALOG.discs.forEach((d, i) => d.s.forEach(s => {
    const a = D.skills[s.id], b = D.discs[i]; if (!a || !b) return;
    for (let k = 0; k < each; k++) { const t = 1 - Math.random() ** 1.6 * .75, w = 74 * (.45 + .55 * t); L.push(...a.map((v, q) => b[q] + (v - b[q]) * t + bell() * w * (q === 1 ? .7 : 1)), Math.random(), Math.random(), .76 + .22 * Math.random(), 0, i); }
  }));
  leaves = L.length / 8; leaf.buf = buffer(new Float32Array(L)); glow.buf = buffer(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
}
const api = {
  ok: false, eye, at, D,
  start(canvas, changed) {
    const go = () => { try { gl = D && canvas.getContext('webgl', { antialias: true }); if (gl) { setup(); api.ok = true; } } catch (e) { api.ok = false; console.warn('The tree could not be drawn, showing lines instead.', e); } };
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); api.ok = false; changed(); });
    canvas.addEventListener('webglcontextrestored', () => { go(); changed(); }); go();
  },
  draw({ cam, vw, vh, dpr, grow, focus, now, leaves: leafy }) {
    if (!api.ok) return;
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight); gl.clearColor(0, 0, 0, 0); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const set = o => { const u = o.u; gl.uniform4f(u.eye, Math.cos(eye.yaw), Math.sin(eye.yaw), Math.cos(eye.pitch), Math.sin(eye.pitch)); gl.uniform3f(u.cam, cam.x, cam.y, cam.k); gl.uniform2f(u.view, vw, vh); gl.uniform1f(u.grow, grow); gl.uniform1f(u.time, now / 1000 % 3600); gl.uniform1f(u.focus, focus ?? -1); gl.uniform1f(u.dpr, dpr); };
    gl.blendFunc(gl.ONE, gl.ONE); gl.enable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
    use(glow, glow.buf, 8, [['pos', 2, gl.FLOAT, false, 0]]); set(glow); for (const kind of [1, 0]) { gl.uniform1f(glow.u.kind, kind); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
    use(tree, tree.buf, 16, [['pos', 3, gl.SHORT, false, 0], ['born', 1, gl.SHORT, true, 6], ['rad', 1, gl.SHORT, false, 8], ['dir', 3, gl.BYTE, true, 10], ['ridge', 1, gl.BYTE, true, 13], ['id', 1, gl.UNSIGNED_BYTE, false, 14]]);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, tree.ix); set(tree); gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
    if (!leafy) return;
    gl.enable(gl.BLEND); gl.depthMask(false);
    use(leaf, leaf.buf, 32, [['pos', 3, gl.FLOAT, false, 0], ['look', 4, gl.FLOAT, false, 12], ['id', 1, gl.FLOAT, false, 28]]); set(leaf); gl.drawArrays(gl.POINTS, 0, leaves);
  }
};
return api;
})();
