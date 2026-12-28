// Prove that the actual scene keeps drawing while steady controls stay quiet.
import assert from 'node:assert/strict';
import {begin,configureLife,live,newLife,rand} from '../../dist/course/sim.js';
import {applyPivot,openOptions,pendingPivots} from '../../dist/course/pivots.js';
import {encounterById,resolveEncounter} from '../../dist/course/encounters.js';
import {choiceAvailable} from '../../dist/course/finance.js';

function adultReview(){
 let life=begin(configureLife(newLife(21),{birthYear:1981,class:'middle_class',sex:'female'}));
 for(let step=0;step<40;step++){
  const pivot=pendingPivots(life)[0];
  if(pivot){life=applyPivot(life,pivot,openOptions(pivot,life)[0].id);continue;}
  const scene=encounterById(life.story.pending?.id);
  if(scene){
   const choice=scene.options.find(option=>choiceAvailable(life,option));
   life=resolveEncounter(life,choice.id,rand(life.seed,life.age,'encounter-result'));
   continue;
  }
  if(life.age===20)return life;
  life=live(life);
 }
 assert.fail('the adult review fixture never settled');
}

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.BASE||'http://127.0.0.1:4219';
const browser=await chromium.launch({channel:process.env.LIFE_BROWSER_CHANNEL||'chrome',headless:true});
try{
 const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'no-preference'});
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 const pacing=process.env.LIFE_PACING==='1';
 await page.addInitScript(({life,pacing})=>{
  localStorage.setItem('life-course-v2',JSON.stringify(life));
  localStorage.setItem('life-preferences-v1',JSON.stringify({language:'th',motion:false}));
  let frameTime,paintedAt;
  const schedule=window.requestAnimationFrame;
  window.requestAnimationFrame=callback=>schedule(time=>{frameTime=time;callback(time);});
  window.worldFrames=0;
  if(pacing)window.worldFrameTimes=[];
  function painted(){
   if(frameTime===paintedAt)return;
   paintedAt=frameTime;
   window.worldFrames++;
   if(pacing)window.worldFrameTimes.push(frameTime);
  }
  const clear=WebGL2RenderingContext.prototype.clear;
  WebGL2RenderingContext.prototype.clear=function(...args){
   if(this.canvas.classList.contains('world-renderer')){
    if(pacing&&!window.worldGpu){
     const info=this.getExtension('WEBGL_debug_renderer_info');
     window.worldGpu=info?this.getParameter(info.UNMASKED_RENDERER_WEBGL):'WebGL2';
    }
    painted();
   }
   return clear.apply(this,args);
  };
  const draw=CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage=function(...args){
   if(this.canvas.id==='world')painted();
   return draw.apply(this,args);
  };
 },{life:adultReview(),pacing});
 await page.goto(base+'/course/',{waitUntil:'domcontentloaded'});
 await page.locator('#load-state').waitFor({state:'detached'});
 await page.waitForFunction(()=>/อายุ 20/.test(document.querySelector('#age').textContent));
 // The loading placeholder leaves when the waiting drawing first paints. That
 // drawing stays up for a minimum beat, then the town replaces it with one
 // redraw even if the player has already paused. Sample the town, not the wait.
 await page.waitForFunction(()=>window.worldFrames>=3&&!document.body.classList.contains('drawing-town'));
 await page.locator('.transport-play:enabled').click();
 await page.waitForFunction(()=>window.worldFrames>=3);
 const motion=await page.evaluate(async()=>{
  const clock=document.querySelector('#age-track'),current=clock.getAttribute('aria-valuenow');
  const start=window.worldFrames;
  let changes=0;
  const observer=new MutationObserver(records=>{changes+=records.length;});
  observer.observe(clock,{attributes:true,subtree:true});
  // The time deadline is a guard against a broken renderer. The sample itself
  // ends at a paint count, so slower CI hosts do not get a free pass.
  const deadline=performance.now()+8_000;
  await new Promise(resolve=>{
   const check=()=>window.worldFrames>=start+12||performance.now()>=deadline?resolve():requestAnimationFrame(check);
   requestAnimationFrame(check);
  });
  observer.disconnect();
  return {frames:window.worldFrames-start,changes,current,age:clock.getAttribute('aria-valuenow')};
 });
 assert.ok(motion.frames>=12,'the world kept painting during review');
 assert.equal(motion.age,motion.current,'review motion does not advance the calendar');
 assert.ok(motion.changes<=2,'unchanged age track stays quiet while the world draws: '+JSON.stringify(motion));
 if(pacing){
  const result=await page.evaluate(async()=>{
   const times=window.worldFrameTimes;
   times.length=0;
   await new Promise(resolve=>setTimeout(resolve,5_000));
   const intervals=times.slice(1).map((time,i)=>time-times[i]).sort((a,b)=>a-b);
   const percentile=share=>intervals[Math.ceil(intervals.length*share)-1];
   return {renderer:window.worldGpu??'Canvas2D',
    paints:times.length,p50:percentile(.5),p95:percentile(.95),over50ms:intervals.filter(ms=>ms>50).length};
  });
  assert.ok(result.paints>1,'pacing sample must include active world paints');
  console.log('Five-second active review paint sample',JSON.stringify(result));
 }
 await page.locator('.transport-pause:enabled').click();
 await page.waitForFunction(()=>document.querySelector('.transport-pause')?.getAttribute('aria-pressed')==='true');
 // Pause may still owe one dirty redraw (the click itself, remaining wardrobe,
 // a late plate). Wait until paints stop. A world that kept animating would
 // keep painting at review pace and never go quiet.
 const settled=await page.evaluate(async()=>{
  const deadline=performance.now()+8_000;
  let last=window.worldFrames,quiet=0;
  while(quiet<30){
   if(performance.now()>=deadline)return {ok:false,frames:window.worldFrames};
   await new Promise(resolve=>requestAnimationFrame(resolve));
   if(window.worldFrames===last)quiet++;
   else{last=window.worldFrames;quiet=0;}
  }
  return {ok:true,frames:window.worldFrames};
 });
 assert.ok(settled.ok,'pause lets the world finish its last redraw: '+JSON.stringify(settled));
 const before=settled.frames;
 await page.evaluate(()=>new Promise(resolve=>{let count=0;const frame=()=>++count===15?resolve():requestAnimationFrame(frame);requestAnimationFrame(frame);}));
 assert.equal(await page.evaluate(()=>window.worldFrames),before,'pause leaves the world still');
 const had3D=await page.locator('canvas.world-renderer:visible').count();
 if(had3D){
  await page.evaluate(()=>{
   const canvas=document.querySelector('canvas.world-renderer');
   canvas.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext();
  });
  await page.locator('canvas#world:visible').waitFor();
  assert.equal(await page.locator('canvas.world-renderer:visible').count(),0);
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
