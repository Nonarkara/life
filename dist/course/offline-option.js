const POINTER_CACHE='life-offline-selection-v1';
const POINTER='/__life-offline-selection';
const PREFIX='life-offline-kit-';

async function selection(){
 const result=await caches.match(POINTER,{cacheName:POINTER_CACHE});
 return result?result.json():null;
}

async function fetchFresh(path){
 const response=await fetch(path,{cache:'reload',signal:AbortSignal.timeout(60_000)});
 if(!response.ok||new URL(response.url).origin!==location.origin)throw Error('Offline asset unavailable');
 return response;
}

async function checkBuild(build){
 const record=await (await fetchFresh('/build.json')).json();
 if(record.build!==build)throw Error('The release changed while downloading');
}

function waitForControl(){
 if(navigator.serviceWorker.controller)return Promise.resolve();
 return new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>{
   navigator.serviceWorker.removeEventListener('controllerchange',changed);
   reject(Error('Offline worker did not take control'));
  },15_000);
  function changed(){
   if(!navigator.serviceWorker.controller)return;
   clearTimeout(timer);
   navigator.serviceWorker.removeEventListener('controllerchange',changed);
   resolve();
  }
  navigator.serviceWorker.addEventListener('controllerchange',changed);
 });
}

async function ready(build){
 const current=await selection();
 return current?.build===build&&navigator.serviceWorker.controller&&
  await caches.match('/course/',{cacheName:current.cache});
}

async function download(build,serialized=false){
 const previous=await selection();
 if(serialized){
  // A closed tab can abandon a download before its failure handler runs.
  const abandoned=(await caches.keys()).filter(name=>name.startsWith(PREFIX)&&name!==previous?.cache);
  await Promise.all(abandoned.map(name=>caches.delete(name)));
 }
 if(await ready(build))return;
 const kit=await (await fetchFresh('/offline-kit.json')).json();
 if(kit.build!==build||!Array.isArray(kit.urls)||!kit.urls.length)throw Error('Offline kit does not match this page');
 const cacheName=PREFIX+build+'-'+crypto.randomUUID();
 const cache=await caches.open(cacheName);
 try{
  await checkBuild(build);
  for(let start=0;start<kit.urls.length;start+=8){
   const results=await Promise.allSettled(kit.urls.slice(start,start+8).map(async path=>{
    const url=new URL(path,location.origin);
    if(url.origin!==location.origin)throw Error('Unexpected offline asset origin');
    let response=await fetchFresh(url.href);
    if(url.pathname.endsWith('/')||url.pathname.endsWith('.html')){
     const html=await response.text();
     if(!html.includes('name="life-build" content="'+build+'"'))throw Error('Offline page does not match this release');
     // Reopen the requested route even when the host redirected its HTML download.
     response=new Response(html,{headers:{'content-type':'text/html; charset=utf-8'}});
    }
    await cache.put(url.href,response);
   }));
   const failure=results.find(result=>result.status==='rejected');
   if(failure)throw failure.reason;
  }
  await checkBuild(build);
  await navigator.serviceWorker.register('/offline-worker.js',{updateViaCache:'none'});
  await waitForControl();
  await (await caches.open(POINTER_CACHE)).put(POINTER,new Response(JSON.stringify({build,cache:cacheName})));
 }catch(error){
  await caches.delete(cacheName);
  throw error;
 }
 if(previous?.cache?.startsWith(PREFIX))await caches.delete(previous.cache).catch(()=>{});
}

export function initOfflineOption(dialog,t){
 const build=document.querySelector('meta[name="life-build"]')?.content;
 const bytes=Number(document.querySelector('meta[name="life-offline-bytes"]')?.content);
 if(!build||!bytes||!navigator.serviceWorker||!globalThis.caches)return;
 const row=document.createElement('div'),button=document.createElement('button'),status=document.createElement('p');
 row.className='offline-option';
 button.type='button';
 status.className='fine';
 status.setAttribute('role','status');
 row.append(button,status);
 dialog.querySelector('form').append(row);
 let phase='';
 function paint(){
  button.textContent=t('Download for offline play');
  button.setAttribute('aria-disabled',String(phase==='downloading'||phase==='ready'));
  status.textContent=phase==='downloading'?t('Downloading the offline copy…'):
   phase==='ready'?t('Ready for offline play on this device.'):
   phase==='failed'?t('Offline download failed. Reload online and try again.'):
   t('About {n} MB on this device').replace('{n}',Math.ceil(bytes/1e6));
 }
 ready(build).then(available=>{
  if(!phase&&available){
   phase='ready';paint();
  }
 }).catch(()=>{});
 button.onclick=async()=>{
  if(phase==='downloading'||phase==='ready')return;
  phase='downloading';paint();
  try{
   if(navigator.locks)await navigator.locks.request('life-offline-download',()=>download(build,true));
   else await download(build);
   phase='ready';
  }catch{phase='failed';}
  paint();
 };
 window.addEventListener('life-language-ready',paint);
 window.addEventListener('life-preferences',paint);
 paint();
}
