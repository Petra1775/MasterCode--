import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const classNames = new Set();
const add = value => String(value || '').split(/\s+/).filter(name => /^[A-Za-z_][\w-]*$/.test(name) && !name.endsWith('--')).forEach(name => classNames.add(name));
for (const match of html.matchAll(/\bclass\s*=\s*["']([^"']+)["']/g)) add(match[1]);

function filesUnder(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? filesUnder(full) : /\.(?:js|mjs)$/.test(entry.name) ? [full] : [];
  });
}
const sources = [...filesUnder(path.join(root, 'src')), path.join(root, 'index.html')];
for (const file of sources) {
  const source = fs.readFileSync(file, 'utf8');
  for (const match of source.matchAll(/\bclass\s*=\s*[`"']([^`"']+)[`"']/g)) add(match[1]);
  for (const match of source.matchAll(/\bclassName\s*=\s*[`"']([^`"']+)[`"']/g)) add(match[1]);
  for (const match of source.matchAll(/\bclassList\.(?:add|toggle|remove|contains)\(\s*[`"']([^`"']+)[`"']/g)) add(match[1]);
  for (const match of source.matchAll(/\b(?:element|make|createElementWithClass)\(\s*["'][^"']+["']\s*,\s*[`"']([^`"']+)[`"']/g)) add(match[1]);
}

const stylesheetHrefs = [...html.matchAll(/<link\b(?=[^>]*\brel=["']stylesheet["'])[^>]*\bhref=["']([^"']+)/gi)].map(match => match[1]);
const head = html.slice(0, html.toLowerCase().indexOf('</head>'));
const firstScript = html.search(/<script\b/i);
const styleMatches = [...head.matchAll(/<link\b(?=[^>]*\brel=["']stylesheet["'])[^>]*>/gi)];
const lastStyle = styleMatches.length ? styleMatches[styleMatches.length - 1].index : -1;
if (firstScript >= 0 && lastStyle > firstScript) { console.error('A script runs before the linked stylesheets are complete.'); process.exitCode = 1; }
if (stylesheetHrefs.length === 0) { console.error('No linked stylesheets found in index.html.'); process.exitCode = 1; }
const stylesheets = stylesheetHrefs.filter(href => !/^https?:/i.test(href)).map(href => path.resolve(root, decodeURIComponent(href.split('?')[0])));
const rules = new Set();
for (const file of stylesheets) {
  if (!fs.existsSync(file)) { console.error(`Missing linked stylesheet: ${path.relative(root, file)}`); process.exitCode = 1; continue; }
  const css = fs.readFileSync(file, 'utf8');
  for (const match of css.matchAll(/\.([A-Za-z_][\w-]*)/g)) rules.add(match[1]);
}
const missing = [...classNames].filter(name => !rules.has(name)).sort();
if (missing.length) { console.error(`Classes without stylesheet rules (${missing.length}):\n${missing.map(name => `  .${name}`).join('\n')}`); process.exitCode = 1; }
else console.log(`CSS class check passed: ${classNames.size} classes found rules in ${stylesheets.length} local stylesheets.`);

const overlayCss = stylesheets.filter(file => path.relative(root, file).replaceAll('\\', '/').startsWith('src/ui/'));
for (const file of overlayCss) {
  const css = fs.readFileSync(file, 'utf8');
  if (/(?:\d+(?:\.\d+)?|\.)\s*(?:vw|vh|dvh|svh)\b/i.test(css)) {
    console.error(`Viewport units are forbidden in overlay stylesheet: ${path.relative(root, file)}`);
    process.exitCode = 1;
  }
}
if (!process.exitCode) console.log('Overlay unit check passed: no viewport units in linked overlay CSS.');
