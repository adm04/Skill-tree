(() => {
'use strict';
const C = window.CATALOG, S = window.SITE, TAU = Math.PI * 2;
const $ = s => document.querySelector(s), body = document.body;
const h = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = n => n.toLocaleString('en-US');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const discs = C.discs, N = discs.length, STEP = TAU / N;
const skillMap = {};
const rgbOf = c => [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16)).join(',');
// neighbouring aurora hue for a topic colour: warm tones lean to violet, cool tones to blue
function shift(c) {
  const [R, Gg, B] = rgbOf(c).split(',').map(v => v / 255), mx = Math.max(R, Gg, B), mn = Math.min(R, Gg, B), d = mx - mn || 1;
  const hue = (mx === R ? ((Gg - B) / d + 6) % 6 : mx === Gg ? (B - R) / d + 2 : (R - Gg) / d + 4) * 60, t = hue < 75 ? (hue + 325) % 360 : hue < 200 ? hue + 48 : hue > 300 ? hue - 50 : hue + 28;
  const f = n => { const k = (n + t / 30) % 12; return Math.round(255 * (.56 - .4 * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); };
  return '#' + f(0) + f(8) + f(4);
}
const ico = n => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;
const BITS = { 0: '01110,10001,10001,10001,10001,10001,01110', 1: '00100,01100,00100,00100,00100,00100,01110', 2: '01110,10001,00001,00010,00100,01000,11111', 3: '11110,00001,00001,01110,00001,00001,11110', 4: '00010,00110,01010,10010,11111,00010,00010', 5: '11111,10000,11110,00001,00001,10001,01110', 6: '00110,01000,10000,11110,10001,10001,01110', 7: '11111,00001,00010,00100,01000,01000,01000', 8: '01110,10001,10001,01110,10001,10001,01110', 9: '01110,10001,10001,01111,00001,00010,01100', ',': '00,00,00,00,00,01,01,10', $: '00100,01111,10100,01110,00101,11110,00100' };
function dotnum(n, sign = '') {
  let x = 0, o = ''; for (const c of sign + num(n)) { const g = BITS[c].split(','); g.forEach((row, j) => [...row].forEach((b, i) => { if (b === '1') o += `<circle cx="${x + i + .5}" cy="${j + .5}" r=".39"/>`; })); x += g[0].length + 1; }
  return `<svg class="dotnum" viewBox="0 0 ${x - 1} 8" fill="#fff" role="img" aria-label="${sign + num(n)}">${o}</svg>`;
}
// each background colour is painted once and faded in over the last; animating the colours themselves repaints the whole page every frame
function paintHue(c = '#ff5cc0', c2 = '#6d3bff') {
  if (body.style.getPropertyValue('--c') === c && body.style.getPropertyValue('--c2') === c2) return;
  body.style.setProperty('--c', c); body.style.setProperty('--c2', c2);
  const sky = document.createElement('i'); sky.style.setProperty('--c', c); sky.style.setProperty('--c2', c2); $('.aurora').append(sky);
  sky.animate([{ opacity: 0 }, { opacity: 1 }], { duration: calm.matches ? 0 : 700, easing: 'ease-out' }).onfinish = () => { while (sky.previousElementSibling) sky.previousElementSibling.remove(); };
}
discs.forEach((d, i) => {
  d.i = i; d.total = d.s.reduce((a, s) => a + s.c, 0);
  d.near = [...new Set(C.links.filter(l => l.includes(i)).map(l => l[0] === i ? l[1] : l[0]))].sort((a, b) => a - b);
  d.rgb = rgbOf(d.c); d.c2 = shift(d.c); d.rgb2 = rgbOf(d.c2);
  d.s.forEach(s => { s.disc = d; s.ticks = Math.max(8, Math.min(36, Math.round(7.65 + 4.3 * Math.log(s.c)))); skillMap[s.id] = s; });
});
const LEVELS = ['', 'Beginner', 'Intermediate', 'Advanced', 'Expert'];

/* ---------- saved progress ---------- */
const store = { learned: new Set(), read: new Set(), stack: new Set() };
for (const k in store) try { store[k] = new Set(JSON.parse(localStorage.getItem('ast-' + k) || '[]')); } catch {}
const flip = (k, id, on = !store[k].has(id)) => {
  store[k][on ? 'add' : 'delete'](id);
  try { localStorage.setItem('ast-' + k, JSON.stringify([...store[k]])); } catch {}
};

/* ---------- lazy skill data (script tags, so it also runs from file://) ---------- */
const rows = {}, waits = {};
window.AST = { load: (id, r) => { rows[id] = r; } };
const loadSkill = id => rows[id] ? Promise.resolve(rows[id]) : waits[id] ||= new Promise((ok, no) => {
  const s = document.createElement('script');
  s.src = `data/${id}.js`; s.onload = () => ok(rows[id]); s.onerror = () => { delete waits[id]; s.remove(); no(new Error(id)); };
  document.head.append(s);
});

/* ---------- source icons ---------- */
const TINTS = ['#475569', '#7c3aed', '#0f766e', '#b45309', '#be123c', '#0369a1', '#4d7c0f', '#6d28d9'];
const srcCache = {};
function source(url) {
  let host = ''; try { host = new URL(url).hostname.replace(/^www\./, ''); } catch {}
  if (srcCache[host]) return srcCache[host];
  const m = C.sources.find(([d]) => host === d || host.endsWith('.' + d));
  if (m) return srcCache[host] = { n: m[1], html: `<img class="ico" src="assets/icons/${m[2]}.svg" alt="" loading="lazy">` };
  const p = host.split('.'), base = p.length > 1 ? p[p.length - 2] : host, n = base.charAt(0).toUpperCase() + base.slice(1);
  const tint = TINTS[[...host].reduce((a, c) => a + c.charCodeAt(0), 0) % TINTS.length];
  return srcCache[host] = { n, html: `<span class="ico" style="background:${tint}">${h(n[0] || '?')}</span>` };
}
const toolIcon = t => `<img class="ico" src="assets/icons/${t.i}.svg" alt="" loading="lazy">`;

/* ---------- view state ---------- */
let view = 'skills', mode = 'graph', panel = null; // panel: {type:'disc'|'skill'|'cat', id}
const CATS = [['Coding', 'Coding & Dev'], ['Models', 'Models & APIs'], ['Video', 'Video & Cinema'], ['Image', 'Image & Design'], ['Audio', 'Audio & Voice'], ['Agents', 'Agents & Automation'], ['Infra', 'Infra & GPUs'], ['Local', 'Local & Open'], ['Growth', 'Growth & Content']];
const SIDE = 420, wide = () => vw >= 960, side = () => panel?.type === 'cat' && wide(); // wide screens list tools beside the orbit
const allTools = () => wide() ? openPanel({ type: 'cat', id: '' }) : closePanel();
function setView(v) {
  if (v === 'notes') return openPanel({ type: 'notes' });
  if (v !== view && view !== 'contribute') body.dataset.last = view;
  if (v === 'skills' && view !== 'skills') lift = 1;
  view = v; body.dataset.view = v; closePanel(); hideTip(); paintTabs(); kick(); if (v === 'tools') allTools();
}
function paintTabs() {
  const now = view === 'skills' ? mode : view;
  document.querySelectorAll('[data-nav]').forEach(b => { const on = b.dataset.nav === now; b.classList.toggle('on', on); on ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); b.setAttribute('aria-label', b.textContent); });
  document.querySelectorAll('#cats [data-cat]').forEach(b => b.classList.toggle('on', b.dataset.cat === (panel?.type === 'cat' ? panel.id : '')));
  hue();
}
function hue() {
  const d = panel?.type === 'disc' ? discs[panel.id] : panel?.type === 'skill' ? skillMap[panel.id].disc : view === 'skills' ? (mode === 'wheel' ? discs[Math.max(0, shown)] : gFocus !== null ? discs[gFocus] : brain ? NOTEHUE : null) : null;
  if (d) paintHue(d.c, d.c2); else if (view === 'tools') paintHue('#3cc3ff', '#5b3bff'); else if (view === 'notes') paintHue(NOTEHUE.c, NOTEHUE.c2); else if (view === 'contribute') paintHue('#ff7a3d', '#c22a8f'); else paintHue('#e08a1e', '#8a3a0a');
}
function openPanel(p) {
  leaveNote();
  view = body.dataset.view = { cat: 'tools', notes: 'notes', note: 'notes' }[p.type] || 'skills';
  panel = p; body.dataset.panel = { cat: 'tools', notes: 'notes' }[p.type] || 'topic'; $('#panel').inert = false; hideTip();
  if (view === 'skills') spinTo(p.type === 'disc' ? p.id : skillMap[p.id].disc.i);
  ({ disc: drawDisc, skill: drawSkill, cat: drawCat, notes: drawNotes, note: drawNote })[p.type](p.id);
  $('#panelBody').scrollTop = 0; paintTabs(); kick();
}
function closePanel() { if (!panel) return; leaveNote(); document.activeElement.blur(); panel = null; delete body.dataset.panel; $('#panel').inert = true; lift = 1; if (g && mode === 'graph') paintCard(); paintTabs(); kick(); }
function back() {
  if (panel?.type === 'skill') openPanel({ type: 'disc', id: skillMap[panel.id].disc.i });
  else if (panel?.type === 'note' && !panel.graph) openPanel({ type: 'notes' });
  else if (view === 'notes') setView('skills'); else if (!side() || panel.id) view === 'tools' ? allTools() : closePanel();
}

/* ---------- panels ---------- */
const PB = $('#panelBody');
const check = (on, attr, label) => `<button class="check${on ? ' on' : ''}" ${attr} role="checkbox" aria-checked="${on}" aria-label="${h(label)}">${ico('check')}</button>`;
const hero = (title, desc, n, acts, unit = 'free materials') => `<header class="hero glow"><div><h2>${h(title)}</h2><p class="p-desc">${h(desc)}</p></div><div class="side">${dotnum(n)}<small>${unit}</small></div><div class="acts">${acts}</div></header>`;
function drawDisc(i) {
  const d = discs[i], done = d.s.filter(s => store.learned.has(s.id)).length, all = done === d.s.length;
  const tools = C.tools.filter(t => d.cats.includes(t.c)).sort((a, b) => d.cats.indexOf(a.c) - d.cats.indexOf(b.c));
  PB.innerHTML = hero(d.n, d.d, d.total, `<button class="cta${all ? ' quiet' : ''}" data-learnall>${all ? `Clear all ${d.s.length}` : `Mark all ${d.s.length} learned`}</button>${aboutBtn(d.n)}<span><b>${done} of ${d.s.length}</b> skills learned</span>`)
  + `<div class="grid">${d.s.map((s, j) => { const on = store.learned.has(s.id); return `<div class="skill glow${on ? ' done' : ''}" data-skill="${s.id}" style="--gx:${[12, 88, 50, 24, 76, 50][j % 6]}%"><div class="skill-top"><button>${h(s.n)}</button>${check(on, `data-learn="${s.id}"`, 'Mark ' + s.n + ' as learned')}</div>${dotnum(s.c)}<div class="skill-sub"><span>${s.top.map(t => source(t[1]).html).join('')}</span>${h(s.top.slice(0, 2).map(t => t[0]).join(', '))}</div></div>`; }).join('')}</div>
  ${noteSection(discKeys(d))}
  <h3 class="p-sec">Connected topics</h3><div class="linked">${d.near.map(k => `<button data-disc="${k}"><i class="dot" style="--d:${discs[k].c}"></i>${h(discs[k].n)}</button>`).join('')}</div>
  <h3 class="p-sec">Tools for ${h(d.n)}</h3>
  <div class="grid">${tools.map(t => `<a class="rcard" href="${h(t.u)}" target="_blank" rel="noopener">${toolIcon(t)}<div class="rbody"><div class="rhead"><div class="rtitle">${h(t.n)}</div><span class="badge">${h(t.p)}</span></div><div class="rdesc">${h(t.d)}</div></div></a>`).join('')}</div>`;
}
let flt = { q: '', type: 'All', n: 40 };
async function drawSkill(id) {
  const s = skillMap[id], d = s.disc; flt = { q: '', type: 'All', n: 40 };
  PB.innerHTML = hero(s.n, s.d, s.c, `<button class="cta" id="learnBtn" data-learnone="${id}"></button>${aboutBtn(s.n)}<span>Part of <b>${h(d.n)}</b></span>`)
  + noteSection([NT.key(s.n)]) + `<div class="bar"><input class="search" id="flt" type="text" placeholder="Filter ${num(s.c)} materials..." aria-label="Filter materials"><div class="pills" id="pills"></div></div><div id="list" aria-busy="true">${'<div class="skel"></div>'.repeat(6)}</div>`;
  footSkill(id);
  let r; try { r = await loadSkill(id); } catch { if (panel?.id === id) $('#list').innerHTML = '<div class="empty">These materials didn’t load. Go back and open the skill again.</div>'; return; }
  if (panel?.type !== 'skill' || panel.id !== id) return;
  const types = ['Video', 'Docs', 'Repo', 'Course', 'Article', 'Paper', 'Tool', 'X'].filter(t => r.some(x => x[1] === t));
  $('#pills').innerHTML = ['All', 'Top', ...types].map(t => `<button data-type="${t}" class="${t === 'All' ? 'on' : ''}">${t}</button>`).join('');
  $('#flt').oninput = e => { flt.q = e.target.value.trim().toLowerCase(); flt.n = 40; drawList(); };
  drawList();
}
function footSkill(id) { const on = store.learned.has(id), b = $('#learnBtn'); b.classList.toggle('quiet', on); b.innerHTML = on ? ico('check') + 'Learned' : 'Mark as learned'; }
function drawList() {
  let r = rows[panel.id];
  if (flt.type === 'Top') r = r.slice(0, 20); else if (flt.type !== 'All') r = r.filter(x => x[1] === flt.type);
  if (flt.q) r = r.filter(x => (x[0] + ' ' + x[4] + ' ' + x[2]).toLowerCase().includes(flt.q));
  $('#list').removeAttribute('aria-busy'); $('#list').innerHTML = r.slice(0, flt.n).map(([t, ty, u, l, a]) => {
    const s = source(u), on = store.read.has(u);
    return `<div class="res${on ? ' read' : ''}">${check(on, `data-read="${h(u)}"`, 'Mark as done')}<a class="rcard" href="${h(u)}" target="_blank" rel="noopener">${s.html}<div class="rbody"><div class="rhead"><div class="rtitle">${h(t)}</div><span class="badge">${h(ty)}</span></div><div class="rdesc">${h([s.n, a, LEVELS[l]].filter(Boolean).join(' · '))}</div></div></a></div>`;
  }).join('') + (r.length > flt.n ? `<button class="more" data-more>Show more (${num(r.length - flt.n)} remaining)</button>` : '') || '<div class="empty">Nothing matches that filter.</div>';
}
function drawCat(cat, q = '') {
  const all = cat ? C.tools.filter(t => t.c === cat) : C.tools, name = cat || 'All tools';
  PB.innerHTML = `${cat ? `<button class="n-all" data-all>Show all ${C.tools.length} tools</button>` : ''}<div class="cat-head"><h2>${h(name)}</h2><p><b>${all.length}</b> vetted tools, ordered by priority</p></div>
  <div class="bar"><input class="search" id="flt" type="text" placeholder="Filter ${h(name.toLowerCase())}..." aria-label="Filter tools"></div><div id="list" class="grid"></div><button class="cta n-feat" data-feature>Feature your AI tool</button>`;
  const paint = q => {
    const r = all.filter(t => (t.n + t.k + t.d).toLowerCase().includes(q));
    $('#list').innerHTML = (r.map(t => `<div class="tool"><div class="tool-top">${toolIcon(t)}<div><div class="tool-name">${h(t.n)}</div><div class="tool-kind">${h(t.k)}</div></div></div><div class="tool-desc">${h(t.d)}</div>
    <div class="tool-foot"><span class="badge">${h(t.p)}</span><div><button class="mini save${store.stack.has(t.i) ? ' on' : ''}" data-stack="${t.i}">${store.stack.has(t.i) ? 'In stack' : '+ Stack'}</button><a class="mini" href="${h(t.u)}" target="_blank" rel="noopener">Open</a></div></div></div>`).join('') || '<div class="empty">Nothing matches that filter.</div>')
    + `<button class="tool glow feat-card" data-feature><div class="tool-name">Feature your AI tool here</div><div class="tool-desc">Reach people browsing ${h(name)}.</div></button>`;
  };
  $('#flt').oninput = e => paint(e.target.value.trim().toLowerCase()); paint('');
}
$('#panel').addEventListener('click', e => {
  const t = e.target.closest('[data-back],[data-learn],[data-skill],[data-disc],[data-learnall],[data-learnone],[data-read],[data-type],[data-more],[data-stack],[data-feature],[data-note],[data-go],[data-do],[data-about],[data-all]'); if (!t) return;
  const v = t.dataset, keep = PB.scrollTop;
  if ('back' in v) back();
  else if ('all' in v) allTools();
  else if (v.note) openPanel({ type: 'note', id: v.note, graph: panel.graph });
  else if (v.go) { e.preventDefault(); followLink(v.go); }
  else if (v.do) noteAction[v.do]();
  else if (v.about) { addNote('Notes on ' + v.about, `[[${v.about}]]\n\n`); const ta = $('#nBody'); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }
  else if (v.learn) { flip('learned', v.learn); drawDisc(panel.id); PB.scrollTop = keep; }
  else if (v.skill) openPanel({ type: 'skill', id: v.skill });
  else if (v.disc) openPanel({ type: 'disc', id: +v.disc });
  else if ('learnall' in v) { const d = discs[panel.id], on = !d.s.every(s => store.learned.has(s.id)); d.s.forEach(s => flip('learned', s.id, on)); drawDisc(d.i); PB.scrollTop = keep; }
  else if (v.learnone) { flip('learned', v.learnone); footSkill(v.learnone); }
  else if (v.read) { flip('read', v.read); drawList(); }
  else if (v.type) { flt.type = v.type; flt.n = 40; $('#pills').querySelectorAll('button').forEach(b => b.classList.toggle('on', b === t)); drawList(); }
  else if ('more' in v) { flt.n += 40; drawList(); }
  else if (v.stack) { flip('stack', v.stack); const on = store.stack.has(v.stack); t.classList.toggle('on', on); t.textContent = on ? 'In stack' : '+ Stack'; }
  else if ('feature' in v) openModal('#planModal');
});

/* ---------- notes ---------- */
const NT = window.NOTES, NOTE = { i: 'note', n: 'Your notes', c: '#d9d2ff', c2: '#6a5cff' }; NOTE.rgb = rgbOf(NOTE.c); NOTE.rgb2 = rgbOf(NOTE.c2);
const NOTEHUE = { c: '#8f6bff', c2: '#2f49e6' };
const CATNAMES = new Map(discs.flatMap(d => [[NT.key(d.n), { type: 'disc', id: d.i, n: d.n, sub: 'Topic' }], ...d.s.map(s => [NT.key(s.n), { type: 'skill', id: s.id, n: s.n, sub: 'Skill' }])]));
let notes = NT.load(), notesStale = true, editing = false, typed = false, typeT, toastT, undo = null, incoming = null;
const names = () => new Map([...notes.map(n => [NT.key(n.title), { type: 'note', id: n.id, n: n.title, sub: 'Note' }]), ...CATNAMES]);
const recent = () => [...notes].sort((a, b) => b.updated.localeCompare(a.updated)), plain = s => s.replace(/\[\[(?:[^\[\]|\n]+\|)?([^\[\]\n]+)\]\]/g, '$1').replace(/^[#>\s-]+|[*`]/gm, '');
const noteOf = id => notes.find(n => n.id === id), plural = (n, w) => `${num(n)} ${w}${n === 1 ? '' : 's'}`;
function toast(text, onUndo) {
  undo = onUndo; $('#toast').innerHTML = `<span>${h(text)}</span>${onUndo ? '<button class="mini">Undo</button>' : ''}`; $('#toast').classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => $('#toast').classList.remove('on'), 9000);
}
$('#toast').onclick = e => { if (e.target.closest('button') && undo) { $('#toast').classList.remove('on'); undo(); undo = null; } };
function saveNotes() { notesStale = true; if (!NT.save(notes)) toast('Your browser couldn’t save this. Export your notes now so you don’t lose them.'); }
// write what is on screen back to the open note
function keepNote() {
  clearTimeout(typeT); const n = panel?.type === 'note' && noteOf(panel.id), ti = $('#nTitle'), ta = $('#nBody'); if (!n || !ti) return;
  let changed = typed; if (typed && ta) n.body = ta.value; typed = false;
  const t = NT.cleanTitle(ti.value), was = n.title, owner = names().get(NT.key(t));
  if (t && t !== was) {
    if (owner && owner.id !== n.id) toast(`“${t}” is already a ${owner.sub.toLowerCase()}. The title stays “${was}”.`);
    else { n.title = t; notes.forEach(x => { x.body = NT.relink(x.body, was, t); }); if (ta && ta.value !== n.body) ta.value = n.body; changed = true; }
  }
  if (ti.value !== n.title) ti.value = n.title;
  if (changed) { n.updated = new Date().toISOString(); saveNotes(); drawLocal(n); }
}
// a new note left untouched is dropped, so blanks don't pile up
function leaveNote() { keepNote(); const n = panel?.type === 'note' && noteOf(panel.id); if (n && !n.body.trim() && /^Untitled note( \d+)?$/.test(n.title)) { notes = notes.filter(x => x !== n); saveNotes(); } }
function addNote(title, text) { leaveNote(); const n = NT.make(NT.freeTitle(title, names()), text); notes.push(n); saveNotes(); editing = true; openPanel({ type: 'note', id: n.id, graph: panel?.graph }); return n; }
function followLink(name) { const r = names().get(NT.key(name)); if (!r) addNote(NT.cleanTitle(name)); else { editing = false; openPanel({ type: r.type, id: r.id, graph: r.type === 'note' && panel.graph }); } }
function download(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
const notesOn = keys => recent().filter(n => NT.targets(n.body).some(t => keys.includes(t)));
// from the line with the link onwards
const excerpt = (text, keys) => { const ls = text.split('\n'), i = ls.findIndex(l => NT.targets(l).some(t => keys.includes(t))); return ls.slice(Math.max(0, i)).join(' '); };
const noteCards = (list, keys) => list.map(n => `<button class="rcard" data-note="${h(n.id)}"><i class="dot" style="--d:${NOTE.c}"></i><div class="rbody"><div class="rtitle">${h(n.title)}</div><div class="rdesc">${h(plain(excerpt(n.body, keys)).slice(0, 200))}</div></div></button>`).join('');
const discKeys = d => [d, ...d.s].map(x => NT.key(x.n));
const noteSection = keys => { const list = notesOn(keys); return list.length ? `<h3 class="p-sec">Your notes</h3><div class="n-back">${noteCards(list, keys)}</div>` : ''; };
const aboutBtn = name => `<button class="cta quiet" data-about="${h(name)}">${ico('note')}Write a note</button>`;
function drawNotes() {
  editing = false; const count = {}; const all = names(), out = new Map(notes.map(n => [n.id, NT.targets(n.body)]));
  for (const [id, ts] of out) for (const t of ts) { const r = all.get(t); if (r?.type === 'note' && r.id !== id) count[r.id] = (count[r.id] || 0) + 1; }
  PB.innerHTML = hero('Your second brain', 'Write what you learn. Type [[ in a note to link it to a topic, a skill or another note, and it joins the graph.', notes.length, `<button class="cta" data-do="add">${ico('note')}New note</button><button class="cta quiet" data-do="import">${ico('upload')}Import</button>${notes.length ? `<button class="cta quiet" data-do="exportAll">${ico('download')}Export all</button>` : ''}<span>Saved only in this browser. Export to keep a backup.</span>`, notes.length === 1 ? 'note' : 'notes')
  + `<div class="grid">${recent().map((n, j) => `<div class="skill glow" data-note="${h(n.id)}" style="--gx:${[12, 88, 50, 24, 76, 50][j % 6]}%"><div class="skill-top"><button>${h(n.title)}</button></div><p class="n-peek">${h(plain(n.body.slice(0, 400))) || 'Empty note'}</p><div class="skill-sub">${plural(out.get(n.id).length, 'link')}, ${plural(count[n.id] || 0, 'backlink')}</div></div>`).join('') || '<div class="empty">No notes yet. Start one, or import Markdown files.</div>'}</div>`;
}
function drawNote(id) {
  const n = noteOf(id); if (!n) return openPanel({ type: 'notes' }); typed = false;
  const all = names(), k = NT.key(n.title), from = notes.filter(x => x !== n && NT.targets(x.body).includes(k));
  PB.innerHTML = `<header class="hero glow n-head"><input id="nTitle" value="${h(n.title)}" maxlength="120" autocomplete="off" aria-label="Note title"><div class="acts"><button class="cta" data-do="toggle">${editing ? ico('check') + 'Done' : ico('edit') + 'Edit'}</button><button class="cta quiet" data-do="exportOne">${ico('download')}Export</button><button class="cta quiet" data-do="remove">${ico('trash')}Delete</button></div></header>`
  + `<div class="n-cols"><div>` + (editing ? `<div class="n-edit"><textarea id="nBody" placeholder="Write in Markdown. Type [[ to link." aria-label="Note text" aria-autocomplete="list" aria-controls="nPick">${'\n' + h(n.body)}</textarea><div id="nPick" class="n-pick" role="listbox" aria-label="Link to"></div></div>`
    : `<article class="n-read">${NT.render(n.body, t => all.has(NT.key(t))) || '<p class="empty">This note is empty.</p>'}</article>`)
  + `<h3 class="p-sec">Backlinks</h3><div class="n-back">${noteCards(from, [k]) || '<div class="empty">No other notes link here yet.</div>'}</div></div><aside><h3 class="p-sec">Connections</h3><div id="nLocal" class="n-local"></div></aside></div>`;
  drawLocal(n);
  $('#nTitle').onchange = keepNote; $('#nTitle').onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); keepNote(); $('#nBody')?.focus(); } };
  if (editing) wireEditor();
}
// the small graph beside a note: the note, what it links to, and what links to it
function drawLocal(n) {
  const all = names(), k = NT.key(n.title), at = new Map(), links = [], F = window.d3, w = 340, ht = 320;
  const keys = [...new Set([...NT.targets(n.body).filter(t => all.has(t)), ...notes.filter(x => NT.targets(x.body).includes(k)).map(x => NT.key(x.title))])].filter(t => t !== k), more = keys.length - 24;
  if (!keys.length) { $('#nLocal').innerHTML = '<div class="empty">Link this note to something with [[name]] and its connections appear here.</div>'; return; }
  for (const t of [k, ...keys.slice(0, 24)]) { const r = all.get(t); at.set(t, { ...r, c: r.type === 'note' ? NOTE.c : r.type === 'disc' ? discs[r.id].c : skillMap[r.id].disc.c, r: t === k ? 11 : r.type === 'disc' ? 9 : 6 }); }
  for (const [t, a] of at) if (a.type === 'note') for (const u of NT.targets(noteOf(a.id).body)) if (u !== t && at.has(u)) links.push({ source: a, target: at.get(u) });
  const N = [...at.values()]; F.forceSimulation(N).stop().force('link', F.forceLink(links).distance(80)).force('charge', F.forceManyBody().strength(-380)).force('hit', F.forceCollide(24)).force('x', F.forceX().strength(.08)).force('y', F.forceY().strength(.1)).tick(160);
  const box = (d, size, pad) => { const v = N.map(q => q[d]), lo = Math.min(...v), s = Math.max(...v) - lo, z = Math.min(1.3, (size - pad * 2) / (s || 1)); N.forEach(q => { q[d] = size / 2 + (q[d] - lo - s / 2) * z; }); }; box('x', w, 58); box('y', ht, 34);
  $('#nLocal').innerHTML = `<svg viewBox="0 0 ${w} ${ht}" role="group" aria-label="Connections of ${h(n.title)}">${links.map(l => `<line x1="${l.source.x}" y1="${l.source.y}" x2="${l.target.x}" y2="${l.target.y}"/>`).join('')}${N.map(q => { const t = q.n.length > 20 ? q.n.slice(0, 18).trim() + '…' : q.n, dot = `<circle cx="${q.x}" cy="${q.y}" r="${q.r}" style="--d:${q.c}"/><text x="${q.x}" y="${q.y + q.r + 15}">${h(t)}</text>`; return q === N[0] ? `<g class="me">${dot}</g>` : `<a href="#" data-go="${h(q.n)}"><title>${h(q.n)}</title>${dot}</a>`; }).join('')}</svg>${more > 0 ? `<p>${plural(more, 'more connection')} not shown</p>` : ''}`;
}
function wireEditor() {
  const ta = $('#nBody'), pick = $('#nPick'); let list = [], at = 0, i = 0;
  const grow = () => { const y = PB.scrollTop; ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; PB.scrollTop = y; };
  const shut = () => { list = []; pick.classList.remove('on'); ta.removeAttribute('aria-activedescendant'); };
  const paint = () => { pick.innerHTML = list.map((r, j) => `<button id="nOpt${j}" role="option" tabindex="-1" aria-selected="${j === i}" class="hit${j === i ? ' sel' : ''}" data-j="${j}"><span>${h(r.n)}</span><span>${r.sub}</span></button>`).join(''); pick.classList.add('on'); ta.setAttribute('aria-activedescendant', 'nOpt' + i); };
  const suggest = () => {
    const pre = ta.value.slice(0, ta.selectionStart), m = ta.selectionStart === ta.selectionEnd && /\[\[([^\[\]|\n]*)$/.exec(pre); if (!m) return shut();
    const s = m[1].trim().toLowerCase(); at = pre.length - m[1].length; i = 0;
    list = [...names().values()].filter(r => r.id !== panel.id && r.n.toLowerCase().includes(s)).sort((a, b) => b.n.toLowerCase().startsWith(s) - a.n.toLowerCase().startsWith(s)).slice(0, 6); if (!list.length) return shut();
    const c = document.createElement('div'), mark = document.createElement('span'); c.className = 'n-mirror'; c.textContent = pre; mark.textContent = '|'; c.append(mark); ta.parentNode.append(c); // find the caret
    pick.style.top = mark.offsetTop + 32 + 'px'; pick.style.left = Math.max(0, Math.min(mark.offsetLeft, ta.offsetWidth - 330)) + 'px'; c.remove(); paint();
  };
  const choose = j => { const end = ta.selectionStart, close = ta.value.startsWith(']]', end) ? 2 : 0, r = list[j]; ta.focus(); ta.setSelectionRange(at, end + close); document.execCommand('insertText', false, r.n + ']]'); shut(); }; // execCommand keeps undo working
  ta.oninput = () => { typed = true; grow(); suggest(); clearTimeout(typeT); typeT = setTimeout(keepNote, 400); };
  ta.onclick = suggest; ta.onblur = shut;
  ta.onkeydown = e => {
    if (!list.length || e.isComposing) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { i = (i + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length; paint(); }
    else if (e.key === 'Enter' || e.key === 'Tab') choose(i); else if (e.key === 'Escape') { e.stopPropagation(); shut(); }
    else { if (/^(Arrow|Home|End|Page)/.test(e.key)) shut(); return; }
    e.preventDefault();
  };
  pick.onpointerdown = e => { e.preventDefault(); const b = e.target.closest('button'); if (b) choose(+b.dataset.j); };
  grow();
}
const noteAction = {
  add() { addNote('Untitled note'); $('#nTitle').focus(); $('#nTitle').select(); },
  toggle() { keepNote(); editing = !editing; drawNote(panel.id); $(editing ? '#nBody' : '[data-do=toggle]').focus(); },
  remove() {
    keepNote(); const n = noteOf(panel.id); notes = notes.filter(x => x !== n); saveNotes(); back();
    toast(`Deleted “${n.title}”.`, () => { keepNote(); n.title = NT.freeTitle(n.title, names()); notes.push(n); saveNotes(); if (panel?.type === 'notes') drawNotes(); kick(); });
  },
  exportOne() { keepNote(); const n = noteOf(panel.id); download(new Blob([NT.toFile(n)], { type: 'text/markdown' }), NT.fileName(n.title)); },
  exportAll() { download(NT.exportAll(notes), 'ai-skill-tree-notes.zip'); },
  import() { $('#nFiles').click(); }
};
$('#nFiles').onchange = async e => {
  const files = [...e.target.files], bad = []; e.target.value = ''; incoming = [];
  for (const f of files) try {
    const isZip = /\.zip$/i.test(f.name), all = isZip ? await NT.unzip(await f.arrayBuffer()) : [[f.name, await f.text()]];
    if (!all.length) throw new Error('No Markdown inside'); incoming.push(...all.map(x => NT.fromFile(...x)));
  } catch { bad.push(f.name); }
  if (bad.length) toast(`Couldn’t read ${bad.join(', ')}. Choose .md files, or a .zip of them.`);
  if (!incoming.length) return; const n = NT.clashes(notes, incoming).length;
  if (!n) return finishImport('skip', bad);
  $('#impText').textContent = `${plural(n, 'imported note')} ${n === 1 ? 'has' : 'have'} the same title as one of yours, but different text.`; openModal('#impModal'); $('#impModal [data-how]').focus();
};
function finishImport(how, bad = []) {
  const r = NT.merge(notes, incoming, how, CATNAMES.keys()); incoming = null; notes = r.list; notesStale = true;
  if (panel?.type === 'notes') drawNotes(); if (!NT.save(notes)) return saveNotes();
  toast(`Imported ${plural(r.added, 'new note')}${r.replaced ? `, replaced ${r.replaced}` : ''}${r.skipped ? `, skipped ${r.skipped}` : ''}.${bad.length ? ` Couldn’t read ${bad.join(', ')}.` : ''}`);
}
$('#impModal').addEventListener('click', e => { const b = e.target.closest('[data-how]'); if (b) { closeModals(); finishImport(b.dataset.how); } });
addEventListener('pagehide', keepNote); document.addEventListener('visibilitychange', () => { if (document.hidden) keepNote(); });
addEventListener('storage', e => { // another tab changed the notes
  if (e.key !== NT.KEY && e.key !== null) return; const mine = typed && panel?.type === 'note' && noteOf(panel.id);
  notes = NT.load(); notesStale = true;
  if (mine) { if (!noteOf(mine.id)) notes.push(mine); keepNote(); } else if (panel?.type === 'notes') drawNotes(); else if (panel?.type === 'note') drawNote(panel.id);
  kick();
});

/* ---------- canvas helpers ---------- */
const wheel = $('#wheel'), orbit = $('#orbit'), graph = $('#graph'), W = wheel.getContext('2d'), O = orbit.getContext('2d');
let vw = 0, vh = 0, dpr = 1, raf = 0, last = 0;
let dirty = false, booted = false;
function kick() { dirty = true; if (booted && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
function resize() {
  vw = innerWidth; vh = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
  for (const c of [wheel, orbit, graph, $('#tree'), $('#dust')]) { const q = c.id === 'tree' ? dpr * TR.sharp : dpr; c.width = Math.round(vw * q); c.height = Math.round(vh * q); }
  if (view === 'tools' && !panel?.id && !!panel !== wide()) allTools();
  measure(); if (g && mode === 'graph' && !panel) fit(false); kick();
}
const font = (w, s) => `${w} ${s}px "Host Grotesk", sans-serif`;

/* ---------- skill wheel ---------- */
let pos = 0, target = 0, shown = -1, lift = 1, hot = null, G = {}, focusBottom = 223;
const mod = i => ((Math.round(i) % N) + N) % N;
function measure() {
  const f = $('#focus'); focusBottom = f.offsetTop + f.offsetHeight;
  const phone = vw <= 760, R = Math.min(740, vw * (phone ? .8 : .54), vh * .84);
  G = { cx: vw / 2, cy: Math.max(vh + .3016 * R - (phone ? 210 : 70), focusBottom + 18 + R + 24), R, node: R * .52, hub: R * .234, in: R * .68, out: R * .91 };
}
function spinTo(i) { let d = (i - pos) % N; if (d > N / 2) d -= N; if (d < -N / 2) d += N; target = Math.round(pos + d); kick(); }
let swapT;
function setFocus(i, force) {
  if (i === shown && !force) return; const first = shown < 0; shown = i;
  const paint = () => {
    const d = discs[shown]; $('#focusTitle').textContent = d.n;
    $('#focusSkills').innerHTML = d.s.map(s => `<button data-skill="${s.id}">${h(s.n)}<span>${num(s.c)}</span></button>`).join('');
    $('#focus').classList.remove('swap'); measure(); hue(); kick();
  };
  clearTimeout(swapT); if (first) return paint();
  $('#focus').classList.add('swap'); swapT = setTimeout(paint, 130);
}
$('#focusSkills').onclick = e => { const b = e.target.closest('button'); if (b) openPanel({ type: 'skill', id: b.dataset.skill }); };
const barStep = d => STEP * .76 / d.s.length;
const barAng = (d, j, a) => a + (j - (d.s.length - 1) / 2) * barStep(d);
function arcText(x, txt, r, a, size, weight, color) {
  x.font = font(weight, size); x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle';
  const gap = size * .11, ws = [...txt].map(c => x.measureText(c).width + gap); let p = a - (ws.reduce((q, w) => q + w, 0)) / r / 2;
  [...txt].forEach((c, i) => { p += ws[i] / r / 2; x.save(); x.translate(G.cx + r * Math.cos(p), cyNow + r * Math.sin(p)); x.rotate(p + Math.PI / 2); x.fillText(c, 0, 0); x.restore(); p += ws[i] / r / 2; });
}
let cyNow = 0;
function drawWheel(t) {
  const { cx, R, node, hub } = G, x = W, act = mod(pos), A = discs[act], ink = a => `rgba(226,229,255,${a})`;
  const cy = cyNow = G.cy + lift * 96, pt = (r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, vw, vh);
  const ring = (r, a, w) => { x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.strokeStyle = ink(a); x.lineWidth = w; x.stroke(); };
  const g = x.createRadialGradient(cx, cy, node * .2, cx, cy, R * 1.12);
  g.addColorStop(0, `rgba(${A.rgb2},.34)`); g.addColorStop(.45, `rgba(${A.rgb2},.1)`); g.addColorStop(1, `rgba(${A.rgb2},0)`);
  x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R * 1.12, 0, TAU); x.fill();
  ring(hub, .06, .8); ring(node, .14, 1); ring(R * .68 - 8, .09, .8); ring(R * .91 + 8, .13, 1); ring(R, .22, 1.2); ring(R + 24, .08, .8);
  const ang = i => -Math.PI / 2 + (i - pos) * STEP;
  C.links.forEach(([a, b], k) => {
    const P = pt(node, ang(a)), Q = pt(node, ang(b)), M = [cx + ((P[0] + Q[0]) / 2 - cx) * .32, cy + ((P[1] + Q[1]) / 2 - cy) * .32], on = a === act || b === act;
    x.beginPath(); x.moveTo(...P); x.quadraticCurveTo(...M, ...Q); x.strokeStyle = on ? `rgba(${A.rgb},.36)` : ink(.1); x.lineWidth = on ? 1.3 : .72; x.stroke();
    const u = ((calm.matches ? 0 : t * .00033) + k * .377) % 1, v = 1 - u;
    x.beginPath(); x.arc(v * v * P[0] + 2 * u * v * M[0] + u * u * Q[0], v * v * P[1] + 2 * u * v * M[1] + u * u * Q[1], on ? 2.2 : 1.4, 0, TAU);
    x.fillStyle = `rgba(${discs[a].rgb},${on ? .8 : .28})`; x.fill();
  });
  const tick = R * .23 / 36;
  discs.forEach((d, i) => {
    const a = ang(i), on = i === act, near = A.near.includes(i);
    if (cy + (R + 24) * Math.sin(a) > vh + 260) return; // well below the fold
    x.beginPath(); x.moveTo(...pt(R * .68 - 8, a - STEP / 2)); x.lineTo(...pt(R + 6, a - STEP / 2)); x.strokeStyle = ink(.09); x.lineWidth = .8; x.stroke();
    if (on) { x.beginPath(); x.arc(cx, cy, R, a - STEP / 2, a + STEP / 2); x.strokeStyle = d.c; x.lineWidth = 3; x.stroke(); }
    const half = STEP * .042;
    d.s.forEach((s, j) => {
      const b = barAng(d, j, a), h1 = hot?.type === 'skill' && hot.id === s.id, span = R * .68 - node;
      x.beginPath(); x.moveTo(...pt(node + 11, a)); x.bezierCurveTo(...pt(node + span * .45, a), ...pt(node + span * .65, b), ...pt(R * .68 - 4, b));
      x.strokeStyle = on || h1 ? `rgba(${d.rgb},${h1 ? .9 : .55})` : ink(near ? .22 : .11); x.lineWidth = h1 ? 1.6 : on ? 1.2 : .7; x.stroke();
      x.beginPath();
      for (let k = 0; k < s.ticks; k++) { const r = R * .68 + k * tick; x.moveTo(...pt(r, b - half)); x.arc(cx, cy, r, b - half, b + half); }
      const al = h1 ? 1 : on ? 1 : near ? .75 : .42, bg = x.createRadialGradient(cx, cy, R * .68, cx, cy, R * .91); bg.addColorStop(0, `rgba(${d.rgb2},${al})`); bg.addColorStop(.55, `rgba(${d.rgb},${al})`); bg.addColorStop(1, `rgba(255,255,255,${al * .92})`); x.strokeStyle = bg; x.lineWidth = Math.min(tick * .8, h1 ? 2.8 : on ? 2.1 : 1.5); x.stroke();
    });
    const n = pt(node, a), hn = hot?.type === 'disc' && hot.id === i;
    if (on || hn) { const q = on ? 62 : 40; x.drawImage(halo(d), n[0] - q, n[1] - q, q * 2, q * 2); }
    x.beginPath(); x.arc(...n, on ? 13 : near ? 10 : 8.5, 0, TAU); x.fillStyle = d.c; x.fill();
    x.font = font(500, 10.5); if (on || x.measureText(d.n.toUpperCase()).width < STEP * R * (vw <= 760 ? .7 : 1)) arcText(x, d.n.toUpperCase(), R - 15, a, on ? 12 : 10.5, on ? 600 : 500, on ? '#fff' : ink(near ? .8 : .5));
  });
  const ty = cy - R - 24; x.beginPath(); x.moveTo(cx, ty + 6); x.lineTo(cx - 4.2, ty); x.lineTo(cx + 4.2, ty); x.closePath(); x.fillStyle = A.c; x.fill();
  const fr = Math.min(430, vw * .34);
  for (const fx of [24, vw - 24]) { const f = x.createRadialGradient(fx, vh - 18, fr * .24, fx, vh - 18, fr); f.addColorStop(0, 'rgba(5,5,7,.94)'); f.addColorStop(.6, 'rgba(5,5,7,.6)'); f.addColorStop(1, 'rgba(5,5,7,0)'); x.fillStyle = f; x.fillRect(fx - fr, vh - 18 - fr, fr * 2, fr + 18); }
}
function hitWheel(px, py) {
  const dx = px - G.cx, dy = py - cyNow, r = Math.hypot(dx, dy), f = (Math.atan2(dy, dx) + Math.PI / 2) / STEP + pos, i = mod(f), a = Math.atan2(dy, dx), d = discs[i];
  const c = -Math.PI / 2 + (Math.round(f) - pos) * STEP, off = Math.atan2(Math.sin(a - c), Math.cos(a - c));
  if (Math.hypot(px - G.cx - G.node * Math.cos(c), py - cyNow - G.node * Math.sin(c)) < 18) return { type: 'disc', id: i };
  if (r > R0(-4) && r < G.R * .91 + 6) { const j = Math.round(off / barStep(d) + (d.s.length - 1) / 2); if (d.s[j]) return { type: 'skill', id: d.s[j].id }; }
  if (r >= G.R * .91 + 6 && r < G.R + 24) return { type: 'label', id: i };
  return null;
}
const R0 = o => G.R * .68 + o;

/* ---------- tools orbit ---------- */
let imgs = null; // loaded when Tools first opens
let spin = 0, spinV = 0, hotTool = null, dots = [];
const RINGS = [[.405, .09, 2], [.655, .0723, 0], [.88, .06, 0]];
const ocy = () => vh / 2 - (vw <= 900 ? -6 : 12), ocx = () => (vw - (side() ? SIDE : 0)) / 2, orad = () => Math.min((vh - 190) / 2, ocx() - 12);
function drawOrbit() {
  imgs ||= C.tools.map(t => { const i = new Image(); i.onload = () => view === 'tools' && kick(); i.src = `assets/icons/${t.i}.svg`; return i; });
  const x = O, s = orad(), cx = ocx(), cy = ocy(), cat = panel?.type === 'cat' ? panel.id : '';
  x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, vw, vh); dots = [];
  const ring = (r, a, w) => { x.beginPath(); x.arc(cx, cy, r * s, 0, TAU); x.strokeStyle = `rgba(226,229,255,${a})`; x.lineWidth = w; x.stroke(); };
  ring(.255, .13, .85); ring(.405, .08, .75); ring(.655, .08, .75); ring(.88, .08, .75); ring(.955, .12, .75);
  x.beginPath(); for (let i = 0; i < 72; i++) { const a = i * TAU / 72 + spin; const e = i % 6 ? .967 : .975; x.moveTo(cx + .955 * s * Math.cos(a), cy + .955 * s * Math.sin(a)); x.lineTo(cx + e * s * Math.cos(a), cy + e * s * Math.sin(a)); } x.stroke();
  RINGS.forEach(([r, z, slots], k) => {
    const list = C.rings[k], n = list.length + slots;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + i * TAU / n + spin, px = cx + r * s * Math.cos(a), py = cy + r * s * Math.sin(a), ti = list[i], on = hotTool === (ti ?? 'slot' + i), d = z * s * (on ? 1.28 : 1);
      x.globalAlpha = cat && ti !== undefined && C.tools[ti].c !== cat && !on ? .16 : 1;
      dots.push({ x: px, y: py, r: Math.max(d / 2, 9), id: ti ?? 'slot' + i, tool: C.tools[ti] });
      if (ti === undefined) {
        x.beginPath(); x.arc(px, py, d / 2, 0, TAU); x.setLineDash([3, 2.4]); x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 1; x.stroke(); x.setLineDash([]);
        x.beginPath(); x.moveTo(px - 3.4, py); x.lineTo(px + 3.4, py); x.moveTo(px, py - 3.4); x.lineTo(px, py + 3.4); x.strokeStyle = '#fff'; x.lineWidth = 1.6; x.stroke();
      } else if (imgs[ti].complete && imgs[ti].naturalWidth) { x.save(); x.beginPath(); x.arc(px, py, d / 2, 0, TAU); x.clip(); x.drawImage(imgs[ti], px - d / 2, py - d / 2, d, d); x.restore(); x.beginPath(); x.arc(px, py, d / 2, 0, TAU); x.strokeStyle = 'rgba(255,255,255,.16)'; x.lineWidth = 1; x.stroke(); }
    }
  });
  x.globalAlpha = 1; const t = typeof hotTool === 'number' ? C.tools[hotTool] : null, w = s * .45;
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.font = font(t ? 600 : 300, s * (t || cat ? .047 : .0625)); x.fillText(t ? t.n : cat || 'AI Stack', cx, cy - .025 * s, w);
  x.fillStyle = '#a9abb8'; x.font = font(500, Math.max(6.4, s * .0275)); x.fillText(t ? t.k : `${cat ? C.tools.filter(q => q.c === cat).length : C.tools.length} tools, scroll to spin`, cx, cy + .0325 * s, w);
}
const hitTool = (px, py) => dots.find(d => Math.hypot(px - d.x, py - d.y) < d.r + 3) || null;

/* ---------- loop ---------- */
const DX = $('#dust').getContext('2d'), DUST = (() => {
  const n = innerWidth < 760 ? 1500 : 3400, p = [];
  for (let i = 0; i < n; i++) { // a shell, denser towards the poles
    let y = 1 - 2 * Math.random(); if (Math.random() < .55) y = Math.sign(y) * (1 - Math.pow(Math.random(), 2.2) * .5); const a = Math.random() * TAU, r = Math.sqrt(1 - y * y), k = 1 + (Math.random() - .5) * .07 + (Math.random() < .06 ? Math.random() * .3 : 0);
    p.push([r * Math.cos(a) * k, y * k, r * Math.sin(a) * k, .8 + Math.random() * 1.3]);
  } return p;
})(), orb = { x: innerWidth / 2, y: innerHeight / 2, r: 40, a: 0 };
function drawDust(now, dt) {
  let to;
  if (view === 'tools') to = { x: ocx(), y: ocy(), r: orad() * 1.16, a: .5 };
  else if (view === 'contribute') to = { x: vw / 2, y: vh / 2 - 18, r: Math.min(vh * .42, vw * .62), a: .9 };
  else if (mode === 'wheel') to = { x: G.cx, y: cyNow, r: G.R + 74, a: .42 };
  else to = { x: cam.x, y: cam.y, r: (brain ? g.rad : TR.r * 1.22) * cam.k, a: gFocus === null ? .8 : .4 };
  const q = calm.matches ? 1 : 1 - Math.pow(view === 'skills' && mode === 'graph' && (gDrag || camTo) ? .97 : .994, dt); for (const k in orb) orb[k] += (to[k] - orb[k]) * q;
  const x = DX, t = calm.matches ? 0 : now * .00007, ct = Math.cos(t), st = Math.sin(t), tl = .38, cl = Math.cos(tl), sl = Math.sin(tl);
  x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, vw, vh); x.fillStyle = view === 'skills' && mode === 'graph' && !brain ? '#ffdfae' : '#e9ebff';
  const bins = [[], [], [], []];
  for (const p of DUST) { const X = p[0] * ct + p[2] * st, Z = -p[0] * st + p[2] * ct, Y = p[1] * cl - Z * sl, z = p[1] * sl + Z * cl, px = orb.x + X * orb.r, py = orb.y + Y * orb.r; if (px < 0 || py < 0 || px > vw || py > vh) continue; bins[z < -.4 ? 0 : z < .1 ? 1 : z < .6 ? 2 : 3].push(px, py, p[3]); }
  bins.forEach((b, i) => { x.globalAlpha = orb.a * [.3, .5, .75, 1][i]; for (let k = 0; k < b.length; k += 3) x.fillRect(b[k], b[k + 1], b[k + 2], b[k + 2]); }); x.globalAlpha = 1;
}
function frame(now) {
  raf = 0; if (!dirty && now - last < 30) { raf = requestAnimationFrame(frame); return; } // only the dust is moving: 30 fps is enough
  const dt = Math.min(50, now - last), was = dirty; last = now; dirty = false;
  const covered = panel && !side(); if (!covered && g) drawDust(now, dt);
  if (was) step(now, dt);
  if (!raf && !covered && !calm.matches) raf = requestAnimationFrame(frame);
}
function step(now, dt) {
  const covered = !!panel;
  if (view === 'tools') { if (Math.abs(spinV) > .00002) { spin += spinV * dt; spinV *= Math.pow(.994, dt); } drawOrbit(); if (Math.abs(spinV) > .00002) kick(); return; }
  if (covered || view === 'contribute') return;
  if (mode === 'graph') return frameGraph(now, dt);
  const k = calm.matches ? 1 : 1 - Math.pow(.992, dt);
  if (!drag) pos += (target - pos) * k; if (Math.abs(target - pos) < .0005 && !drag) pos = target;
  lift += (0 - lift) * k; if (lift < .002) lift = 0;
  setFocus(mod(pos)); drawWheel(now);
  if (!calm.matches || pos !== target || lift || drag) kick();
}

/* ---------- input ---------- */
const tip = $('#tip');
function showTip(x, y, a, b) { tip.innerHTML = h(a) + (b ? `<small>${h(b)}</small>` : ''); const w = tip.offsetWidth / 2 + 8; tip.style.left = Math.max(w, Math.min(vw - w, x)) + 'px'; tip.style.top = y + 'px'; tip.classList.add('on'); }
function hideTip() { tip.classList.remove('on'); hot = null; hotTool = null; gHot = null; }
let drag = null, wheelLock = 0, wheelSum = 0;
wheel.addEventListener('wheel', e => {
  e.preventDefault(); const d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX, now = performance.now();
  if (now < wheelLock) return; if (now - wheelLock > 400) wheelSum = 0; wheelSum += d;
  if (Math.abs(wheelSum) >= 40) { target = Math.round(target) + Math.sign(wheelSum); wheelSum = 0; wheelLock = now + 190; hideTip(); kick(); }
}, { passive: false });
orbit.addEventListener('wheel', e => { e.preventDefault(); spinV = Math.max(-.004, Math.min(.004, spinV + (e.deltaY || e.deltaX) * .0000045)); hideTip(); kick(); }, { passive: false });
for (const c of [wheel, orbit]) {
  const isW = c === wheel, ang = e => Math.atan2(e.clientY - (isW ? cyNow : ocy()), e.clientX - (isW ? vw / 2 : ocx()));
  c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); drag = { a: ang(e), x: e.clientX, y: e.clientY, moved: false, v: 0, t: performance.now() }; });
  c.addEventListener('pointermove', e => {
    if (drag) {
      if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return;
      if (!drag.moved) { drag.moved = true; c.classList.add('drag'); hideTip(); }
      const a = ang(e); let d = a - drag.a; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; const now = performance.now(), dt = Math.max(1, now - drag.t);
      if (isW) { pos -= d / STEP; target = pos; } else spin += d; drag.v = .6 * drag.v + .4 * d / dt; drag.a = a; drag.t = now; kick(); return;
    }
    if (e.pointerType === 'touch') return;
    if (isW) {
      const q = hitWheel(e.clientX, e.clientY); hot = q; c.classList.toggle('point', !!q);
      if (q?.type === 'skill') { const s = skillMap[q.id]; showTip(e.clientX, e.clientY - 14, s.n, num(s.c) + ' materials'); } else if (q?.type === 'disc') showTip(e.clientX, e.clientY - 24, discs[q.id].n, `${discs[q.id].s.length} skills · ${num(discs[q.id].total)} materials`); else tip.classList.remove('on');
    } else {
      const q = hitTool(e.clientX, e.clientY); hotTool = q ? q.id : null; c.classList.toggle('point', !!q);
      q ? showTip(q.x, q.y - q.r - 8, q.tool ? q.tool.n : 'Feature your tool') : tip.classList.remove('on');
    }
    kick();
  });
  const end = e => {
    if (!drag) return; const d = drag; drag = null; c.classList.remove('drag');
    if (d.moved) { const v = performance.now() - d.t > 80 ? 0 : d.v; if (isW) target = Math.round(pos - Math.max(-2.5, Math.min(2.5, v * 140 / STEP))); else spinV = Math.max(-.004, Math.min(.004, v)); kick(); return; }
    if (e.type === 'pointercancel') return;
    if (isW) { const q = hitWheel(e.clientX, e.clientY); if (q) q.type === 'label' ? spinTo(q.id) : openPanel(q); }
    else { const q = hitTool(e.clientX, e.clientY); if (q) q.tool ? window.open(q.tool.u, '_blank', 'noopener') : openModal('#planModal'); }
  };
  c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end); c.addEventListener('pointerleave', () => { if (!drag) { hideTip(); kick(); } });
}

