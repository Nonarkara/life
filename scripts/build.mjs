import {constants,copyFileSync,mkdirSync,readdirSync,readFileSync,writeFileSync,mkdtempSync,existsSync,renameSync,rmSync,statSync} from 'node:fs';
import assert from 'node:assert/strict';
import {dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {offlineWorkerSource,writeOfflineKit} from './offline-kit.mjs';
import {versionReferences} from './asset-versions.mjs';
import {buildCharacters} from './spritecast-build.mjs';
// On APFS a copy can be a clone: no bytes are written, and elsewhere it falls back to a real copy.
// Node's own recursive cpSync ignores the clone flag, so the walk is written out.
const cpSync=(from,to)=>{
 if(!statSync(from).isDirectory()){mkdirSync(dirname(to),{recursive:true});copyFileSync(from,to,constants.COPYFILE_FICLONE);return;}
 mkdirSync(to,{recursive:true});for(const name of readdirSync(from))cpSync(from+'/'+name,to+'/'+name);
};
const output=mkdtempSync('.life-build-');
try {
const compare=(from,to)=>{
 for(const entry of readdirSync(from,{withFileTypes:true})){
  const source=from+'/'+entry.name,target=to+'/'+entry.name;
  // Each file is copied once. Copying the folder first and then walking it wrote every file again per level.
  if(entry.isDirectory()){mkdirSync(target,{recursive:true});compare(source,target);continue;}
  cpSync(source,target);assert.deepEqual(readFileSync(target),readFileSync(source));
 }
};

// Keep gameplay and the manual at stable sibling routes.
mkdirSync(output+'/course',{recursive:true});mkdirSync(output+'/start',{recursive:true});
compare('dist/course',output+'/course');console.log('Course output matches authored source.');cpSync('dist/start',output+'/start',{recursive:true});

// SpriteCast character pipeline: render → finish → pack at build time.
// Assets land in output/course/characters/<id>/ and are hashed into the build id.
await buildCharacters(output+'/course/characters');
console.log('SpriteCast character assets staged.');
for(const file of readdirSync('dist/start'))cpSync('dist/start/'+file,output+'/'+file);

mkdirSync(output+'/legacy',{recursive:true});
for(const entry of readdirSync('dist',{withFileTypes:true}))if(entry.isFile())cpSync('dist/'+entry.name,output+'/legacy/'+entry.name);

mkdirSync(output+'/intake',{recursive:true});cpSync('dist/intake',output+'/intake',{recursive:true});

// The entry routes share the same cold-start language behavior. Keep the
// bootstrap inline so it can mark the document before the first paint.
const entryLanguage=readFileSync('scripts/entry-language.js','utf8');
for(const path of ['index.html','start/index.html','intake/index.html']){
 const file=output+'/'+path,html=readFileSync(file,'utf8');
 writeFileSync(file,html.replace('</head>',`<style>
#entry-opening{display:none}
html[data-entry-language-pending] body>:not(#entry-opening){visibility:hidden}
html[data-entry-language-pending] #entry-opening{display:block;position:absolute;inset-block-start:12px;inset-inline-start:16px;margin:0}
</style><script>${entryLanguage}</script></head>`).replace(/<body[^>]*>/,body=>body+'<p id="entry-opening" role="status">2524</p>'));
}

mkdirSync(output+'/study',{recursive:true});cpSync('dist/study',output+'/study',{recursive:true});
const {build}=await import('esbuild');
// Intake, course, and the study pages reuse the same immutable selected pack.
mkdirSync(output+'/language');
const languageURLs=new Map();
for(const id of ['th','zh-CN','ja','ko']){
 const file='translations-'+id+'.js';
 const source=readFileSync('dist/course/'+file);
 const hash=createHash('sha256').update(source).digest('hex').slice(0,16);
 const url='/language/'+id+'-'+hash+'.js';
 writeFileSync(output+url,source);
 languageURLs.set('./'+file,url);
}
// The small manual entry loads the unbundled course localizer.
const localizer=output+'/course/i18n.js';
let localizerSource=readFileSync(localizer,'utf8');
for(const [source,url] of languageURLs)localizerSource=localizerSource.replaceAll(source,url);
writeFileSync(localizer,localizerSource);
const languagePacks={name:'shared-language-packs',setup(builder){
 builder.onResolve({filter:/^\.\/translations-(?:th|zh-CN|ja|ko)\.js$/},args=>
  ({path:languageURLs.get(args.path),external:true}));
}};
const bundle=options=>build({...options,plugins:[languagePacks]});
// The intake entry is a module graph with per-language packs behind dynamic
// imports. Bundled into one file those packs ship in the entry view; split, the
// visitor downloads the entry and only the pack they actually read.
await bundle({entryPoints:['dist/intake/intake.js'],bundle:true,minify:true,format:'esm',splitting:true,outdir:output+'/intake',entryNames:'intake',chunkNames:'chunk-[hash]'});
// The town picker pulls in the 3D world and, through it, the language packs.
// Bundled flat it carried all four packs (6.7 MB) into a file the visitor only
// opens on request; split, it carries the world and fetches a pack if needed.
await bundle({entryPoints:['dist/intake/town-pick.js'],bundle:true,minify:true,format:'esm',splitting:true,outdir:output+'/intake',entryNames:'town-pick',chunkNames:'chunk-[hash]'});
// The four study benches share one world, one renderer and one set of language
// packs. Built flat, each carried its own copy: 35 MB of published files for
// four pages. Built together and split, the shared parts are fetched once.
await bundle({entryPoints:['dist/study/deck-edge.js','dist/course/scene-study.js','dist/study/control-bench.js','dist/study/thai-life.js'],bundle:true,minify:true,format:'esm',splitting:true,outdir:output+'/study',entryNames:'[name].bundle',chunkNames:'chunk-[hash]'});
await bundle({entryPoints:['dist/course/game.js'],bundle:true,minify:true,format:'esm',splitting:true,entryNames:'game.bundle',chunkNames:'chunk-[hash]',outdir:output+'/course'});
writeBenchFixture();
function writeBenchFixture(){
 const html=readFileSync('dist/course/index.html','utf8').replace(/(href|src)="(course|settings|console|personal-console|economy|rank)\.css"/g,'$1="../course/$2.css"').replace('src="boot.js"','src="control-bench.bundle.js"').replace('src="fonts.js"','src="../course/fonts.js"');
 writeFileSync(output+'/study/control-bench.html',html);
 writeFileSync(output+'/study/thai-life.html',html.replace('src="control-bench.bundle.js"','src="thai-life.bundle.js"'));
}

// A build owns one module graph. Old preview caches must not mix its files.
for(const f of readdirSync(output,{recursive:true}))if(f.endsWith('.DS_Store'))rmSync(output+'/'+f);// OS junk must not change the build id or ship
function files(root){return readdirSync(root,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(root+'/'+e.name):[root+'/'+e.name]).sort();}
const buildHash=createHash('sha256');
for(const path of ['scripts/build.mjs','scripts/asset-versions.mjs','scripts/offline-kit.mjs',offlineWorkerSource])buildHash.update(path).update('\0').update(readFileSync(path)).update('\0');
for(const path of files(output))buildHash.update(path.slice(output.length+1)).update('\0').update(readFileSync(path)).update('\0');
const buildId=buildHash.digest('hex').slice(0,12);
for(const path of files(output).filter(p=>/\.(html|js)$/.test(p))){
 const source=readFileSync(path,'utf8');
 let versioned=versionReferences(source,buildId);
 if(path.endsWith('.html'))versioned=versioned.replace(/<head>/i,`<head><meta name="life-build" content="${buildId}">`);
 writeFileSync(path,versioned);
}
writeFileSync(output+'/build.json',JSON.stringify({version:'2026.1',build:buildId})+'\n');
// Entry documents must be fetched again on navigation; versioned assets keep
// their normal cache policy. An already-open older document still needs reload.
writeFileSync(output+'/_headers',['/','/*.html','/course/','/start/','/intake/','/build.json','/offline-kit.json','/offline-worker.js']
 .map(path=>path+'\n  Cache-Control: no-store').join('\n\n')+
 '\n\n/language/*\n  Cache-Control: public, max-age=31536000, immutable\n');
console.log('Versioned module graph: '+buildId);

// The painted stage names its art by path. Versioning those paths with the
// build keeps a new painting from being served out of an old cache.
const manifestPath=output+'/course/anime/manifest.json';
if(existsSync(manifestPath)){
 const manifest=JSON.parse(readFileSync(manifestPath,'utf8'));
 const version=path=>path.includes('?')?path+'&v='+buildId:path+'?v='+buildId;
 for(const[key,path]of Object.entries(manifest.plates??{}))manifest.plates[key]=version(path);
 for(const[,frames]of Object.entries(manifest.sprites??{}))for(const[name,path]of Object.entries(frames))frames[name]=version(path);
 // Real-place establishing shots (Location Scout renders): self-maintaining from
 // the built directory, so a re-shot place is versioned the moment it lands.
 const placesDir=output+'/course/anime/places';
 if(existsSync(placesDir)){
  manifest.places={};
  for(const entry of readdirSync(placesDir))if(/\.jpe?g$/i.test(entry)){
   const key=entry.replace(/\.jpe?g$/i,'');
   manifest.places[key]=version('places/'+entry);
  }
 }
 writeFileSync(manifestPath,JSON.stringify(manifest,null,1)+'\n');
 console.log('Stage art versioned with the build.');
}

writeOfflineKit(output,buildId);

// Promote only a complete build. The previous directory is our generated output.
const previous=output+'.previous';
if(existsSync('out'))renameSync('out',previous);
try {renameSync(output,'out');} catch(error){if(existsSync(previous))renameSync(previous,'out');throw error;}
if(existsSync(previous))rmSync(previous,{recursive:true});
console.log('Build ready in out.');
} catch(error){if(existsSync(output))rmSync(output,{recursive:true});throw error;}
