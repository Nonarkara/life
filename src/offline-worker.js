// Only explicit, complete downloads are eligible for an offline response.
const POINTER_CACHE='life-offline-selection-v1';
const POINTER='/__life-offline-selection';
const PREFIX='life-offline-kit-';

const navigationPaths=new Map([
 ['/index.html','/'],['/start','/start/'],['/start/index.html','/start/'],
 ['/intake','/intake/'],['/intake/index.html','/intake/'],
 ['/course','/course/'],['/course/index.html','/course/'],['/course/july-1997','/course/july-1997.html']
]);

self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));

self.addEventListener('fetch',event=>{
 const {request}=event;
 const url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==self.location.origin||
    ['/build.json','/offline-kit.json','/offline-worker.js'].includes(url.pathname))return;
 event.respondWith(fetch(request).catch(async()=>{
  const pointer=await caches.match(POINTER,{cacheName:POINTER_CACHE});
  const selected=pointer?await pointer.json():null;
  if(!selected?.cache?.startsWith(PREFIX))return Response.error();
  // The scene reel reads the same paintings as the versioned in-game loader.
  if(!url.search&&url.pathname.startsWith('/course/anime/plates/'))url.searchParams.set('v',selected.build);
  const key=request.mode==='navigate'?(navigationPaths.get(url.pathname)??url.pathname):url.href;
  const saved=await caches.match(key,{cacheName:selected.cache});
  return saved??Response.error();
 }));
});
