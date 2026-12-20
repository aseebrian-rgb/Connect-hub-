import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const fail = message => { console.error('FAIL:', message); process.exitCode = 1; };
const html = fs.readFileSync('index.html', 'utf8');
const backend = fs.readFileSync('nhost-backend.js', 'utf8');
const aiFunction = fs.readFileSync('functions/connecthub-ai.js', 'utf8');

const tenantMigration = fs.readFileSync('nhost/migrations/default/20261221000000_university_multitenancy/up.sql', 'utf8');
const tenantTables = ['university_memberships','courses','learning_materials','announcements','discussions','discussion_posts','timetable_events'];
for (const table of tenantTables) {
  const tableStart = tenantMigration.indexOf('CREATE TABLE IF NOT EXISTS public.' + table + ' (');
  const tableEnd = tableStart < 0 ? -1 : tenantMigration.indexOf('\n);', tableStart);
  const tableBlock = tableStart < 0 || tableEnd < 0 ? '' : tenantMigration.slice(tableStart, tableEnd);
  if (!tableBlock || !/university_id uuid NOT NULL/.test(tableBlock)) fail('Tenant table must require university_id: ' + table);
}
if (!tenantMigration.includes('FOREIGN KEY (course_id, university_id)') || !tenantMigration.includes('FOREIGN KEY (discussion_id, university_id)')) fail('Cross-university references must be blocked by composite foreign keys.');
if (!tenantMigration.includes('UNIQUE (university_id, user_id)') || !tenantMigration.includes("status IN ('pending','approved','rejected','suspended')")) fail('University memberships must be unique per user and require explicit approval.');
if (!tenantMigration.includes("published boolean NOT NULL DEFAULT false")) fail('Learning materials and announcements must default to unpublished.');
if (!fs.existsSync('nhost/migrations/default/20261221000000_university_multitenancy/down.sql')) fail('The university schema migration must include a rollback script.');

if (!aiFunction.includes('function verifyUser(jwt') || !aiFunction.includes('Authorization: `Bearer ${jwt}`')) fail('ConnectHub AI must verify Nhost bearer tokens server-side.');
if (!aiFunction.includes('authorization') || !aiFunction.includes('NHOST_SUBDOMAIN') || !aiFunction.includes('NHOST_REGION')) fail('ConnectHub AI must require the configured Nhost project and region.');
if (!aiFunction.includes('AUTH_TIMEOUT_MS = 10000') || !aiFunction.includes('OPENAI_TIMEOUT_MS = 30000') || !aiFunction.includes('AbortSignal.timeout(AUTH_TIMEOUT_MS)') || !aiFunction.includes('AbortSignal.timeout(OPENAI_TIMEOUT_MS)')) fail('ConnectHub AI upstream requests must have bounded timeouts.');
if (!aiFunction.includes('Sign in to use the ConnectHub learning assistant.')) fail('Anonymous AI requests must be rejected.');
try { new Function(aiFunction.replace('export async function verifyUser', 'async function verifyUser').replace('export default async', 'return async')); }
catch (error) { fail('ConnectHub AI function has a JavaScript syntax error: ' + error.message); }
if (!backend.includes('createClient') || !backend.includes('signUpEmailPassword') || !backend.includes('signInEmailPassword')) fail('Nhost backend must use the official Nhost SDK for account creation and sign-in.');
if (!backend.includes('NHOST_SUBDOMAIN') || !backend.includes('eu-central-1') || !backend.includes('getUserSession')) fail('Nhost backend must use the configured project, Frankfurt region and persisted sessions.');
if (!backend.includes('nhost.graphql.request') || !backend.includes('ConnectHubBackendHealth')) fail('Nhost backend must verify GraphQL service reachability.');
if (!backend.includes('nhost.functions.post("/connecthub-ai"') || !backend.includes('async askAssistant(')) fail('Authenticated ConnectHub AI function must be callable from the Nhost backend adapter.');
if (!backend.includes('session?.refreshTokenId || session?.refreshToken') || !backend.includes('nhost.auth.signOut({ refreshToken })') || !backend.includes('nhost.clearSession()')) fail('Nhost sign-out must revoke the stored refresh-token ID and clear the local session.');
if (!backend.includes('pendingVerification: true') || !html.includes('if(user.pendingVerification)')) fail('Email-verification sign-ups must not enter the authenticated workspace before a session exists.');
if (!backend.includes('Academic records remain saved on this device only.')) fail('Nhost status must preserve device-only academic data storage.');


