import fs from 'node:fs';
import path from 'node:path';

const fail = message => { console.error('FAIL:', message); process.exitCode = 1; };
const html = fs.readFileSync('index.html', 'utf8');
const ids = [...html.matchAll(/\\bid=["']([^"']+)["']/g)].map(match => match[1]);
const duplicateIds = [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
if (duplicateIds.length) fail('Duplicate HTML IDs: ' + duplicateIds.join(', '));

const pageIds = new Set([...html.matchAll(/<section\\b[^>]*class=["'][^"']*\\bpage\\b[^"']*["'][^>]*\\bid=["']([^"']+)["']/g)].map(match => match[1]));
for (const [, target] of html.matchAll(/data-page=["']([^"']+)["']/g)) {
  if (!pageIds.has(target)) fail('Navigation target has no page: ' + target);
}
for (const [, target] of html.matchAll(/data-goto=["']([^"']+)["']/g)) {
  if (!pageIds.has(target)) fail('Quick-link target has no page: ' + target);
}

const scripts = [...html.matchAll(/<script\\b[^>]*>([\\s\\S]*?)<\\/script>/gi)].map(match => match[1]).filter(code => code.trim());
scripts.forEach((code, index) => {
  try { new Function(code); }
  catch (error) { fail('Inline script ' + (index + 1) + ' has a syntax error: ' + error.message); }
});

const manifest = JSON.parse(fs.readFileSync('manifest.json', 'utf8'));
for (const icon of manifest.icons || []) {
  const iconPath = path.resolve('.', icon.src.replace(/^\\.\\//, ''));
  if (!fs.existsSync(iconPath)) fail('PWA icon is missing: ' + icon.src);
}
const sw = fs.readFileSync('sw.js', 'utf8');
const precache = sw.match(/const FILES=\\[([^\\]]*)\\]/);
if (!precache) fail('Service worker precache list was not found.');
else {
  for (const [, asset] of precache[1].matchAll(/['"]([^'"]+)['"]/g)) {
    if (asset === './') continue;
    const assetPath = path.resolve('.', asset.replace(/^\\.\\//, ''));
    if (!fs.existsSync(assetPath)) fail('Precached asset is missing: ' + asset);
  }
}
if (!html.includes('Kiswahili') || !html.includes('Français')) fail('Expected language options are missing.');
if (process.exitCode) process.exit(1);
console.log('ConnectHub frontend checks passed: unique IDs, valid navigation targets, JavaScript syntax, PWA assets and offline precache.');
