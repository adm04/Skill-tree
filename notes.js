// Personal notes: storage, [[links]], Markdown and zip. No DOM here; app.js draws the pages.
window.NOTES = (() => {
'use strict';
const KEY = 'ast-notes';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cleanTitle = s => String(s).normalize('NFC').replace(/[\[\]|\x00-\x1f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120).trim();
const key = s => cleanTitle(s).toLowerCase();
const make = (title, body = '', at = new Date().toISOString()) => ({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8), title, body, created: at, updated: at });

/* ---------- storage ---------- */
function load() {
  let raw = null;
  try {
    raw = localStorage.getItem(KEY);
    return JSON.parse(raw || '[]').filter(n => n && typeof n.id === 'string' && typeof n.title === 'string' && typeof n.body === 'string');
  } catch {
    try { if (raw) localStorage.setItem(KEY + '-unreadable', raw); } catch {} // never overwrite notes we could not read
    return [];
  }
}
const save = list => { try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch { return false; } };

/* ---------- links ---------- */
const LINK = /\[\[([^\[\]|\n]+)(?:\|([^\[\]\n]+))?\]\]/g;
const noCode = s => s.replace(/^```[\s\S]*?(?:^```|$(?![\s\S]))/gm, '').replace(/`[^`\n]+`/g, '');
const targets = body => [...new Set([...noCode(body).matchAll(LINK)].map(m => key(m[1])).filter(Boolean))];
const relink = (body, from, to) => body.replace(LINK, (m, t, as) => key(t) === key(from) ? `[[${to}${as ? '|' + as : ''}]]` : m);
function freeTitle(title, taken) { let t = title, i = 2; while (taken.has(key(t))) t = `${title.slice(0, 110)} ${i++}`; return t; }

/* ---------- Markdown to safe HTML: everything is escaped, only these tags come out ---------- */
const TOKEN = /`([^`\n]+)`|\[\[([^\[\]|\n]+)(?:\|([^\[\]\n]+))?\]\]|\[([^\[\]\n]+)\]\(((?:https?:\/\/|mailto:)[^\s)]+)\)|(https?:\/\/[^\s<>)]*[^\s<>).,;:!?])/g;
function inline(s, exists) {
  const out = [], put = x => `\0${out.push(x) - 1}\0`, a = (u, t) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`;
  s = s.replace(TOKEN, (m, code, to, as, text, url, bare) => put(code ? `<code>${esc(code)}</code>`
    : to ? `<a href="#" data-go="${esc(to)}"${exists(to) ? '' : ' class="gone" title="Create this note"'}>${esc((as || to).trim())}</a>`
    : text ? a(url, text) : a(bare, bare)));
  return esc(s).replace(/\*\*(\S(?:.*?\S)?)\*\*/g, '<strong>$1</strong>').replace(/\*(\S(?:.*?\S)?)\*/g, '<em>$1</em>').replace(/\0(\d+)\0/g, (m, i) => out[i]);
}
function render(src, exists) {
  let html = '', para = [], open = '', code = null;
  const flush = () => { if (para.length) html += `<p>${para.join('<br>')}</p>`; para = []; }, block = t => { flush(); if (open !== t) { if (open) html += `</${open}>`; if (t) html += `<${t}>`; open = t; } };
  for (const line of src.replace(/\0/g, '').split('\n')) {
    let m;
    if (code) { if (/^```/.test(line)) { html += `<pre>${esc(code.join('\n'))}</pre>`; code = null; } else code.push(line); }
    else if (/^```/.test(line)) { block(''); code = []; }
    else if ((m = /^(#{1,6})\s+(.+)/.exec(line))) { block(''); const n = Math.min(6, m[1].length + 2); html += `<h${n}>${inline(m[2], exists)}</h${n}>`; }
    else if (/^(-{3,}|\*{3,})\s*$/.test(line)) { block(''); html += '<hr>'; }
    else if ((m = /^\s*(?:([-*+])|\d+[.)])\s+(.+)/.exec(line))) { block(m[1] ? 'ul' : 'ol'); html += `<li>${inline(m[2], exists)}</li>`; }
    else if ((m = /^>\s?(.*)/.exec(line))) { block('blockquote'); html += inline(m[1], exists) + '<br>'; }
    else if (!line.trim()) block('');
    else { if (open) block(''); para.push(inline(line, exists)); }
  }
  if (code) html += `<pre>${esc(code.join('\n'))}</pre>`;
  block(''); return html;
}

/* ---------- Markdown files ---------- */
const toFile = n => `---\ntitle: ${JSON.stringify(n.title)}\ncreated: ${n.created}\nupdated: ${n.updated}\n---\n\n${n.body}`;
const fileName = t => (t.replace(/[\\/:*?"<>|#^\x00-\x1f]/g, '-').replace(/^[.\s]+|[.\s]+$/g, '') || 'note') + '.md';
function fromFile(name, text) {
  let body = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'), title = '', at = {};
  const m = /^---\n([\s\S]*?)\n---(?:\n\n?|$)/.exec(body);
  if (m) {
    const rest = m[1].split('\n').filter(l => {
      const f = /^(title|created|updated):\s*(.+)$/.exec(l); if (!f) return true;
      if (f[1] === 'title') { try { title = String(JSON.parse(f[2])); } catch { title = f[2].replace(/^'(.*)'$/, '$1'); } return false; }
      if (isNaN(Date.parse(f[2]))) return true; at[f[1]] = new Date(f[2]).toISOString(); return false;
    });
    body = body.slice(m[0].length); if (rest.some(l => l.trim())) body = `---\n${rest.join('\n')}\n---\n\n${body}`; // keep properties from other apps
  }
  const n = make(cleanTitle(title) || cleanTitle(name.split('/').pop().replace(/\.(md|markdown|txt)$/i, '')) || 'Untitled note', body);
  n.updated = at.updated || at.created || n.updated; n.created = at.created || n.updated; return n;
}
const same = (a, b) => a.title === b.title && a.body === b.body;
const clashes = (list, incoming) => { const by = new Map(list.map(n => [key(n.title), n])); return incoming.filter(n => by.has(key(n.title)) && !same(by.get(key(n.title)), n)); };
// how: 'replace' | 'both' | 'skip'. reserved: topic and skill names, which no note may take.
function merge(list, incoming, how, reserved) {
  const out = list.map(n => ({ ...n })), old = new Map(out.map(n => [key(n.title), n])), taken = new Set([...reserved, ...old.keys()]), seen = new Set(), fresh = [], renamed = [];
  let replaced = 0, skipped = 0;
  for (const n of incoming) {
    const k = key(n.title), was = old.get(k), first = !seen.has(k); seen.add(k);
    if (was && first && (same(was, n) || how === 'skip')) { skipped++; continue; }
    if (was && first && how === 'replace') { Object.assign(was, { title: n.title, body: n.body, updated: n.updated }); fresh.push(was); replaced++; continue; }
    const title = freeTitle(n.title, taken), add = { ...n, title }; taken.add(key(title));
    if (title !== n.title && first) renamed.push([n.title, title]);
    out.push(add); fresh.push(add);
  }
  for (const n of fresh) for (const [a, b] of renamed) n.body = relink(n.body, a, b);
  return { list: out, added: fresh.length - replaced, replaced, skipped };
}

/* ---------- zip: written uncompressed, read stored or deflated ---------- */
const CRC = Array.from({ length: 256 }, (_, c) => { for (let i = 0; i < 8; i++) c = c & 1 ? c >>> 1 ^ 0xEDB88320 : c >>> 1; return c >>> 0; });
const crc = b => { let c = ~0; for (const x of b) c = c >>> 8 ^ CRC[(c ^ x) & 255]; return ~c >>> 0; };
// shortcut: classic zip format, up to 65,535 files and 4 GB; browser storage is full long before that
function zip(files) {
  const parts = [], dir = []; let at = 0, size = 0; const enc = new TextEncoder();
  const rec = (n, f) => { const b = new Uint8Array(n), v = new DataView(b.buffer); for (const [o, s, x] of f) s === 2 ? v.setUint16(o, x, true) : v.setUint32(o, x, true); return b; };
  for (const [name, text] of files) {
    const nm = enc.encode(name), data = enc.encode(text), sum = crc(data);
    const meta = o => [[o, 2, 20], [o + 2, 2, 0x800], [o + 8, 2, 0x21], [o + 10, 4, sum], [o + 14, 4, data.length], [o + 18, 4, data.length], [o + 22, 2, nm.length]];
    parts.push(rec(30, [[0, 4, 0x04034b50], ...meta(4)]), nm, data);
    dir.push(rec(46, [[0, 4, 0x02014b50], [4, 2, 20], ...meta(6), [42, 4, at]]), nm);
    at += 30 + nm.length + data.length; size += 46 + nm.length;
  }
  return new Blob([...parts, ...dir, rec(22, [[0, 4, 0x06054b50], [8, 2, files.length], [10, 2, files.length], [12, 4, size], [16, 4, at]])], { type: 'application/zip' });
}
async function unzip(buf) {
  const v = new DataView(buf), b = new Uint8Array(buf), out = []; let e = b.length - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('Not a zip file');
  for (let i = 0, p = v.getUint32(e + 16, true), n = v.getUint16(e + 10, true); i < n; i++) {
    const how = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), at = v.getUint32(p + 42, true), name = new TextDecoder().decode(b.subarray(p + 46, p + 46 + nl));
    p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    if (!/\.(md|markdown|txt)$/i.test(name) || /(^|\/)(__MACOSX\/|\._)/.test(name)) continue;
    const from = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), raw = b.slice(from, from + size);
    if (how !== 0 && how !== 8) throw new Error('Unsupported zip');
    out.push([name, how ? await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : new TextDecoder().decode(raw)]);
  }
  return out;
}
function exportAll(list) {
  const used = new Set();
  return zip(list.map(n => { const f = fileName(n.title); let name = f, i = 2; while (used.has(name.toLowerCase())) name = f.replace(/\.md$/, ` ${i++}.md`); used.add(name.toLowerCase()); return [name, toFile(n)]; }));
}
return { KEY, load, save, make, key, cleanTitle, targets, relink, freeTitle, render, toFile, fileName, fromFile, clashes, merge, unzip, exportAll };
})();
