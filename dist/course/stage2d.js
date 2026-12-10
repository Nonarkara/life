// The painted stage: hand-drawn cel plates, drawn figures, and cuts between them.
//
// This replaces the isometric diorama as the world's face without touching the
// simulation. The routine still decides who is where and what they are doing;
// this module only decides how that moment is drawn. It never spends money,
// awards skill, or advances time.
import {routine,routineContext,routineCaption} from './routines.js';
import {flagsOf,rand} from './sim.js';
import {birthYearOf} from './thai-history.js';
import {recordedFinance} from './locations.js';
import {netWorth} from './finance.js';
import {homeCast} from './presentation-state.js';
import {travelFrame,anchoredPlateFrame} from './painted-camera.js';
import {regionAt,REGIONS,household,region} from './regions.js';
import {preferences,t} from './i18n.js';
import {rungAt} from './housing-ladder.js';
import {agedImage,redressedImage} from './aging.js';
import {outfitFor} from './moment-plan.js';
import {prepareStageArt,stageImage,stageImageFailed,artFailureCount,platePath,spritePath,animeManifest} from './anime-assets.js';
import {applyEraCanvasGrade} from './thai-history.js';

// A set is one painted plate and the places people stand on it. `ground` is the
// fraction of the plate's height where feet meet the floor; `figure` is the
// height a standing adult occupies in that painting, as a fraction of the
// plate, measured against the objects the painter put in it. A person is sized
// by the picture they stand in, so nobody is pasted onto a landscape.
const SETS={
  home:{plate:'home-day',night:'home-night',ground:.86,figure:.60,span:[3,7]},
  hospital:{plate:'hospital',ground:.82,figure:.38,span:[3,7]},
  bedroom:{plate:'bedroom-day',night:'bedroom-night',ground:.86,figure:.56,span:[3,7]},
  street:{plate:'town',night:'street-night',ground:.86,figure:.44,span:[6.5,13]},
  court:{plate:'beat-court',ground:.86,figure:.45,span:[8,13]},
  school:{plate:'school',ground:.86,figure:.38,span:[8,13]},
  // The office plate has its own desk in the foreground: people stand at it, close to the camera.
  // The office plate has a desk at centre and a standing aisle by the door.
  work:{plate:'work',ground:.93,figure:.44,span:[9,14],marks:{1:[.68]},focus:.68},
  shop:{plate:'shop',ground:.86,figure:.38,span:[9,14]},
  site:{plate:'site',ground:.86,figure:.44,span:[9,14]},
  abroad:{plate:'abroad',ground:.84,figure:.36,span:[9,14]},
  garden:{plate:'garden',ground:.86,figure:.42,span:[4,9]},
  stall:{plate:'stall',ground:.88,figure:.42,span:[6,9]},
  travel:{plate:'street-day',night:'street-dusk',ground:.88,figure:.42,span:[0,1]},
};

// A childhood answer that puts another person in the room. The picture has to
// show who the sentence names, or the scene and the diorama tell different stories.
const COMPANY={invite:'friend',play:'friend',friend:'friend',rules:'friend',share:'friend',story:'elder',carry:'elder'};

// Every cycle is two drawings played on twos: the way limited animation works.
const ROLES={
  player:{
    walk:[['player','walk-a'],['player','walk-b']],
    stand:[['player','stand-a'],['player','stand-b']],
    // All player poses use the same 'player' sheet so the face never drifts
    // between standing and sitting. Sitting poses reuse stand-a (the only
    // seated drawing on the player sheet); the body language comes from the
    // pose caption and context, not from switching to a different person's face.
    sit:[['player','stand-a'],['player','stand-b']],
    desk:[['player','stand-a'],['player','stand-b']],
    paint:[['player','stand-a'],['player','stand-b']],
    kneel:[['player','stand-a'],['player','stand-b']],
    crouch:[['player','stand-a'],['player','stand-b']],
    punch:[['player-c','punch'],['player-c','punch']],
    dodge:[['player-c','dodge'],['player-c','dodge']],
    cheer:[['player-c','cheer'],['player-c','cheer']],
    lie:[['player-c','lie'],['player-c','lie']],
    ride:[['player-bike','ride'],['player-bike','ride-b']],
    push:[['player-bike','push'],['player-bike','push']],
    write:[['player','stand-a'],['player','stand-b']],
  },
  child:{
    walk:[['child','run'],['child','stand']],
    stand:[['child','stand'],['child','stand']],
    sit:[['child','sit'],['child','sit']],
    crouch:[['child','crouch'],['child','crouch']],
    desk:[['child-b','write']],
    read:[['child-b','read'],['child-b','read']],
    write:[['child-b','write'],['child-b','write']],
    ride:[['child-b','ride'],['child-b','ride-b']],
  },
  elder:{
    walk:[['elder','walk-stick'],['elder','stand']],
    stand:[['elder','stand'],['elder','stand']],
    sit:[['elder','sit'],['elder','sit']],
    kneel:[['elder','kneel'],['elder','kneel']],
  },
  mother:{
    walk:[['mother','basket'],['mother','stand']],
    stand:[['mother','stand'],['mother','stand']],
    crouch:[['mother','crouch'],['mother','crouch']],
    cook:[['mother','cook'],['mother','cook']],
    basket:[['mother','basket'],['mother','basket']],
  },
  father:{
    walk:[['father','walk'],['father','stand']],
    stand:[['father','stand'],['father','stand']],
    sit:[['father','sit-desk'],['father','sit-desk']],
    tool:[['father','tool'],['father','tool']],
  },
  friend:{
    walk:[['friend','walk'],['friend','stand']],
    stand:[['friend','stand'],['friend','stand']],
    sit:[['friend','sit'],['friend','sit']],
    wave:[['friend','wave'],['friend','wave']],
    ride:[['friend-b','ride'],['friend-b','ride-b']],
    push:[['friend-b','push'],['friend-b','push']],
    fold:[['friend-b','fold'],['friend-b','fold']],
  },
  partner:{
    walk:[['partner','walk'],['partner','stand']],
    stand:[['partner','stand'],['partner','stand']],
    sit:[['partner','sit'],['partner','sit']],
    wave:[['partner','wave'],['partner','wave']],
  },
  rival:{
    wind:[['rival','wind'],['rival','wind']],
    hit:[['rival','hit'],['rival','hit']],
    stagger:[['rival','stagger'],['rival','stagger']],
    guard:[['rival','guard'],['rival','guard']],
  },
};

