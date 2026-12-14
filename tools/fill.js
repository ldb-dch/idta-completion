#!/usr/bin/env node
// Usage: node tools/fill.js answers.json out.docx [template.docx]
// Fills the official ICO IDTA A1.0 template with the answers and prints any warnings.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const IDTA = require('../src/idta-core.js');

async function main() {
  const [answersPath, outPath, tplArg] = process.argv.slice(2);
  if (!answersPath || !outPath) { console.error('Usage: node tools/fill.js answers.json out.docx [template.docx]'); process.exit(2); }
  const tplPath = tplArg || path.join(__dirname, '..', 'templates', 'ico', 'idta.docx');
  const tpl = fs.readFileSync(tplPath);
  const sha = crypto.createHash('sha256').update(tpl).digest('hex');
  if (sha !== IDTA.TEMPLATE.sha256) console.warn('Warning: template SHA-256 differs from the ICO A1.0 file the field map was built on.');
  const raw = JSON.parse(fs.readFileSync(answersPath, 'utf8'));
  const answers = raw.answers || raw;
  const known = new Set(IDTA.ITEMS.map(i => i.id));
  const unknown = Object.keys(answers).filter(k => !known.has(k));
  if (unknown.length) console.warn('Ignored unknown answer keys: ' + unknown.join(', '));
  for (const w of IDTA.check(answers)) console.warn('Check: ' + w);
  const out = await IDTA.fillDocx(tpl, answers);
  fs.writeFileSync(outPath, out);
  console.log('Wrote ' + outPath + ' (' + out.length + ' bytes)');
}
main().catch(e => { console.error(e.message); process.exit(1); });
