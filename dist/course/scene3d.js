import {INTERIORS,SCHOOL_SEAT,inInterior,wallEdges} from './interior-layout.js';
import {scenes} from './scene-registry.js';
export {showPaintedCanvas} from './scene-registry.js';
import * as T from 'three';
import {createInhabitedRooms} from './inhabited3d.js';
import {createCharacter} from './character3d.js';
import {loadAnimeCast,attachAnime} from './character-anime.js';
import {dressPeriod} from './period-dress.js';
import {outfitFor,hairFor,neighbourOutfit,monkRobe} from './moment-plan.js';
import {routine,routineContext,samplePath,HOME,HOME_FACING} from './routines.js';
import {furniture,townGrowth,taskDesks} from './layout.js';
import {lifeMoodAt,MOOD_CHORDS} from './events.js';
import {createDistricts,floorAt} from './district3d.js';
import {findPieces,goneFrom} from './whole-pieces.js';
import {blockFor,clearArea,fillTallArea,fitBeside,fitCamera,outline,viewAxes,WHOLE} from './model-frame.js';
import {createRegionScenery} from './region3d.js';
import {createStudio} from './studio3d.js';
import {regionAt,region,regionIdFor,household,appearance,childhoodAway,homeRegion} from './regions.js';
import {dogAt} from './life-choices.js';
import {rand} from './sim.js';
import {currentPalette} from './palettes.js';
import {createBatch,bake,m,METRE,nightGlow} from './diorama-kit.js';
import {townPlan,familyAt,lifeRandom} from './diorama-plan.js';
import {crowdRoster,crowdActivity,youthRoster} from './diorama-cast.js';
import {visitorWardrobe,applyWardrobe,setVisitorTopColour} from './cast-wardrobe.js';
import {youthsInOwnClothes} from './moment-plan.js';
import {furnishHome,buildHomeShell} from './home3d.js';
import {createPost,paceWatch} from './render-post.js';
import {buildOpenHouses,posts} from './open-houses3d.js';
import {setHomeLift} from './district-layout.js';
import {lotLift} from './diorama-plan.js';
import {lotCast,lotActivity,lotCaption,tourStop,othersOf,LOT_FLOOR,RUNGS,clearOfLots} from './housing-ladder.js';
import {roomHas} from './diorama-plan.js';
import {t as tr} from './i18n.js';
// A long lens on a model on a table. The figures are real-metre people in a world where one
// unit is 1.55 m, so a door is taller than whoever walks through it.
const FIGURE=1.65/1.8*METRE;
const FOV=9,VIEW=new T.Vector3(.62,.86,.86).normalize();

