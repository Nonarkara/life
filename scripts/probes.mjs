// Runs every real-browser probe against the local build or a matching hosted preview.
// npm run probes   (PLAYWRIGHT_MODULE=/abs/path/playwright/index.mjs if playwright is not installed here)
import {createServer} from 'node:http';
import {readFile,stat,readdir,mkdir,realpath,writeFile} from 'node:fs/promises';
import {extname,join,resolve,sep} from 'node:path';
import {spawn} from 'node:child_process';
const OUT=await realpath('out'),TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.txt':'text/plain'};
const fileCache=new Map();
async function serveAsset(p){
 let hit=fileCache.get(p);
 if(hit)return hit;
 let f=resolve(OUT,'.'+p);
 if(f!==OUT&&!f.startsWith(OUT+sep))throw new Error('Outside preview');
 if((await stat(f)).isDirectory())f=join(f,'index.html');
 f=await realpath(f);
 if(!f.startsWith(OUT+sep))throw new Error('Outside preview');
 hit={type:TYPES[extname(f)]??'application/octet-stream',body:await readFile(f)};
 fileCache.set(p,hit);
 return hit;
}
const server=createServer(async(req,res)=>{
 try{const p=decodeURIComponent(new URL(req.url,'http://x').pathname);const {type,body}=await serveAsset(p);res.writeHead(200,{'content-type':type,'cache-control':'no-store'});res.end(body);}catch{res.writeHead(404);res.end();}});
const hosted=process.env.LIFE_PROBE_BASE;
if(!hosted)await new Promise(r=>server.listen(0,'127.0.0.1',r));
const BASE=hosted?new URL(hosted).origin:`http://127.0.0.1:${server.address().port}`;
const stamp=await readFile(join(OUT,'build.json'),'utf8');
async function verifyStamp(){
 const response=await fetch(BASE+'/build.json',{signal:AbortSignal.timeout(10_000)});
 if(!response.ok||JSON.parse(await response.text()).build!==JSON.parse(stamp).build){
  throw new Error('Probe server is not serving the expected build');
 }
}
await verifyStamp();
console.log('Testing build '+JSON.parse(stamp).build);
const HEAVY=['world-first-dock-probe.mjs','july-demo-probe.mjs','school-preview-probe.mjs','crisis-chapter-probe.mjs','ordinary-play-probe.mjs','road-not-taken-probe.mjs'];
// ordinary-play clicks through whole lives. With software rendering, as on CI,
// it took 93s alone on the Studio (18s with its GPU) and passes 180s on a
// shared runner. The longer limit changes nothing it checks.
const LIMIT={'ordinary-play-probe.mjs':360000};
const only=process.argv.slice(2),probes=(await readdir('tests/fixtures'))
 .filter(f=>f.endsWith('-probe.mjs')&&(!only.length||only.some(o=>f.includes(o))))
 .sort((a,b)=>{const ia=HEAVY.indexOf(a),ib=HEAVY.indexOf(b);return (ia<0?99:ia)-(ib<0?99:ib)||a.localeCompare(b);});
if(!probes.length){console.error('no probes matched');process.exit(1);}
const failureDir=process.env.LIFE_PROBE_FAILURE_DIR;
const requestedJobs=Number(process.env.LIFE_PROBE_JOBS);
// Two at a time everywhere. Four local Chromes starved the heavy 3D probes past
// their 180s kill on the M5 Max (july-demo, crisis-chapter), while CI at two
// never did; a default that only passes when the operator remembers an env
// var is a flake with extra steps. LIFE_PROBE_JOBS still overrides.
const concurrency=Number.isSafeInteger(requestedJobs)&&requestedJobs>0?requestedJobs:2;
const suiteStart=Date.now();
let failed=0,retried=0,cursor=0;
async function runOnce(file){
 return await new Promise(resolve=>{
  const child=spawn(process.execPath,['tests/fixtures/'+file],{
   env:{...process.env,BASE},
   stdio:['ignore',process.env.VERBOSE?'inherit':'pipe','pipe']
  });
  let stdout='',stderr='';
  child.stdout?.on('data',data=>stdout+=data);
  child.stderr.on('data',data=>stderr+=data);
  const timeout=setTimeout(()=>child.kill('SIGKILL'),LIMIT[file]??180000);
  child.on('error',error=>{stderr+=error.stack??String(error);});
  child.on('close',(code,signal)=>{
   clearTimeout(timeout);
   resolve({code:code??1,signal,stdout,stderr});
  });
 });
}
// Playwright labels a navigation timeout with the API operation and error name.
// A locator wait or an assertion about time can describe a product regression.
const navigationTimedOut = ({code, signal, stderr}) => code !== 0 && !signal &&
 /^(?:TimeoutError: )?(?:page|frame)\.(?:goto|reload|waitForNavigation): Timeout \d+ms exceeded\.?\r?$/m.test(stderr) &&
 (/^TimeoutError: /m.test(stderr) || /^\s+name: 'TimeoutError'[,\r]?$/m.test(stderr)) &&
 !/^AssertionError\b/m.test(stderr);
async function runProbe(file){
 const start=Date.now();
 const first=await runOnce(file);
 // Retry once on either timeout kind: Playwright's navigation timeout, or our
 // own 180s SIGKILL when CPU contention starved the probe. The kill used to
 // fail outright (signal set, so navigationTimedOut said no), which is how a
 // loaded machine turned two healthy probes red. A genuine hang still fails:
 // the retry is killed the same way and both attempts land in the failure log.
 const retry=navigationTimedOut(first)||first.signal==='SIGKILL';
 if(retry){
  retried++;
  console.error(file+' first attempt: '+first.stderr.trim());
 }
 const result=retry?await runOnce(file):first;
 if(result.code){
  failed++;
  const details=result.stderr||'Probe closed with '+(result.signal??'exit code '+result.code);
  console.error(details.split('\n').filter(line=>!/ExperimentalWarning|trace-warnings/.test(line)).slice(0,12).join('\n'));
 }
 if(failureDir&&(retry||result.code)){
  await mkdir(failureDir,{recursive:true});
  const attempts=retry?[first,result]:[first];
  await writeFile(join(failureDir,file+'.log'),[
   'Build '+JSON.parse(stamp).build,
   ...attempts.map(({code,signal,stdout,stderr},index)=>[
    'Attempt '+(index+1)+' exit '+code+(signal?' ('+signal+')':''),
    stdout,stderr
   ].join('\n'))
  ].join('\n'));
 }
 if(await readFile(join(OUT,'build.json'),'utf8')!==stamp)throw new Error('Build changed during browser probes');
 if(hosted)await verifyStamp();
 console.log(`${result.code?'✖':'✔'} ${file} (${Date.now()-start} ms)${retry?' · retried once after a timeout':''}`);
}
await Promise.all(Array.from({length:Math.min(concurrency,probes.length)},async()=>{
 while(cursor<probes.length)await runProbe(probes[cursor++]);
}));
if(!hosted)server.close();
console.log(`${probes.length-failed} of ${probes.length} probes pass (${((Date.now()-suiteStart)/1000).toFixed(1)}s)${retried?' · '+retried+' retried once after a timeout':''}`);process.exit(failed?1:0);
