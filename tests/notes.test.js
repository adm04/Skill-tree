// Run: node tests/notes.test.js
globalThis.window = globalThis;
require('../notes.js');
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process'), N = window.NOTES;
const at = '2026-01-02T03:04:05.000Z', note = (t, b) => N.make(t, b, at), bare = n => [n.title, n.body, n.created, n.updated];

(async () => {
  // links
  assert.deepEqual(N.targets('[[A]] [[ a |x]] `[[no]]`\n```\n[[no]]\n```\n[[B  c]]'), ['a', 'b c']);
  assert.equal(N.relink('[[Old]] [[old|$& it]] [[Older]]', 'Old', 'New'), '[[New]] [[New|$& it]] [[Older]]');
  assert.equal(N.freeTitle('A', new Set(['a', 'a 2'])), 'A 3');

  // rendering never lets markup through
  const evil = N.render('<img src=x onerror=alert(1)> [x](javascript:alert(1)) [[a" onclick="x]] https://e.com/"onmouseover="x **b** 2 * 3 * 4', () => false);
  assert(!/<img|href="javascript|" onclick="|"onmouseover="/.test(evil), evil);
  assert(evil.includes('<strong>b</strong> 2 * 3 * 4'));
  assert.equal(N.render('- a\n- **[[B]]**\n\ntext', () => true), '<ul><li>a</li><li><strong><a href="#" data-go="B">B</a></strong></li></ul><p>text</p>');

  // files survive a round trip, including awkward titles, bodies and other apps' front matter
  const list = [note('Plain', 'hi'), note('a/b: "c"', '\n\nleading\n---\n'), note('a-b- -c-', ''), note('日本 é', '---\ntags: [x]\n---\n\nbody')];
  const blob = N.exportAll(list), buf = await blob.arrayBuffer(), files = await N.unzip(buf);
  assert.equal(new Set(files.map(f => f[0])).size, 4);
  assert.deepEqual(files.map(f => bare(N.fromFile(...f))), list.map(bare));
  assert.equal(N.fromFile('dir/My Note.md', '\uFEFF---\r\ntags: x\r\n---\r\nhey').body, '---\ntags: x\n---\n\nhey');
  assert.equal(N.fromFile('dir/My Note.md', 'hey').title, 'My Note');

  // real zip tools can read ours, and we can read theirs (compressed)
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'notes-')), z = path.join(dir, 'a.zip'); fs.writeFileSync(z, Buffer.from(buf));
  try {
    execFileSync('unzip', ['-tq', z]);
    fs.writeFileSync(path.join(dir, 'big.md'), 'word '.repeat(5000)); execFileSync('zip', ['-qj', path.join(dir, 'b.zip'), path.join(dir, 'big.md')]);
    const b = fs.readFileSync(path.join(dir, 'b.zip')), r = await N.unzip(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
    assert.equal(r[0][1], 'word '.repeat(5000));
  } catch (e) { if (e.code !== 'ENOENT') throw e; console.log('zip/unzip not installed, skipped'); }
  fs.rmSync(dir, { recursive: true });

  // import
  const have = [note('A', 'old')], inc = [note('A', 'new'), note('B', '[[A]] [[Topic]]'), note('Topic', 'x')], go = how => N.merge(have, inc, how, ['topic']);
  assert.equal(N.clashes(have, inc).length, 1); assert.equal(N.clashes(have, [note('A', 'old')]).length, 0);
  assert.deepEqual(go('replace').list.map(n => [n.title, n.body]), [['A', 'new'], ['B', '[[A]] [[Topic 2]]'], ['Topic 2', 'x']]);
  assert.deepEqual(go('both').list.map(n => [n.title, n.body]), [['A', 'old'], ['A 2', 'new'], ['B', '[[A 2]] [[Topic 2]]'], ['Topic 2', 'x']]);
  assert.equal(go('skip').list[0].body, 'old'); assert.equal(go('replace').list[0].id, have[0].id); assert.equal(have[0].body, 'old');

  // unreadable storage is kept aside
  const mem = { 'ast-notes': '{oops' }; Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } } });
  assert.deepEqual(N.load(), []); assert.equal(mem['ast-notes-unreadable'], '{oops');
  console.log('ok');
})().catch(e => { console.error(e); process.exit(1); });
