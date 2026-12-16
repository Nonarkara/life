import * as T from 'three';
import {illustratedMaterial,inkOutline,faceTexture} from './art-direction.js';
// All poses are presentation only. One simulation clock supplies time.
// Bodies differ by sex, build, height, skin, hair and clothing; every option is
// built once and shown or recoloured by setLook, so a look change costs nothing.
const ACTIVITY_KEYS=['x','y','dx','dy','pose','moving','facing','distance'];
// Everyone is built from the same few round parts, so each size is made once.
const balls=new Map(),ballOf=r=>{if(!balls.has(r))balls.set(r,new T.SphereGeometry(r,22,16));return balls.get(r);};
function placeIfSeen(force){if(this.visible)T.Object3D.prototype.updateMatrixWorld.call(this,force);}
export const HAIR_STYLES=['short','crop','side','long','bob','bun','ponytail'];
export function createCharacter({shirt='#bd914d',skin='#b88b69',hair='#323b34',height=1,sex='male',hairStyle,build=1,bottom='#364744',skirt,plain=false}={}){
 const root=new T.Group(),body=new T.Group();body.rotation.order='YXZ';root.add(body);
 const material=color=>plain?new T.MeshLambertMaterial({color}):illustratedMaterial(color,{character:true});
 const cloth=material(shirt),flesh=material(skin),trousers=material(bottom),shoe=material('#253733'),hairMat=material(hair),paper=material('#efe6d3'),skirtMat=material(bottom);
 const mesh=(g,m,parent,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;};
 const sphere=(r,m,parent,x,y,z,sx=1,sy=1,sz=1)=>{const o=mesh(ballOf(r),m,parent,x,y,z);o.scale.set(sx,sy,sz);return o;};
 const torso=sphere(.26,cloth,body,0,1.09,0,.88,1.08,.52);
 const hips=sphere(.2,trousers,body,0,.86,0,1,.55,.62);
 mesh(new T.CylinderGeometry(.06,.07,.1,12),flesh,body,0,1.41,0);
 // Illustrated proportions: a slightly larger head so a drawn face reads at game distance.
 const head=new T.Group();head.position.set(0,1.62,0);head.scale.setScalar(1.0);body.add(head);
 const headMat=material(skin);headMat.map=null;sphere(.13,headMat,head,0,0,0,.88,1.08,.86);
 for(const x of [-.132,.132])sphere(.025,flesh,head,x,-.005,0,.55,1,.75);

 // The face is drawn onto the head (see faceTexture); expressions swap the texture.
 let expression='';
 const brows=[],lips={visible:false};
 // Hair styles share one material; each is a small group shown by name.
 const hairCap=sphere(.151,hairMat,head,0,.065,-.015,.9,.68,.87);
 const styles={};const style=name=>{const g=new T.Group();head.add(g);styles[name]=g;return g;};
 style('short');style('crop');
 sphere(.06,hairMat,style('side'),.06,.13,.04,1.4,.5,1);
 {const g=style('long');mesh(new T.BoxGeometry(.27,.36,.06),hairMat,g,0,-.12,-.115);for(const x of [-.125,.125])mesh(new T.BoxGeometry(.04,.26,.13),hairMat,g,x,-.06,-.03);}
 {const g=style('bob');for(const x of [-.13,.13])mesh(new T.BoxGeometry(.045,.17,.2),hairMat,g,x,-.02,-.015);mesh(new T.BoxGeometry(.27,.17,.05),hairMat,g,0,-.02,-.12);}
 sphere(.075,hairMat,style('bun'),0,.11,-.14);
 {const g=style('ponytail');sphere(.05,hairMat,g,0,.06,-.16);sphere(.045,hairMat,g,0,-.1,-.18,.8,2.2,.8);}
 function limb(x,y,length,lowerLength,m){
  const pivot=new T.Group();pivot.position.set(x,y,0);body.add(pivot);
  mesh(new T.CylinderGeometry(.058,.048,length,12),m,pivot,0,-length/2,0);
  const bend=new T.Group();bend.position.y=-length;pivot.add(bend);
  mesh(new T.CylinderGeometry(.048,.038,lowerLength,12),m,bend,0,-lowerLength/2,0);
  return {pivot,bend,length:lowerLength};
 }
 const legs=[limb(-.1,.84,.39,.39,trousers),limb(.1,.84,.39,.39,trousers)];
 for(const leg of legs){mesh(new T.BoxGeometry(.115,.065,.21),shoe,leg.bend,0,-.39,.05);mesh(new T.BoxGeometry(.12,.018,.215),material('#66736a'),leg.bend,0,-.421,.05);}
 // A skirt or pha sin hangs from the hips; seated, it folds forward over the lap.
 const skirtGroup=new T.Group();skirtGroup.position.set(0,.9,0);body.add(skirtGroup);
 const skirtMesh=mesh(new T.CylinderGeometry(.19,.27,.5,18,1,true),skirtMat,skirtGroup,0,-.25,0);skirtMesh.material.side=T.DoubleSide;
 // Cold places add a coat hem, a scarf and a knit hat over whatever is worn.
 const coatGroup=new T.Group();coatGroup.position.set(0,1.02,0);body.add(coatGroup);const coatMesh=mesh(new T.CylinderGeometry(.24,.3,.62,18,1,true),cloth,coatGroup,0,-.31,0);coatMesh.material=cloth;
 const scarfMat=material('#a5533f'),scarf=mesh(new T.TorusGeometry(.085,.035,8,18),scarfMat,body,0,1.36,0);scarf.rotation.x=Math.PI/2;
 const hat=sphere(.158,scarfMat,head,0,.08,-.01,.95,.62,.92);
 // A small collar, lapels and belt clarify the torso and waist at close camera scale.
 mesh(new T.BoxGeometry(.14,.03,.065),paper,body,0,1.345,.105);
 for(const x of [-.055,.055]){const lapel=mesh(new T.BoxGeometry(.045,.09,.02),paper,body,x,1.295,.125);lapel.rotation.z=x<0?-.32:.32;}
 mesh(new T.CylinderGeometry(.192,.198,.042,16),shoe,body,0,.92,0);
 mesh(new T.BoxGeometry(.055,.046,.02),paper,body,0,.92,.122);
 const arms=[limb(-.24,1.29,.28,.26,cloth),limb(.24,1.29,.28,.26,cloth)],limbs=[...legs,...arms];
 for(const arm of arms){mesh(new T.CylinderGeometry(.052,.054,.038,12),paper,arm.pivot,0,-.26,0);arm.bend.children[0].material=flesh;sphere(.049,flesh,arm.bend,0,-.27,0);}
 // The drawn body, before any prop: an anime figure may stand in for exactly these meshes.
 const bodyParts=[];body.traverse(o=>{if(o.isMesh)bodyParts.push(o);});
 const book=new T.Group();body.add(book);book.position.set(0,1.02,.34);
 mesh(new T.BoxGeometry(.3,.025,.2),material('#8e4e43'),book);mesh(new T.BoxGeometry(.28,.012,.185),paper,book,0,.02,0);
 const cup=mesh(new T.CylinderGeometry(.045,.035,.09,16),paper,body,.22,1.06,.28);
 const tool=mesh(new T.BoxGeometry(.035,.24,.035),material('#927451'),arms[1].bend,0,-.26,.055);
 const hammerHead=mesh(new T.BoxGeometry(.13,.055,.055),material('#727b70'),tool,0,.1,0);
 const can=new T.Group();body.add(can);can.position.set(.3,.77,.2);
 mesh(new T.CylinderGeometry(.09,.08,.16,16),material('#6f897b'),can);
 const spout=mesh(new T.CylinderGeometry(.018,.024,.2,8),material('#6f897b'),can,-.13,.01,.04);spout.rotation.z=1.1;
 const ball=mesh(new T.SphereGeometry(.13,20,14),paper,root,.35,.13,.4);
 const ballStripe=mesh(new T.TorusGeometry(.131,.012,6,24),shoe,ball);ballStripe.rotation.x=.7;
 const bike=new T.Group();body.add(bike);bike.visible=false;
 for(const z of [-.34,.34]){
  const w=mesh(new T.TorusGeometry(.22,.028,8,20),shoe,bike,0,.24,z);w.rotation.y=Math.PI/2;
  const hub=mesh(new T.CylinderGeometry(.03,.03,.05,8),paper,bike,0,.24,z);hub.rotation.z=Math.PI/2;
 }
 const frameMat=material('#a5533f');
 const topTube=mesh(new T.CylinderGeometry(.018,.018,.52,8),frameMat,bike,0,.48,0);topTube.rotation.x=Math.PI/2;
 const downTube=mesh(new T.CylinderGeometry(.02,.02,.52,8),frameMat,bike,0,.36,.08);downTube.rotation.x=1.05;
 const seatPost=mesh(new T.CylinderGeometry(.018,.018,.42,8),frameMat,bike,0,.42,-.18);seatPost.rotation.x=-.22;
 mesh(new T.BoxGeometry(.11,.035,.18),shoe,bike,0,.62,-.21);
 const fork=mesh(new T.CylinderGeometry(.018,.018,.48,8),frameMat,bike,0,.46,.3);fork.rotation.x=-.2;
 const bars=mesh(new T.CylinderGeometry(.016,.016,.38,8),paper,bike,0,.68,.26);bars.rotation.z=Math.PI/2;
 const look={sex,hair,hairStyle:hairStyle??(sex==='female'?'long':'short'),build,height,skirt:skirt??false};
 // Shoulders, hips and stature carry sex and build; intersex sits between.
 let lookVersion=0;
 function setLook(next={}){
  lookVersion++;
  Object.assign(look,Object.fromEntries(Object.entries(next).filter(([,v])=>v!==undefined)));
  if(next.shirt)cloth.color.set(next.shirt);if(next.skin){flesh.color.set(next.skin);headMat.color.set(next.skin);}if(next.bottom){trousers.color.set(next.bottom);skirtMat.color.set(next.bottom);}
  if(next.hair&&!look.greyed)hairMat.color.set(next.hair);
  const shoulder=look.sex==='female'?.76:look.sex==='male'?1:.86,hip=look.sex==='female'?1.18:look.sex==='male'?.9:1.04;
  torso.scale.set(shoulder*look.build,1.08,.52*(look.sex==='female'?1.06:1));hips.scale.set(hip*look.build,.55,.62);
  for(const arm of arms)arm.pivot.position.x=Math.sign(arm.pivot.position.x)*.27*shoulder*look.build;
  for(const [name,g]of Object.entries(styles))g.visible=name===look.hairStyle;
  hairCap.scale.set(look.hairStyle==='crop'?.88:.9,look.hairStyle==='crop'?.55:.68,.87);
  expression='';
  skirtGroup.visible=!!look.skirt&&!look.coat;coatGroup.visible=!!look.coat;scarf.visible=!!look.scarf;hat.visible=!!look.hat;if(next.scarfColor)scarfMat.color.set(next.scarfColor);
  torso.scale.x*=look.coat?1.12:look.sweater?1.05:1;
 }
 setLook();
 if(!plain){inkOutline(body);inkOutline(ball);}
 // Overlapping action: the ponytail and long hair trail behind the head.
 const trailing=[styles.ponytail,styles.long];
 let previousTime=null,previousAge,previousElder,previousScale,previousLook;
 const previousActivity={},oldJoints=new Float64Array(limbs.length*2);
 function update(activity,age,time,{elder=false,scale=1,world=1}={}){
  // A redraw at the same simulation instant must not finish a half-settled pose.
  // A changed chapter/activity/look still updates, even while the clock is held.
  let unchanged=true;for(const key of ACTIVITY_KEYS)if(activity[key]!==previousActivity[key]){unchanged=false;break;}
  if(time===previousTime&&age===previousAge&&elder===previousElder&&scale===previousScale&&lookVersion===previousLook&&unchanged)return;
  for(const key of ACTIVITY_KEYS)previousActivity[key]=activity[key];
  previousAge=age;previousElder=elder;previousScale=scale;previousLook=lookVersion;
  const dt=previousTime===null?0:time-previousTime,blend=dt>0&&dt<1?1-Math.exp(-dt*8):1;previousTime=time;
  const oldFacing=body.rotation.y,oldHeight=body.position.y;
  for(let i=0;i<limbs.length;i++){oldJoints[i*2]=limbs[i].pivot.rotation.x;oldJoints[i*2+1]=limbs[i].bend.rotation.x;}
  const a=activity,walking=a.moving,pose=a.pose,ordinaryWalk=walking&&pose==='walk';
  // One complete adult walk cycle advances 1.05 world units. Ride/crawl retain
  // their own authored cadence; the longer-legged anime cast needs a quiet walk.
  const stride=(ordinaryWalk?1.05:.65)*scale*world*(world===1?1:look.height),cycle=(a.distance??time*.7)*Math.PI*2/stride,step=Math.sin(cycle);
  root.position.set(a.x,0,a.y);root.scale.setScalar(look.height*scale*world);
  // The swimmer stays aligned with the basin while entering from its narrow pier.
  const target=pose==='swim'?Math.PI/2:walking?Math.atan2(a.dx,a.dy):pose==='care'?-2.3:a.facing??0;
  body.rotation.y=target;
  // Quiet weight transfer for walking; other activities retain their own motion.
  const contact=Math.abs(Math.cos(cycle));
  body.position.y=ordinaryWalk?-.84*(1-Math.cos(step*.30)):walking?(.015+Math.abs(step)*.025):0;body.rotation.z=walking?step*(ordinaryWalk?.012:.025):0;body.rotation.x=walking?(ordinaryWalk?.015:.04):0;
  body.scale.set(ordinaryWalk?1:walking?1+contact*.018:1,ordinaryWalk?1:walking?1-contact*.03:1+Math.sin(time*2.1)*.008,ordinaryWalk?1:walking?1+contact*.018:1);
  head.rotation.set(0,0,0);torso.rotation.set(0,0,0);
  for(const limb of limbs){limb.pivot.rotation.set(0,0,0);limb.bend.rotation.set(0,0,0);}
  for(let i=0;i<2;i++){const sign=i===0?1:-1;legs[i].pivot.rotation.x=walking?step*(ordinaryWalk?.30:.55)*sign:0;legs[i].bend.rotation.x=walking?Math.max(0,-Math.cos(cycle)*sign)*(ordinaryWalk?.48:.75):0;
   // Arms swing opposite the legs, the elbow lagging behind the shoulder; never mirrored at rest.
   arms[i].pivot.rotation.x=walking?-step*(ordinaryWalk?.22:.5)*sign:(i===0?.06:-.04)+Math.sin(time*1.3+i)*.02;arms[i].bend.rotation.x=walking?(ordinaryWalk?-.15:-.25)-Math.max(0,Math.sin(cycle*sign+.6))*(ordinaryWalk?.12:.3):-.12;arms[i].pivot.rotation.z=sign*(i===0?.08:.12);}
  head.rotation.y=walking?-step*(ordinaryWalk?.03:.06):Math.sin(time*.5)*.05;
  book.visible=['study','draw','rest'].includes(pose);cup.visible=pose==='eat';cup.position.set(.22,1.06,.28);tool.visible=['draw','craft'].includes(pose);hammerHead.visible=pose==='craft';can.visible=pose==='garden';ball.visible=['play','exercise'].includes(pose);bike.visible=pose==='ride';
  if(['rest','eat','study','work','recover','sit'].includes(pose)&&!walking){
   body.position.y=-.38+(scale<.9?.46*(1/scale-1):0);for(const leg of legs){leg.pivot.rotation.x=-1.45;leg.bend.rotation.x=1.45;}
   for(const arm of arms){arm.pivot.rotation.x=-.65;arm.bend.rotation.x=-.7;}
   head.rotation.x=pose==='rest'?.16:.22;
  }
  if(pose==='eat'){cup.position.y=1.18;for(const arm of arms){arm.pivot.rotation.x=-.9;arm.bend.rotation.x=-.8;}}
  if(pose==='recover'){
   // The hand comes to rest as the head dips. Both silhouettes also read at a held frame.
   const settle=1-Math.exp(-Math.max(0,time%60)*2);
   body.rotation.x=.29+settle*.07;
   body.rotation.z=-.14;
   head.rotation.x=.42;
   head.rotation.z=.34;
   arms[0].pivot.rotation.x=-.68;
   arms[0].pivot.rotation.z=-.33;
   arms[0].bend.rotation.x=-2.06;
   arms[1].pivot.rotation.x=-1.2;
   arms[1].bend.rotation.x=-.25;
  }
  if(pose==='work'){arms[0].bend.rotation.x=-.7+Math.sin(time*7)*.12;arms[1].bend.rotation.x=-.7+Math.cos(time*6)*.12;}
  if(pose==='study'){head.rotation.x=.28;arms[1].bend.rotation.x=-.8+Math.sin(time*2)*.1;}
  if(pose==='draw'){arms[1].pivot.rotation.x=-.8+Math.sin(time*3)*.1;}
  if(pose==='craft'){arms[1].pivot.rotation.x=-.7+Math.sin(time*3)*.35;arms[1].bend.rotation.x=-.5;}
  if(pose==='trade'){for(const arm of arms){arm.pivot.rotation.x=-.6;arm.bend.rotation.x=-.4;}head.rotation.y=.1;}
  if(pose==='care'){for(const arm of arms){arm.pivot.rotation.x=-.8;arm.bend.rotation.x=-.6;}head.rotation.x=.3;}
  if(pose==='garden'){body.rotation.x=.13;arms[1].pivot.rotation.x=-.4;can.rotation.z=.25+Math.sin(time)*.08;}
  if(pose==='ride'){body.position.y=.06;body.rotation.x=.18;for(let i=0;i<2;i++){const p=cycle+i*Math.PI;legs[i].pivot.rotation.x=-.75+Math.sin(p)*.45;legs[i].bend.rotation.x=.85+Math.cos(p)*.35;arms[i].pivot.rotation.x=-.82;arms[i].bend.rotation.x=-.22;arms[i].pivot.rotation.z=(i===0?1:-1)*.12;}head.rotation.x=-.12;head.rotation.y=0;}
  if(pose==='swim'){body.position.y=-.12+Math.sin(time*3)*.025;body.rotation.x=1.32;body.rotation.z=0;head.rotation.x=-1.05;head.rotation.y=0;for(let i=0;i<2;i++){const sign=i===0?1:-1,s=Math.sin(time*3.2+i*Math.PI);arms[i].pivot.rotation.x=-1.35+s*.55;arms[i].bend.rotation.x=-.25;legs[i].pivot.rotation.x=s*.28*sign;legs[i].bend.rotation.x=.25;}}
  if(pose==='fall'){const phase=(time%6)/6,down=phase<.45?Math.min(1,phase/.25):Math.max(0,1-(phase-.45)/.35);body.position.y=-.58*down;body.rotation.x=.95*down;body.rotation.z=.18*down;head.rotation.x=-.45*down;head.rotation.y=0;for(let i=0;i<2;i++){legs[i].pivot.rotation.x=-.85*down;legs[i].bend.rotation.x=1.1*down;arms[i].pivot.rotation.x=-1.1*down;arms[i].bend.rotation.x=-.35*(1-down);}}
  if(ball.visible){ball.position.set(.3+Math.sin(time*2)*.18,.14+Math.abs(Math.sin(time*2))*.12,.45);legs[1].pivot.rotation.x=Math.sin(time*2)*.3;arms[0].pivot.rotation.z=.2;}
  if(pose==='carry'&&walking){for(let i=0;i<2;i++){const sign=i===0?1:-1;arms[i].pivot.rotation.x=-1.5;arms[i].bend.rotation.x=-1.2;arms[i].pivot.rotation.z=sign*.1;legs[i].pivot.rotation.x=step*.26*sign;legs[i].bend.rotation.x=Math.max(0,-Math.cos(cycle)*sign)*.42;}body.position.y=-.84*(1-Math.cos(step*.26));}
  if(pose==='sell'){for(const arm of arms){arm.pivot.rotation.x=-.7;arm.bend.rotation.x=-.55;}arms[1].pivot.rotation.x=-.55+Math.sin(time*1.7)*.28;head.rotation.y=Math.sin(time*.8)*.3;}
  if(pose==='bow'){const k=(Math.sin(time*.7)+1)/2;body.position.y=-.5;body.rotation.x=.12+k*.5;for(const leg of legs){leg.pivot.rotation.x=-.2;leg.bend.rotation.x=2.2;}for(const arm of arms){arm.pivot.rotation.x=-1.25;arm.bend.rotation.x=-1.55;}head.rotation.x=k*.18;}
  if(pose==='farm'){const s=Math.sin(time*1.6);body.rotation.x=.55+s*.1;body.position.y=-.08;for(let i=0;i<2;i++){legs[i].pivot.rotation.x=-.25;legs[i].bend.rotation.x=.45;arms[i].pivot.rotation.x=-.95+(i?s:-s)*.28;arms[i].bend.rotation.x=-.25;}head.rotation.x=-.3;}
  if(pose==='mend'){body.position.y=-.5;body.rotation.x=.25;for(const leg of legs){leg.pivot.rotation.x=-1.75;leg.bend.rotation.x=2;}for(let i=0;i<2;i++){arms[i].pivot.rotation.x=-.8+Math.sin(time*3+i*2)*.1;arms[i].bend.rotation.x=-.8;}head.rotation.x=.35;}
  if(pose==='squat'){body.position.y=-.5;body.rotation.x=.1;for(const leg of legs){leg.pivot.rotation.x=-1.85;leg.bend.rotation.x=2.1;}for(const arm of arms){arm.pivot.rotation.x=-.75;arm.bend.rotation.x=-.5;}head.rotation.x=.08+Math.sin(time*.5)*.04;}
  if(pose==='wash'){body.position.y=-.5;body.rotation.x=.42+Math.sin(time*2.6)*.05;for(const leg of legs){leg.pivot.rotation.x=-1.8;leg.bend.rotation.x=2.1;}for(let i=0;i<2;i++){arms[i].pivot.rotation.x=-.9+Math.sin(time*5+i*3)*.2;arms[i].bend.rotation.x=-.2;}head.rotation.x=.3;}
  if(pose==='sweep'){const s=Math.sin(time*2.2);body.rotation.x=.22;for(let i=0;i<2;i++){arms[i].pivot.rotation.x=-.65+s*.25;arms[i].bend.rotation.x=-.45;}head.rotation.x=.2;}
  if(pose==='phone'){arms[1].pivot.rotation.x=-1.1;arms[1].bend.rotation.x=-1.3;arms[0].pivot.rotation.x=.04;head.rotation.x=.3;}
  if(pose==='crawl'){body.rotation.x=1.25;body.position.y=-.02;head.rotation.x=-1;for(let i=0;i<2;i++){const sign=i===0?1:-1,s=Math.sin(cycle)*sign;arms[i].pivot.rotation.x=-1.25+s*.3;arms[i].bend.rotation.x=0;legs[i].pivot.rotation.x=-.35-s*.3;legs[i].bend.rotation.x=1.55;}}
  if(pose==='toddle'){for(let i=0;i<2;i++){const sign=i===0?1:-1;arms[i].pivot.rotation.z=sign*.55;arms[i].pivot.rotation.x=-.4;legs[i].pivot.rotation.x=Math.sin(cycle*1.6)*.32*sign;legs[i].bend.rotation.x=0;}body.rotation.z=Math.sin(cycle*1.6)*.07;}
  if(pose==='cook'){for(const arm of arms){arm.pivot.rotation.x=-.95;arm.bend.rotation.x=-.45;}arms[1].pivot.rotation.z=-.2+Math.sin(time*4)*.15;head.rotation.x=.32;cup.visible=true;cup.position.set(-.05,1.02,.42);}
  if(pose==='floor'){body.position.y=-.72;for(const leg of legs){leg.pivot.rotation.x=-1.5;leg.bend.rotation.x=.15;}for(const arm of arms){arm.pivot.rotation.x=-.55;arm.bend.rotation.x=-.6;}head.rotation.x=.25;book.visible=age>=6;ball.visible=age<6;if(ball.visible)ball.position.set(.05,.13,.55);}
  // Held activity poses settle into place; turning takes the shortest arc.
  body.rotation.y=oldFacing+Math.atan2(Math.sin(body.rotation.y-oldFacing),Math.cos(body.rotation.y-oldFacing))*blend;
  body.position.y=oldHeight+(body.position.y-oldHeight)*blend;
  for(let i=0;i<limbs.length;i++){const l=limbs[i];l.pivot.rotation.x=oldJoints[i*2]+(l.pivot.rotation.x-oldJoints[i*2])*blend;l.bend.rotation.x=oldJoints[i*2+1]+(l.bend.rotation.x-oldJoints[i*2+1])*blend;}
  coatGroup.rotation.x=legs[0].pivot.rotation.x<-1?-1.1:0;skirtGroup.rotation.x=legs[0].pivot.rotation.x<-1?-1.25:0;skirtGroup.scale.y=legs[0].pivot.rotation.x<-1?.62:1;
  for(const g of trailing)if(g?.visible){g.rotation.x=walking?.18+Math.sin(cycle-1.1)*.12:Math.sin(time*1.4)*.03;}
  // Expression follows the activity: rest closes the eyes, shared moments smile, tasks focus.
  const want=['rest','recover'].includes(pose)&&!walking?'closed':['eat','play','floor','trade','care','toddle','crawl','ride','swim','sell'].includes(pose)?'smile':['study','work','draw','craft','cook','garden','fall','farm','mend'].includes(pose)?'focus':'calm';
  if(want!==expression){expression=want;const tex=faceTexture(want,{lashes:look.sex==='female',elder});if(tex){headMat.map=tex;headMat.needsUpdate=true;}}
  if(elder){body.rotation.x+=look.stoop?.0:.06;if(!look.greyed){look.greyed=true;hairMat.color.set('#b4b6ae');}}else if(look.greyed){look.greyed=false;hairMat.color.set(look.hair);}
 }
 // Most of a figure is usually out of sight: props it is not holding, the drawn body under a
 // costume, whole people who are elsewhere. Nothing hidden needs a place until it is shown.
 body.traverse(o=>{o.updateMatrixWorld=placeIfSeen;});root.updateMatrixWorld=function(force){if(this.visible||force)T.Object3D.prototype.updateMatrixWorld.call(this,force);};
 return {root,update,setLook,anchors:{head,torso},rig:{body,head,legs,arms,bodyParts,look}};
}