/* ---------- graph ---------- */
const GX = graph.getContext('2d'); let g = null, gFocus = null, gHot = null, gDrag = null, cam = { x: 0, y: 0, k: 1 }, camTo = null, showMat = true, brain = false;
const own = () => brain && notes.length > 0; // with no notes yet, the brain view shows the whole map instead of nothing
// the tree (tree.js): nodes sit on its branches in 3D and are flattened to u, v every frame. The brain view stays a flat, draggable map
const T3 = window.TREE, TR = { r: 0, top: 0, grown: calm.matches ? 1 : 0, rest: 0, v: 0, to: null, sharp: 1, slow: 0 };
function flatten(yaw, pitch) { for (const n of g.nodes) { if (brain) { n.u = n.x; n.v = n.y; n.size = 1; n.near3 = 0; } else [n.u, n.v, n.size, n.near3] = T3.at(n.p, yaw, pitch); } }
const GOLD = { i: 'gold', c: '#ffc766', c2: '#c2610f', rgb: '255,190,90', rgb2: '210,105,20' };
const tone = n => brain || n.t === 'note' || n.d.i === gFocus || n === gHot ? n.d : GOLD; // warm light, until a branch is picked
const born = n => brain ? 1 : Math.max(0, Math.min(1, (TR.grown * 1.06 - n.born) / .06));
function plant() {
  const near = (p, i, r) => { const y = 1 - 2 * ((i * .618) % 1), q = Math.sqrt(1 - y * y), a = i * 2.4; return [p[0] + r * q * Math.cos(a), p[1] + r * y * .8, p[2] + r * q * Math.sin(a)]; };
  // shortcut: a topic or skill missing from data/tree.js floats beside its parent, run `node tree/build.mjs` to grow it a branch
  g.disc.forEach((n, i) => { n.p = T3.D?.discs[i] || near([0, 420, 0], i, 300); n.born = .64; });
  Object.values(g.skill).forEach((n, i) => { n.p = T3.D?.skills[n.s.id] || near(g.disc[n.d.i].p, i, 110); n.born = .82; TR.r = Math.max(TR.r, Math.hypot(n.p[0], n.p[2]) + 30); TR.top = Math.max(TR.top, n.p[1] + 30); });
  g.nodes.forEach((n, i) => { if (n.t === 'mat') { n.p = near([...n.near].find(m => m.t === 'skill').p, i, 16 + i % 7 * 4.5); n.born = .86 + i % 9 / 100; } });
}
function buildGraph() {
  const F = window.d3, nodes = [], links = [], disc = [], skill = {}, rad = 300;
  const add = n => { n.near = new Set(); nodes.push(n); return n; };
  const link = (a, b, t) => { links.push({ source: a, target: b, t }); a.near.add(b); b.near.add(a); };
  discs.forEach((d, i) => { const a = i / N * TAU - Math.PI / 2; disc.push(add({ t: 'disc', d, r: 9 + Math.sqrt(d.total) / 13, n: d.n, x: rad * 1.4 * Math.cos(a), y: rad * Math.sin(a) })); });
  discs.forEach((d, i) => d.s.forEach((s, j) => { const p = disc[i], a = j / d.s.length * TAU; link(p, skill[s.id] = add({ t: 'skill', d, s, r: 3.4 + s.ticks / 11, n: s.n, x: p.x + 55 * Math.cos(a), y: p.y + 55 * Math.sin(a) }), 'ds'); }));
  C.links.forEach(([a, b]) => link(disc[a], disc[b], 'dd'));
  window.GRAPH.forEach(([n, u, ids], i) => { const p = skill[ids[0]], a = i * 2.4, m = add({ t: 'mat', d: p.d, u, n, r: ids.length > 1 ? 2.5 : 1.9, x: p.x + 20 * Math.cos(a), y: p.y + 20 * Math.sin(a) }); ids.forEach((id, k) => link(skill[id], m, k ? 'x' : 'm')); });
  const sim = F.forceSimulation(nodes).stop()
    .force('link', F.forceLink(links).distance(l => ({ dd: 210, ds: 52, m: 19, x: 90, n: 70 })[l.t]).strength(l => ({ dd: .025, ds: .75, m: .8, x: .015, n: .06 })[l.t]))
    .force('charge', F.forceManyBody().strength(n => ({ disc: -620, skill: -120, mat: -13, note: -90 })[n.t]).distanceMax(620))
    .force('hit', F.forceCollide(n => n.r + (n.t === 'disc' ? 8 : 1.6)))
    .force('x', F.forceX().strength(.055)).force('y', F.forceY().strength(.055)).alphaDecay(.022);
  g = { nodes, links, disc, skill, note: {}, sim, live: false, touched: false, rad: 500 }; notesStale = true; plant();
}
// bring note nodes in line with the saved notes, leaving everything else where it is
function syncNotes() {
  notesStale = false; const old = g.note, all = names(), F = g.sim; if (!notes.length && !Object.keys(old).length) return;
  for (const id in old) for (const m of old[id].near) m.near.delete(old[id]);
  g.note = {}; gHot = null; g.nodes = g.nodes.filter(n => n.t !== 'note'); g.links = g.links.filter(l => l.t !== 'n');
  for (const n of notes) g.nodes.push(g.note[n.id] = Object.assign(old[n.id] || { t: 'note', d: NOTE, id: n.id, r: 7 }, { n: n.title, near: new Set() }));
  for (const n of notes) for (const t of NT.targets(n.body)) {
    const a = g.note[n.id], r = all.get(t), b = r && { disc: g.disc, skill: g.skill, note: g.note }[r.type][r.id];
    if (b && b !== a && !a.near.has(b)) { a.near.add(b); b.near.add(a); g.links.push({ source: a, target: b, t: 'n' }); }
  }
  notes.forEach((n, i) => { const a = g.note[n.id]; if (a.x !== undefined) return; const at = [...a.near].filter(m => m.x !== undefined), mid = k => at.reduce((v, m) => v + m[k], 0) / (at.length || 1) * .85; a.x = mid('x') + 24 * Math.cos(i * 2.4); a.y = mid('y') + 24 * Math.sin(i * 2.4); });
  g.nodes.forEach(n => { n.mine = n.t === 'note' || [...n.near].some(m => m.t === 'note'); if (n.t === 'note') n.r = 5.5 + 1.2 * Math.sqrt(n.near.size); });
  notes.forEach((n, i) => { // on the tree, a note hangs like a lantern between the things it links to
    const a = g.note[n.id], at = [...a.near].filter(m => m.t !== 'note'), c = i * 2.4; a.born = .94;
    a.p = at.length ? [0, 1, 2].map(k => at.reduce((s, m) => s + m.p[k], 0) / at.length + [30 * Math.cos(c), 34, 30 * Math.sin(c)][k]) : [(70 + i % 5 * 30) * Math.cos(c), TR.top - 20 + i % 3 * 16, (70 + i % 5 * 30) * Math.sin(c)];
  });
  F.nodes(g.nodes); F.force('link').links(g.links); F.alpha(Math.max(F.alpha(), .2)); if (calm.matches) F.tick(120); else g.live = true;
}
function paintCard() {
  const c = $('#gcard'); $('#gMat').style.display = own() ? 'none' : ''; // notes have no resources to hide
  if (brain) {
    const all = names(), lines = new Set(notes.flatMap(n => NT.targets(n.body).filter(t => all.has(t) && t !== NT.key(n.title)).map(t => [NT.key(n.title), t].sort().join('|')))).size;
    c.innerHTML = `<button class="round sm" data-close aria-label="Back to the full map">${ico('x')}</button><h1>Your second brain</h1><div class="big">${dotnum(notes.length)}</div><div class="cap">${notes.length === 1 ? 'note' : 'notes'}, ${plural(lines, 'connection')}</div>${notes.length ? `<div class="slist">${recent().slice(0, 5).map(n => `<button data-note="${h(n.id)}">${h(n.title)}</button>`).join('')}</div>` : '<div class="hint first">This is the whole map. Write a note and link it with [[name]], and it becomes a map of your own notes.</div>'}<button class="cta" data-new>${ico('note')}New note</button>`;
    return;
  }
  if (gFocus === null) {
    const all = Object.keys(skillMap), n = all.filter(i => store.learned.has(i)).length, bars = 38, lit = Math.ceil(n / all.length * bars);
    c.innerHTML = `<h1>Every AI skill, grown on one tree</h1><div class="big">${dotnum(C.total)}</div><div class="cap">free resources across ${all.length} skills</div><div class="meter" aria-hidden="true">${Array.from({ length: bars }, (_, i) => `<i class="${i < lit ? 'on' : ''}" style="--h:${Math.round(34 + 66 * Math.abs(Math.sin(i * .52) * Math.cos(i * .19)))}%"></i>`).join('')}</div><div class="hint">${n ? `${n} of ${all.length} skills learned.` : 'Drag to turn the tree. Pick a branch to step inside it. Skills you learn light up here.'}</div>`;
  } else {
    const d = discs[gFocus];
    c.innerHTML = `<button class="round sm" data-close aria-label="Back to the full map">${ico('x')}</button><h1>${h(d.n)}</h1><div class="big">${dotnum(d.total)}</div><div class="cap">free materials</div><div class="slist">${d.s.map(s => `<button data-skill="${s.id}">${h(s.n)}<span>${num(s.c)}</span></button>`).join('')}${notesOn(discKeys(d)).slice(0, 3).map(n => `<button data-note="${h(n.id)}">${h(n.title)}<span>Note</span></button>`).join('')}</div><button class="cta" data-topic>Open topic</button>`;
  }
}
$('#gcard').onclick = e => { const b = e.target.closest('button'); if (!b) return; if ('close' in b.dataset) brain ? setBrain(false) : focusGraph(null); else if (b.dataset.note) { editing = false; openPanel({ type: 'note', id: b.dataset.note, graph: true }); } else if ('new' in b.dataset) noteAction.add(); else openPanel(b.dataset.skill ? { type: 'skill', id: b.dataset.skill } : { type: 'disc', id: gFocus }); };
function fit(anim = true) {
  if (!g) return; let set = gFocus !== null ? g.nodes.filter(n => n.d.i === gFocus) : brain ? g.nodes.filter(n => n.mine) : g.nodes; if (!set.length) set = g.nodes; let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
  flatten(TR.to?.yaw, TR.to?.pitch);
  if (!brain && gFocus === null) { a = -TR.r; c = TR.r; b = 300 - TR.top; d = 345; } // the whole tree, whichever way it is turned
  else for (const n of set) { a = Math.min(a, n.u); b = Math.min(b, n.v); c = Math.max(c, n.u); d = Math.max(d, n.v); }
  const phone = vw <= 760, box = $('#gcard').getBoundingClientRect(), left = phone ? 0 : 356, right = vw, top = phone ? Math.max(200, box.bottom) + (gFocus === null ? 26 : 12) : gFocus === null ? 62 : 70, bot = vh - (phone ? 104 : 108) - (brain ? (phone ? 88 : 36) : 0);
  const pad = gFocus !== null ? 85 : brain ? (phone ? 64 : 85) : phone ? 24 : 56, k = Math.min((right - left - pad * 2) / (c - a), (bot - top) / (d - b), gFocus === null ? 1.5 : 2.4);
  const to = { k, x: (left + right) / 2 - (a + c) / 2 * k, y: (top + bot) / 2 - (b + d) / 2 * k };
  if (anim && !calm.matches) camTo = to; else { cam = to; camTo = null; } kick();
}
function setBrain(on) {
  brain = on; body.toggleAttribute('data-brain', on); TR.to = null; $('#gBrain').setAttribute('aria-pressed', on); gFocus = null; delete body.dataset.focus; hideTip(); g.touched = false; if (notesStale) syncNotes(); paintCard(); fit(); hue();
}
function focusGraph(i) {
  if (brain) setBrain(false);
  gFocus = i; hideTip(); gHot = null; g.touched = i !== null;
  if (i === null) TR.to = { yaw: T3.eye.yaw, pitch: .1 };
  else { const p = g.disc[i].p, d = Math.atan2(-p[0], p[2]) - T3.eye.yaw; TR.to = { yaw: T3.eye.yaw + Math.atan2(Math.sin(d), Math.cos(d)), pitch: .16 }; } // bring the branch round to the front
  TR.v = 0; if (calm.matches) { Object.assign(T3.eye, TR.to); TR.to = null; }
  if (i === null) { delete body.dataset.focus; paintCard(); fit(); } else { body.dataset.focus = ''; target = pos = i; shown = i; paintCard(); fit(); }
  hue(); kick();
}
function setMode(m) {
  mode = m; body.dataset.mode = m; try { localStorage.setItem('ast-mode', m); } catch {}
  hideTip(); clearTimeout(swapT);
  if (m === 'graph') { gFocus = null; g.touched = false; delete body.dataset.focus; paintCard(); fit(false); }
  else { gFocus = null; delete body.dataset.focus; lift = 1; shown = -1; setFocus(mod(pos)); }
  paintTabs(); kick();
}
function zoomBy(f, x = vw / 2, y = vh / 2, anim = true) {
  const c = camTo || cam, k = Math.max(.15, Math.min(6, c.k * f)), q = k / c.k, to = { k, x: x - (x - c.x) * q, y: y - (y - c.y) * q };
  g.touched = true; if (anim && !calm.matches) camTo = to; else { cam = to; camTo = null; } kick();
}
function frameGraph(now, dt) {
  const e = T3.eye;
  if (!brain) {
    TR.slow = Math.max(0, TR.slow + (dt > 30 ? 1 : -1)); if (TR.slow > 20 && TR.sharp * dpr > 1) { TR.slow = 0; TR.sharp *= .7; const c = $('#tree'); c.width = Math.round(vw * dpr * TR.sharp); c.height = Math.round(vh * dpr * TR.sharp); } // a slow graphics card gets a softer tree, not a jerky one
    if (TR.grown < 1) TR.grown = Math.min(1, TR.grown + dt / 5200);
    if (TR.to) { const k = 1 - Math.pow(.9935, dt); e.yaw += (TR.to.yaw - e.yaw) * k; e.pitch += (TR.to.pitch - e.pitch) * k; if (Math.abs(TR.to.yaw - e.yaw) + Math.abs(TR.to.pitch - e.pitch) < .001) TR.to = null; }
    else if (!gDrag && !calm.matches) { e.yaw += TR.v * dt; TR.v *= Math.pow(.996, dt); if (gFocus === null && !gHot && now > TR.rest) e.yaw += .00007 * dt; }
  }
  if (notesStale) { syncNotes(); if (calm.matches && !g.touched) fit(false); }
  if (brain && g.live) { g.sim.tick(); g.rad = Math.max(...g.nodes.map(n => Math.hypot(n.x, n.y))) * 1.07; if (g.sim.alpha() < .012 && !gDrag?.node) g.live = false; if (!g.touched && !camTo) fit(false); }
  if (camTo) { const k = 1 - Math.pow(.991, dt); for (const p in cam) cam[p] += (camTo[p] - cam[p]) * k; if (Math.abs(camTo.k - cam.k) < .002 && Math.abs(camTo.x - cam.x) + Math.abs(camTo.y - cam.y) < .6) { cam = camTo; camTo = null; } }
  flatten(); if (!brain) T3.draw({ cam, vw, vh, dpr: dpr * TR.sharp, now, grow: TR.grown, focus: gFocus, leaves: showMat }); drawGraph(); if (brain ? g.live || camTo : !calm.matches || camTo) kick();
}
const halos = {};
function halo(d) {
  if (halos[d.i]) return halos[d.i]; const c = halos[d.i] = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'), f = q.createRadialGradient(64, 64, 6, 64, 64, 64);
  f.addColorStop(0, `rgba(${d.rgb},.85)`); f.addColorStop(.35, `rgba(${d.rgb2},.34)`); f.addColorStop(1, `rgba(${d.rgb2},0)`); q.fillStyle = f; q.fillRect(0, 0, 128, 128); return c;
}
const orbs = {}; // the glossy dots, painted once per colour
function orbOf(d) {
  if (orbs[d.i]) return orbs[d.i]; const c = orbs[d.i] = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'), f = q.createRadialGradient(45, 35, 6.4, 64, 64, 64);
  f.addColorStop(0, '#fff'); f.addColorStop(.4, d.c); f.addColorStop(1, d.c2); q.fillStyle = f; q.beginPath(); q.arc(64, 64, 64, 0, TAU); q.fill(); return c;
}
let widths = {}; // label widths, measured once
function drawGraph() {
  const x = GX, k = cam.k, z = Math.max(.62, Math.min(1.7, Math.sqrt(k))), X = n => n.u * k + cam.x, Y = n => n.v * k + cam.y, R = n => n.r * z * n.size * born(n), wood = !brain && T3.ok; // wood: the branches are already drawn
  const lit = n => gHot ? n === gHot || gHot.near.has(n) : gFocus === null || n.d.i === gFocus || (n.t === 'note' && [...n.near].some(m => m.d.i === gFocus));
  x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, vw, vh); x.lineCap = 'round';
  for (const l of g.links) {
    const a = l.source, b = l.target; if ((!showMat && (l.t === 'm' || l.t === 'x')) || (own() && !(a.mine && b.mine))) continue;
    const on = gHot ? a === gHot || b === gHot : gFocus === null || (l.t === 'n' ? lit(a) && lit(b) : a.d.i === gFocus && b.d.i === gFocus), cross = l.t === 'dd' || l.t === 'x', strong = gHot && on, main = l.t === 'ds' || l.t === 'n';
    if (born(a) < 1 || born(b) < 1 || (wood && !strong && (l.t === 'ds' || l.t === 'dd' || (gFocus === null && l.t !== 'n')))) continue;
    x.beginPath(); x.moveTo(X(a), Y(a)); x.lineTo(X(b), Y(b));
    x.strokeStyle = strong ? `rgba(${tone(a).rgb},.95)` : cross ? `rgba(214,218,255,${on ? .13 : .03})` : `rgba(${tone(a).rgb},${on ? (main ? .6 : .34) : .07})`;
    x.lineWidth = strong ? 1.5 : main ? 1.1 : .75; x.stroke();
  }
  for (const n of g.nodes) {
    if ((n.t === 'mat' && !showMat) || (own() && !n.mine)) continue; const px = X(n), py = Y(n), r = R(n); if (!r || px < -40 || py < -40 || px > vw + 40 || py > vh + 40) continue;
    const on = lit(n), read = n.t === 'mat' && store.read.has(n.u), done = n.t === 'skill' && store.learned.has(n.s.id);
    if (on && (n === gHot || n.t !== 'mat')) { const q = r * (n.t === 'disc' ? 4.6 : n === gHot ? 6 : 3.4); x.globalAlpha = n === gHot ? .95 : n.t === 'disc' ? .62 : .4; x.drawImage(halo(tone(n)), px - q, py - q, q * 2, q * 2); }
    x.globalAlpha = (on ? (n.t === 'mat' && !read ? .72 : 1) : .13) * (brain || n === gHot ? 1 : Math.max(.45, Math.min(1, .8 + n.near3 / 900))); // the far side is dimmer
    if (n.t === 'disc' || n.t === 'note') x.drawImage(orbOf(tone(n)), px - r, py - r, r * 2, r * 2);
    else { x.fillStyle = read ? '#fff' : tone(n).c; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill(); }
    if (done) { x.strokeStyle = '#fff'; x.lineWidth = 1.6; x.beginPath(); x.arc(px, py, r + 2.6, 0, TAU); x.stroke(); }
  }
  x.globalAlpha = 1; x.textAlign = 'center'; x.textBaseline = 'top'; x.lineJoin = 'round'; const used = [];
  const label = (n, size, w, a) => {
    if ((own() && !n.mine) || born(n) < 1) return; const px = X(n); let py = Y(n) + R(n) + 5; if (px < -60 || px > vw + 60 || py < 0 || py > vh) return; x.font = font(w, size);
    const t = (n.t === 'mat' || n.t === 'note') && n.n.length > 38 ? n.n.slice(0, 36).trim() + '…' : n.n, m = (widths[size + t] ||= x.measureText(t).width) / 2 + 3; let box; const clash = () => { box = [px - m, py - 1, px + m, py + size + 2]; return n !== gHot && used.some(b => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1]); };
    if (clash()) { py = Y(n) - R(n) - size - 6; if (clash()) return; } used.push(box);
    x.globalAlpha = a; x.strokeStyle = 'rgba(5,5,7,.8)'; x.lineWidth = 3.5; x.strokeText(t, px, py); x.fillStyle = '#f4f4f8'; x.fillText(t, px, py);
  };
  if (gHot && gHot.t !== 'mat') label(gHot, 13, 600, 1);
  const small = vw < 700; for (const n of [...g.disc].sort((a, b) => b.near3 - a.near3)) if (n !== gHot) label(n, small ? 10.5 : 12.5, 600, lit(n) ? 1 : .22);
  const sa = Math.max(0, Math.min(1, (k - .85) / .4)); for (const id in g.skill) { const n = g.skill[id], on = lit(n), f = on && (gFocus !== null || gHot || brain); if (n !== gHot && (f || (sa && on))) label(n, 11, 500, f ? .95 : sa * .85); }
  for (const id in g.note) { const n = g.note[id]; if (n !== gHot && (lit(n) ? notes.length <= 40 || k > 1.1 || gFocus !== null || gHot : gFocus === null && !gHot)) label(n, 11, 500, lit(n) ? .95 : .2); }
  if (showMat && k > 3) for (const n of g.nodes) if (n.t === 'mat' && lit(n)) label(n, 10, 400, .75);
  x.globalAlpha = 1;
}
function hitGraph(px, py, slack = 5) {
  let best = null, bd = 1e9; const z = Math.max(.62, Math.min(1.7, Math.sqrt(cam.k)));
  for (const n of g.nodes) { if ((n.t === 'mat' && !showMat) || (own() && !n.mine)) continue; const d = Math.hypot(n.u * cam.k + cam.x - px, n.v * cam.k + cam.y - py) - n.r * z * n.size; if (d < slack && d < bd) { bd = d; best = n; } }
  return best;
}
const fingers = new Map(); let pinch = 0;
graph.addEventListener('wheel', e => { e.preventDefault(); hideTip(); zoomBy(Math.exp(-Math.max(-120, Math.min(120, e.deltaY)) * .0022), e.clientX, e.clientY, false); }, { passive: false });
graph.addEventListener('pointerdown', e => {
  graph.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]);
  if (fingers.size === 2) { if (gDrag?.node) { gDrag.node.fx = gDrag.node.fy = null; } gDrag = null; const [a, b] = [...fingers.values()]; pinch = [Math.hypot(a[0] - b[0], a[1] - b[1]), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; return; }
  gDrag = { node: hitGraph(e.clientX, e.clientY, e.pointerType === 'touch' ? 14 : 5), x: e.clientX, y: e.clientY, t: performance.now(), pan: brain || e.shiftKey || e.button === 2, moved: false };
});
graph.addEventListener('pointermove', e => {
  if (fingers.has(e.pointerId)) fingers.set(e.pointerId, [e.clientX, e.clientY]);
  if (fingers.size === 2) { const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; camTo = null; cam = { k: cam.k, x: cam.x + mx - pinch[1], y: cam.y + my - pinch[2] }; zoomBy(d / (pinch[0] || d), mx, my, false); pinch = [d, mx, my]; return; }
  if (gDrag) {
    const dx = e.clientX - gDrag.x, dy = e.clientY - gDrag.y; if (!gDrag.moved && Math.hypot(dx, dy) < 5) return;
    gDrag.moved = true; g.touched = true; hideTip(); graph.classList.add('drag');
    if (!gDrag.pan) { const t = performance.now(), v = dx * .0052; T3.eye.yaw += v; T3.eye.pitch = Math.max(0, Math.min(1.1, T3.eye.pitch + dy * .004)); TR.v = .6 * TR.v + .4 * v / Math.max(8, t - gDrag.t); TR.to = null; Object.assign(gDrag, { x: e.clientX, y: e.clientY, t }); }
    else if (brain && gDrag.node) { const n = gDrag.node; n.fx = (e.clientX - cam.x) / cam.k; n.fy = (e.clientY - cam.y) / cam.k; g.sim.alpha(Math.max(g.sim.alpha(), .22)); g.live = true; camTo = null; }
    else { camTo = null; cam.x += dx; cam.y += dy; gDrag.x = e.clientX; gDrag.y = e.clientY; }
    return kick();
  }
  if (e.pointerType === 'touch') return;
  const n = hitGraph(e.clientX, e.clientY); graph.classList.toggle('point', !!n);
  if (n) { const y = n.v * cam.k + cam.y - n.r * 1.7 - 12; showTip(n.u * cam.k + cam.x, y, n.n, n.t === 'disc' ? `${n.d.s.length} skills · ${num(n.d.total)} materials` : n.t === 'skill' ? `${n.d.n} · ${num(n.s.c)} materials` : n.t === 'note' ? 'Note · ' + plural(n.near.size, 'connection') : [source(n.u).n, n.near.size > 1 && `links ${n.near.size} skills`].filter(Boolean).join(' · ')); } else tip.classList.remove('on');
  if (n !== gHot) { gHot = n; kick(); }
});
const gEnd = e => {
  fingers.delete(e.pointerId); const d = gDrag; gDrag = null; graph.classList.remove('drag'); if (!d) return;
  if (d.moved) { if (d.node) d.node.fx = d.node.fy = null; if (performance.now() - d.t > 80) TR.v = 0; TR.rest = performance.now() + 2500; return kick(); }
  if (e.type === 'pointercancel') return; const n = d.node;
  if (!n) { if (gFocus !== null) focusGraph(null); return; }
  if (n.t === 'mat') window.open(n.u, '_blank', 'noopener'); else if (n.t === 'skill') openPanel({ type: 'skill', id: n.s.id }); else if (n.t === 'note') { editing = false; openPanel({ type: 'note', id: n.id, graph: true }); } else gFocus === n.d.i ? openPanel({ type: 'disc', id: n.d.i }) : focusGraph(n.d.i);
};
graph.addEventListener('pointerup', gEnd); graph.addEventListener('pointercancel', gEnd); graph.addEventListener('pointerleave', () => { if (!gDrag) { hideTip(); kick(); } });
graph.addEventListener('contextmenu', e => e.preventDefault()); // the right button moves the tree
$('#gIn').onclick = () => zoomBy(1.5); $('#gOut').onclick = () => zoomBy(1 / 1.5); $('#gFit').onclick = () => { if (gFocus !== null) focusGraph(null); else { g.touched = false; if (!brain) TR.to = { yaw: T3.eye.yaw, pitch: .1 }; fit(); } };
$('#gBrain').onclick = () => setBrain(!brain);
$('#gMat').onclick = e => { showMat = !showMat; e.currentTarget.setAttribute('aria-pressed', showMat); gHot = null; kick(); };