// Who this life is drawn as. The art is named by sheet: player, child and elder for a
// woman's life, with -m for a man and -x for an intersex body; the two parent slots take
// the household's own people (mother-b and father-b for two mothers or two fathers).
const SEX_SUFFIX={female:'',male:'-m',intersex:'-x'};
// The Thai wooden house is painted; other kinds of house and every city abroad are
// painted as variants named place@style (home-day@villa, street-day@tokyo).
export const plateVariant=(key,style)=>key&&style&&platePath(`${key}@${style}`)?`${key}@${style}`:key;
let castLife=null;
function parentSheet(state,slot){
 const role=household(state?.birth)[slot].role;
 if(role==='grandmother')return 'grandmother';
 return role===slot?role:role+'-b';
}
export function castSheet(state,actor,sheet){
 if(actor==='player'){const sex=state?.intake?.sex??['female','male','intersex'][Math.floor(rand(state?.seed??0,0,'intake-sex')*3)],suffix=SEX_SUFFIX[sex];return suffix?sheet.replace(/^(player|child|elder)/,'$1'+suffix):sheet;}
 if(actor==='mother'||actor==='father')return parentSheet(state,actor);
 return sheet;
}
// Coverage belongs to the scene being shown, never to every future age/pose.
export function paintedCovers(state,age=state?.age??0,time=1,description=null){
 const manifest=animeManifest();if(!manifest||age<5)return false;
 const scene=description??describePaintedScene(state,age,time);
 // The painted desks have no occlusion masks or verified seating anchors.
 if(scene.basePlate==='beat-classroom'||scene.plate==='beat-classroom')return false;
 const region=REGIONS[regionAt(state,age)],style=region?.style;
 const domestic=!scene.beat&&['home','bedroom'].includes(scene.set);
 if(region?.country!=='TH'&&!manifest.plates?.[`${scene.basePlate}@${style}`])return false;
 if(domestic&&scene.plate===scene.basePlate&&(scene.place!=='market'||(state.birth?.class&&rungAt(state,age)!==3)))return false;
 const usable=path=>!!path&&!stageImageFailed(path);
 return usable(platePath(scene.plate))&&scene.actors.every(actor=>{const frames=actorFrames(state,actor.id,age,actor.activity,scene.beat??scene.set);return frames.length>0&&frames.every(([sheet,frame])=>usable(spritePath(sheet,frame)));});
}

function sheetFor(actor,age){
  if(actor==='mother')return 'mother';
  if(actor==='father')return 'father';
  if(actor==='friend')return 'friend';
  if(actor==='partner')return 'partner';
  if(actor==='rival')return 'rival';
  // A grandmother is a grandmother at every age. Only the life itself grows into
  // the child and elder sheets; the people around it keep their own.
  if(actor==='elder')return 'elder';
  return age<13?'child':age>=60?'elder':'player';
}

// A moment of play reduced to one of the drawings the artist made.
function roleFor(actor,age,pose,moving,set){
  if(pose==='swim'||pose==='fall')return null; // No matching art: retain the truthful3D activity.
  if(actor==='mother'){
    if(pose==='cook')return 'cook';
    if(pose==='care'||pose==='floor')return 'crouch';
    if(pose==='trade'||pose==='work')return 'basket';
    return 'stand';
  }
  if(actor==='father'){
    if(pose==='work'||pose==='trade')return set==='work'?'sit':'tool';
    if(pose==='study')return 'sit';
    return 'stand';
  }
  // A bicycle is its own drawing: the pose wins over the motion.
  if(pose==='ride')return 'ride';
  if(pose==='push')return 'push';
  if(moving)return 'walk';
  if(pose==='punch')return 'punch';
  if(pose==='dodge')return 'dodge';
  if(pose==='cheer')return 'cheer';
  if(pose==='lie')return 'lie';
  if(pose==='fold')return 'fold';
  if(pose==='guard')return 'guard';
  if(pose==='write')return 'write';
  if(pose==='read')return actor==='player'&&age<13?'read':'sit';
  if(pose==='draw'||pose==='craft')return 'paint';
  if(pose==='garden')return 'kneel';
  if(pose==='care'||pose==='floor'||pose==='fall')return 'crouch';
  if(pose==='study')return set==='home'?'sit':set==='work'?'stand':'desk';
  if(pose==='work')return set==='work'?'stand':'desk';
  if(pose==='eat')return 'stand';      // eating while standing, using stand-a frame
  if(pose==='wait')return 'stand';     // standing while waiting
  if(pose==='tired')return 'lie';      // lying down when tired
  if(pose==='rest'||pose==='recover')return 'sit';
  // A pose that says sit must never draw a standing body. Without this the
  // fall-through below returned 'stand' and the student stood in the classroom.
  if(pose==='sit')return 'sit';
  if(pose==='play'||pose==='swim')return age<13?'crouch':'sit';
  return 'stand';
}

