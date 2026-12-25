import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const buildId = new Date().toISOString().replace(/[-:TZ.]/g, '').slice(0, 14);
const file = path.join(root, 'index.html');
let html = fs.readFileSync(file, 'utf8');
const stampUrl = value => {
  const clean = value.replace(/([?&])v=[^&#]*/g, '').replace(/[?&]$/, '');
  return `${clean}${clean.includes('?') ? '&' : '?'}v=${buildId}`;
};
html = html.replace(/<link\b[^>]*\brel=["']stylesheet["'][^>]*>/gi, tag => tag.replace(/\bhref=(["'])([^"']+)\1/i, (_all, quote, url) => `href=${quote}${stampUrl(url)}${quote}`));
html = html.replace(/\bsrc=(["'])([^"']+\.(?:js|mjs)(?:\?[^"']*)?)\1/gi, (_all, quote, url) => `src=${quote}${stampUrl(url)}${quote}`);
html = html.replace(/(import\(['"][^'"]+\.m?js)(?:\?v=[^'"]*)?(['"]\))/g, `$1?v=${buildId}$2`);
html = html.replace(/(window\.CODEMASTER_BUILD_ID\s*=\s*)['"][^'"]*['"]/, `$1'${buildId}'`);
fs.writeFileSync(file, html);
console.log(`Stamped CodeMaster++ build ${buildId}`);