/* ---------- find ---------- */
const q = $('#q'); let hits = [], sel = 0, opener = null, findT;
q.placeholder = `Search ${num(C.total)} materials, skills, disciplines, tools, or notes...`;
$('#chips').innerHTML = ['vibecoding', 'comfyui', 'filmmaking', 'ollama', 'mcp'].map(c => `<button>${c}</button>`).join('');
$('#chips').onclick = e => { if (e.target.tagName === 'BUTTON') { q.value = e.target.textContent; q.focus(); search(); } };
function openModal(id) { opener = document.activeElement; hideTip(); $(id).classList.add('on'); if (id === '#findModal') { q.select(); q.focus(); search(); } else $(id).querySelector('a')?.focus(); }
function closeModals() { let any = false; document.querySelectorAll('.backdrop.on').forEach(m => { m.classList.remove('on'); any = true; }); if (any) opener?.focus?.(); return any; }
document.querySelectorAll('.backdrop').forEach(b => b.addEventListener('click', e => { if (e.target === b || e.target.closest('[data-close]')) closeModals(); }));
let allData = null;
function loadAll() { return allData ||= Promise.allSettled(Object.keys(skillMap).map(loadSkill)).then(() => { $('#findNote').textContent = 'Jump directly to any discipline, skill, tool, or note'; }); }
function search() {
  const s = q.value.trim().toLowerCase(), words = s.split(/\s+/).filter(Boolean), m = t => { t = t.toLowerCase(); return words.every(w => t.includes(w)); };
  hits = []; const noteHit = n => hits.push({ n: n.title, sub: 'Note', go: () => { editing = false; openPanel({ type: 'note', id: n.id }); } });
  if (s) notes.forEach(n => { if (m(n.title)) noteHit(n); });
  discs.forEach(d => { if (!s || m(d.n + ' ' + d.id)) hits.push({ n: d.n, sub: `Discipline · ${d.s.length} skills`, go: () => openPanel({ type: 'disc', id: d.i }) }); });
  if (s) {
    discs.forEach(d => d.s.forEach(k => { if (m(k.n + ' ' + d.n + ' ' + k.d)) hits.push({ n: k.n, sub: `${d.n} · ${num(k.c)} materials`, go: () => openPanel({ type: 'skill', id: k.id }) }); }));
    notes.forEach(n => { if (!m(n.title) && m(n.title + ' ' + n.body)) noteHit(n); });
    C.tools.forEach(t => { if (m(t.n + ' ' + t.k + ' ' + t.d)) hits.push({ n: t.n, sub: `Tool · ${t.p}`, url: t.u }); });
    if (!names().has(NT.key(s)) && NT.key(s)) { const t = NT.cleanTitle(q.value); hits.push({ n: `Create note “${t}”`, sub: 'New note', go: () => addNote(t) }); }
    if (s.length > 1) {
      let n = 0; const seen = new Set();
      outer: for (const id in skillMap) for (const r of rows[id] || []) if (!seen.has(r[2]) && m(r[0] + ' ' + r[4])) { seen.add(r[2]); hits.push({ n: r[0], sub: `${r[1]} · ${skillMap[id].disc.n}`, url: r[2] }); if (++n >= 60) break outer; }
      if (Object.keys(rows).length < Object.keys(skillMap).length) { $('#findNote').textContent = 'Loading all materials…'; loadAll().then(() => { if (q.value.trim().toLowerCase() === s) search(); }); }
    }
  }
  sel = 0; $('#results').innerHTML = hits.map((x, i) => x.url ? `<a class="hit" data-i="${i}" href="${h(x.url)}" target="_blank" rel="noopener"><span>${h(x.n)}</span><span>${h(x.sub)}</span></a>` : `<button class="hit" data-i="${i}"><span>${h(x.n)}</span><span>${h(x.sub)}</span></button>`).join('') || '<div class="empty">No matches. Try a shorter word.</div>'; mark();
}
const mark = () => document.querySelectorAll('.hit').forEach((e, i) => { e.classList.toggle('sel', i === sel); if (i === sel && sel) e.scrollIntoView({ block: 'nearest' }); });
q.oninput = () => { clearTimeout(findT); findT = setTimeout(search, 90); };
q.onkeydown = e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, Math.min(hits.length - 1, sel + (e.key === 'ArrowDown' ? 1 : -1))); mark(); } else if (e.key === 'Enter') { clearTimeout(findT); if (!hits.length) return; document.querySelectorAll('.hit')[sel]?.click(); } };
$('#results').onclick = e => { const b = e.target.closest('.hit'); const x = b && hits[b.dataset.i]; if (x?.go) { opener = null; closeModals(); x.go(); } };