// Where the player is, as one of the painted sets.
function setFor(action,moving){
  if(moving)return 'travel';
  const text=action??'';
  if(/school|college/i.test(text))return 'school';
  if(/Learning a trade/i.test(text))return 'shop';
  if(/^At work/i.test(text))return 'work';
  if(/stall/i.test(text))return 'stall';
  if(/garden/i.test(text))return 'garden';
  if(/Training/i.test(text))return 'court';
  if(/outside|swim|bike/i.test(text))return 'street';
  // The quiet half of the day happens in the bedroom: reading, resting,
  // homework, and the body that is being repaired.
  if(/rug|lamp|homework|Recovering|rest/i.test(text))return 'bedroom';
  return 'home';
}

// Where people stand in a drawing: spread so nobody shares a spot, and clear
// of the bed in the family home.
function slotsFor(set,count){
 const home={1:[.58],2:[.48,.7],3:[.46,.63,.8],4:[.42,.56,.7,.86]}[count]??spread(count);
 return set==='home'?home:spread(count);
}
function spread(count){
 return {1:[.5],2:[.34,.66],3:[.27,.5,.73],4:[.22,.42,.6,.8],5:[.18,.35,.5,.65,.82]}[count]??[.5];
}

const DRAMATIC=/dies|flood|setback|interrupt|crisis|illness/i;

// A beat is a lived moment with its own drawing: the plate, the people who
// are in it, and one effect. A beat can only be drawn if the life records
// that moment happened, so the stage never invents a life.
const BEATS={
  // Two bicycles and one road: the years of the friendship.
  bikes:{plate:'beat-lane',ground:.80,figure:.40,effect:'speed',
    actors:[{id:'player',pose:'ride',x:.34},{id:'friend',pose:'ride',x:.64,flipX:true}]},
  // The first evening that belongs to somebody else.
  love:{plate:'beat-bridge',ground:.80,figure:.38,effect:'heart',
    actors:[{id:'player',pose:'stand',x:.38,anchor:{x:.40,y:.80}},{id:'partner',pose:'wave',x:.58,anchor:{x:.57,y:.71}}]},
  // A fist fight behind the shophouses.
  fight:{plate:'beat-alley',ground:.86,figure:.42,effect:'impact',
    actors:[{id:'player',pose:'punch',x:.38},{id:'rival',pose:'guard',x:.62}]},
  // The classroom, and the boy who does not let up.
  bully:{plate:'beat-classroom',ground:.86,figure:.40,effect:'shadow',
    actors:[{id:'player',pose:'crouch',x:.40},{id:'rival',pose:'guard',x:.62}]},
  // The report card, good or bad. The classroom interior is painted with desks
  // and chairs in perspective, so a cut-out student at her own desk can never
  // line up with them: the desk floats, the legs cross a painted desk leg, and
  // the figure ends up in two chairs. The schoolyard has no furniture painted
  // into it, so the student sits in her own chair, at her own desk, on flat
  // ground — the composition the class audit already approved.
  grades:{plate:'school',ground:.86,figure:.38,effect:'sun',
    actors:[{id:'player',pose:'study',x:.40}]},
  // The report card that did not come back well.
  'grades-bad':{plate:'school',ground:.86,figure:.38,
    actors:[{id:'player',pose:'study',x:.40}]},
  // The bed, and the body that is being repaired.
  bed:{plate:'beat-room',ground:.74,figure:.34,
    actors:[{id:'player',pose:'lie',x:.26,anchor:{x:.26,y:.55}}]},
};

// The choices in the twenty-eight questions that decide whether a life kept
// its books. They are what a report card is made of.
const GRADE_CHOICES={
  'child-roof':{studied:['books','scholarship'],worked:['stall']},
  'school-apprentice':{studied:['school','both'],worked:['apprentice']},
  'school-leave':{studied:['stay','send'],worked:['go']},
  'college-cost':{studied:['loan','half'],worked:['work']},
};

// The report card beat, read out of the questions that were answered.
function gradeBeat(state,age){
  for(const record of [...(state.history??[]).flatMap(r=>r.pivots??[]),...(state.pivots??[])]){
    const map=GRADE_CHOICES[record.pivot];
    if(!map||age<record.station||age>=record.station+5)continue;
    if(map.studied.includes(record.choice))return 'grades';
    if(map.worked.includes(record.choice))return 'grades-bad';
  }
  return null;
}

// Which moment the life is living right now. The routine decides when the
// day is quiet enough for that moment to be the thing on screen.
export function beatFor(state,age,player={}){
  const seen=state.story?.seen??[];
  const flags=Object.fromEntries(Object.entries(flagsOf(state)).filter(([,value])=>typeof value!=='number'||value<=age));
  const action=player.action??'';
  const phase=player.phase??'';
  const moving=!!player.moving;
  // Being at school is not the same as walking to it.
  const inClass=!moving&&/school|college/i.test(action);
  const spoken=id=>{
    const entry=seen.filter(s=>s.id===id).at(-1);
    return entry&&age>=entry.age&&age<=entry.age+1?entry:null;
  };
  if(spoken('fight')&&(moving||/outside|home/i.test(action)))return 'fight';
  // The fight that came out of the bullying.
  if(flags.foughtBack!==undefined&&age>=flags.foughtBack&&age<=flags.foughtBack+1&&(moving||/outside|home/i.test(action)))return 'fight';
  if(spoken('bully')&&inClass)return 'bully';
  if(inClass){const report=gradeBeat(state,age);if(report)return report;}
  if(flags.separated===undefined&&spoken('love')&&(phase==='Evening'||phase==='Coming home'))return 'love';
  // Bikes belong to the teenage years and to the way to school.
  if(flags.friendDied===undefined&&(flags.friendLost===undefined||(flags.friendRepaired??-1)>flags.friendLost)&&flags.friend!==undefined&&age>=flags.friend&&age<=Math.min(flags.friend+6,20)&&moving&&phase==='On the way')return 'bikes';
  // A body that is being repaired lies down in the evening.
  const latest=state.history?.filter(r=>r.age!==undefined&&r.age<=age).at(-1);
  if(latest&&age<latest.age+5&&/health setback/i.test(latest.event??'')&&(phase==='Evening'||phase==='Coming home'))return 'bed';
  return null;
}

