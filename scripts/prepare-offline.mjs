import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const www = path.join(root, 'www');
const vendor = path.join(www, 'vendor');
fs.mkdirSync(vendor, { recursive: true });
function copy(src, dst) {
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(src, dst);
}
const nm = path.join(root, 'node_modules');
copy(path.join(nm,'react','umd','react.production.min.js'), path.join(vendor,'react.production.min.js'));
copy(path.join(nm,'react-dom','umd','react-dom.production.min.js'), path.join(vendor,'react-dom.production.min.js'));
copy(path.join(nm,'htm','dist','htm.umd.js'), path.join(vendor,'htm.umd.js'));
copy(path.join(nm,'three-legacy','build','three.min.js'), path.join(vendor,'three-r128.min.js'));
const three = path.join(nm,'three');
fs.cpSync(path.join(three,'build'), path.join(vendor,'three','build'), { recursive:true });
fs.cpSync(path.join(three,'examples','jsm'), path.join(vendor,'three','examples','jsm'), { recursive:true });
const index = path.join(www,'index.html');
let html = fs.readFileSync(index,'utf8');
html = html
 .replaceAll('https://cdn.jsdelivr.net/npm/react@18.3.1/umd/react.production.min.js','./vendor/react.production.min.js')
 .replaceAll('https://cdn.jsdelivr.net/npm/react-dom@18.3.1/umd/react-dom.production.min.js','./vendor/react-dom.production.min.js')
 .replaceAll('https://cdn.jsdelivr.net/npm/htm@3.1.1/dist/htm.umd.js','./vendor/htm.umd.js')
 .replaceAll('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js','./vendor/three-r128.min.js')
 .replaceAll('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js','./vendor/three/build/three.module.js')
 .replaceAll('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/OrbitControls.js','./vendor/three/examples/jsm/controls/OrbitControls.js')
 .replaceAll('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/geometries/RoundedBoxGeometry.js','./vendor/three/examples/jsm/geometries/RoundedBoxGeometry.js')
 .replaceAll('https://cdn.tailwindcss.com','./vendor/tailwind-browser.js');
fs.writeFileSync(index, html);
// Offline browser support for GitHub Pages. In Capacitor, all assets are bundled locally.
const manifest = {
  name: 'MedLab Academy', short_name: 'MedLab', start_url: './', display: 'standalone',
  background_color: '#06152b', theme_color: '#06152b', lang: 'ar', dir: 'rtl'
};
fs.writeFileSync(path.join(www,'manifest.webmanifest'), JSON.stringify(manifest,null,2));
const vendorFiles = [];
function walk(dir, rel='') {
  for (const entry of fs.readdirSync(dir,{withFileTypes:true})) {
    const r=path.posix.join(rel,entry.name);
    if(entry.isDirectory()) walk(path.join(dir,entry.name),r);
    else vendorFiles.push('./vendor/'+r);
  }
}
walk(vendor);
const sw = `const CACHE='medlab-academy-offline-v1';
const CORE=['./','./index.html','./manifest.webmanifest',...${JSON.stringify(vendorFiles)}];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(u.origin!==location.origin)return;e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request).then(r=>{if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));}return r;}).catch(()=>caches.match('./index.html'))));});`;
fs.writeFileSync(path.join(www,'sw.js'), sw);
let finalHtml = fs.readFileSync(index,'utf8');
if (!finalHtml.includes('manifest.webmanifest')) finalHtml = finalHtml.replace('</head>', '<link rel="manifest" href="./manifest.webmanifest"><meta name="theme-color" content="#06152b"></head>');
if (!finalHtml.includes("serviceWorker.register")) finalHtml = finalHtml.replace('</body>', `<script>if('serviceWorker' in navigator && location.protocol.startsWith('http')){window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));}</script></body>`);
fs.writeFileSync(index, finalHtml);
console.log('Offline assets prepared in www/vendor');