/* ---------- chrome ---------- */
document.title = S.title;
$('#contribText').textContent = `All ${num(C.total)} links are maintained openly on GitHub. Read the short guide or open an issue to suggest a link or report a broken URL.`;
$('#repoLink').href = S.repo; $('#guideLink').href = S.contributing;
$('#cats').innerHTML = `<button data-cat="">All ${C.tools.length}</button>` + CATS.map(([s, c]) => `<button data-cat="${h(c)}">${s}</button>`).join('') + '<i></i><button class="feat" data-feat>Feature a tool</button>';
$('#cats').onclick = e => { const b = e.target.closest('button'); if (!b) return; if ('feat' in b.dataset) openModal('#planModal'); else b.dataset.cat ? openPanel({ type: 'cat', id: b.dataset.cat }) : allTools(); };
$('#strip').innerHTML = `<div><p>Every AI skill for 2027,<br>mapped to free resources.</p>${S.social.length ? `<div class="social">My social: ${S.social.map(x => `<a href="${h(x.url)}" target="_blank" rel="noopener">${source(x.url).html}${h(x.name)}</a>`).join('')}</div>` : ''}</div><dl>${[['disciplines', N], ['skills', Object.keys(skillMap).length], ['resources', C.total], ...(S.tuitionSaved ? [['tuition saved', S.tuitionSaved, '$']] : [])].map(([t, n, sign]) => `<div><dt>${t}</dt><dd>${dotnum(n, sign)}</dd></div>`).join('')}</dl>`;
$('#plans').innerHTML = S.plans.map(p => `<div class="plan glow" style="--c:${h(p.color)};--c2:${shift(p.color)}"><h3>${h(p.name)}</h3><p>${h(p.sub)}</p><strong>${h(p.price)}<small>per month</small></strong><a class="cta" href="mailto:${h(S.contactEmail)}?subject=${encodeURIComponent(p.name)}">Email to book</a><ul>${p.points.map(x => `<li>${ico('check')}${h(x)}</li>`).join('')}</ul></div>`).join('');
document.querySelectorAll('[data-nav]').forEach(b => b.onclick = () => { const n = b.dataset.nav; if (n === 'graph' || n === 'wheel') { setView('skills'); if (mode !== n) setMode(n); else if (n === 'graph' && gFocus !== null) focusGraph(null); } else setView(n); });
$('#brand').innerHTML = `<img src="assets/favicon.svg" alt="">${h(S.title)}`; $('#brand').onclick = () => { setView('skills'); setMode('graph'); };
$('#back').onclick = back; $('#find').onclick = () => openModal('#findModal');
addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (!closeModals()) panel ? back() : view === 'skills' && mode === 'graph' && brain ? setBrain(false) : view === 'skills' && mode === 'graph' && gFocus !== null ? focusGraph(null) : view === 'contribute' && setView(body.dataset.last || 'skills'); return; }
  if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName) || document.querySelector('.backdrop.on')) return;
  if (e.key.toLowerCase() === 'f') { e.preventDefault(); openModal('#findModal'); }
  else if (e.key.toLowerCase() === 'n') { e.preventDefault(); noteAction.add(); }
  else if (view === 'skills' && mode === 'graph' && !panel) {
    if (/^Arrow/.test(e.key)) focusGraph(mod((gFocus ?? -1) + (/Right|Down/.test(e.key) ? 1 : -1)));
    else if (e.key === 'Enter' && e.target === body && gFocus !== null) openPanel({ type: 'disc', id: gFocus });
    else if (e.key === '+' || e.key === '=') zoomBy(1.35); else if (e.key === '-') zoomBy(1 / 1.35);
  }
  else if (view === 'skills' && !panel && /^Arrow/.test(e.key)) { target = Math.round(target) + (/Right|Down/.test(e.key) ? 1 : -1); kick(); }
  else if (view === 'skills' && !panel && e.key === 'Enter' && e.target === body) openPanel({ type: 'disc', id: mod(pos) });
});
addEventListener('resize', resize); Promise.allSettled([300, 500, 600].map(w => document.fonts.load(`${w} 12px "Host Grotesk"`))).then(() => document.fonts.ready).then(() => { widths = {}; measure(); kick(); });
// lay out the graph in short slices, so the loader keeps moving and the page never freezes
async function boot() {
  paintTabs(); buildGraph(); const ticks = calm.matches ? 300 : 110, box = $('#loadNum');
  const t0 = performance.now(); let i = 0, seen = 0;
  while (seen < 1) {
    const end = performance.now() + (calm.matches ? 60 : 12); while (i < ticks && performance.now() < end) { g.sim.tick(); i++; }
    seen = calm.matches || document.hidden ? i / ticks : Math.min(i / ticks, (performance.now() - t0) / 2600); // long enough to see the tree grow
    window.SPROUT(seen, performance.now()); box.innerHTML = dotnum(Math.round(C.total * seen)); if (!document.hidden) await new Promise(r => { requestAnimationFrame(r); setTimeout(r, 100); }); // the timer covers a tab hidden mid-way
  }
  g.live = !calm.matches; booted = true; T3.start($('#tree'), kick); setFocus(0); resize(); setMode((() => { try { return localStorage.getItem('ast-mode'); } catch {} })() === 'wheel' ? 'wheel' : 'graph');
  body.classList.add('ready');
}
boot();
})();