function actorFrames(state,actor,age,activity,set){
 const kind=actor==='mother'||actor==='father'?(household(state?.birth)[actor].sex==='female'?'mother':'father'):actor;
 const role=roleFor(kind,age,activity.pose,activity.moving,set),table=ROLES[sheetFor(kind,age)]?.[role];
 return (activity.moving?(table??[]):(table??[]).slice(0,1)).map(([sheet,frame])=>[castSheet(state,actor,sheet),frame]);
}
// The clothes the 3D figure wears at this age and place; once per age, not every frame.
let worn=null;
function playerOutfit(state,age){
 if(worn?.state===state&&worn.age===age)return worn.outfit;
 const outfit=outfitFor(state,'player',state.intake?.sex??state.birth?.sex,age,(birthYearOf(state)??1981)+age,{place:region(regionAt(state,age))});
 worn={state,age,outfit};return outfit;
}
// A flat dark copy of a drawn figure, made once, used to throw its shadow.
const silhouettes=new WeakMap();
function silhouette(image){
  if(!image?.naturalWidth||typeof document==='undefined')return null;
  if(silhouettes.has(image))return silhouettes.get(image);
  const c=document.createElement('canvas');c.width=image.naturalWidth;c.height=image.naturalHeight;const g=c.getContext('2d');
  g.drawImage(image,0,0);g.globalCompositeOperation='source-in';g.fillStyle='#1c1812';g.fillRect(0,0,c.width,c.height);
  silhouettes.set(image,c);return c;
}
export const MOMENT_CAPTIONS={bikes:'Cycling to school with your friend.',love:'The evening your relationship began.',fight:'The confrontation after you pushed back.',bully:'The bullying you experienced at school.',grades:'The study path you chose.',
 'grades-bad':'Your choices brought work and study into tension.',bed:'Making room for recovery at home.'};
// Where a life is, as the painter drew it. A road taken has to change the room:
// a rented city room, the big house you married into, the stall you kept.
// ponytail: thresholds are authored game tuning, in the game's own baht.
const VILLA_WORTH=3500000,CONDO_WORTH=800000,CONDO_FROM=1985,OFFICE_FROM=1985;
export function placeOf(state,age,life,style){
 const flags=flagsOf(state),at=k=>typeof flags[k]==='number'&&flags[k]<=age,by=birthYearOf(state),year=by===null?null:by+age,modern=year===null||year>=CONDO_FROM;
 const worth=(()=>{const f=recordedFinance(state,age);return f?netWorth(f):0;})(),inCity=at('wentBangkok')||life.residence.id==='nearCity'||life.residence.id==='far';
 const place=flags.oilPress&&at('married')||worth>=VILLA_WORTH?'villa':inCity?(modern&&worth>=CONDO_WORTH?'condo':'slum'):style;
 return {place:place==='condo'&&!modern?null:place,inCity,year};
}
export function describePaintedScene(state,age,time){
 const life=routineContext(state,age),goal=state.profiles?.at(-1)?.profile.aim??'balance',player=routine('player',age,time,goal,life);
 let set=setFor(player.action,player.moving);if(age<2)set='hospital';
 const region=REGIONS[regionAt(state,age)],style=region?.style;
 if(region?.country!=='TH'&&(set==='work'||set==='travel'))set='abroad';
 if(set==='work'&&(life.pathway==='vocational'||['engineering','architecture'].includes(state.major)))set='site';
 const where=placeOf(state,age,life,style);
 if(set==='work'&&region?.country==='TH'){const f=flagsOf(state);if(f.keptShop)set='stall';else if(where.year!==null&&where.year<OFFICE_FROM)set=!where.inCity&&(style==='village'||style==='coast')?'garden':'shop';}
 const beat=beatFor(state,age,player),moment=beat?BEATS[beat]:null,stage=SETS[set],night=player.phase==='Evening'||player.phase==='Coming home';
 const road=set==='travel'&&!night&&region?.country==='TH'&&!where.inCity?{village:'beat-lane',coast:'town'}[style]:null;
 const basePlate=moment?.plate??road??(night&&stage.night?stage.night:stage.plate);
 const domestic=beat==='bed'||!beat&&['home','bedroom'].includes(set),place=domestic?where.place:style;
 const plate=plateVariant(basePlate,place);
 // The original wooden room: front floor lies below the table's feet (.88).
 // A standing adult is calibrated against the door, not against a dock.
 const room=plate==='home-day'||plate==='home-night'?{ground:.97,figure:.60}
  :plate==='bedroom-day'?{ground:.96,figure:.56,marks:{1:[.76],2:[.72,.86]}}
  :plate==='bedroom-night'?{ground:.97,figure:.56,marks:{1:[.43],2:[.38,.51]}}:null;
 let actors;
 if(moment)actors=moment.actors.map(a=>({...a,activity:{pose:a.pose,x:a.x,moving:/ride|push/.test(a.pose)}}));
 else if(set==='travel')actors=[{id:'player',activity:player}];
 else{
  actors=set==='home'?homeCast(state,age,time,goal,life,player):[{id:'player',activity:player}];
  const flags=Object.fromEntries(Object.entries(flagsOf(state)).filter(([,value])=>typeof value!=='number'||value<=age));
  // A scene that says another child is in the room must show that child. The
  // picture and the sentence are the same statement; they cannot disagree.
  if(state.childhood?.choices?.length&&age<10&&set!=='travel'){
   const record=state.childhood.choices.find(r=>r.age===Math.floor(age));
   const who=COMPANY[record?.choice];
   if(who&&!actors.some(a=>a.id===who))actors.push({id:who,activity:{pose:'stand',x:4,moving:false}});
  }
  if((flags.married!==undefined||flags.committed!==undefined)&&flags.separated===undefined&&['home','bedroom'].includes(set))actors.push({id:'partner',activity:{pose:'stand',x:7,moving:false}});
  if(flags.friend!==undefined&&flags.friendDied===undefined&&(flags.friendLost===undefined||(flags.friendRepaired??-1)>flags.friendLost)&&['street','court'].includes(set))actors.push({id:'friend',activity:{pose:'stand',x:13,moving:false}});
  actors.sort((a,b)=>(a.activity.x??0)-(b.activity.x??0));const slots=slotsFor(set,actors.length);actors=actors.map((a,i)=>({...a,slot:slots[i]}));
 }
 return {life,goal,player,set,beat,moment,stage:room?{...stage,...room}:stage,room,basePlate,plate,place,actors,caption:beat?MOMENT_CAPTIONS[beat]:routineCaption(age,time,goal,life)};
}