if (html.includes('ConnectHubBackend.saveFeature(')) fail('Academic content must not be uploaded to cloud storage.');
if (html.includes('ConnectHubBackend.listFeature(')) fail('Academic content must not be read from cloud storage.');
if (!html.includes('Cloud backup is disabled')) fail('Device-only saves must clearly confirm that cloud backup is disabled.');
if (!html.includes('async function hydrateConnectHubCloud() { return; }')) fail('Unscoped academic cloud hydration must remain disabled.');
const roleStart=html.indexOf('id="roleSelect"');
const roleEnd=roleStart<0?-1:html.indexOf('</select>',roleStart);
const roleMarkup=roleStart<0||roleEnd<0?'':html.slice(roleStart,roleEnd);
if (!roleMarkup.includes('disabled') || roleMarkup.includes('value="Lecturer"') || roleMarkup.includes('value="Administrator"')) fail('Unverified staff and administrator dashboard roles must not be selectable.');
if (!html.includes("function setRole(role){\n    role='Student';") || !html.includes("function applyRole(r){r='Student'")) fail('Role previews must not grant unverified staff or administrator controls.');
if (!html.includes('ch_device_data_') || !html.includes('ch_local_data_owner')) fail('Device-only records must be separated when multiple accounts use one device.');
if (html.includes('ConnectHubBackend.uploadProfilePhoto(') || html.includes('ConnectHubBackend.getProfilePhoto(') || html.includes('ConnectHubBackend.removeProfilePhoto(')) fail('Profile photos must remain device-only.');
if (!html.includes('id="deviceDataPanel"') || !html.includes('id="exportDeviceData"') || !html.includes('id="chooseDeviceImport"')) fail('Device-only workspace export and restore controls must be present.');
if (!html.includes("!key.startsWith('ch_device_data_')") || !html.includes("'ch_profile_photo'")) fail('Device backups must exclude other accounts and profile photos.');
if (!html.includes("Profile picture saved on this device only. No cloud backup or account upload.")) fail('Profile photo save confirmation must state its local-only behavior.');
if (!html.includes('id="materialFile"') || !html.includes('id="assignmentFile"') || !html.includes('id="submissionFile"')) fail('Learning materials, assignments and submissions must accept local file attachments.');
if (!html.includes("20*1024*1024") || !html.includes("indexedDB.open(FILE_DB,1)")) fail('Local attachments must be size-limited and stored in IndexedDB.');
const attachmentKeyStart=html.indexOf('function makeAttachmentKey(owner,id){');
const attachmentKeyEnd=attachmentKeyStart<0?-1:html.indexOf('}',attachmentKeyStart);
const attachmentKeySource=attachmentKeyStart<0||attachmentKeyEnd<0?'':html.slice(attachmentKeyStart,attachmentKeyEnd+1);
const ownershipStart=html.indexOf('function isAttachmentOwnedBy(key,owner){');
const ownershipEnd=ownershipStart<0?-1:html.indexOf('}',ownershipStart);
const ownershipSource=ownershipStart<0||ownershipEnd<0?'':html.slice(ownershipStart,ownershipEnd+1);
if(!attachmentKeySource||!ownershipSource)fail('Account-scoped attachment helpers are missing.');
else{
  try{
    const makeKey=vm.runInNewContext('('+attachmentKeySource+')');
    const isOwned=vm.runInNewContext('('+ownershipSource+')');
    const fileA=makeKey('account-a','file-1'),fileB=makeKey('account-b','file-1');
    if(fileA===fileB||fileA!=='attachment:account-a:file-1'||fileB!=='attachment:account-b:file-1')throw new Error('file keys collide across accounts');
    if(!isOwned(fileA,'account-a')||isOwned(fileA,'account-b')||isOwned('attachment:guest:file-1','account-a'))throw new Error('file ownership check accepted a different workspace');
  }catch(error){fail('Attachment workspace isolation behavior test failed: '+error.message);}
}
if (!html.includes('if(!isAttachmentOwnedBy(key,owner))') || !html.includes('if(!isAttachmentOwnedBy(item.fileKey,owner))')) fail('Attachment reads and visible actions must enforce workspace ownership.');
if (!html.includes('id="deviceFilePreview"') || !html.includes('data-local-file-key')) fail('PDF preview and local download actions must be available.');
const allowedStart=html.indexOf('function isAllowedAttachment(file,scope){');
const allowedEnd=allowedStart<0?-1:html.indexOf('\n  }',allowedStart);
const allowedSource=allowedStart<0||allowedEnd<0?'':html.slice(allowedStart,allowedEnd+4);
if(!allowedSource)fail('Local attachment type validation is missing.');
else{
  try{
    const isAllowed=vm.runInNewContext('('+allowedSource+')');
    if(!isAllowed({name:'notes.pdf'},'materials')||!isAllowed({name:'slides.pptx'},'assignments')||isAllowed({name:'payload.exe'},'materials')||isAllowed({name:'essay.txt'},'materials')||!isAllowed({name:'essay.txt'},'submissions'))throw new Error('file extension allow-list did not enforce the intended formats');
  }catch(error){fail('Attachment type validation behavior test failed: '+error.message);}
}
if (!html.includes("if(file&&!isAllowedAttachment(file,key))") || !html.includes("if(f&&!isAllowedAttachment(f,'submissions'))")) fail('All attachment forms must enforce the allowed file types.');

