const V='tarteel-fill345-gharib-bab-quiz';
const FILES=["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-1024.png", "apple-touch-icon.png", "aliases.json", "takhrij-quiz.html", "gharib-quiz.html", "bab-quiz.html", "narrators-quiz.html", "ruwat.html", "jumal.html", "ruwat-play.json", "ruwat-recite.js", "khareeta-abu-huraira.html", "khareeta.html", "logo-calligraphy.webp", "khareeta-all.json"];
const IMGS=[];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
async function fillLater(){const c=await caches.open(V);for(const f of IMGS){if(!(await c.match(f))){try{await c.add(f)}catch(e){}await new Promise(r=>setTimeout(r,30))}}}
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));fillLater()});
self.addEventListener('fetch',e=>{
  const r=e.request; if(r.method!=='GET')return;
  const u=new URL(r.url);
  const isIndex = r.mode==='navigate' || /\/(index\.html)?$/.test(u.pathname) || u.pathname.endsWith('/index.html');
  if(isIndex && u.origin===self.location.origin){
    e.respondWith(
      fetch(r).then(x=>{
        const y=x.clone();
        caches.open(V).then(c=>{ c.put('index.html', y); try{c.put(r,y.clone())}catch(e){} });
        return x;
      }).catch(()=>caches.match('index.html').then(h=>h||caches.match('./index.html')))
    );
    return;
  }
  e.respondWith(caches.match(r).then(h=>h||fetch(r).then(x=>{if(x.ok&&(u.origin===location.origin||/fonts\.(googleapis|gstatic)/.test(u.host))){const y=x.clone();caches.open(V).then(c=>c.put(r,y))}return x})))
});