// Exported for the tests: the drawn world must follow the routine, not taste.
export {SETS,ROLES,setFor,roleFor,sheetFor,BEATS};

let loadingArt=null,artFailed=false;
export const stageArtFailed=canvas=>artFailed||stages.get(canvas)===false;
// Whether the painted world can show every moment of this age's 60-second day. It is decided
// once for the day, not per frame: a life the art covers only in part keeps the 3D world for
// the whole age, instead of swapping worlds as the hours pass. Never decided before the art
// manifest has loaded, so a late manifest is never mistaken for missing art.
const dayCache=new WeakMap();
export function paintedDay(state,age){
 if(!animeManifest())return false;
 const year=Math.floor(age),failures=artFailureCount(),cached=dayCache.get(state);
 if(cached?.year===year&&cached.failures===failures)return cached.ok;
 let ok=true;
 for(let t=0;t<60&&ok;t+=3)ok=paintedCovers(state,year,t,describePaintedScene(state,year,t));
 dayCache.set(state,{year,failures,ok});
 return ok;
}
export function drawStage2D(canvas,state,age,time,mode,view={}){
 if(mode!=='world')return false;
 if(!animeManifest()){
  if(!loadingArt)loadingArt=prepareStageArt().catch(()=>{artFailed=true;window.dispatchEvent(new Event('life-stage-art'));});
  return false;
 }
 const description=describePaintedScene(state,age,time);
 if(preferences.stage==='hybrid'&&!description.beat||preferences.stage==='painted'&&!paintedDay(state,age)||!paintedCovers(state,age,time,description))return false;
 // Keep the supported3D world until the full scene is decoded. Paused views
 // repaint on load; failed pictures never replace a living scene with black.
 const paths=[platePath(description.plate),...description.actors.flatMap(a=>actorFrames(state,a.id,age,a.activity,description.beat??description.set).map(([sheet,frame])=>spritePath(sheet,frame)))];
 const pictures=paths.map(stageImage);
 if(!pictures.every(image=>image?.complete&&image.naturalWidth>0))return false;
 castLife=state;
 let entry=stages.get(canvas);if(entry===false)return false;
 if(!entry){entry=createStage(canvas);stages.set(canvas,entry);}
 try{return entry.update(state,age,time,{...view,description})===true;}
 catch(error){console.warn('Stage interrupted; keeping the previous world.',error);stages.set(canvas,false);return false;}
}
export const stageCaption=canvas=>stages.get(canvas)?.caption??null;

const stages=new WeakMap();

// A body and the painted floor share one camera. An overlay must not move
// feet or resize actors independently of the room. Layout reserves the dock.
export function liftGround(y,_reach){return {y,k:1};}

// The figure is sized by the plate it stands in: `figure` is the height a
// standing adult occupies in that painting, measured against the objects the
// painter put there. One number per set, so every pose obeys it. A classmate
// before the thirteenth year is a child, and is drawn as one.
export function figureHeightPx(plateHeight,figure,sourceHeight,actor,age){return plateHeight*figure*(sourceHeight/400)*(actor==='player'?(age<13?.78:age<18?.9:age>=60?.95:1):actor==='friend'&&age<13?.78:.95);}