if (!html.includes('Files are not uploaded or included in JSON backups.')) fail('Attachment storage must be clearly described as device-only.');

const photoKeyStart=html.indexOf('function makePhotoStorageKey(owner){');
const photoKeyEnd=photoKeyStart<0?-1:html.indexOf('}',photoKeyStart);
const photoKeySource=photoKeyStart<0||photoKeyEnd<0?'':html.slice(photoKeyStart,photoKeyEnd+1);
if (!photoKeySource) fail('Account-scoped profile photo key helper is missing.');
else {
  try {
    const makePhotoKey=vm.runInNewContext('('+photoKeySource+')');
    const photoA=makePhotoKey('account-a'),photoB=makePhotoKey('account-b');
    if(photoA===photoB||photoA!=='profile-photo:account-a'||photoB!=='profile-photo:account-b'||makePhotoKey('')!=='profile-photo:guest') throw new Error('photo keys are not isolated by account owner');
  } catch(error) { fail('Profile photo isolation behavior test failed: '+error.message); }
}
if (!html.includes('put(blob,photoStorageKey())') || !html.includes('.get(photoStorageKey())') || !html.includes('delete(photoStorageKey())')) fail('Profile photo reads, writes and removal must use the account-scoped key.');
if (!html.includes("window.addEventListener('connecthub-authenticated',restorePhotoSafely)")) fail('The profile photo must reload from the signed-in account workspace after authentication.');
const displayStart=html.indexOf('function displayDevicePhoto(blob,show,clear){');
const displayEnd=displayStart<0?-1:html.indexOf('\n  }',displayStart);
const displaySource=displayStart<0||displayEnd<0?'':html.slice(displayStart,displayEnd+4);
if(!displaySource)fail('Device photo display helper is missing.');
else{
  try{
    const display=vm.runInNewContext('('+displaySource+')');
    let shown=null,cleared=0;
    const photo={id:'saved-photo'};
    display(photo,value=>{shown=value;},()=>{cleared++;});
    if(shown!==photo||cleared!==0)throw new Error('saved photo was not displayed');
    shown=null;
    display(null,value=>{shown=value;},()=>{cleared++;});
    if(shown!==null||cleared!==1)throw new Error('empty workspace did not clear the previous photo');
  }catch(error){fail('Device photo restore behavior test failed: '+error.message);}
}



