import {readFileSync,readdirSync,statSync,writeFileSync} from 'node:fs';

export const offlineWorkerSource='src/offline-worker.js';
const pages=['/','/start/','/intake/','/course/','/course/july-1997.html'];
const origin='https://life.invalid';

export function writeOfflineKit(output,build){
 const entries=new Set();
 const dependencies=/["']((?:\/[\w./-]+|(?:\.{1,2}\/)?[\w./-]+)\.(?:js|css)(?:\?v=[a-f\d]+)?)["']/g;
 const fileFor=url=>output+url.pathname+(url.pathname.endsWith('/')?'index.html':'');
 function add(path,required=true){
  if(entries.has(path))return;
  const url=new URL(path,origin);
  if(url.origin!==origin)throw Error('Offline resource must belong to the game: '+path);
  const file=fileFor(url);
  if(!statSync(file,{throwIfNoEntry:false})?.isFile()){
   if(required)throw Error('Missing offline resource: '+path);
   return;
  }
  entries.add(path);
  if(!(/\.(html|js|css)$/.test(url.pathname)||url.pathname.endsWith('/')))return;
  for(const [,specifier] of readFileSync(file,'utf8').matchAll(dependencies)){
   const target=new URL(specifier,url);
   if(target.origin===origin)add(target.pathname+target.search,false);
  }
 }
 for(const page of pages)add(page);
 // These are constructed at runtime, outside the static module graph.
 for(const path of ['/favicon.svg','/icon-192.png','/icon-512.png','/apple-touch-icon.png','/manifest.webmanifest',
  '/intake/town-pick.js?v='+build])add(path);
 for(const name of readdirSync(output+'/language'))add('/language/'+name);
 for(const name of readdirSync(output+'/course/anime/cast')){
  if(/\.(glb|webp)$/.test(name))add('/course/anime/cast/'+name);
 }
 // Install the exact URLs used by the painted art loader, including its build stamp.
 const manifestPath='/course/anime/manifest.json';
 add(manifestPath);
 const art=JSON.parse(readFileSync(output+manifestPath,'utf8'));
 for(const path of [...Object.values(art.plates??{}),...Object.values(art.places??{}),
  ...Object.values(art.sprites??{}).flatMap(frames=>Object.values(frames))]){
  add('/course/anime/'+path);
 }
 const urls=[...entries].sort();
 const bytes=urls.reduce((sum,path)=>sum+statSync(fileFor(new URL(path,origin))).size,0);
 writeFileSync(output+'/offline-kit.json',JSON.stringify({build,bytes,urls})+'\n');
 writeFileSync(output+'/offline-worker.js',readFileSync(offlineWorkerSource));
 for(const page of pages){
  const file=fileFor(new URL(page,origin));
  const html=readFileSync(file,'utf8').replace('<head>','<head><meta name="life-offline-bytes" content="'+bytes+'">');
  writeFileSync(file,html);
 }
 console.log('Offline kit: '+urls.length+' resources, '+Math.ceil(bytes/1e6)+' MB');
}
