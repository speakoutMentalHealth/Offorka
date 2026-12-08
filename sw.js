const CACHE='jerry-v23-interior-display-refinement';const CORE=['./','./index.html','./css/home.css','./css/style.css','./js/home.js','./js/main.js','./images/jerry-profile.jpg','./images/jerry-background.webp','./about.html','./authority.html','./css/authority.css','./js/engagement.js','./booking.html','./contact.html','./privacy.html','./booking-confirmation.html','./css/booking-paid.css','./js/booking-paid.js','./speaking.html','./consulting.html','./impact.html','./media.html','./technology.html','./careers.html','./human-development.html','./resume-ict.html','./resume-human-development.html','./projects.html','./project-timzy-fashion.html','./project-april-fresh-touch.html','./project-bds-creative-studio.html','./project-ruono-farms.html','./project-mindcheck.html','./project-speakout.html','./css/portfolio.css','./resume.html','./css/resume.css','./js/resume.js','./js/world-switcher.js','./css/worlds.css','./images/world-digital.svg','./images/world-emerald.svg','./images/world-platinum.svg','./speakout.html'];
const CORE_URLS=new Set(CORE.map(path=>new URL(path,self.registration.scope).href));
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(CORE)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('jerry-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET'||!CORE_URLS.has(request.url))return;
  event.respondWith(fetch(request).then(response=>{
    if(response.ok&&response.type==='basic'){
      const copy=response.clone();
      event.waitUntil(caches.open(CACHE).then(cache=>cache.put(request,copy)).catch(()=>{}));
    }
    return response;
  }).catch(async()=>{
    const cached=await caches.match(request,{cacheName:CACHE});
    if(cached)return cached;
    if(request.mode==='navigate'){
      const home=await caches.match(new URL('./index.html',self.registration.scope).href,{cacheName:CACHE});
      if(home)return home;
    }
    return new Response('Resource unavailable offline',{status:503,headers:{'Content-Type':'text/plain'}});
  }));
});
