import fs from 'node:fs';
import path from 'node:path';

const fail = message => { console.error('FAIL:', message); process.exitCode = 1; };
const html = fs.readFileSync('index.html', 'utf8');
const backend = fs.readFileSync('appwrite-backend.js', 'utf8');
if (!backend.includes('Lecture_id:') || !backend.includes('Lecturer_id:') || !backend.includes('meetingLink:')) {
  fail('Appwrite lecture writes must use the existing case-sensitive Lectures table columns.');
}
if (!backend.includes('course_id: rowData.course_id || rowData.courseId || rowData.course') || !backend.includes('delete input.course;')) {
  fail('Lecture course values must map to course_id and remove the unsupported course alias before Appwrite writes.');
}
if (!backend.includes('A course/unit ID is required.') || !backend.includes('A valid lecture room URL is required.') || !backend.includes('Lecture room links must use HTTPS.') || !backend.includes('Lecturer_id: user.$id')) {
  fail('Lecture cloud writes must validate required schedule fields, enforce HTTPS rooms and bind the lecturer to the authenticated account.');
}
if (!/supportTickets:\s*null/.test(backend)) fail('Support Tickets must remain unconfigured until its table exists.');
if (/profiles:\s*["']users|verification:\s*["']users/.test(backend)) fail('Profile and verification data must not be stored in the shared Users table.');
if (!backend.includes('Profile and verification cloud storage is disabled until a user-scoped schema and access rules are configured.')) fail('Profile and verification cloud writes must fail closed until user-scoped storage is configured.');
if (!html.includes('roleControl.disabled=true') || !html.includes('enter(user,"Student");') || !html.includes('pending university verification')) {
  fail('Unverified lecturer and administrator accounts must remain student-level until approval is verified server-side.');
}

const markup = html.split(/<script\b/i, 1)[0];
const staticIds = [...markup.matchAll(/\bid=["']([^"']+)["']/g)].map(match => match[1]);
const duplicateIds = [...new Set(staticIds.filter((id, index) => staticIds.indexOf(id) !== index))];
if (duplicateIds.length) fail('Duplicate static HTML IDs: ' + duplicateIds.join(', '));

// Some role-specific screens are created by JavaScript templates at runtime.
const declaredIds = new Set(staticIds);
for (const [, id] of html.matchAll(/addPage\(['"]([^'"]+)['"]/g)) declaredIds.add(id);
for (const [, target] of html.matchAll(/data-page=["']([^"']+)["']/g)) {
  if (!declaredIds.has(target)) fail('Navigation target has no declared page/container ID: ' + target);
}
for (const [, target] of html.matchAll(/data-goto=["']([^"']+)["']/g)) {
  if (!declaredIds.has(target)) fail('Quick-link target has no declared page/container ID: ' + target);
}

const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
  .map(match => ({ attributes: match[1], code: match[2] }))
  .filter(script => script.code.trim());
scripts.forEach((script, index) => {
  try {
    if (/\btype\s*=\s*["']module["']/i.test(script.attributes)) {
      // Parse module scripts inside an async function so top-level await is accepted.
      new Function('return (async function(){\n' + script.code + '\n})');
    } else {
      new Function(script.code);
    }
  } catch (error) {
    fail('Inline script ' + (index + 1) + ' has a syntax error: ' + error.message);
  }
});

const manifest = JSON.parse(fs.readFileSync('manifest.json', 'utf8'));
for (const icon of manifest.icons || []) {
  const iconPath = path.resolve('.', icon.src.replace(/^\.\//, ''));
  if (!fs.existsSync(iconPath)) fail('PWA icon is missing: ' + icon.src);
}
const sw = fs.readFileSync('sw.js', 'utf8');
const precache = sw.match(/const FILES=\[([^\]]*)\]/);
if (!precache) fail('Service worker precache list was not found.');
else {
  for (const [, asset] of precache[1].matchAll(/['"]([^'"]+)['"]/g)) {
    if (asset === './') continue;
    const assetPath = path.resolve('.', asset.replace(/^\.\//, ''));
    if (!fs.existsSync(assetPath)) fail('Precached asset is missing: ' + asset);
  }
}
if (!html.includes('Kiswahili') || !html.includes('Français')) fail('Expected language options are missing.');
if (!html.includes('crypto.randomUUID') || !html.includes('data-copy-room')) fail('Live lectures must generate unique room links and provide a copy-link action.');
if (!html.includes('parsed.protocol!=="https:"')) fail('External lecture links must require HTTPS.');
if (!html.includes('Anyone with its link may be able to join')) fail('Live lecture scheduling must warn users that room links can be shared.');

if (process.exitCode) process.exit(1);
console.log('ConnectHub frontend checks passed: unique static IDs, navigation targets, JavaScript syntax, PWA assets and offline precache.');