if (!html.includes("id='dashboardLayoutPanel'") || !html.includes('ch_dashboard_hidden') || !html.includes('ch_dashboard_order')) fail('Dashboard sections must be hideable and reorderable on this device.');
if (!html.includes("Array.isArray(savedHidden)") || !html.includes("Array.isArray(savedOrder)")) fail('Imported dashboard preferences must be validated before use.');
if (!html.includes('id="attendanceManage" style="display:none"')) fail('Lecturer-only attendance management must be hidden by default.');
if (!html.includes("id='lowDataMode'") || !html.includes('ch_low_data')) fail('Low-data mode must be available and persist on this device.');
if (!html.includes("document.querySelector('[data-page=\"attendance\"]').style.display='flex';")) fail('Students must be able to open their attendance overview.');
if (!html.includes("dashboardOrder=['upcoming-lectures','quick-access','your-learning','stay-connected']")) fail('The default dashboard order must preserve the intended two-column layout.');
if (!html.includes("dashboardContentGrid.appendChild(section.node)")) fail('Dashboard panels must share a reorderable grid container.');
const reorderStart=html.indexOf('function reorderDashboardNodes(parent,node,direction){');
const reorderEnd=reorderStart<0?-1:html.indexOf('\n }',reorderStart);
const reorderSource=reorderStart<0||reorderEnd<0?'':html.slice(reorderStart,reorderEnd+3);
if (!reorderSource) fail('Dashboard reordering helper is missing.');
else {
  try {
    const reorder=vm.runInNewContext('('+reorderSource+')');
    const panels=['upcoming-lectures','quick-access','your-learning','stay-connected'].map(id=>({dataset:{dashboardSection:id}}));
    const parent={children:panels,insertBefore(node,reference){
      const current=this.children.indexOf(node);if(current>=0)this.children.splice(current,1);
      const target=this.children.indexOf(reference);this.children.splice(target,0,node);
    }};
    const quickAccess=panels[1],learning=panels[2];
    if(!reorder(parent,quickAccess,1)||parent.children[1]!==learning||parent.children[2]!==quickAccess)throw new Error('cross-column move failed');
    if(!reorder(parent,quickAccess,-1)||parent.children[1]!==quickAccess)throw new Error('reverse move failed');
  } catch(error) { fail('Dashboard reorder behavior test failed: '+error.message); }
}

const serviceWorker = fs.readFileSync('sw.js', 'utf8');
const swListeners = {};
const shellResponse = { source: 'cached-app-shell' };
const swContext = {
  self: {
    location: { origin: 'https://connecthub.test' },
    addEventListener: (name, handler) => { swListeners[name] = handler; },
    skipWaiting: () => Promise.resolve(),
    clients: { claim: () => Promise.resolve() }
  },
  caches: {
    open: async () => ({ addAll: async () => {}, put: async () => {} }),
    keys: async () => [],
    delete: async () => true,
    match: async key => key === './index.html' ? shellResponse : null
  },
  fetch: async () => { throw new Error('offline test'); },
  URL,
  Promise
};
try {
  vm.runInNewContext(serviceWorker, swContext);
  const fetchHandler = swListeners.fetch;
  if (typeof fetchHandler !== 'function') throw new Error('fetch handler missing');
  let crossOriginIntercepted = false;
  fetchHandler({
    request: { method: 'GET', url: 'https://fra.cloud.appwrite.io/v1/account', mode: 'cors' },
    respondWith: () => { crossOriginIntercepted = true; }
  });
  if (crossOriginIntercepted) throw new Error('cross-origin API request was intercepted');
  let navigationResponse;
  fetchHandler({
    request: { method: 'GET', url: 'https://connecthub.test/dashboard', mode: 'navigate' },
    respondWith: promise => { navigationResponse = promise; }
  });
  const offlineNavigation = await navigationResponse;
  if (offlineNavigation !== shellResponse) throw new Error('offline navigation did not receive the cached app shell');
  let assetResponse;
  fetchHandler({
    request: { method: 'GET', url: 'https://connecthub.test/appwrite-backend.js', mode: 'cors' },
    respondWith: promise => { assetResponse = promise; }
  });
  let assetResolved = false;
  try { await assetResponse; assetResolved = true; } catch {}
  if (assetResolved) throw new Error('non-navigation request incorrectly received the app shell while offline');
} catch (error) {
  fail('Service worker behavior test failed: ' + error.message);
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
if (process.exitCode) process.exit(1);
if (html.includes('Math.random().toString(36).slice(2,8)')) fail('Live lecture room identifiers must not use weak Math.random tokens.');
if (!html.includes('crypto.getRandomValues(new Uint8Array(8))')) fail('Live lecture room identifiers must use cryptographically secure random bytes.');
const eventDayStart=html.indexOf('id="eventDay"');
const eventDayEnd=eventDayStart<0?-1:html.indexOf('</select>',eventDayStart);
const eventDayMarkup=eventDayStart<0||eventDayEnd<0?'':html.slice(eventDayStart,eventDayEnd);
if (!eventDayMarkup.includes('<option>Sunday</option>')) fail('The weekly timetable must support Sunday events.');
console.log('ConnectHub frontend checks passed: unique static IDs, navigation targets, JavaScript syntax, PWA assets and offline precache.');
