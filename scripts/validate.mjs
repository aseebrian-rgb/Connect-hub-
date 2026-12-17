import fs from 'node:fs';
import path from 'node:path';

const fail = message => { console.error('FAIL:', message); process.exitCode = 1; };
const html = fs.readFileSync('index.html', 'utf8');
const backend = fs.readFileSync('appwrite-backend.js', 'utf8');
if (!fs.existsSync('scripts/test-ai-function.mjs')) fail('ConnectHub AI endpoint unit tests are missing.');
if (!/node --test scripts\/test-ai-function\.mjs/.test(fs.readFileSync('package.json', 'utf8'))) fail('The standard test command must execute ConnectHub AI endpoint unit tests.');
const createMethod = backend.slice(backend.indexOf('async create('), backend.indexOf('async listFeature('));
if (!/async create\(tableName, rowData\)\s*\{\s*\/\/ Never attempt a cloud write from a guest session[\s\S]*?const user = await account\.get\(\)/.test(createMethod)) fail('Every cloud row write must require a signed-in Appwrite account.');
if (!backend.includes('Lecture_id:') || !backend.includes('Lecturer_id:') || !backend.includes('meetingLink:')) {
  fail('Appwrite lecture writes must use the existing case-sensitive Lectures table columns.');
}
if (!backend.includes('delete input.course;') || !backend.includes('course_id: rowData.course_id || rowData.courseId || rowData.course,')) {
  fail('Lecture course values must map to course_id without sending the unsupported course alias.');
}
if (!/supportTickets:\s*null/.test(backend)) fail('Support Tickets must remain unconfigured until its table exists.');
if (/afterSubmit\([\"']supportForm[\"']/.test(html)) fail('Device-only support requests must not be sent to the unconfigured cloud Support Tickets table.');
if (!/const sync = async \(\) => \{\s*notify\(["']Saved on this device\. Cloud backup is disabled\.["']\);\s*\};/.test(html) || /ConnectHubBackend\.saveFeature\(/.test(html)) fail('Device-only academic data must never be sent to Appwrite cloud storage.');
const photoUpload = backend.slice(backend.indexOf('async uploadProfilePhoto('), backend.indexOf('async getProfilePhoto('));
if (!photoUpload.includes('storage.getFile(') || !photoUpload.includes('Remove the current picture first')) fail('Profile photo replacement must preserve an existing file until the user explicitly removes it.');
const photoCreateIndex = photoUpload.indexOf('uploaded = await storage.createFile(');
const photoCleanupIndex = photoUpload.indexOf('await storage.deleteFile(');
if (photoCleanupIndex !== -1 && (photoCreateIndex === -1 || photoCleanupIndex < photoCreateIndex)) fail('Profile photo upload must not delete the existing image before a replacement is safely available.');
if (!backend.includes('user.prefs?.profilePhotoFileId') || !backend.includes('legacyFileId')) fail('Legacy profile photos must remain readable and removable after the stable-ID migration.');
if (!/roleControl\.disabled\s*=\s*true/.test(html)) fail('Unverified accounts must not be able to switch to privileged workspaces.');
if (!/function setRole\(role\)\s*\{\s*role\s*=\s*['"]Student['"]/.test(html)) fail('The primary workspace selector must default to the least-privileged Student view.');
if (!/function applyRole\(r\)\s*\{\s*r\s*=\s*['"]Student['"]/.test(html)) fail('The secondary workspace selector must not expose unverified staff/admin controls.');
if (/option[^>]+value=['"]Administrator['"]/.test(html)) fail('Self-registration must not offer an Administrator account type.');
const registrationHandler = html.slice(html.indexOf('registerForm.addEventListener("submit",async e=>'), html.indexOf('window.addEventListener("connecthub-backend-ready"'));
if (!registrationHandler.includes('await backend.register({name,email,password})') || !registrationHandler.includes('localStorage.setItem("ch_verification_requests"')) fail('Verification preview must be recorded only after successful Appwrite account creation.');
if (/registerForm\.addEventListener\(['"]submit['"],e=>\{[\s\S]{0,900}write\(['"]verification_requests['"]/.test(html)) fail('Failed registration attempts must not create local verification requests.');
if (/Switch between student, lecturer and administrator preview/.test(html)) fail('Settings must not promise role switching while verification is unavailable.');
if (!/Workspace access/.test(html) || !/Lecturer tools require institutional verification/.test(html)) fail('Settings must explain the current verified workspace restriction.');
if (!/previousOwner\s*!==\s*user\.\$id/.test(html) || !/localStorage\.removeItem\(key\)/.test(html)) fail('Cloud academic caches must be cleared when a different account signs in.');
if (!/const features = \[\];/.test(html) || !/Do not bulk-list academic tables from a generic browser session/.test(html)) fail('Unscoped academic cloud hydration must remain disabled until row-level access is verified.');
if (!/sessionStorage\.removeItem\(['"]ch_cloud_hydrated['"]\)/.test(html)) fail('Sign-out must allow the next account session to refresh cloud data.');
if (!/privateLocalKey\s*=\s*k\s*=>\s*k\s*===\s*["']ch_profile["']/.test(html)) fail('Private profile details must be stored in an account-specific device-only key.');
if (!/ch_device_profile_["']\s*\+\s*previousOwner/.test(html)) fail('Account switching must preserve the previous account profile under its own device-only key.');
if (!/ch_device_profile_["']\s*\+\s*user\.\$id/.test(html)) fail('Account switching must restore only the signed-in user device-only profile.');
if (!/["']discussions["']/.test(html) || !/["']ch_support["']/.test(html) || !/["']ch_preview_name["']/.test(html)) fail('Local discussion and support previews must be included in account-switch cache cleanup.');
if (!/["']questions["']\s*,\s*["']exam_attempts["']\s*,\s*["']verification_requests["']/.test(html)) fail('Question, exam-attempt and verification preview caches must be cleared on account changes.');
if (!/ch_account_switch_pending/.test(html) || !/location\.reload\(\);\s*return;/.test(html)) fail('An account switch must reload while the authentication gate is still visible.');
if (!/authGate["']\)\?\.classList\.remove\(["']hidden["']\)/.test(html)) fail('The old workspace must be covered immediately when an account changes in another tab.');
if (!/previousOwner!==user\.\$id/.test(html) || !/localStorage\.removeItem\("ch_"\+feature\)/.test(html)) fail('Account-owned academic caches must be cleared before the workspace is revealed.');
if (!/refresh\(\);\s*renderDiscussions\(\);\s*renderNotifications\(\);\s*localStorage\.setItem\("ch_account_role","Student"\);\s*gate\.classList\.add\("hidden"\)/.test(html)) fail('The workspace must rerender account-owned content before it is revealed.');
if (!/gate\.classList\.add\("hidden"\);\s*window\.dispatchEvent\(new CustomEvent\("connecthub-authenticated"\)\)/.test(html)) fail('The authentication gate must remain visible until account-local data has been switched.');
if (!/ch_device_profile_\+"\+user\.\$id/.test(html) && !/ch_device_profile_"\+user\.\$id/.test(html)) fail('The signed-in account must restore only its own device-only profile.');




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
try { new Function(sw); } catch (error) { fail('Service worker has a syntax error: ' + error.message); }
if (!/url\.origin\s*!==\s*self\.location\.origin/.test(sw)) fail('Service worker must bypass cross-origin API requests.');
if (!/if\(request\.mode===['"]navigate['"]\)/.test(sw)) fail('Offline HTML fallback must be limited to navigation requests.');
if (/catch\(\(\)=>caches\.match\(['"]\.\/'/.test(sw)) fail('Service worker must not return the app shell as an API response.');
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
if (process.exitCode) process.exit(1);
console.log('ConnectHub frontend checks passed: unique static IDs, navigation targets, JavaScript syntax, PWA assets and offline precache.');