function createStage(canvas){
  const buffer=document.createElement('canvas');
  const frame=document.createElement('canvas');
  let seen=0,width=0,height=0,set='',setChangedAt=0,lastPeriod=-1,impact=0,caption='',hasFrame=false,waiting=false;
  const reduced=()=>preferences.motion||matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Scene coordinates remain authored, even when reference reading is open.
  const fit=y=>liftGround(y);

  function resize(){
    const surface=canvas.hidden?(canvas.parentElement?.querySelector('canvas:not([hidden])')??canvas.parentElement):canvas;
    const w=surface?.clientWidth,h=surface?.clientHeight;
    if(w<2||h<2)return false;
    const dpr=Math.min(devicePixelRatio||1,2);
    const pw=Math.round(w*dpr),ph=Math.round(h*dpr);
    seen=pw;if(pw!==width||ph!==height){width=pw;height=ph;canvas.width=pw;canvas.height=ph;buffer.width=pw;buffer.height=ph;frame.width=pw;frame.height=ph;hasFrame=false;}
    return true;
  }

  // A plate fills the frame from the floor up: the ground line stays part of
  // the painting, and the ceiling may be cut away.
  function drawPlate(target,key,offset=0,focus=.5){
    const path=platePath(key);
    if(!path)return null;
    const image=stageImage(path);
    if(!image||!image.complete||!image.naturalWidth)return null;
    const placement=anchoredPlateFrame(width,height,image.naturalWidth,image.naturalHeight,focus);
    const {drawWidth,drawHeight,y}=placement,x=placement.x+offset;
    target.drawImage(image,x,y,drawWidth,drawHeight);
    return {x,y,drawWidth,drawHeight};
  }

  function drawFigure(target,actor,age,activity,set,groundY,plateHeight,clock,xOverride,options={}){
    const table=actorFrames(castLife,actor,age,activity,set);if(!table.length)return null;
    const step=activity.moving?Math.floor(clock*3):0;
    const [sheet,frame]=table[step%table.length];
    const path=spritePath(sheet,frame);
    const raw=path?stageImage(path):null;
    if(!raw||!raw.complete||!raw.naturalWidth)return null;
    const dress=actor==='player'&&/^player/.test(sheet)&&castLife?playerOutfit(castLife,Math.floor(age)):null;
    const image=dress?redressedImage(agedImage(raw,age),dress.top,dress.bottom):raw;
    const figure=options.figure??SETS[set]?.figure??.25;
    // Frames keep their true height on the sheet (the tallest is 400px), so a seated body is drawn seated, not stretched.
    const figureHeight=figureHeightPx(plateHeight,figure,image.naturalHeight,actor,age);
    const figureWidth=figureHeight*(image.naturalWidth/image.naturalHeight);
    const span=SETS[set]?.span??[0,1];
    const norm=span[1]>span[0]?Math.max(-.1,Math.min(1.1,(activity.x??span[0])-span[0])/(span[1]-span[0])):.5;
    const x=xOverride??seen*.08+norm*(seen*.84);
    const breathe=activity.moving?1:1+Math.sin(clock*2.2)*.006;
    target.save();
    target.globalAlpha=.26;
    target.fillStyle='#241d16';
    target.beginPath();
    const sil=(!options.flat)?silhouette(image):null;
    if(!options.flat&&!sil)target.ellipse(x,groundY,figureWidth*.2,figureHeight*.035,0,0,Math.PI*2);
    target.fill();
    // The figure's own shadow lies on the floor away from the light, so the cut-out stands in the room.
    if(sil){target.save();target.globalAlpha=.24;const sx=(options.flipX?-1:1)*figureWidth/image.naturalWidth,sy=figureHeight/image.naturalHeight;target.transform(sx,0,-.34*sy,sy*.3,x,groundY);target.drawImage(sil,-image.naturalWidth/2,-image.naturalHeight,image.naturalWidth,image.naturalHeight);target.restore();}
    target.globalAlpha=1;
    target.translate(x,groundY);
    target.scale((options.flipX?-1:1)*figureWidth/image.naturalWidth,figureHeight*breathe/image.naturalHeight);
    // The drawing stands on the ground line: its feet sit on it, centred above it.
    target.drawImage(image,-image.naturalWidth/2,-image.naturalHeight,image.naturalWidth,image.naturalHeight);
    target.restore();
    return {x,width:figureWidth};
  }

  // The journey is its own drawing: the street scrolls and the lines streak.
  function drawTravel(target,clock,activity,age,plateKey){
    const path=platePath(plateKey);
    const image=path?stageImage(path):null;
    if(!image||!image.complete||!image.naturalWidth)return null;
    const {x,y,drawWidth,drawHeight}=travelFrame(width,height,image.naturalWidth,image.naturalHeight,
      reduced()?0:activity.progress,activity.phase==='Coming home');
    target.drawImage(image,x,y,drawWidth,drawHeight);
    const speed=reduced()?0:clock*10;
    target.save();
    target.globalAlpha=.42;
    target.strokeStyle='#f6efe0';
    target.lineWidth=Math.max(2,height*.006);
    for(let i=0;i<26;i++){
      const y2=height*(.05+((i*.137+speed*.05)%1)*.88);
      const length=height*(.08+((i*.31)%1)*.46);
      const x2=((i*.213-speed*.13)%1.2-0.1)*width;
      target.beginPath();
      target.moveTo(x2,y2);
      target.lineTo(x2+length,y2);
      target.stroke();
    }
    target.restore();
    return {x,y,drawWidth,drawHeight};
  }

  function drawRain(target,clock){
    if(reduced())return;
    target.save();
    target.strokeStyle='rgba(226,236,236,.45)';
    target.lineWidth=Math.max(1,height*.003);
    for(let i=0;i<90;i++){
      const x=((i*.137+clock*.35)%1.2-0.1)*width;
      const y=((i*.211+clock*1.6)%1.1-0.05)*height;
      target.beginPath();
      target.moveTo(x,y);
      target.lineTo(x-height*.012,y+height*.05);
      target.stroke();
    }
    target.restore();
  }

  // A cut, the way film changes scene: a white frame, then a diagonal wipe.
  // The new drawing is revealed by the diagonal; the old one stays where the
  // wipe has not reached yet. Nothing is painted over the picture.
  function wipeClip(target,progress){
    const edge=-height+progress*(width+height);
    target.beginPath();
    target.moveTo(-width*2,0);
    target.lineTo(edge,0);
    target.lineTo(edge-height,height);
    target.lineTo(-width*2,height);
    target.closePath();
  }

  // One effect per moment: the road rushing, a heart, a blow, a shadow.
  function drawEffect(target,clock,effect,groundY){
    if(!effect)return;
    if(effect==='speed'){
      target.save();
      target.globalAlpha=.4;
      target.strokeStyle='#f6efe0';
      target.lineWidth=Math.max(2,height*.005);
      for(let i=0;i<20;i++){
        const y2=height*(.12+((i*.173+clock*.05)%1)*.66);
        const length=height*(.1+((i*.37)%1)*.5);
        const x2=((i*.213-clock*.11)%1.3-.15)*width;
        target.beginPath();
        target.moveTo(x2,y2);
        target.lineTo(x2+length,y2);
        target.stroke();
      }
      target.restore();
      return;
    }
    if(effect==='heart'){
      // The heart of the picture: a drawn heart, the way a 1990s game drew it.
      const beat=1+Math.sin(clock*4)*.06;
      const size=height*.09*beat;
      const x=seen*.485,y=groundY-height*.38;
      target.save();
      target.translate(x,y);
      target.beginPath();
      target.moveTo(0,size*.55);
      target.bezierCurveTo(-size*1.25,-size*.15,-size*.62,-size*1.1,0,-size*.4);
      target.bezierCurveTo(size*.62,-size*1.1,size*1.25,-size*.15,0,size*.55);
      target.closePath();
      target.fillStyle='#d8493f';
      target.strokeStyle='#f6efe0';
      target.lineWidth=Math.max(2,size*.09);
      target.fill();
      target.stroke();
      target.restore();
      return;
    }
    if(effect==='impact'){
      target.save();
      target.globalAlpha=.7;
      target.strokeStyle='#f6efe0';
      target.lineWidth=Math.max(2,height*.005);
      for(let i=0;i<28;i++){
        const angle=i/28*Math.PI*2+.2;
        const inner=height*(.14+((i*.19)%1)*.12);
        const outer=height*(.55+((i*.13)%1)*.6);
        target.beginPath();
        target.moveTo(seen*.48+Math.cos(angle)*inner,groundY-height*.2+Math.sin(angle)*inner);
        target.lineTo(seen*.48+Math.cos(angle)*outer,groundY-height*.2+Math.sin(angle)*outer);
        target.stroke();
      }
      target.restore();
      return;
    }
    if(effect==='shadow'){
      // A shadow falls over the room, and the light goes out of it.
      target.save();
      const shade=target.createLinearGradient(0,0,0,height);
      shade.addColorStop(0,'rgba(12,10,16,.72)');
      shade.addColorStop(.55,'rgba(12,10,16,.22)');
      shade.addColorStop(1,'rgba(12,10,16,0)');
      target.fillStyle=shade;
      target.fillRect(0,0,width,height);
      target.restore();
      return;
    }
    if(effect==='sun'){
      // The good light of a morning that went well.
      target.save();
      target.globalCompositeOperation='lighter';
      const glow=target.createRadialGradient(seen*.68,height*.3,height*.05,seen*.68,height*.3,height*.9);
      glow.addColorStop(0,'rgba(255,214,140,.34)');
      glow.addColorStop(1,'rgba(255,214,140,0)');
      target.fillStyle=glow;
      target.fillRect(0,0,width,height);
      target.restore();
      return;
    }
    if(effect==='grey'){
      // The light that goes out of a bad report.
      target.save();
      target.fillStyle='rgba(86,92,108,.34)';
      target.fillRect(0,0,width,height);
      target.restore();
    }
  }

  function update(state,age,time,view={}){
    if(!resize())return false;
    const scene=view.description??describePaintedScene(state,age,time);
    const {life,goal,player,stage,plate:plateKey,beat,moment}=scene;
    if(scene.set!==set){set=scene.set;setChangedAt=time;}
    const clock=reduced()?0:time;

    const ctx=canvas.getContext('2d');
    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,width,height);
    ctx.fillStyle='#12100c';
    ctx.fillRect(0,0,width,height);

    // Draw into a buffer so a cut can wipe from one drawing into the next.
    const paint=buffer.getContext('2d');
    paint.setTransform(1,0,0,1,0,0);
    paint.clearRect(0,0,width,height);
    let drawn,groundY;
    // A lived moment can take the frame: the stage shows the moment itself.
    if(moment&&platePath(plateKey)){
      drawn=drawPlate(paint,plateKey);
      groundY=drawn?drawn.y+drawn.drawHeight*moment.ground:height*.84;
      if(drawn){
        const lifted=fit(groundY);groundY=lifted.y;
        for(const actor of scene.actors){
          const activity=actor.activity;
          const anchor=actor.anchor?{x:drawn.x+actor.anchor.x*drawn.drawWidth,y:fit(drawn.y+actor.anchor.y*drawn.drawHeight).y}:null;
          drawFigure(paint,actor.id,age,activity,beat,anchor?anchor.y:groundY,drawn.drawHeight*lifted.k,clock,
            anchor?anchor.x:seen*.08+actor.x*(seen*.84),{figure:moment.figure,flat:activity.pose==='lie',flipX:actor.flipX});
        }
        drawEffect(paint,clock,moment.effect,groundY);
      }
    }else if(set==='travel'){
      drawn=drawTravel(paint,clock,player,age,plateKey);
      groundY=drawn?drawn.y+drawn.drawHeight*SETS.travel.ground:height*.86;
      if(drawn){const lifted=fit(groundY);groundY=lifted.y;drawFigure(paint,'player',age,player,'travel',groundY,drawn.drawHeight*lifted.k,clock,seen*.44,{flipX:player.phase==='Coming home'});}
    }else{
      drawn=drawPlate(paint,plateKey,0,stage.focus??.5);
      groundY=drawn?drawn.y+drawn.drawHeight*stage.ground:height*.84;
    }
    // The calibrated room keeps its painted floor; a HUD may occlude feet,
    // but must never relocate them onto a table or resize people alone.
    const lifted=drawn&&!moment&&set!=='travel'&&!scene.room?fit(groundY):{y:groundY,k:1};
    if(set!=='travel'&&!moment)groundY=lifted.y;
    if(!drawn){
      // The art is still on its way. The frame says so instead of showing a hole.
      if(!waiting){waiting=true;console.warn('The stage is waiting for its art.',plateKey??'plate');}
      paint.fillStyle='#1b1712';
      paint.fillRect(0,0,width,height);
      ctx.drawImage(buffer,0,0);
      return;
    }
    waiting=false;

    // The flood is weather, not a scene change. It only rains in a life where
    // the floodwater is actually recorded.
    const floodRow=state.history?.find(row=>/Floodwater/i.test(row.event??'')||(row.events??[]).some(event=>event?.type==='flood'));
    const outdoors=set==='street'||set==='garden'||set==='travel';
    if(outdoors&&floodRow&&age>=floodRow.age&&age<floodRow.age+6)drawRain(paint,clock);

    // Everyone who belongs in this drawing stands in it, spaced so that no two
    // people stand on the same spot, in the order the routine puts them.
    if(set!=='travel'&&!moment){
      const present=scene.actors;
      const placed=present.map((actor,index)=>{
        const own=stage.marks?.[present.length]??scene.room?.marks?.[present.length];
        // Marks for a room are screen positions: everyone stays in frame however the plate is cropped,
        // and on a wide screen they stand clear of the decision panel on the right.
        const screen=(seen<height?{1:[.5],2:[.32,.7],3:[.2,.5,.8],4:[.14,.38,.62,.86]}:{1:[.5],2:[.3,.5],3:[.2,.36,.52],4:[.14,.27,.41,.55]})[present.length]??spread(present.length);
        const x=own?drawn.x+own[index]*drawn.drawWidth:scene.room?screen[index]*seen:seen*.08+actor.slot*(seen*.84);
        return {actor,x,back:actor.id!=='player'&&present.length>1};
      });
      // People a step further from the camera draw first, smaller and higher on the floor.
      for(const {actor,x,back} of [...placed].sort((a,b)=>b.back-a.back)){
        const figure=(stage.figure??SETS[set]?.figure??.25)*(back?.92:1);
        drawFigure(paint,actor.id,age,actor.activity,set,back?groundY-drawn.drawHeight*.025:groundY,drawn.drawHeight*lifted.k,clock,x,{figure});
      }
    }

    // A hard moment gets a drawn frame: a white flash, then radial lines.
    // Fires on hard events (deaths, floods, crises) AND hard choices
    // (pivots with meaningful consequences the player had to make).
    const period=state.history?.find(row=>row.age<=age&&age<row.age+1);
    const hardEvent=period&&DRAMATIC.test(period.event??'');
    const hardChoice=period&&period.pivot&&period.pivot!=='none';
    if(period&&(hardEvent||hardChoice)){
      const index=state.history.indexOf(period);
      if(index!==lastPeriod){lastPeriod=index;impact=reduced()?0:.55;}
    }
    if(impact>0&&view.animating!==false){
      impact-=reduced()?.55:.016;
      const strength=Math.max(0,impact/.55);
      paint.save();
      paint.globalAlpha=strength*.8;
      paint.fillStyle='#f6efe0';
      paint.fillRect(0,0,width,height);
      paint.globalAlpha=strength*.75;
      paint.strokeStyle='#12100c';
      paint.lineWidth=Math.max(2,height*.004);
      for(let i=0;i<40;i++){
        const angle=i/40*Math.PI*2;
        const inner=height*(.18+((i*.17)%1)*.1);
        paint.beginPath();
        paint.moveTo(seen/2+Math.cos(angle)*inner,height*.5+Math.sin(angle)*inner);
        paint.lineTo(seen/2+Math.cos(angle)*height*1.3,height*.5+Math.sin(angle)*height*1.3);
        paint.stroke();
      }
      paint.restore();
    }

    // The cut: the new drawing is revealed by a diagonal, the old one waits
    // where the wipe has not reached. A white frame flashes first.
    const since=time-setChangedAt;
    const cutting=view.animating!==false&&!reduced()&&since>=0&&since<.42&&hasFrame;
    const out=frame.getContext('2d');
    out.setTransform(1,0,0,1,0,0);
    if(cutting){
      out.save();
      wipeClip(out,since/.42);
      out.drawImage(buffer,0,0);
      out.restore();
    }else{
      out.clearRect(0,0,width,height);
      out.drawImage(buffer,0,0);
    }
    ctx.drawImage(frame,0,0);
    applyEraCanvasGrade(ctx,width,height,state,age);
    hasFrame=true;

    const line=scene.caption;
    caption=line;canvas.setAttribute('aria-label',t(line));
    return true;
  }

  return {update,get caption(){return caption;}};
}