// A renderer change must hide the old surface without allocating a new GPU scene.
const STREET_SURFACE=-.008, CROSS_STREET_SURFACE=-.006;
export function cameraSpan(age,phone=false){return age<1?3.5+age*2:phone?Math.min(9,5+age*.12):age<10?5.5+age*.3:age<20?8.5+(age-10)*.13:9.8+Math.min(40,age-20)*.03;}
export function drawScene3D(original,state,age,time,mode,view={}){
 let entry=scenes.get(original);
 if(entry===false)return false;
 if(!entry){
  try{entry=createScene(original);scenes.set(original,entry);}
  catch(error){scenes.set(original,false);console.warn('3D unavailable; using the retained Canvas scene.',error);return false;}
 }
 if(mode!=='world'){entry.canvas.hidden=true;original.hidden=false;return false;}
 if(!original.hidden)original.hidden=true;
 if(entry.canvas.hidden)entry.canvas.hidden=false;
 try{entry.update(state,age,time,view);return true;}catch(error){entry.canvas.hidden=true;original.hidden=false;scenes.set(original,false);entry.dispose();console.warn('3D interrupted; using the retained Canvas scene.',error);return false;}
}
// The controlled sky, as a table of hours. t is the 60-second day.
const HOURS=[
 {t:0, sky:'#b7a596',sun:'#ffd9b8',i:2.1,hs:'#efe9e2',hg:'#a59b90',h:1.6,el:.3,lit:.2},
 {t:7, sky:'#bcb29d',sun:'#ffe8cc',i:2.4,hs:'#f0ece0',hg:'#9a9688',h:1.25,el:.55,lit:0},
 {t:24,sky:'#c5c7c2',sun:'#fffaf2',i:2.7,hs:'#f6f6f2',hg:'#aaa89c',h:1.45,el:1.15,lit:0},
 {t:40,sky:'#c4a27a',sun:'#ffce96',i:2.8,hs:'#f0e4cc',hg:'#a89a82',h:1.5,el:.52,lit:.05},
 {t:47,sky:'#a08a88',sun:'#ffb07a',i:2,hs:'#e0d0c8',hg:'#8a7e78',h:1.15,el:.26,lit:.65},
 {t:51,sky:'#2b3442',sun:'#a9b6cc',i:.75,hs:'#808a9c',hg:'#3a3f4a',h:.62,el:.9,lit:1},
 {t:57.5,sky:'#2b3442',sun:'#a9b6cc',i:.75,hs:'#808a9c',hg:'#3a3f4a',h:.62,el:.9,lit:1},
 {t:60,sky:'#b7a596',sun:'#ffd9b8',i:2.1,hs:'#efe9e2',hg:'#a59b90',h:1.6,el:.3,lit:.2}
];
const ca=new T.Color(),cb=new T.Color();
function hourAt(t,out){
 let i=0;while(i<HOURS.length-2&&t>=HOURS[i+1].t)i++;
 const a=HOURS[i],b=HOURS[i+1],k=Math.min(1,Math.max(0,(t-a.t)/(b.t-a.t)));
 for(const c of ['sky','sun','hs','hg'])out[c].copy(ca.set(a[c])).lerp(cb.set(b[c]),k);
 for(const n of ['i','h','el','lit'])out[n]=a[n]+(b[n]-a[n])*k;
 return out;
}
function createScene(original){
 const canvas=document.createElement('canvas');canvas.className='world-renderer';canvas.setAttribute('role','img');original.before(canvas);
 let renderer;
 try{renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance',stencil:false});}catch(error){canvas.remove();throw error;}
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.NeutralToneMapping;renderer.toneMappingExposure=1;
 renderer.localClippingEnabled=true;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 const scene=new T.Scene();scene.matrixWorldAutoUpdate=false;// update() places everything once; the renderer need not do it again.
 try{scene.background=new T.Color('#d6ccb5');
 const camera=new T.PerspectiveCamera(FOV,1,4,260);
 const hemi=new T.HemisphereLight('#f4e9c6','#6a8c91',1);scene.add(hemi);
 const sun=new T.DirectionalLight('#fff2d1',2.5);sun.castShadow=true;sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;sun.shadow.intensity=.6;sun.shadow.radius=4;scene.add(sun,sun.target);
 const coarse=matchMedia?.('(pointer: coarse)')?.matches;sun.shadow.mapSize.set(coarse?1024:2048,coarse?1024:2048);
 Object.assign(sun.shadow.camera,{left:-27,right:27,top:27,bottom:-27,near:1,far:150});
 // The table the model stands on: only the shadow is drawn, over the sky colour.
 const table=new T.Mesh(new T.PlaneGeometry(400,400),new T.ShadowMaterial({opacity:.2}));table.rotation.x=-Math.PI/2;table.position.y=-1.3;table.receiveShadow=true;scene.add(table);
 // The board: town, cast and weather in board coordinates. A mirrored region reflects it across the
 // view diagonal (x and z swap), so everything on it moves together.
 const board=new T.Group();board.matrixAutoUpdate=false;scene.add(board);let mirrored=false;
 const W=(x,z)=>mirrored?[z,x]:[x,z],MIRROR=new T.Matrix4().set(0,0,1,0,0,1,0,0,1,0,0,0,0,0,0,1);
 const glow=new T.PointLight('#ffc98a',0,m(9),1.5);board.add(glow);
 // The block of town on show. Everything built is cut at its four sides, like a section through a
 // card model, and the slab under it is the earth it was cut from.
 const cuts=[[1,0],[-1,0],[0,1],[0,-1]].map(([x,z])=>new T.Plane(new T.Vector3(x,0,z),0));
 const earth=new T.MeshLambertMaterial({color:'#7c6a52'}),turf=new T.MeshLambertMaterial({color:'#8ea068'}),seam=new T.MeshLambertMaterial({color:'#a08a68'});
 const slab=new T.Mesh(new T.BoxGeometry(1,1,1),[earth,earth,turf,earth,earth,earth]),bed=new T.Mesh(new T.BoxGeometry(1,1,1),seam);slab.castShadow=slab.receiveShadow=bed.castShadow=true;board.add(slab,bed);
 const block={x:5,z:5.1,size:6.6},rest={x:5,z:5.1,size:6.6};let contents=[],contentsKey='',cutKeyOf='';
 function cutTo(){
  const {x,z,size}=block,half=size/2,[cx,cz]=W(x,z),deep=.35+size*.045;
  cuts[0].constant=half-cx;cuts[1].constant=half+cx;cuts[2].constant=half-cz;cuts[3].constant=half+cz;
  slab.scale.set(size,deep,size);slab.position.set(x,-.036-deep/2,z);bed.scale.set(size+.05,.07,size+.05);bed.position.set(x,-.036-deep*.45,z);
  table.position.y=-.036-deep;table.updateMatrixWorld();
 }
 const onBlock=(x,z,room=0)=>Math.abs(x-block.x)<=block.size/2+room&&Math.abs(z-block.z)<=block.size/2+room;
 // One pass over what was built: cut it, show the inside of a cut wall, and learn each building's plan.
 function trim(){
  board.updateMatrixWorld(true);
  const people=new Set([...Object.values(actors),...crowd,...lots].map(a=>a.root)),visit=o=>{if(people.has(o)||o===slab||o===bed)return;
   for(const material of (Array.isArray(o.material)?o.material:[o.material]))if(material&&material.clippingPlanes!==cuts){material.clippingPlanes=cuts;material.clipShadows=true;if(material.isMeshLambertMaterial){material.side=T.DoubleSide;material.shadowSide=T.BackSide;}material.needsUpdate=true;}
   for(const child of o.children)visit(child);};
  visit(board);
  for(const entry of [...buildings,...openHomes,world?.house].filter(Boolean))entry.bounds=new T.Box3().setFromObject(entry.group);
  // Everything else that stands on the board, one entry for each separate thing. The bus drives, so it is not one.
  standing.length=0;const whole=new Set([...buildings,...openHomes,world?.house].filter(Boolean).map(e=>e.group)),p=new T.Vector3();
  const gather=o=>{if(people.has(o)||whole.has(o)||o===slab||o===bed||o===world?.bus)return;const g=o.isMesh&&!o.isInstancedMesh&&!o.matrixAutoUpdate&&o.geometry;
   if(g?.index&&g.attributes.position){const from=g.attributes.position,pos=new Float32Array(from.count*3);for(let i=0;i<from.count;i++){p.fromBufferAttribute(from,i).applyMatrix4(o.matrixWorld).toArray(pos,i*3);}
    const index=g.index.array.slice();standing.push({geometry:g,index,pieces:findPieces(pos,index)});}
   for(const child of o.children)gather(child);};
  gather(board);
 }
 // Leave out what the edge of the block would slice, except the thing the person is standing in.
 function clearEdges(at,person){
  const [cx,cz]=W(at.x,at.z),half=at.size/2,area=[cx-half,cz-half,cx+half,cz+half];
  const plots=[...buildings.filter(b=>b.group.userData.sliver),...openHomes.filter(h=>h.off),...world.house.group.visible?[]:[world.house]].map(e=>e.bounds).filter(b=>b&&!b.isEmpty()).map(b=>[b.min.x,b.min.z,b.max.x,b.max.z]);
  const gone=at.size<WHOLE.size?goneFrom(standing.flatMap(s=>s.pieces),area,{person,plots}):new Set();
  for(const {geometry,index,pieces} of standing){
   const out=new Set();for(const piece of pieces)if(gone.has(piece))for(const t of piece.tris)out.add(t);
   const to=geometry.index.array;let n=0;for(let i=0;i<index.length;i+=3)if(!out.has(i)){to[n++]=index[i];to[n++]=index[i+1];to[n++]=index[i+2];}
   geometry.setDrawRange(0,n);geometry.index.needsUpdate=true;
  }
  renderer.shadowMap.needsUpdate=true;shadowStep=null;
 }
 // The furthest points of everything standing on a block: what the camera has to fit.
 function measure(at){
  const axes=viewAxes(VIEW.toArray()),out=outline(axes),half=at.size/2,[cx,cz]=W(at.x,at.z),x0=cx-half,x1=cx+half,z0=cz-half,z1=cz+half,deep=.35+at.size*.045,p=new T.Vector3();
  for(const x of [x0,x1])for(const z of [z0,z1]){out.add(x,-.036-deep,z);out.add(x,.9,z);}
  const people=new Set([...Object.values(actors),...crowd,...lots].map(a=>a.root)),loose=new Set([rain,snow,decals,slab,bed,world.flood,world.bus]);
  const visit=o=>{if(people.has(o)||loose.has(o)||!o.visible)return;
   const g=o.isMesh&&!o.isInstancedMesh&&o.geometry,pos=g?.attributes.position;
   if(pos){const box=(g.boundingBox??(g.computeBoundingBox(),g.boundingBox)).clone().applyMatrix4(o.matrixWorld);
    if(box.max.x>x0&&box.min.x<x1&&box.max.z>z0&&box.min.z<z1){
     const n=Math.min(g.index?g.index.count:pos.count,g.drawRange.count),at=i=>g.index?g.index.getX(i):i,t=[0,0,0,0,0,0,0,0,0];
     for(let i=0;i+2<n;i+=3){
      for(let k=0;k<3;k++){p.fromBufferAttribute(pos,at(i+k)).applyMatrix4(o.matrixWorld);t[k*3]=p.x;t[k*3+1]=p.y;t[k*3+2]=p.z;}
      if(Math.max(t[1],t[4],t[7])<.9)continue;
      if(Math.max(t[0],t[3],t[6])<x0||Math.min(t[0],t[3],t[6])>x1||Math.max(t[2],t[5],t[8])<z0||Math.min(t[2],t[5],t[8])>z1)continue;
      for(let k=0;k<9;k+=3)out.add(Math.max(x0,Math.min(x1,t[k])),t[k+1],Math.max(z0,Math.min(z1,t[k+2])));
     }}}
   for(const child of o.children)visit(child);};
  visit(board);return out.points();
 }
 // A building that only pokes a corner into the block is left out, not sliced to a sliver.
 function sliver(entry,at,whole=.42){
  const b=entry.bounds;if(!b||b.isEmpty())return false;const [cx,cz]=W(at.x,at.z),half=at.size/2;
  const w=Math.min(b.max.x,cx+half)-Math.max(b.min.x,cx-half),d=Math.min(b.max.z,cz+half)-Math.max(b.min.z,cz-half);
  return w<=0||d<=0||w*d<whole*(b.max.x-b.min.x)*(b.max.z-b.min.z);
 }
 // What lies over the world right now: the decision, an open record, the tools at its edge.
 function panelsOver(){
  const found=[];for(const el of document.querySelectorAll('.decision-dialog[open],.rpg-dock,.player-console,.console-reader,.show-ending-world .stage .world-bottom'+(innerWidth<=720?',.stage .world-bottom':''))){const r=el.getBoundingClientRect();if(r.width>1&&r.height>1&&!el.hidden&&getComputedStyle(el).visibility!=='hidden')found.push(r);}
  return found;
 }
 // --- the world, rebuilt only when the plan's key changes
 let world=null,skyDark=null,skyGround='',appliedKey='';const buildings=[],openHomes=[],standing=[];
 const scenery=createRegionScenery({scene:board,registerBuilding:register});
 const studio=createStudio(scene),quietMotion=matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;let lastHere=null,lastSeed=null;
 function register(group){group.userData.building=true;buildings.push({group,surfaces:null});}
 function surfacesOf(entry){if(entry.surfaces)return entry.surfaces;const list=[];entry.group.traverse(o=>{if(o.material)list.push(o.material);});entry.surfaces=list;return list;}
 function buildWorld(plan){
  disposeWorld();
  buildings.length=0;
  const root=new T.Group();board.add(root);
  const batches=new Map(),group=(parent=root)=>{const g=new T.Group();parent.add(g);return g;};
  const batchOf=p=>{if(!batches.has(p))batches.set(p,createBatch());return batches.get(p);};
  // The older builders (rooms, districts) call box/round with a parent group: each parent bakes once.
  const box=(x,z,y,w,d,h,color,parent=root)=>{batchOf(parent).box(x,z,y,w,d,h,color);return null;};
  const round=(x,z,y,r,color,sx=1,sy=1,sz=1,parent=root)=>{batchOf(parent).ball(x,y,z,r*sx,r*sy,r*sz,color,7);return null;};
  const leafy=plan.palette.leaf;const treeR=lifeRandom(plan.seed,'wing-trees');
  openHomes.length=0;
  const tree=(x,z,parent=root)=>{let at=parent;if(parent===root){at=group();openHomes.push({group:at});}const b=batchOf(at);b.cylinder(x,z,0,.05,.035,1.05,'#6a5a48',6);for(let i=0;i<3;i++)b.ball(x+(i?Math.cos(i*2)*.26:0),1.35+treeR()*.3,z+(i?Math.sin(i*2)*.26:0),.42,.36,.42,leafy[i%leafy.length],6);};
  const {seat,tableTop}=furnishHome.metrics;
  // A house on posts: everything that belongs to the room rides up with its floor.
  const house=group(),up=group(house);up.position.y=plan.lift;setHomeLift(plan.lift);const upGroup=(p=up)=>group(p);
  if(plan.lift){if(plan.style==='slum')batchOf(root).box(2.7,2.7,-.02,4.6,4.2,.018,plan.palette.water);posts(batchOf(house),[3,3,4,3.6],plan.lift,{jar:plan.style!=='slum'});}
  // Seats face the way the sitter faces; only the four quarter-turns occur.
  const chair=(x,z,angle=0,floor=0,parent=root)=>{const b=batchOf(parent),s=m(.42),w=s/2,c='#7d6a52';for(const dx of [-w+.02,w-.05])for(const dz of [-w+.02,w-.05])b.box(x+dx,z+dz,floor,.03,.03,seat,c);b.box(x-w,z-w,floor+seat,s,s,.03,'#9f9377');const q=Math.round(((angle%(Math.PI*2))+Math.PI*2)/(Math.PI/2))%4;if(q===0)b.box(x-w,z-w,floor+seat,s,.03,m(.42),c);else if(q===2)b.box(x-w,z+w-.03,floor+seat,s,.03,m(.42),c);else if(q===1)b.box(x-w,z-w,floor+seat,.03,s,m(.42),c);else b.box(x+w-.03,z-w,floor+seat,.03,s,m(.42),c);return {visibleKey:0,position:{x,y:floor,z}};};
  const table=(x,z,w=.75,parent=root)=>{const b=batchOf(parent);for(const dx of [0,w-.04])for(const dz of [0,.4])b.box(x+dx,z+dz,0,.04,.04,tableTop,'#77684f');b.box(x-.04,z-.04,tableTop,w+.08,.52,.04,'#a99773');};
  plinth(root,batchOf,plan);
  const rooms=createInhabitedRooms({scene:root,box,round});
  const districts=createDistricts({scene:root,box,round,chair,table,tree,label(){},registerBuilding:register,palette:plan.palette});
  const home=furnishHome({root:up,batchOf,group:upGroup,box,round,chair,table,plan,register});
  const shell=buildHomeShell({root:up,batchOf,group:upGroup,plan,register});
  buildOpenHouses(rung=>{const home=group();openHomes.push({rung,group:home});return {ground:batchOf(home),at:lift=>{const g=group(home);g.position.y=lift;return batchOf(g);}};},plan,r=>roomHas(plan.year,[0,0,1,2,2,3][r],plan.marks,false,rand(plan.seed,r,'sewing')));
  const road=batchOf(root);
  // Lit desks and work corners the routines already use.
  const manual=group(),office=group(),desks=plan.farm?[taskDesks[0]]:taskDesks;for(const [x,z] of desks)table(x,z,.75,root);
  if(plan.farm){const p2=batchOf(root);p2.box(10.4,5.25,-.022,3.9,1.55,.012,'#8ea27a');for(let x=10.5;x<14.2;x+=.3)for(let z=5.35;z<6.75;z+=.3)p2.box(x,z,-.012,.03,.03,.1,'#7fa05a');}
  else{
   // Sheltered Thai neighborhood office pavilion around the local work desks so workers are never stranded in the rain.
   const wx=10.35,wz=5.2,ww=2.95,wd=1.85,wp=batchOf(root);
   wp.box(wx,wz,-.015,ww,wd,.035,plan.palette.floor);
   for(let px=wx+.25;px<wx+ww;px+=.5)wp.box(px,wz,.02,.008,wd,.002,'#9c917b');
   wp.box(wx,wz,.02,ww,.08,m(2.6),plan.palette.wall);
   wp.box(wx,wz,.02,.08,wd,m(1.8),plan.palette.wall);
   wp.box(wx,wz,.02,.08,wd,.06,plan.palette.accent);
   for(const lx of [wx+.55,wx+1.75]){wp.box(lx,wz+.085,.02+m(.95),.72,.014,m(1.05),'#a9c4c4',1);wp.box(lx-.03,wz+.085,.02+m(.95)-.025,.78,.024,.028,'#7d6951');}
   wp.box(wx+2.58,wz+.09,.02+m(1.25),.26,.018,m(.36),'#d8cbb0');
   const canopyLocal=group();canopyLocal.userData.cutawayBounds={x:wx-.15,z:wz-.1,w:ww+.25,d:wd+.2};
   const cl=batchOf(canopyLocal);
   cl.box(wx-.1,wz-.08,.02+m(2.6),ww+.24,wd+.18,.07,'#8e826c');
   cl.box(wx-.1,wz+wd+.06,.02+m(2.45),ww+.24,.06,.15,plan.palette.accent);
   for(const px of [wx+ww-.06])cl.box(px,wz+wd-.08,.02,.05,.05,m(2.58),'#6f6858');
   register(canopyLocal);
  }
  const classroom=group();openHomes.push({group:classroom,whole:.8});const room=INTERIORS.school,[sx,sz,sw,sd]=room.bounds,b=batchOf(classroom);
  b.box(sx,sz,-.016,sw,sd,.016,plan.palette.floor);
  for(let px=sx+.25;px<sx+sw;px+=.25)b.box(px,sz,0,.008,sd,.002,'#a49982');
  for(const [index,[x,z,w,d]] of wallEdges(room).entries()){
   const height=index===0?m(2.35):m(.45);
   b.box(x,z,0,w,d,height,plan.palette.wall);
  }
  // Eaves overhang, blackboard and wooden chalk rail so the room reads unmistakably as a Thai schoolroom.
  b.box(sx-.06,sz-.04,m(2.35),sw+.12,.48,.06,plan.palette.roofs[0]);
  b.box(sx+.16,sz+.09,m(.85),.38,.012,m(.85),'#a9c4c4',1);
  b.box(9.65,1.16,m(.8),1.8,.03,m(.5),'#394d43');
  b.box(9.62,1.18,m(.8)-.025,1.86,.05,.03,'#7d6951');
  const [deskX,deskZ,deskW]=room.furniture[1];
  table(deskX,deskZ,deskW,classroom);chair(deskX+.32,deskZ-.35,0,0,classroom);
  chair(...SCHOOL_SEAT,0,0,classroom);chair(11.3,5.8,0,0,office);if(!plan.farm)chair(12.4,5.8,0,0,root);{const o=batchOf(office);/* A laptop from the mid-1990s; before that a typewriter with a sheet in it. */if(plan.year>=1995){o.box(11.06,6.2,tableTop+.04,.3,.2,.02,'#536760');o.box(11.06,6.37,tableTop+.05,.3,.02,.2,'#526a66');}else{o.box(11.06,6.18,tableTop+.04,.3,.2,.07,'#4a5753');o.box(11.09,6.2,tableTop+.11,.24,.08,.015,'#d9d2c0');o.box(11.03,6.33,tableTop+.1,.36,.05,.05,'#2f3836');o.box(11.1,6.35,tableTop+.12,.22,.012,.16,'#f1ecdd');}}batchOf(manual).box(11.08,6.24,tableTop+.04,.3,.18,.08,'#bea37a');
  for(const[x,z]of [[10.3,2]])batchOf(root).box(x,z,tableTop+.04,.3,.2,.012,'#ece5d5');
  // Stall: the mother's post on the south side of the lane.
  const stall=group(),st=batchOf(stall),acc=plan.palette.accent;st.box(6.4,9,0,1.5,.55,.5,'#9d8965');st.box(6.38,8.98,.5,1.54,.59,.03,'#8a7458');for(const x of [6.42,7.82])st.box(x,9.02,.53,.04,.04,.82,'#6b5236');st.gable(6.3,8.85,1.35,1.7,.85,.14,acc,{over:.04,along:'x'});for(let i=0;i<5;i++)st.ball(6.62+i*.26,.57,9.28,.08,.07,.08,['#c9a14a','#b5553c','#7f8f5a'][i%3],6);
  // Pond and pier, in every town, because swimming lessons happen there.
  stall.visible=!plan.abroad;
  if(plan.abroad){
   const garden=batchOf(root);
   garden.box(3.1,8.87,-.03,2.4,1.5,.015,plan.climate==='cold'?'#d8dedb':'#819473');
   for(const x of [3.35,4.63])garden.box(x,9.85,-.015,.045,.045,.22,'#60655b');
   garden.box(3.32,9.79,.20,1.42,.20,.04,'#795e47');
   garden.box(3.32,9.96,.24,1.42,.04,.18,'#795e47');
  }else{
  const pool=group();openHomes.push({group:pool,whole:.6});const pond=batchOf(pool),dx=plan.pondDx??0;pond.box(3.1+dx,8.87,-.024,2.4,1.5,.02,'#a59a84');pond.box(3.2+dx,8.97,-.02,2.2,1.3,.018,plan.palette.water);pond.box(4.02+dx,8.5,.02,.56,.62,.03,'#8a7050');for(let z=8.54;z<9.08;z+=.12)pond.box(4.04+dx,z,.05,.52,.012,.004,'#6b5236');for(const x of [4.05+dx,4.5+dx])pond.box(x,9.05,-.02,.05,.05,.1,'#6b5236');
  }
  // A pitch is usable ground; its markings sit on the plane the players stand on.
  road.box(9,9,-.022,4,3,.012,plan.climate==='cold'?'#e8edee':'#7f9a6e');for(const [x,z,w,d] of [[9,9,4,.025],[9,12,4,.025],[9,9,.025,3],[13,9,.025,3],[11,9,.025,3]])road.box(x,z,-.008,w,d,.006,'#e6e4d6');for(const x of [9,13]){road.box(x,10,0,.03,.03,m(1.5),'#e6dfcc');road.box(x,11,0,.03,.03,m(1.5),'#e6dfcc');road.box(x,10,m(1.5),.03,1,.03,'#e6dfcc');}
  // Garden plots at the end of the old-age route, and a small kitchen garden by the fields.
  const farm=group(),f=batchOf(farm);for(let i=0;i<4;i++){f.box(-1+i*.6,1,-.02,.35,2,.016,'#927b58');for(let z=1.2;z<3;z+=.4)f.ball(-.85+i*.6,.08,z,.1,.08,.1,'#718559',6);}
  const garden=batchOf(root);for(let i=0;i<4;i++)garden.box(3.4+i*.72,13.25,-.018,.6,.42,.012,'#927b58');for(let i=0;i<9;i++)garden.ball(3.55+i*.3,.09,13.45,.09,.08,.09,'#6f8a55',6);
  // Town growth the older game promised: houses that appear with the life's age.
  const growth=[];for(const [from,x,z,w,d,h] of townGrowth){if(!plan.abroad&&!clearOfLots(x,z,w,d))continue;const g=group();const b=batchOf(g),c=plan.palette.walls[growth.length%plan.palette.walls.length];b.box(x,z,0,w,d,Math.max(h,m(3)),c);b.box(x+w*.4,z+d,0,m(.9),.012,m(2),'#3f4a48');b.gable(x,z,Math.max(h,m(3)),w,d,m(1.2),plan.palette.roofs[0],{over:.12,along:'x',gableColor:c});register(g);growth.push([from,g]);}
  // Animated or age-gated objects keep their own parents.
  const bits=dollhouseBits({batchOf,group:upGroup});root.add(bits.dog,bits.bus);
  drawBus(bits.busBatch,plan);
  const flood=new T.Mesh(new T.PlaneGeometry(9.4,1.8),new T.MeshLambertMaterial({color:'#809e98',transparent:true,opacity:.62}));flood.rotation.x=-Math.PI/2;flood.position.set(5.5,.03,7.95);flood.visible=false;root.add(flood);
  for(const [parent,batch] of batches){if(batch.size)bake(batch,parent);}
  root.traverse(o=>{if(o.isMesh)o.updateMatrix();});
  world={root,plan,house:{group:house,bounds:null},rooms,districts,home,shell,stall,farm,growth,manual,office,flood,...bits};
  renderer.shadowMap.needsUpdate=true;
 }
 function plinth(root,batchOf,plan){
  const b=batchOf(root),P=plan.palette,snow=plan.climate==='cold',ground=snow?'#e9eef0':P.ground,edge='#8d8a7e',top=-.03;
  const board=(x,z,w,d)=>{b.box(x,z,-1.3,w,d,1.27,edge);b.box(x,z,top-.003,w,d,.003,ground);b.box(x-.015,z+d,-.2,w+.03,.012,.04,'#c9c6b8');b.box(x+w,z-.015,-.2,.012,d+.03,.04,'#c9c6b8');};
  board(-5.6,-5.6,24.2,24.2);
  const R=P.road,asphalt=plan.year>=1965&&!['village','fringe'].includes(plan.style),line='#e7e0cf',curb=['market','condo','villa','tower','tokyo','newengland','brick'].includes(plan.style)&&plan.year>=1960;
  b.box(-5.6,7.05,STREET_SURFACE-.012,24.2,1.8,.012,R);b.box(7.2,-5.6,CROSS_STREET_SURFACE-.012,1.8,24.2,.012,R);
  if(curb)for(const [x,z,w,d] of [[-5.6,6.97,12.8,.08],[9,6.97,9.6,.08],[-5.6,8.85,12.8,.08],[9,8.85,9.6,.08],[7.12,-5.6,.08,12.6],[9,-5.6,.08,12.6],[7.12,8.9,.08,9.7],[9,8.9,.08,9.7]])b.box(x,z,-.02,w,d,.04,'#bdb9aa');
  if(asphalt)for(let x=-5;x<18;x+=1.6)if(x<7||x>9)b.box(x,7.93,-.006,.7,.035,.005,line);
 }
 function dollhouseBits({batchOf,group}){
  const cradle=group(),infant=group(),toys=group(),dog=group(),bus=group();
  const c=batchOf(cradle),crib=furniture[1];c.box(crib.x+.1,crib.y+.1,.16,crib.w-.2,crib.d-.2,.2,'#8a7458');c.box(crib.x+.13,crib.y+.13,.36,crib.w-.26,crib.d-.26,.05,'#e4decd');for(let x=crib.x+.1;x<=crib.x+crib.w-.1;x+=.16)c.box(x,crib.y+crib.d-.1,.36,.02,.02,.22,'#8a7458');
  // The face and wrap must read from the first phone frame, above the cot rails.
  const n=batchOf(infant);
  n.ball(5.14,.46,5.04,.23,.10,.15,'#cb943d',9);
  n.ball(5.23,.49,5.04,.09,.077,.14,'#e7bd71',9);
  n.ball(5.43,.48,5.04,.117,.109,.105,'#d6aa83',9);
  n.ball(5.49,.514,5.04,.063,.072,.096,'#45352b',9);
  const t=batchOf(toys);t.box(4.55,6.12,.165,.07,.07,.07,'#c0563f');t.box(4.62,6.02,.165,.07,.07,.07,'#d8b25a');t.box(4.59,6.07,.235,.07,.07,.07,'#3f6f8a');
  dog.position.set(2.75,0,5.2);const d=batchOf(dog);d.box(-.14,-.06,.12,.28,.12,.13,'#a26a3c');d.ball(.18,.27,0,.075,.07,.07,'#945c30',6);d.box(.21,-.03,.28,.08,.06,.03,'#693e1e');for(const [x,z] of [[-.12,-.05],[.09,-.05],[-.12,.03],[.09,.03]])d.box(x,z,0,.04,.04,.13,'#784420');
  return {cradle,infant,toys,dog,bus,busBatch:batchOf(bus)};
 }
 function disposeWorld(){setHomeLift(0);if(!world)return;world.root.traverse(o=>{o.geometry?.dispose();o.material?.dispose?.();});board.remove(world.root);world=null;}
 // Weather: snow where the place is cold, rain in the flood years.
 const flakes=new Float32Array(600*3);for(let i=0;i<600;i++){flakes[i*3]=Math.random()*24-12;flakes[i*3+1]=Math.random()*9;flakes[i*3+2]=Math.random()*24-12;}
 const snowGeo=new T.BufferGeometry();snowGeo.setAttribute('position',new T.BufferAttribute(flakes,3));
 const snow=new T.Points(snowGeo,new T.PointsMaterial({color:'#ffffff',size:1.8,sizeAttenuation:false,transparent:true,opacity:.85,depthWrite:false}));snow.visible=false;snow.frustumCulled=false;board.add(snow);
 const drops=new Float32Array(400*6),dropY=new Float32Array(400);for(let i=0;i<400;i++){const x=Math.random()*24-12,z=Math.random()*24-12;dropY[i]=Math.random()*9;drops.set([x,dropY[i],z,x+.04,dropY[i]-.38,z+.04],i*6);}
 const rainGeo=new T.BufferGeometry();rainGeo.setAttribute('position',new T.BufferAttribute(drops,3));
 const rain=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:'#c9d8dc',transparent:true,opacity:.45,depthWrite:false}));rain.visible=false;rain.frustumCulled=false;board.add(rain);
 // Figures throw a drawn shadow, not a real one: a moving crowd must not re-render the shadow map.
 const shadowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),a=g.createRadialGradient(32,32,2,32,32,31);a.addColorStop(0,'rgba(0,0,0,.62)');a.addColorStop(.5,'rgba(0,0,0,.34)');a.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=a;g.fillRect(0,0,64,64);return new T.CanvasTexture(c);})();
 const MAX_SHADOWS=24,quad=new T.PlaneGeometry(1,1);quad.rotateX(-Math.PI/2);
 const decals=new T.InstancedMesh(quad,new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false,color:'#202428',toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),MAX_SHADOWS);decals.frustumCulled=false;decals.count=0;board.add(decals);
 // Amber is the player everywhere in this game; in a crowd it is the ring under their own feet.
 // This is you: an amber arrowhead over the player, drawn through furniture and at every distance.
 const youShape=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([0,-.07,0,.25,.29,0,-.25,.29,0, 0,0,0,.17,.24,0,-.17,.24,0],3));
 {const ink=new T.Color('#0a0e14'),amber=new T.Color('#f59e0b');youShape.setAttribute('color',new T.Float32BufferAttribute([ink,ink,ink,amber,amber,amber].flatMap(c=>c.toArray()),3));}
 const you=new T.Mesh(youShape,new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,transparent:true,depthTest:false,depthWrite:false}));you.renderOrder=9;you.visible=false;scene.add(you);
 // --- the cast
 const actors={mother:createCharacter({shirt:'#718979',sex:'female',plain:true}),father:createCharacter({shirt:'#87735c',plain:true}),player:createCharacter({shirt:'#bd914d',plain:true}),partner:createCharacter({shirt:'#8a7a6a',plain:true}),kid:createCharacter({shirt:'#b5553c',plain:true})};
 for(const actor of Object.values(actors)){board.add(actor.root);actor.root.visible=false;}
 // Five open homes: two people each, and the villa's maid.
 const lots=Array.from({length:11},()=>{const a=createCharacter({shirt:'#93957b',plain:true});board.add(a.root);a.root.visible=false;return a;});let lotRoster=[];
 const tourLine=document.createElement('p');tourLine.className='town-caption';tourLine.hidden=true;canvas.after(tourLine);
 const anchorAt=(x,z,y=.5)=>({getWorldPosition:v=>{const [a,b]=W(x,z);return v.set(a,y,b);}});
 const crowd=Array.from({length:12},()=>{const a=createCharacter({shirt:'#93957b',plain:true});board.add(a.root);a.root.visible=false;return a;});
 let gone=false,castReady=false;
 loadAnimeCast().then(c=>{if(!c||gone)return;castReady=true;for(const a of [...Object.values(actors),...crowd,...lots])try{attachAnime(a);}catch(error){console.warn('Anime figure skipped.',error);a.anime?.detach();}lastLooks='';});
 const STAND={x:0,y:0,dx:0,dy:0,moving:false,pose:'stand',facing:0,distance:0};
 function dressActor(actor,key,sex,state,age,year,{elder=false,place,headScale=1,stoop=0,monk=false,cls}={}){
  if(!actor.anime)return;
  const hair=monk?{style:'bald',color:'#26211c'}:hairFor(state,key,sex,age,elder),outfit=monk?monkRobe:key.startsWith('crowd')?neighbourOutfit(state,key,sex,year,place):outfitFor(state,key,sex,age,year,{place,cls}),stamp=JSON.stringify([outfit,hair,elder,headScale,stoop]);
  if(actor.dressStamp===stamp&&actor.undress)return;
  actor.rig.look.headScale=1;actor.rig.look.stoop=0;
  // Clothes bind to a standing figure, wherever this one happens to be in its stride.
  actor.update(STAND,age,1e7,{world:FIGURE,scale:1});actor.undress?.();
  setVisitorTopColour(actor.anime.model()?.material,outfit.top);
  actor.undress=dressPeriod(actor,outfit,{elder,matte:true,hair});actor.dressStamp=stamp;
  actor.rig.look.headScale=headScale;actor.rig.look.stoop=stoop;
 }
 // The Digital Valley figures as they are: their own modelled clothes, with this person's colours.
 function wearOwnClothes(actor,index,age){
  if(!actor.anime)return;const stamp='own'+index;if(actor.dressStamp===stamp)return;
  actor.undress?.();actor.undress=null;actor.rig.look.headScale=1;actor.rig.look.stoop=0;actor.update(STAND,age,1e7,{world:FIGURE,scale:1});
  const model=actor.anime.model();if(model)applyWardrobe(model.material,visitorWardrobe(index,false));actor.dressStamp=stamp;
 }
 // A new chapter re-dresses up to 28 people. Done in one frame that froze a phone for seconds, so
 // the family goes first and the street follows, a few milliseconds of sewing per frame.
 let wardrobe=[];
 function dressNext(){
  const end=performance.now()+6;
  do wardrobe.shift()();while(wardrobe.length&&performance.now()<end);
  lastSignature='';if(wardrobe.length)window.dispatchEvent(new Event('life-stage-art'));
 }
 // Someone new waits out of sight until dressed, so nobody wears the last person's face.
 function fit(seed,a,who,job){const id=seed+who;if(a.who!==id){a.who=id;a.waiting=true;}return ()=>{job();a.waiting=false;};}
 function applyLooks(state,age,here,born,plan,family,time){
  wardrobe=[];
  const hh=household(state.birth),seed=state.seed,withGrandparents=childhoodAway(state.birth,age),year=plan.year;
  const parentAge=n=>age+26+rand(seed,0,n+'-gap')*6;
  for(const name of ['mother','father'])wardrobe.push(fit(seed,actors[name],(withGrandparents?'grand-':'')+name,()=>{const mem=withGrandparents?{sex:name==='mother'?'female':'male',elder:true}:hh[name],from=withGrandparents?here:born,elder=!!mem.elder||parentAge(name)>=60,look=appearance(rand,seed,(withGrandparents?'grand-':'')+name,from,{sex:mem.sex,elder});actors[name].setLook(look);dressActor(actors[name],(withGrandparents?'grand-':'')+name,mem.sex,state,Math.min(90,parentAge(name)),year,{elder,place:plan.place,stoop:elder?.12:0});}));
  const sex=state.intake?.sex??['female','male','intersex'][Math.floor(rand(seed,0,'intake-sex')*3)];
  const look=appearance(rand,seed,'player',born,{sex});
  wardrobe.unshift(fit(seed,actors.player,'player',()=>{actors.player.setLook({...look,shirt:outfitFor(state,'player',sex,age,year,{place:plan.place}).top});dressActor(actors.player,'player',sex,state,age,year,{elder:age>=60,place:plan.place,headScale:headFor(age),stoop:age>=68?.15:age>=60?.08:0});}));
  if(family.partner)wardrobe.push(fit(seed,actors.partner,'partner',()=>{const ps=rand(seed,0,'partner-sex')<.92?(sex==='female'?'male':'female'):sex;actors.partner.setLook(appearance(rand,seed,'partner',here,{sex:ps}));dressActor(actors.partner,'partner',ps,state,age,year,{elder:age>=62,place:plan.place,stoop:age>=68?.12:0});}));
  if(family.child)wardrobe.push(fit(seed,actors.kid,'kid',()=>{const ks=rand(seed,0,'kid-sex')<.5?'female':'male';actors.kid.setLook(appearance(rand,seed,'kid',here,{sex:ks}));dressActor(actors.kid,'kid',ks,state,Math.max(1,family.childAge),year,{place:plan.place,headScale:headFor(family.childAge)});}));
  lotRoster=plan.abroad?[]:lotCast(plan.rung,seed,age);
  lotRoster.forEach((row,i)=>wardrobe.push(fit(seed,lots[i],'lot'+row.rung+row.who,()=>{const a=lots[i],elder=row.age>=60,key='lot'+row.rung+row.who;a.setLook(appearance(rand,seed+row.salt*13,key,here,{sex:row.sex,elder}));dressActor(a,key,row.sex,state,row.dressAge??row.age,year,{elder,place:plan.place,cls:row.cls,headScale:headFor(row.age),stoop:elder?.12:0});})));
  roster=[...crowdRoster(plan),...youthRoster(plan,age)];
  roster.forEach((row,i)=>wardrobe.push(fit(seed,crowd[i],'crowd'+row.salt,()=>{const a=crowd[i];a.setLook(appearance(rand,seed+row.salt,'crowd'+row.salt,here,{sex:row.sex,elder:row.elder}));if(row.youth){if(youthsInOwnClothes(year))wearOwnClothes(a,seed+row.salt*37,row.age);else dressActor(a,'youth'+row.salt,row.sex,state,row.age,year,{place:plan.place});return;}dressActor(a,'crowd'+row.salt,row.sex,state,row.child?10:30,year,{elder:row.elder,place:plan.place,stoop:row.elder?.12:0,monk:row.robe,headScale:row.child?1.2:1});})));
 }
 let roster=[];
 let lost=false;canvas.addEventListener('webglcontextlost',()=>{
  lost=true;
  // A paused scene still needs a frame to select its retained Canvas renderer.
  window.dispatchEvent(new Event('life-stage-art'));
 });
 const hour={sky:new T.Color(),sun:new T.Color(),hs:new T.Color(),hg:new T.Color(),i:1,h:1,el:1,lit:0};
 const focus3=new T.Vector3(),eye=new T.Vector3(),ray=new T.Raycaster(),mood=new T.Color(),shadowM=new T.Matrix4(),shadowScale=new T.Vector3(),sunDir=new T.Vector3();
 const pace=paceWatch(60);let quality=2,calm=0,lastCut='',width=0,height=0,ratio=0,lastLooks='',lastTime=null,shadowStep=null,camReady=false,camSpan=0,lastSignature='',cutTick=0,hidden=new Set();
 const post=createPost(renderer,scene,camera);
 const cam={at:new T.Vector3(),dist:60,span:8},pinAt=new T.Vector3();
 function update(state,age,time,{homeFrame=false,tour=false,pick=null,animating=true,focusSchoolOutcome=false,camera:cameraView="follow"}={}){
  if(lost)throw new Error('Graphics context lost');
  const w=canvas.clientWidth,h=canvas.clientHeight;if(w<2||h<2)return;
  if(w!==width||h!==height||devicePixelRatio!==ratio){width=w;height=h;ratio=devicePixelRatio;post.setSize(w,h,2-quality);camera.aspect=w/h;lastSignature='';}
  const plan=townPlan(state,age),here=plan.regionId,born=regionIdFor(state.birth),family=familyAt(state,age);
  // A move glides across the studio floor; a new life, a reload or reduced motion cuts.
  if(!animating||quietMotion||cameraView!=='follow'||lastSeed!==state.seed){
   if(studio.travelling)studio.cancel();
  }else if(lastHere&&here!==lastHere){
   studio.leave(lastHere,here);
  }
  lastHere=here;lastSeed=state.seed;
  if(mirrored!==!!plan.mirror){mirrored=!!plan.mirror;board.matrix.copy(mirrored?MIRROR:new T.Matrix4());board.matrixWorldNeedsUpdate=true;renderer.shadowMap.needsUpdate=true;shadowStep=null;lastSignature='';}
  if(!world||appliedKey!==plan.key){appliedKey=plan.key;buildWorld(plan);scenery.update(plan);lastLooks='';camReady=false;shadowStep=null;turf.color.set(plan.climate==='cold'?'#e9eef0':plan.palette.ground);trim();contentsKey='';}
  const looks=[appliedKey,state.seed,state.birth?.household,state.intake?.sex,Math.floor(age/5),family.partner,family.child,castReady].join('/');
  if(looks!==lastLooks){lastLooks=looks;applyLooks(state,age,here,born,plan,family,time);}
  if(wardrobe.length)dressNext();
  const label=original.getAttribute('aria-label')??'Your growing world';
  if(canvas.getAttribute('aria-label')!==label)canvas.setAttribute('aria-label',label);
  const context=routineContext(state,age),goal=state.profiles.at(-1)?.profile.aim??'balance',t=((time%60)+60)%60;
  const activity=routine('player',age,time,goal,context),focus=homeFrame?{...activity,x:context.residence.origin[0],y:context.residence.origin[1],moving:false,pose:'eat'}:activity;
  // Cast placement ----------------------------------------------------------------
  const P=plan,manualWork=context.pathway==='vocational'&&age>=15&&age<60;
  let shadowCount=0;
  // Nobody steps out half dressed: a figure waits for its first costume.
  const place=(a,act,opts,y)=>{if(a.waiting||a.anime&&!a.dressStamp||!onBlock(act.x,act.y,-.12)){a.root.visible=false;return;}a.root.visible=true;a.update(act,age,time,{...opts,world:FIGURE});const px=act.x,pz=act.y,fy=y??floorAt(px,pz);a.root.position.y=fy;if(shadowCount<MAX_SHADOWS){const sca=opts.scale??1,len=fy>.1?.55*sca:Math.min(2.2,.6/Math.max(.28,Math.tan(hour.el)))*sca+.25,[sx,sz]=W(sunDir.x,sunDir.z),L=Math.hypot(sx,sz)||1;shadowM.makeRotationY(Math.atan2(-sz,sx));shadowM.scale(shadowScale.set(len*1.3,1,.36*sca));shadowM.setPosition(px-sx/L*len*.5,fy+.012,pz-sz/L*len*.5);decals.setMatrixAt(shadowCount++,shadowM);}};
  const walkEnv=name=>routine(name,age,time,goal,context);
  const parentsHere=here===homeRegion(state.birth,age)||childhoodAway(state.birth,age);
  for(const name of ['mother','father']){const a=actors[name];if(!(parentsHere&&family[name])){a.root.visible=false;continue;}place(a,relabel(walkEnv(name),P,name),{elder:age+28>=60||!!household(state.birth)[name]?.elder||childhoodAway(state.birth,age),scale:1});}
  if(age>=1)place(actors.player,relabel(activity,P,'player'),{elder:age>=60,scale:statureOf(age)});else actors.player.root.visible=false;
  you.visible=age>=1&&actors.player.root.visible;
  // A partner shares the player's mornings and evenings at home; by day they are out.
  const [roomX,roomZ]=context.residence.base,familyHome=context.residence.id==='family';
  if(family.partner&&(t<8||t>=46))place(actors.partner,familyHome?{x:roomX+.82,y:roomZ+2.45,dx:0,dy:0,moving:false,facing:-Math.PI/2,pose:'cook'}:{x:roomX+3.35,y:roomZ+1.95,dx:0,dy:0,moving:false,facing:Math.PI,pose:'rest'},{elder:age>=62,scale:.98});else actors.partner.root.visible=false;
  if(family.child){const a=t*.3;place(actors.kid,{x:roomX+1.2+Math.cos(a)*.22,y:roomZ+2.5+Math.sin(a)*.18,dx:-Math.sin(a),dy:Math.cos(a),distance:t*.2,moving:family.childAge>=1,pose:family.childAge<2?'crawl':family.childAge<4?'toddle':'walk'},{scale:statureOf(family.childAge)});}else actors.kid.root.visible=false;
  crowd.forEach((a,i)=>{const row=roster[i];if(!row){a.root.visible=false;return;}const act=crowdActivity(row,time,P);if(!act){a.root.visible=false;return;}place(a,act,{elder:row.elder,scale:row.youth?statureOf(row.age):row.scale??1},act.moving?(act.x>=7.2&&act.x<=9?CROSS_STREET_SURFACE:STREET_SURFACE):undefined);});
  // The other homes: only the ones the camera can reach are posed.
  lots.forEach((a,i)=>{const row=lotRoster[i],act=row&&!openHomes.find(o=>o.rung===row.rung)?.off&&onBlock(row.lot[0]+1.8,row.lot[1]+1.7,1.8)?lotActivity(row,age,time,P.year):null;if(!act){a.root.visible=false;return;}place(a,act,{elder:row.age>=60,scale:row.who==='young'?statureOf(row.age):1},LOT_FLOOR+lotLift(P,row.rung));});
  // Town objects -------------------------------------------------------------------
  world.rooms.update(state,age,P.lift);world.districts.update(state,age);const mumAtStove=parentsHere&&family.mother&&walkEnv('mother').pose==='cook';world.home.update(state,age,context,time,mumAtStove);
  world.manual.visible=manualWork;world.office.visible=!manualWork&&!P.farm;world.cradle.visible=age<6;world.infant.visible=age<1;world.toys.visible=age>=1&&age<8;world.dog.visible=dogAt(state,age);world.farm.visible=P.farm||P.style==='market';
  for(const [from,g] of world.growth)g.visible=age>=from&&P.style==='market';
  const inside=focus.x>=2.9&&focus.x<=7.1&&focus.y>=2.9&&focus.y<=7.2&&!(context.residence.id!=='family');
  world.shell.group.visible=!inside&&age>=5;
  world.flood.visible=P.flood.water;world.bus.visible=age>=5;if(world.bus.visible){world.bus.position.x=((-6+time*.42)%25+25)%25-6;world.bus.position.z=7.55;world.bus.visible=onBlock(world.bus.position.x+1,world.bus.position.z+.35,-1.1);}
  if(world.dog.visible&&onBlock(2.75,5.2)&&shadowCount<MAX_SHADOWS){shadowM.identity().scale(new T.Vector3(.5,1,.26)).setPosition(2.75,.012,5.2);decals.setMatrixAt(shadowCount++,shadowM);}
  if(world.bus.visible&&shadowCount<MAX_SHADOWS){shadowM.identity().scale(new T.Vector3(2.6,1,1.05)).setPosition(world.bus.position.x+1,.012,world.bus.position.z+.35);decals.setMatrixAt(shadowCount++,shadowM);}
  decals.count=shadowCount;decals.instanceMatrix.needsUpdate=true;
  // Light --------------------------------------------------------------------------
  hourAt(t,hour);
  const palette=currentPalette(),moodName=palette?.name??lifeMoodAt(state,age),chord=palette?.world??MOOD_CHORDS[moodName],hard=palette?.mood==='difficult'||moodName==='difficult';
  scene.background.copy(hour.sky);if(chord?.sky)scene.background.lerp(mood.set(chord.sky),.14);
  // Captions stand on the sky itself, so they take the ink that reads on it.
  {const c=scene.background,ground='#'+c.getHexString(),stage=canvas.closest('.stage');if(stage&&ground!==skyGround){skyGround=ground;stage.style.backgroundColor=ground;}const dark=.2126*c.r+.7152*c.g+.0722*c.b<.21;if(dark!==skyDark){skyDark=dark;stage?.classList.toggle('dark-sky',dark);}}
  sun.color.copy(hour.sun);sun.intensity=hour.i*(hard?.86:1);hemi.color.copy(hour.hs);if(chord?.sky)hemi.color.lerp(mood.set(chord.sky),.2);hemi.groundColor.copy(hour.hg);hemi.intensity=hour.h*(hard?.92:1);
  const phase=Math.min(1,t/48),night=t>=48,az=night?1.9:phase*Math.PI;
  sunDir.set(Math.cos(az)*Math.cos(hour.el),Math.sin(hour.el),.62*Math.sin(az)*Math.cos(hour.el)+.28).normalize();
  // A step of the sun is the only thing that needs a new shadow map; a paused day costs nothing.
  const step=Math.floor(t*2);if(step!==shadowStep){shadowStep=step;const [cx,cz]=W(block.x,block.z),reach=block.size*.78+3;if(sun.shadow.camera.right!==reach){Object.assign(sun.shadow.camera,{left:-reach,right:reach,top:reach,bottom:-reach});sun.shadow.camera.updateProjectionMatrix();}sun.target.position.set(cx,0,cz);sun.position.copy(sun.target.position).addScaledVector(sunDir,70);sun.updateMatrixWorld();sun.target.updateMatrixWorld();renderer.shadowMap.needsUpdate=true;}
  // A low sun would throw the town across the whole table; the shadow there fades as it lengthens.
  table.material.opacity=.2*T.MathUtils.smoothstep(sunDir.y,.45,.85);
  nightGlow.value=hour.lit*.85;glow.intensity=hour.lit*5.5;glow.position.set(context.residence.base[0]+1.4,1.3,context.residence.base[1]+2);if(mumAtStove){glow.position.set(3.45,1,5.8);glow.intensity=Math.max(glow.intensity,2.4+Math.sin(time*19)*.7);}
  // Weather is the place's, drawn around wherever the life is.
  snow.visible=plan.climate==='cold';rain.visible=(world.flood.visible||plan.rainy&&t>=28&&t<40)&&!snow.visible;
  if(snow.visible){snow.position.set(focus.x,0,focus.y);const p=snowGeo.attributes.position.array;for(let i=0;i<600;i++){p[i*3+1]=(9+((i*0.37)%9)-(time*.55+i*.013)%9)%9;p[i*3]=((i*7.31)%24)-12+Math.sin(time*.6+i)*.15;}snowGeo.attributes.position.needsUpdate=true;}
  if(rain.visible){rain.position.set(focus.x,0,focus.y);const p=rainGeo.attributes.position.array;for(let i=0;i<400;i++){const y=(dropY[i]-time*9%9+9)%9;p[i*6+1]=y;p[i*6+4]=y-.38;}rainGeo.attributes.position.needsUpdate=true;}
  // Camera ------------------------------------------------------------------------
  const phone=w<=560;
  const [homeX,homeZ]=context.residence.origin;
  const stop=pick||cameraView==='district'?{kind:'town',x:6.4,z:6.6}
    :cameraView==='home'?{kind:'home',x:homeX,z:homeZ,rung:P.rung}
    :(tour||cameraView==='tour')&&age>=5&&!P.abroad?tourStop(P.rung,time):null;if(stop){const line=stop.kind==='town'?tr('Everyone lives in the same town'):stop.kind==='home'?tr(RUNGS[stop.rung].label)+' · '+tr('You live here'):(c=>tr(c.doing)+' · '+tr(c.home))(lotCaption(stop.rung,age,P.year,time));if(tourLine.textContent!==line)tourLine.textContent=line;}const hideTour=!stop||!!pick||cameraView==='home'||cameraView==='district';if(tourLine.hidden!==hideTour)tourLine.hidden=hideTour;
  const changedView=cam.view!==cameraView;cam.view=cameraView;
  const dt=lastTime===null?1:Math.max(0,Math.min(1,time-lastTime));lastTime=time;
  // The whole town, one house on a visit, or the block this age lives in.
  const next=stop?.kind==='town'?WHOLE:blockFor(age,{x:stop?stop.x:focus.x,z:stop?stop.z:focus.y},stop?{phone,size:phone?6.4:8}:{phone});
  Object.assign(rest,next);
  // An arrival must be framed even while the life clock is held by a decision.
  const ease=camReady&&animating&&!changedView?1-Math.exp(-dt*2.6):1;
  for(const k of ['x','z','size'])block[k]=Math.abs(rest[k]-block[k])<.01?rest[k]:block[k]+(rest[k]-block[k])*ease;
  cutTo();
  const cutNow=[block.x,block.z,block.size].map(v=>Math.round(v*5)).join();if(cutNow!==cutKeyOf){cutKeyOf=cutNow;renderer.shadowMap.needsUpdate=true;shadowStep=null;}
  const at3=(([x,z])=>[x,.5,z])(W(focus.x,focus.y));
  for(const entry of buildings)entry.group.userData.sliver=rest.size<WHOLE.size&&sliver(entry,rest,entry.bounds?.containsPoint(eye.set(...at3))?.42:.8);
  // An open house shows its rooms, so it is either all there or not there.
  for(const home of openHomes){home.off=rest.size<WHOLE.size&&sliver(home,rest,home.whole??.97);home.group.visible=!home.off;}
  world.home.upper.visible=!phone;
  const homeCut=rest.size<WHOLE.size&&!inside&&sliver(world.house,rest,.7);world.house.group.visible=!homeCut;if(homeCut&&context.residence.id==='family')world.rooms.schoolCase.visible=false;
  const wanted=[appliedKey,mirrored,world.house.group.visible,phone,Math.floor(age/5),...[rest.x,rest.z,rest.size].map(v=>Math.round(v*4))].join();
  if(wanted!==contentsKey){contentsKey=wanted;clearEdges(rest,[at3[0],at3[2]]);const shown=buildings.map(b=>b.group.visible);buildings.forEach(b=>{if(b.group.userData.sliver)b.group.visible=false;});contents=measure(rest);buildings.forEach((b,i)=>{b.group.visible=shown[i];});}
  const bounds=canvas.getBoundingClientRect(),axes=viewAxes(VIEW.toArray()),lens={width:w,height:h,fov:FOV},panels=panelsOver(),fitted0=pick||bounds.width<2?fitCamera(contents,axes,{x0:0,y0:0,x1:w,y1:h},lens):fitBeside(contents,axes,bounds,panels,{...lens,centred:innerWidth>=1000&&!document.querySelector('.decision-dialog[open],.show-ending-world')}),fitted=phone&&!pick?fillTallArea(fitted0,contents,axes,clearArea(bounds,panels),lens):fitted0;
  const shift=camReady&&(w!==cam.w||h!==cam.h)?1:ease;cam.w=w;cam.h=h;camReady=true;
  cam.dist+=(fitted.dist-cam.dist)*shift;cam.at.lerp(eye.set(...fitted.target),shift);cam.span=cam.dist*2*Math.tan(T.MathUtils.degToRad(FOV/2));
  focus3.copy(cam.at);let dist=cam.dist;
  const glide=studio.step();if(glide){const [dx,dz]=W(glide.dx,glide.dz);focus3.x+=dx;focus3.z+=dz;dist+=glide.rise/2/Math.tan(T.MathUtils.degToRad(FOV/2));}
  eye.copy(focus3).addScaledVector(VIEW,dist);camera.position.copy(eye);camera.near=Math.max(1,dist-40);camera.far=dist+(glide?glide.far:60);camera.lookAt(focus3);camera.updateProjectionMatrix();
  // Cutaways keep the protagonist readable through foreground buildings.
  scene.updateMatrixWorld();camera.updateMatrixWorld(true);
  // The arrowhead rests just above the head itself, so sitting, lying and growing all carry it along.
  if(you.visible){
   const head=actors.player.anime?.model()?.bones?.head??actors.player.anchors.head;
   you.position.setFromMatrixPosition(head.matrixWorld);you.position.y+=FIGURE*.3*Math.max(.7,statureOf(age))+.08;
   you.quaternion.copy(camera.quaternion);you.scale.setScalar(.65*Math.max(1,cam.span/h*46));you.updateMatrixWorld(true);
  }
  // Where each house sits on the screen, for the labels the birth form puts over them.
  if(pick){const H=h;pick([{rung:P.rung,x:5,z:4.8},...othersOf(P.rung).map(({rung,lot})=>({rung,x:lot[0]+lot[2]/2,z:lot[1]+lot[3]/2}))].map(h=>{const [px,pz]=W(h.x,h.z),v=pinAt.set(px,2.8,pz).project(camera);return {rung:h.rung,x:(v.x+1)/2*w,y:(1-v.y)/2*H};}));}
  if(age>=1&&(changedView||cutTick++%4===0||!hidden.size)){const open=stop?.kind==='town'?[...new Set(lotRoster.map(r=>r.lot))].map(([x,z,w,d])=>anchorAt(x+w/2,z+d/2)):(stop?.kind==='lot'||stop?.kind==='home')?[[-1.4,-1.3],[1.4,-1.3],[-1.4,1.3],[1.4,1.3],[0,0]].map(([a,e])=>anchorAt(stop.x+a,stop.z+e)):Object.values(actors.player.anchors);hidden=obscuringBuildings(camera,open,buildings.map(b=>b.group),ray);}
  const cutKey=[...hidden].map(g=>buildings.findIndex(b=>b.group===g)).sort().join();if(cutKey!==lastCut){lastCut=cutKey;renderer.shadowMap.needsUpdate=true;}
  // A building in the way is lifted off the board; its slab stays.
  for(const entry of buildings){const off=entry.group.userData.sliver||age>=1&&hidden.has(entry.group);for(const material of surfacesOf(entry))material.visible=!off;}
  // A phone that cannot hold the frame rate gives up sharpness before it gives up motion.
  const verdict=animating?pace(performance.now()):null;if(verdict==='slow'&&quality>0){quality--;width=0;}else if(verdict==='easy'&&quality<2&&++calm>=4){quality++;calm=0;width=0;}
  // Nothing moved: keep the last picture, spend nothing.
  const signature=[w,h,time,age,plan.key,moodName,block.x.toFixed(2),block.z.toFixed(2),block.size.toFixed(2),...cam.at.toArray().map(v=>v.toFixed(3)),cam.dist.toFixed(2),cameraView,cutKey,family.partner].join('|');
  if(signature===lastSignature&&!renderer.shadowMap.needsUpdate)return;lastSignature=signature;
  post.setNight(hour.lit);post.render(animating?undefined:0);
 }
 return {canvas,update,memory:()=>({...renderer.info.memory,frame:renderer.info.render.frame,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,programs:renderer.info.programs?.length}),dispose(){gone=true;disposeWorld();scenery.dispose();for(const a of [...Object.values(actors),...crowd,...lots]){a.undress?.();a.anime?.detach();}tourLine.remove();post.dispose();disposeScene(scene,renderer,canvas);}};
 }catch(error){disposeScene(scene,renderer,canvas);throw error;}
}
function drawBus(b,plan){
 const {marks,year,palette,abroad,place}=plan,body=palette.accent,rubber='#23282a',steel='#7a7f7e',style=place.style;
 const wheels=len=>{for(const a of [.3,len-.55])for(const e of [.02,.86])b.box(a,e,0,.25,.02,.25,rubber);};
 if(abroad&&style==='brick'){b.box(0,.02,.1,2.8,.86,1.6,'#b23a2e');for(const y of [.72,1.25])b.box(.15,.88,y,2.5,.012,.26,'#2f3a40');wheels(2.8);return;}
 if(abroad){b.box(0,.02,.12,2.6,.86,.9,'#e2ded2');b.box(.15,.88,.52,2.3,.012,.32,'#47586a');wheels(2.6);return;}
 if(!marks.pickup&&!marks.concrete){b.box(0,.14,.18,1.5,.62,.4,'#7a5a42');b.gable(.05,.14,.66,1.4,.62,.12,'#7a6e5f',{over:.04,along:'x'});wheels(1.5);return;}
 // A covered pickup-bus, the provincial workhorse; a blue-and-cream city bus in later Bangkok.
 const len=2.2,c=year<1990?'#3f6f8a':body;b.box(0,.04,.14,len,.84,.3,c);b.box(1.55,.08,.44,.6,.76,.26,'#5a6e72');b.box(1.52,.04,.7,.66,.84,.04,c);for(const a of [.05,.6,1.2])for(const e of [.06,.82])b.box(a,e,.44,.04,.04,.42,steel);b.box(-.02,.02,.86,1.32,.88,.04,c);wheels(len);
}
const headFor=age=>age<3?1.42:age<7?1.3:age<12?1.18:age<16?1.08:1;
// Children are not small adults: this is stature as a share of an adult's.
export const statureOf=age=>age<1?.42:age>=18?1:Math.min(1,.5+age*.03-Math.max(0,age-12)*.002+(age>=12?.03:0));
// What a routine calls 'work' depends on where and when the work is.
function relabel(a,plan,name){
 if(a.moving)return a;
 if(a.pose==='work'&&plan.farm)return {...a,pose:name==='father'?'farm':'mend'};
 if(a.pose==='work'&&plan.style==='market'&&plan.year<1985)return {...a,pose:'sell'};
 if(a.pose==='trade')return {...a,pose:'sell'};
 return a;
}
function disposeScene(scene,renderer,canvas){
 const geometries=new Set(),materials=new Set(),textures=new Set();
 scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const material of (Array.isArray(o.material)?o.material:[o.material]).filter(Boolean)){materials.add(material);for(const value of Object.values(material))if(value?.isTexture)textures.add(value);}});
 for(const value of textures)value.dispose();for(const value of materials)value.dispose();for(const value of geometries)value.dispose();renderer.dispose();canvas.remove();
}
export function obscuringBuildings(camera,anchors,groups,ray=new T.Raycaster()){
 const hidden=new Set();
 for(const anchor of anchors){
  const aim=anchor.getWorldPosition(new T.Vector3()),screen=aim.clone().project(camera);
  for(const group of groups){const b=group.userData.cutawayBounds;if(!b)continue;let visible=true;for(let node=group;node;node=node.parent)visible&&=node.visible;if(visible&&aim.x>=b.x&&aim.x<=b.x+b.w&&aim.z>=b.z&&aim.z<=b.z+b.d)hidden.add(group);}
  ray.setFromCamera(screen,camera);ray.far=ray.ray.origin.distanceTo(aim)-.1;
  for(const hit of ray.intersectObjects(groups,true)){
   let node=hit.object,building=null,visible=true;
   while(node){visible&&=node.visible;if(!building&&node.userData.building)building=node;node=node.parent;}
   if(visible&&building)hidden.add(building);
  }
 }
 return hidden;
}
