// Run: node --test tests/
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const IDTA = require('../src/idta-core.js');

const tpl = fs.readFileSync(path.join(__dirname, '..', 'templates', 'ico', 'idta.docx'));
const sample = JSON.parse(fs.readFileSync(path.join(__dirname, 'sample-answers.json'), 'utf8')).answers;

async function docXml(bytes) {
  // minimal reader: reuse fillDocx's zip by filling with no answers is not enough, so parse here
  const u8 = new Uint8Array(bytes);
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let e = u8.length - 22; while (dv.getUint32(e, true) !== 0x06054b50) e--;
  let p = dv.getUint32(e + 16, true); const n = dv.getUint16(e + 10, true);
  for (let i = 0; i < n; i++) {
    const nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true);
    const name = Buffer.from(u8.slice(p + 46, p + 46 + nl)).toString();
    if (name === 'word/document.xml') {
      const off = dv.getUint32(p + 42, true), cs = dv.getUint32(p + 20, true), m = dv.getUint16(p + 10, true);
      const s = off + 30 + dv.getUint16(off + 26, true) + dv.getUint16(off + 28, true);
      const raw = u8.slice(s, s + cs);
      return m === 0 ? Buffer.from(raw).toString() : require('zlib').inflateRawSync(raw).toString();
    }
    p += 46 + nl + xl + cl;
  }
}

test('every schema item maps to a real place in the template', async () => {
  const all = {};
  for (const it of IDTA.ITEMS) {
    if (it.t === 'radio') all[it.id] = it.options[0].v;
    else if (it.t === 'checks') all[it.id] = it.options.map(o => o.v);
    else all[it.id] = it.t === 'date' ? '2027-01-01' : 'X-' + it.id;
  }
  // make every conditional item visible
  all.imp_status = 'processor'; all.exp_status = 'processor'; all.term = 'period'; all.ending = 'notice';
  const out = await IDTA.fillDocx(tpl, all);
  const xml = await docXml(out);
  for (const it of IDTA.ITEMS) if (it.t === 'text' || it.t === 'area') assert.ok(xml.includes('X-' + it.id), it.id + ' not written');
});

test('ffs used are unique and cover all 98 fields except the two signature boxes', () => {
  const used = [];
  for (const it of IDTA.ITEMS) { if (it.ff) used.push(it.ff); for (const o of it.options || []) used.push(o.ff); }
  assert.strictEqual(new Set(used).size, used.length);
  const missing = []; for (let i = 1; i <= 98; i++) if (!used.includes(i)) missing.push(i);
  assert.deepStrictEqual(missing, [17, 21]); // "Signed:" is left for signatures
});

test('sample answers tick exactly the chosen boxes and escape text', async () => {
  const xml = await docXml(await IDTA.fillDocx(tpl, sample));
  let expected = 0;
  for (const it of IDTA.ITEMS) {
    if (!IDTA.visible(it, sample)) continue;
    if (it.t === 'radio') expected += sample[it.id] ? 1 : 0;
    if (it.t === 'checks') expected += (sample[it.id] || []).length;
  }
  assert.strictEqual((xml.match(/<w:checked\/>/g) || []).length, expected);
  assert.ok(xml.includes('Exporter &amp; Co &lt;test&gt;'));
  assert.ok(xml.includes('4 January 2027'));
  assert.ok(!/[—]/.test(JSON.stringify(IDTA.SCHEMA)));
});

test('Part 4 is unchanged', async () => {
  const before = await docXml(tpl); const after = await docXml(await IDTA.fillDocx(tpl, sample));
  const i = before.indexOf('Information that helps you to understand this IDTA');
  const tailB = before.slice(before.indexOf('</w:p>', i)); const j = after.indexOf('Information that helps you to understand this IDTA');
  assert.strictEqual(after.slice(after.indexOf('</w:p>', j)), tailB);
});

test('empty answers give back an unchanged document body', async () => {
  assert.strictEqual(await docXml(await IDTA.fillDocx(tpl, {})), await docXml(tpl));
});
