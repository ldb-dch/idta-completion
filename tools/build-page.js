#!/usr/bin/env node
// Builds dist/index.html: the questionnaire page with the core engine and the
// official ICO template inlined, so the page works as one self-contained file.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const core = fs.readFileSync(path.join(root, 'src', 'idta-core.js'), 'utf8');
if (/<\/script/i.test(core)) throw new Error('core contains </script');
const tpl = fs.readFileSync(path.join(root, 'templates', 'ico', 'idta.docx')).toString('base64');
let page = fs.readFileSync(path.join(root, 'web', 'page.html'), 'utf8');
page = page.replace('<script>/*CORE*/</script>', () => '<script>\n' + core + '\n</script>');
page = page.replace('"/*TEMPLATE*/"', () => JSON.stringify(tpl));
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist', 'index.html'), page);
console.log('Wrote dist/index.html (' + page.length + ' bytes)');
