import {claimsOf} from './people.js';
import {siblingList,raisedByGrandmother} from './birth-order.js';
import {RELATIONSHIP_FORKS,proposesFirst,encounterChoice} from './relationship-forks.js';
import {familyGuardians} from './family-record.js';
import {rand} from './rand.js';
import {kinGated} from './kin.js';
import {regionIdFor,homeRegion} from './regions.js';
import {THAI_ENCOUNTERS,mitrPosterFits} from './thai-encounters.js';
import {CLASS_ENCOUNTERS} from './class-encounters.js';
import {recordedFundLoss,legacyMarketPrompt} from './market-evidence.js';
import {sellAll} from './investments.js';
import {choiceAvailable,personalFlow} from './finance.js';
import {mismatched,partnerNature,together} from './life-choices.js';
import {LESSONS} from './lessons.js';
import {WAVE1_ENCOUNTERS} from './wave1-encounters.js';
import {WAVE2_ENCOUNTERS} from './wave2-encounters.js';
import {REGION_ENCOUNTERS} from './region-encounters.js';
import {HISTORY_ENCOUNTERS} from './history-encounters.js';
import {BANK_ENCOUNTERS} from './bank-encounters.js';
import {sceneFits,birthYearOf} from './thai-history.js';
import {ERA_ENCOUNTERS} from './era-scenarios.js';
import {DIRECTOR_ENCOUNTERS,SAD_ENCOUNTERS,RECKONING} from './life-tragedies.js';
import {DRAMA_ENCOUNTERS,resolveLuck,gambleDueId,recoveryDue,recoveryLift,lastFallAge,climaxAge} from './life-drama.js';
const GAMBLE_LAST={g_tip:35,g_fair:35,g_side:35,g_roof:35,g_last:65,g_boat:65};
import {ROUTE_ENCOUNTERS,BLOG_ENCOUNTERS} from './life-routes.js';
import {HARD_ENCOUNTERS} from './life-hard.js';
import {PICKED_ENCOUNTERS,THEN_ENCOUNTERS,livesAbroad} from './picked-scenes.js';
import {leftSchool} from './pivots.js';
import {useCategories} from './life-collection.js';
// Authored narrative rules. These effects and eligibility windows are game design,
// not clinical, demographic or financial forecasts.
export const newStory=seed=>({people:{friend:seed%2?'Mali':'Niran',partner:seed%2?'Arun':'Dao'},flags:{},seen:[],pending:null});
const option=(id,label,effects,outcome)=>({id,label,...effects,outcome});
const byIdLate=id=>ENCOUNTERS.find(e=>e.id===id);
export const ENCOUNTERS=[
 ...RELATIONSHIP_FORKS,
 {id:'family_exam',category:'family',min:15,max:15,priority:0,
  title:'Miss the entrance exam to help at home?',
  prompt:'{friend} took an extra shift. They ask you to stay with a sick relative on the morning of your entrance exam.',
  eligible:s=>!!s.intake?.class&&rand(s.seed,0,'family-exam')<.24,
  options:[
   option('exam','Sit the exam and ask a neighbour to help',{wellbeing:-1,skills:{iq:1}},'{friend} did not speak to you that evening. In the morning they asked how the exam went.'),
   option('home','Stay and care for your relative',{wellbeing:1,skills:{eq:1},flag:'familyExamMissed',pathway:'vocational'},'{friend} brought dinner home. You put the unused admission slip under your plate.')
  ]},

 {id:'after_hospital',category:'health',min:10,max:80,priority:0,title:'Making room to recover',prompt:'An illness or accident has interrupted your plans. Recovery still needs time, money and other people. What will you make room for now?',eligible:s=>!!s.lifeEventPolicy&&s.history?.at(-1)?.events?.some(e=>e.origin==='life'&&e.health<0&&['illness','dengue','accident'].includes(e.type)),options:[
  option('slow','Make the next weeks lighter',{cash:-600,health:2,wellbeing:1},'You used some money to make daily life easier while recovering. Other plans waited.'),
  option('help','Ask someone to share the daily tasks',{health:1,wellbeing:2,skills:{eq:1}},'You asked for help with ordinary tasks. Accepting support became part of recovery.'),
  option('plans','Keep your existing commitments',{health:-1,wellbeing:-1,skills:{drive:1}},'You kept the commitments. There was less room to recover. This did not erase the illness.') ]},
 {id:'family_exam_return',category:'family',min:20,max:25,priority:-2,
  title:'Is there room to study now?',
  prompt:'{friend} saved the old admission slip. They ask whether you want to try again, now that you have a regular wage.',
  eligible:s=>typeof s.story.flags.familyExamMissed==='number'&&s.story.flags.familyExamMissed<s.age,
  options:[
   option('apply','Apply again and make time for classes',{pathway:'college',skills:{drive:2}},'{friend} covered dinner on class nights. You sat the exam this time.'),
   option('stay','Keep the work you know',{pathway:'vocational',cash:7000},'{friend} put the slip away. You taught your first apprentice to do the work you once took on.')
  ]},
 {id:'friend',category:'connection',min:15,max:20,title:'An invitation after school',prompt:'{friend} asks you to spend the afternoon together. The work at home can wait, but not disappear.',options:[
  option('join','Make time for a new friend',{cash:-300,wellbeing:3,flag:'friend'},'You and {friend} found time for each other. A friendship began.'),
  option('home','Go home and finish your project',{skills:{craft:1}},'You stayed home and finished something that had been waiting.'),
  option('together','Study together, then take a walk',{skills:{iq:1,eq:1},wellbeing:1,flag:'friend'},'You and {friend} worked through a difficult lesson, then talked on the walk home. Neither part of the afternoon lasted as long as you wanted.'),
  option('crush','Tell your crush you would like to spend time together',{skills:{eq:2},wellbeing:2,flag:'schoolCrush'},'You made room for a school-age crush and practised listening and boundaries. Your unfinished work still needed another afternoon.') ]},
 {id:'bully',category:'school',min:16,max:20,priority:1,title:'A boy who does not let up',prompt:'An older boy from another class takes your book, then your lunch, then your patience. The corridor is long and the teacher is far away.',eligible:s=>(s.pivots??[]).some(r=>r.pivot==='child-roof'&&r.choice==='stall')||(s.effort?.iq??3)<=1||(s.wellbeing??70)<=45,options:[
  option('push','Push him back',{health:-5,wellbeing:-3,flag:'foughtBack'},'You hit back. It ended in seconds and cost you for weeks.'),
  option('teacher','Tell a teacher',{wellbeing:-1,skills:{eq:1}},'You told a teacher. It helped less than you hoped and less than you feared.'),
  option('endure','Say nothing and take it',{wellbeing:-4,skills:{iq:1}},'You said nothing and carried it home. It sat with you the whole way.'),
  option('together','Ask someone to walk home with you',{wellbeing:2,skills:{eq:1}},'You asked someone to walk home with you. The corridor was shorter that way.') ]},
 {id:'project',category:'work',min:20,max:45,title:'A small idea needs a beginning',prompt:'There is room for a small creative project. Materials cost money; finding an audience will take time.',eligible:s=>s.effort.craft>=2||s.pathway==='independent',options:[
  option('start','Start with what you have',{cash:-1200,skills:{craft:2},flag:'project'},'You began a project without knowing who would ever see it.'),
  option('save','Keep the idea for another time',{wellbeing:1},'You kept the sketch and protected your household buffer.') ]},
 {id:'love',category:'connection',min:20,max:40,title:'Someone you want to know',prompt:'You and {partner} keep finding reasons to talk. They ask whether you would like to go on a date.',options:[
  option('date','Say yes to a date',{cash:-500,wellbeing:3,flag:'dating'},'You and {partner} began seeing each other.'),
  option('single','Keep this part of life open',{wellbeing:1},'You chose to stay single for now. Other parts of life still mattered.') ]},
 {id:'commitment',category:'connection',min:30,max:50,priority:1,title:'Will you marry {partner}?',prompt:'{partner} asks you to marry them. Later tonight you still have to talk about rent, work and whose family will need help.',eligible:s=>s.story.flags.dating!==undefined&&s.age-s.story.flags.dating>=5,options:[
  option('marry','Hold a small wedding',{cash:-6000,wellbeing:4,flag:'married',marker:'married'},'You and {partner} married, with a small gathering of people close to you.'),
  option('together','Keep your commitment without a wedding',{wellbeing:3,flag:'committed'},'You and {partner} chose a shared life without a wedding.'),
  option('apart','Stay together, each caring for your own parents',{wellbeing:2,flag:'apart'},'You and {partner} stayed committed while each of you looked after your own parents, in two homes.'),
  option('decline','Say no to the proposal',{wellbeing:-2,flag:'proposalTurnedDown'},'You said no. {partner} asked for time to think about what that meant for both of you.') ]},
 {id:'parenthood',category:'family',min:35,max:50,title:'Room for another person',prompt:'You and {partner} have talked about raising a child. Parenthood would change your household and commitments.',eligible:s=>s.story.flags.married!==undefined||s.story.flags.committed!==undefined,options:[
  option('raise','Begin the path to parenthood',{cash:-4000,wellbeing:3,flag:'parent'},'You and {partner} began raising a child together. Daily routines changed around the child.'),
  option('two','Keep the family as it is',{wellbeing:2},'You chose a life without children of your own. Your home was still a family.') ]},
 {id:'project_return',category:'work',min:30,max:65,title:'The work finds a doorway',prompt:'Years after you started, someone offers a small public space for your work. There is no promise of sales.',eligible:s=>s.story.flags.project!==undefined&&s.age-s.story.flags.project>=10,options:[
  option('show','Share the work',{cash:-1000,wellbeing:3,flag:'exhibited',uncertain:true},'You put the work in front of other people. The response became part of its story.'),
  option('private','Keep making it privately',{skills:{craft:2},wellbeing:2},'You kept making the work for its own sake, away from an audience.') ]},
 {id:'flood_help',category:'family',min:30,max:30,priority:1,title:'After the floodwater',prompt:'The damage is already in your household account. Your neighbours are clearing the shared lane.',eligible:s=>/Floodwater/.test(s.history?.at(-1)?.event??''),options:[
  option('help','Join the clean-up',{wellbeing:3,skills:{eq:1}},'You helped clear the lane. The repairs were still hard, but the neighbours knew one another better.'),
  option('home','Stay with your household',{wellbeing:2},'You stayed close to home and helped your household find its feet again.') ]},
 {id:'friend_care',category:'connection',min:40,max:60,title:'A familiar voice asks for help',prompt:'{friend} is going through a difficult time and asks if you can come over.',eligible:s=>s.story.flags.friend!==undefined,options:[
  option('visit','Go and sit with your friend',{cash:-300,wellbeing:2,flag:'supportedFriend'},'You sat with {friend}. You could not fix everything, but you kept showing up.'),
  option('call','Be honest about your limits and call',{wellbeing:1},'You told {friend} what you could manage and stayed in touch by phone.') ]},
 {id:'child_school',category:'family',min:45,max:65,title:'Your child has a new question',prompt:'Your child is beginning to imagine a future of their own. They ask you to help them try something unfamiliar.',eligible:s=>s.story.flags.parent!==undefined&&s.story.flags.childLost===undefined&&s.age-s.story.flags.parent>=10,options:[
  option('materials','Pay for the materials and learn together',{cash:-2000,wellbeing:3},'You and your child learned something neither of you knew before.'),
  option('walk','Make time to listen and plan together',{wellbeing:2,skills:{eq:1}},'You listened to what your child wanted, then found a first step you could manage together.') ]},
 {id:'health_rest',category:'health',min:40,max:75,priority:1,title:'Give recovery some room',prompt:'A health setback has already interrupted this period. The next step is making room for recovery.',eligible:s=>s.history.at(-1)?.event.includes('health setback'),options:[
  option('support','Pay for practical help while you recover',{cash:-3000,health:4,wellbeing:1},'Practical help gave you room to rest. Recovery became part of the plan.'),
  option('rest','Reduce commitments and accept help',{health:2,wellbeing:1},'You reduced your commitments and let other people help while you rested.') ]},
 {id:'remember',category:'family',min:55,max:70,priority:1,title:'What you want to keep',prompt:'A parent has died. There is no correct way to make this loss fit into your life.',eligible:s=>/(?<!grand)(father|mother) dies/.test(s.history.at(-1)?.event??''),options:[
  option('stories','Gather and tell stories',{wellbeing:2,flag:'remembered'},'You gathered stories about your parent. Grief remained, alongside memories of ordinary days.'),
  option('quiet','Keep a quieter remembrance',{wellbeing:2,flag:'remembered'},'You kept a small remembrance in your own way. There was no need to perform your grief.') ]},
 {id:'mentor',category:'work',min:60,max:75,title:'Someone asks how you learned',prompt:'A younger neighbour wants to learn something you have spent years doing.',options:[
  option('teach','Make room to teach',{wellbeing:3,flag:'mentor'},'You passed on something you had learned. A part of your work now belonged to someone else.'),
  option('rest','Protect your own time',{wellbeing:2},'You chose a quieter rhythm. Your years did not need one more achievement.') ]},
 {id:'friend_late',category:'connection',min:65,max:75,title:'The afternoon returns',prompt:'{friend} suggests spending an afternoon together, much as you did when you first met.',eligible:s=>s.story.flags.friend!==undefined,options:[
  option('meet','Meet your old friend',{cash:-200,wellbeing:3},'You and {friend} spent another afternoon together. You remembered how the friendship began.'),
  option('letter','Send a long letter instead',{wellbeing:2},'You wrote to {friend}, remembering the ordinary afternoon when you first became friends.') ]}
];
// The big forks. Each is offered once; consequences unfold over later periods.
ENCOUNTERS.push(
 {id:'mismatch',category:'work',min:25,max:40,priority:1,title:'Is this the work you trained for?',prompt:'Years into your field, the days feel wrong. You can retrain, stay, or leave to build something of your own.',eligible:s=>mismatched(s),options:[
  option('stay','Stay and make it work',{wellbeing:-1},'You stayed. The pay held; the days still felt heavy.'),
  option('switch','Retrain in something closer to you',{cash:-20000,skills:{craft:1,iq:1},flag:'switched'},'You started again in a field that fit you better. It cost time and savings.'),
  option('own','Leave to build your own venture',{cash:-10000,flag:'founder',pathway:'independent'},'You left to build something of your own. The income would be uneven.') ]},
 {id:'hard_marriage',category:'connection',min:35,max:65,priority:1,title:'The home has become hard',prompt:'Life with {partner} has turned into constant conflict and control. What you could not see at the start is clear now.',eligible:s=>together(s)&&partnerNature(s)==='difficult',options:[
  option('endure','Stay for now',{wellbeing:-2},'You stayed. The conflict stayed too.'),
  option('counsel','Try counselling together',{cash:-5000,flag:'counselled'},'You and {partner} went to counselling. Whether it would hold was not yet known.'),
  option('leave','Leave and rebuild on your own',{cash:-20000,wellbeing:-3,flag:'separated'},'You left. The first years alone were costly and quiet, and they were yours.') ]},
 {id:'crossroads',category:'work',min:30,max:50,title:'A crossroads at work',prompt:'Your job is steady but narrow. You could stay, move to another employer, quit to study further, or start your own venture.',eligible:s=>['work','vocational'].includes(s.pathway??s.history.at(-1)?.pathway)&&s.story.flags.founder===undefined,options:[
  option('stay','Stay where you are',{wellbeing:1},'You stayed. Steady work left room for the rest of life.'),
  option('change','Move to another employer',{flag:'changedJob'},'You changed employers. The new pay and colleagues were a gamble.'),
  option('study','Quit to study for a graduate degree',{cash:-60000,skills:{iq:3},flag:'graduate',pathway:'college'},'You quit to study again. You could also choose to study abroad by changing where you live.'),
  option('own','Start your own venture',{cash:-15000,flag:'founder',pathway:'independent'},'You started your own venture. Some years would pay; many would not.') ]},
 {id:'dog',category:'family',min:25,max:60,title:'A dog that needs a home',prompt:'A neighbour has a young dog who needs a home. A dog costs money and time, and gives back every day.',options:[
  option('not','Not now',{},'You let someone else give the dog a home.'),
  option('adopt','Bring the dog home',{cash:-3000,wellbeing:3,flag:'dog'},'You brought the dog home. Mornings now began with a walk.') ]}
);
// Circumstances taken from documented lives, not invented ones. The register of
// sources, limits and mechanics is in research/lives.md. These are composites:
// the pattern is observed, the person facing it in the game is not a real one.
ENCOUNTERS.push(
 {id:'geo_arbitrage',category:'work',min:22,max:45,title:'Work that pays in another currency',
  prompt:'A client abroad will pay in their own currency. The work is the work you already know. The city you do it in does not have to be the city you live in.',options:[
  option('move','Move where the money is and the rent is not',{cash:9000,wellbeing:2,skills:{iq:1},flag:'geo'},'You moved. The money arrived in a currency that did not care about your rent, and for a while the arithmetic worked. Most people who work this way have been doing it for three years or less.'),
  option('stay','Stay and take the work from where you are',{cash:3500,wellbeing:1},'You took the work without moving. The money was smaller than the one you were offered elsewhere, and the evenings stayed with your household.'),
  option('decline','Turn it down and keep your days local',{wellbeing:2,skills:{craft:1}},'You kept your days local. Nothing about your life was rearranged, and nothing about it was tried.') ]},
 {id:'gap_year',category:'work',min:28,max:55,title:'A year with nothing on paper',
  prompt:'You could stop for a year. No salary, no pension, no proof of anything, and a free year to find out what you would do with it. People have done this in their forties and come back different.',options:[
  {...option('stop','Take the year and spend it finding the next thing',{cash:-14000,wellbeing:5,skills:{craft:2,iq:1},flag:'gap'},'You stopped. The first month you slept. By the third you were trying one new thing a week. A year later you had less money and a direction.'),later:[{after:5,cash:-40000,text:'The gap on your record made the next job slower to find.'}]},
  option('pieces','Take it in pieces, unpaid time inside the year',{cash:1500,wellbeing:2},'You took the time in pieces. Nobody at work noticed, and on most weeks neither did you.'),
  {...option('steady','Keep the salary and the certainty',{cash:6000,wellbeing:-1},'You kept the salary and the certainty. The certainty was worth having. That is not a criticism.'),later:[{after:5,wellbeing:-1,text:'You sometimes wondered what the year would have been.'}]} ]},
 {id:'geo_expiry',category:'work',min:25,max:60,title:'The clock on the arrangement',
  prompt:'Arrangements like this are often short. The client changes its mind, the tax question changes, or the cheap room becomes your life and stops being cheap.',
  eligible:s=>s.story.flags.geo!==undefined&&s.age-s.story.flags.geo>=3,options:[
  option('settle','Turn it into a permanent address',{cash:-3000,wellbeing:3,flag:'settled'},'You traded the movement for a permanent address. The arithmetic got worse and the ground got steadier.'),
  option('again','Move again and see whether the next place holds',{cash:-6000,wellbeing:-1,flag:'geo_again'},'You moved again. It held for a while, the way the last one did.'),
  option('home','Come home and take a local wage',{cash:7000,wellbeing:1,skills:{iq:1}},'You came home. A local wage paid for the life you had been borrowing against.') ]});
ENCOUNTERS.push(...LESSONS,...CLASS_ENCOUNTERS,...THAI_ENCOUNTERS);
ENCOUNTERS.push(...WAVE1_ENCOUNTERS,...WAVE2_ENCOUNTERS,...REGION_ENCOUNTERS,...HISTORY_ENCOUNTERS,...BANK_ENCOUNTERS);
// The literature-grounded scenario bank: situations written against Four
// Reigns, Many Lives, Mom and Letters from Thailand, each tagged with the
// source it was written from. They are offered only in the years they
// belong to, so a 1940s scene cannot happen to someone born in 1981.
ENCOUNTERS.push(...ERA_ENCOUNTERS,...DIRECTOR_ENCOUNTERS,...DRAMA_ENCOUNTERS,...SAD_ENCOUNTERS,RECKONING,...ROUTE_ENCOUNTERS,...BLOG_ENCOUNTERS,...HARD_ENCOUNTERS,...PICKED_ENCOUNTERS,...THEN_ENCOUNTERS);
const remembrance=ENCOUNTERS.find(e=>e.id==='remember');remembrance.max=55;
ENCOUNTERS.push({...remembrance,id:'remember_mother',min:70,max:70});
useCategories(id=>byIdLate(id)?.category);
// House rule: an encounter's first option costs nothing, so a life with an empty purse is never stuck on a question it cannot answer.
for(const e of ENCOUNTERS){const i=e.options.findIndex(x=>!(x.cash<0)&&!x.requires);if(i>0)e.options=[e.options[i],...e.options.filter((x,k)=>k!==i)];}
// A choice that barely moves the life is still a choice, but a 10–15 minute life needs most of them to land.
for(const e of ENCOUNTERS){
 if(!e.options||e.options.length<2||e.options.some(o=>o.luck||o.risk))continue;
 const well=e.options.map(o=>o.wellbeing??0),health=e.options.map(o=>o.health??0),cash=e.options.map(o=>o.cash??0);
 const consequential=e.options.some(o=>Math.abs(o.wellbeing??0)>=5||Math.abs(o.health??0)>=5||Math.abs(o.cash??0)>=20000||o.flag||o.pathway);
 if(consequential&&(Math.max(...well)-Math.min(...well)>=5||Math.max(...health)-Math.min(...health)>=5||Math.max(...cash)-Math.min(...cash)>=20000)){
  e.options=e.options.map((o,i)=>i===0&&Math.abs(o.wellbeing??0)<5&&Math.abs(o.health??0)<5&&Math.abs(o.cash??0)<20000&&!o.flag&&!o.pathway?{...o,wellbeing:(o.wellbeing??0)>=0?5:-5}:o);
  continue;
 }
 const next=e.options.map(o=>({...o}));
 let lo=0,hi=0;
 for(let i=1;i<next.length;i++){if((next[i].wellbeing??0)<(next[lo].wellbeing??0))lo=i;if((next[i].wellbeing??0)>(next[hi].wellbeing??0))hi=i;}
 if(lo===0)lo=next.length-1;
 if(lo===hi)hi=Math.max(1,next.length-2);
 next[hi]={...next[hi],wellbeing:(next[hi].wellbeing??0)+6};
 next[lo]={...next[lo],wellbeing:(next[lo].wellbeing??0)-6};
 if(Math.abs(next[0].wellbeing??0)<5&&Math.abs(next[0].health??0)<5&&Math.abs(next[0].cash??0)<20000&&!next[0].flag&&!next[0].pathway)next[0]={...next[0],wellbeing:(next[0].wellbeing??0)>=0?5:-5};
 e.options=next;
}
const byId=new Map(ENCOUNTERS.map(e=>[e.id,e])),CLAIMS=new Map(ENCOUNTERS.map(e=>[e.id,claimsOf(e)]));
export const encounterById=id=>byId.get(id);
// Scenes this device has met in earlier lives (scene-memory.js). Used only by freshly drawn lives (state.novelty).
let familiar=new Set();export const setFamiliar=ids=>{familiar=new Set(ids);};export const familiarIds=()=>[...familiar];
const BANK_SHARE=Object.freeze({history:.18,quiet:.72,macro:.5});
// One scene to a station. The scene a player's own pick opened is the exception: a calling or an
// unfinished story that is due at the same age still follows it.
const sceneKind=id=>byId.get(id);
const metAt=(story,age)=>{
 const at=story.seen.filter(e=>e.age===age);
 if(!at.length)return false;
 if(at.length>2)return true;
 const opens=k=>k?.picked||k?.arcBeat||k?.climax||k?.gamble||k?.recovery||k?.upswing||k?.bank||k?.year||k?.macro||k?.id==='d_turnaround'||k?.id==='d_turnaround_late'||String(k?.id).startsWith('r_')||String(k?.id).startsWith('h_')||['love','commitment','parenthood','child_school'].includes(k?.id);
 if(at.length===1){return !opens(sceneKind(at[0].id));}
 return !at.some(e=>opens(sceneKind(e.id)));
};
export function eligibleEncounters(state,follow=false){
 if(state.stage!=='review'||state.age<10||!state.story||state.story.pending||(!follow&&metAt(state.story,state.age)))return [];
 const seen=new Set(state.story.seen.map(e=>e.id));
 return ENCOUNTERS.filter(e=>(state.age>=15||e.child)&&state.age>=e.min&&state.age<=e.max&&!seen.has(e.id)&&sceneFits(e.id,state)&&(e.id!=='th_mitr_cameo'||mitrPosterFits(state,(birthYearOf(state)??NaN)+state.age))&&(!e.eligible||e.eligible(state)));
}
export function offerEncounter(state,roll,keep=()=>true,follow=false){
 // Offer-time gates. They are not eligibility rules, so a save that already met the scene stays valid.
 // The labourer's road opens at twenty, after the answers at fifteen that lead to it; a classroom bully is not met by someone who has left school.
 const grandmotherToCome=s=>raisedByGrandmother(s)&&!s.story.seen.some(e=>e.id==='m_grandmother');
 const atSchool=s=>!leftSchool(s);
 const OFFER={y15_uniform:atSchool,y15_film:atSchool,y15_medal:atSchool,y10_album:atSchool,y10_case:atSchool,y10_comic:atSchool,y10_bands:atSchool,pick_leaving:s=>!livesAbroad(s),pick_ticket:livesAbroad,
  // {friend} is one person: somebody who shared your office is not met again as a surprise behind a counter,
  // and a desk beside the toilet is behind you once you have had the one by the window.
  ...Object.fromEntries(['back_pen','back_kerb','back_wall'].map(id=>[id,s=>!s.story.seen.some(e=>e.id==='pick_list'||e.id==='pick_rows')])),m_grandparent:s=>!raisedByGrandmother(s),l_funeral:s=>!grandmotherToCome(s),b_left_behind:s=>siblingList(s).length>0,b_south_market:s=>s.age>=40,b_street_clear:s=>s.age>=35,g_rolex:s=>s.age>=40,b_divorce_papers:s=>together(s),parenthood:s=>together(s),commitment:s=>!proposesFirst(s),proposal_first:s=>!s.story.seen.some(e=>e.id==='commitment'),r_border_pm_1:s=>s.age>=20,bully:s=>s.age<20||['school','college'].includes(s.history?.at(-1)?.pathway)};
 let eligible=eligibleEncounters(state,follow).filter(keep).filter(e=>!OFFER[e.id]||OFFER[e.id](state)).filter(e=>CLAIMS.get(e.id).every(test=>test(state))).filter(e=>!kinGated(e.id,state.birth?.household)).filter(e=>e.id!=='flood_help'||!state.intake?.class||rand(state.seed,0,'spine:flood_help')<.55);if(!eligible.length)return state;
 // A fall is answered before a waiting callback. The callback stays in the queue.
 const storyClaim=e=>e.arcBeat||e.climax||e.picked||String(e.id).startsWith('r_')||((e.priority??2)>=0&&(e.priority??2)<2);
 if(recoveryDue(state)&&eligible.some(e=>e.recovery||e.upswing)&&!eligible.some(storyClaim)&&!eligible.some(e=>e.director||e.year||e.bank||e.macro||String(e.id).startsWith('r_')))eligible=eligible.filter(e=>e.recovery||e.upswing);
 else{
  const queued=(state.story.queue??[]).find(id=>eligible.some(e=>e.id===id));
  const expiring=eligible.find(e=>e.returns&&e.max<=state.age+5);
  if(!eligible.some(e=>e.arcBeat||e.year||e.bank||e.macro)&&(queued||expiring))eligible=eligible.filter(e=>e.id===(queued??expiring.id));
 }
 // An ordinary scene this device met in an earlier life steps aside while an unmet ordinary one, of a
 // different kind from the last scene, is waiting. Story beats, class urgency, arc beats and dated
 // history are never displaced, and replays, shared codes and the daily life are left alone.
 if(state.novelty&&familiar.size){const ordinary=e=>(e.priority??2)===2&&!e.urgent&&!e.arcBeat,lastKind=byId.get(state.story.seen.at(-1)?.id)?.category,rest=eligible.filter(e=>!(ordinary(e)&&familiar.has(e.id)));if(rest.some(e=>ordinary(e)&&!familiar.has(e.id)&&e.category!==lastKind))eligible=rest;}
 // Urgency rule, one job: a birth-class pressure must get a hearing inside its
 // window even though thirty background encounters share its priority. It does
 // not displace authored story beats — it only wins a station that no story
 // beat claims (priority 2 gaps), and only while it has never been seen.
 const dueGamble=gambleDueId(state);
 const claimed=e=>e.arcBeat||e.climax||e.picked||e.year||e.macro||e.bank||e.returns||(e.priority??2)<2||String(e.id).startsWith('sc_')||String(e.id).startsWith('r_')||['parenthood','commitment','child_school','love','proposal_wedding','proposal_first'].includes(e.id);
 // Gambles follow the station's own scene. They take the opening only when the slot is about to close and nothing authored is waiting.
 const gambleSlotEnd=dueGamble&&GAMBLE_LAST[dueGamble]===state.age;
 if(!follow&&dueGamble&&!gambleSlotEnd)eligible=eligible.filter(e=>e.id!==dueGamble);
 if(gambleSlotEnd&&eligible.some(e=>e.id===dueGamble)&&!eligible.some(e=>e.arcBeat||e.climax||e.year||e.macro||(e.priority??2)<2||String(e.id).startsWith('r_')||String(e.id).startsWith('h_')))eligible=eligible.filter(e=>e.id===dueGamble);
 if(!eligible.length)return state;
 if((state.wellbeing??70)<=18&&eligible.some(e=>e.id==='d_turnaround'||e.id==='d_turnaround_late')&&!eligible.some(e=>e.arcBeat||e.climax||String(e.id).startsWith('r_'))){eligible=eligible.filter(e=>e.id==='d_turnaround'||e.id==='d_turnaround_late'||e.arcBeat||e.climax);}
 if(eligible.some(e=>e.climax)&&eligible.some(e=>e.arcBeat||e.bank||e.year||e.macro||String(e.id).startsWith('r_')||String(e.id).startsWith('h_')))eligible=eligible.filter(e=>!e.climax);
 if(state.age>=65&&state.age<=70&&eligible.some(e=>e.climax)&&!eligible.some(e=>e.arcBeat||e.bank||e.year||e.macro||String(e.id).startsWith('r_')||String(e.id).startsWith('h_'))){eligible=eligible.filter(e=>e.climax);}
 let priority=Math.min(...eligible.map(e=>e.priority??2));let pool=eligible.filter(e=>(e.priority??2)===priority);
 if(priority===2&&pool.some(e=>e.urgent&&!state.story.seen.some(s=>s.id===e.id)&&state.age>=e.max-10))pool=pool.filter(e=>e.urgent&&!state.story.seen.some(s=>s.id===e.id));
 // A first-in-line encounter with time left is sometimes held back a station, so lives do not all open the same way.
 // At fifteen the year's own things share the station with the story beat instead of waiting behind it.
 if(priority===1&&(pool.every(e=>e.max>state.age)&&(roll*997)%1<.35||state.age===15&&pool.every(e=>e.id==='teen_boundaries')&&eligible.some(e=>e.born1981)&&(roll*997)%1<.65)){const rest=eligible.filter(e=>(e.priority??2)>1);if(rest.length){priority=Math.min(...rest.map(e=>e.priority??2));pool=rest.filter(e=>(e.priority??2)===priority);}}
 // The databank draws its own lot: a life meets ordinary things as well as the famous ones. Story beats (priority 1), recovery and class urgency are never displaced.
 // A due arc beat already won on priority. Remaining director scenes still
 // share a quiet station with ordinary life, without burying the beat.
 if(priority===2&&pool.some(e=>e.director)){
  const directed=pool.filter(e=>e.director),anchor=directed.filter(e=>e.arcBeat);
  if(anchor.length)pool=anchor;
  else if(!state.intake?.class||encounterRoll(state,'scene-group')<.08)pool=directed;
  else pool=pool.filter(e=>!e.director);
  if(!pool.length)pool=directed;
 }
 const bank=eligible.filter(e=>e.bank),open=priority===2||priority===0&&pool.every(e=>e.year&&!e.bank);
 // A childhood in 1991 is drawn evenly: the bank does not take three turns in four from the year's own things.
 if(bank.length&&open&&!pool.some(e=>e.urgent||e.director||e.born1981)){
  if((roll*7919)%1<(priority===2?BANK_SHARE.quiet:BANK_SHARE.history)){const macro=bank.filter(e=>e.macro);pool=macro.length&&(roll*104729)%1<BANK_SHARE.macro?macro:bank;}
  else{const rest=pool.filter(e=>!e.bank);if(rest.length)pool=rest;}
 }
 if(state.age===25&&pool.some(e=>e.id==='r_scholarship_kid_2'))pool=pool.filter(e=>e.id==='r_scholarship_kid_2');
 const last=state.story.seen.at(-1),fresh=pool.filter(e=>e.category!==byId.get(last?.id)?.category);if(fresh.length)pool=fresh;
 const drawn=pool[Math.min(pool.length-1,Math.floor(roll*pool.length))];
 // A dated street scene can take an ordinary slot. Story anchors and sourced history keep their turn.
 const poster=eligible.find(e=>e.id==='th_mitr_cameo');
 const selected=poster&&!drawn.arcBeat&&!drawn.urgent&&!drawn.year&&!drawn.bank&&!drawn.director&&(drawn.priority??2)===2&&
  encounterRoll(state,'mitr-poster')<.12?poster:drawn;
 const waiting=[...(state.story.queue??[])].filter(id=>id!==selected.id);
 for(const e of eligible)if(e.returns&&e.id!==selected.id&&!waiting.includes(e.id)&&!(state.story.seen??[]).some(s=>s.id===e.id))waiting.push(e.id);
 return {...state,story:{...state.story,...(waiting.length?{queue:waiting}:{}),pending:{id:selected.id,age:state.age,candidates:eligible.map(e=>e.id)}}};
}
export function storyContext(state,id){
 if(!['family_exam','family_exam_return'].includes(id))return state.story;
 const guardians=familyGuardians(state);
 const guardian=guardians.find(p=>!p.elder)??guardians[0];
 return guardian?{...state.story,people:{...state.story.people,friend:guardian.name}}:state.story;
}
export function storyText(text,story){if(text==null)return text;const people=story?.people??{};return String(text).replaceAll('{friend}',people.friend??'your friend').replaceAll('{partner}',people.partner??'your partner');}
// Same seed, different cohort or different answers: the draw itself must move.
// Birth year and the choices already made are part of the lot, so two lives that
// share a seed do not keep the same adult spine.
export function encounterSalt(state){
 const year=birthYearOf(state)??0;
 const choices=[
  ...(state.childhood?.choices??[]).map(c=>c.age+':'+c.choice),
  ...(state.pivots??[]).map(p=>p.station+':'+p.pivot+':'+p.choice),
  ...(state.story?.seen??[]).map(e=>e.age+':'+e.id+':'+e.choice)
 ].join(',');
 return year+':'+choices;
}
export function encounterRoll(state,domain='encounter'){
 return rand(state.seed,state.age,domain+':'+encounterSalt(state));
}
export function resolveEncounter(state,choiceId,roll){
 const pending=state.story?.pending,encounter=byId.get(pending?.id),raw=encounterChoice(encounter?.options.find(o=>o.id===choiceId),state);
 if(!raw||!choiceAvailable(state,raw)||state.stage!=='review'||pending.age!==state.age||state.story.seen.some(e=>e.id===pending.id))return state;
 const lucked=resolveLuck(raw,roll),choice=lucked.option;
 let cash=choice.cash??0;let outcome=choice.outcome;
 if(choice.aftermath&&state.finance)cash=Math.max(cash,-(state.finance.available+state.finance.reserve));
 if(choice.uncertain){if(roll<.5){cash+=4500;outcome+=' Someone bought a piece of your work.';}else outcome+=' There were no sales this time.';}
 const cap=n=>Math.max(0,Math.min(100,n));
 const wellDelta=(encounter.recovery||encounter.upswing)?recoveryLift(state,choice.wellbeing??0):(choice.wellbeing??0);
 const effects={cash,health:cap(state.health+(choice.health??0))-state.health,wellbeing:cap(state.wellbeing+wellDelta)-state.wellbeing,skills:choice.skills??{}};
 const flags={...state.story.flags};if(choice.flag)flags[choice.flag]=state.age;
 const seen=[...state.story.seen,{id:pending.id,age:state.age,choice:choice.id,outcome:storyText(outcome,storyContext(state,encounter.id)),effects}];
 const funded=state.finance?personalFlow(state,'encounter:'+state.age+':'+pending.id,Math.max(0,choice.cash??0)+(choice.uncertain&&roll<.5?4500:0),Math.max(0,-(choice.aftermath?cash:choice.cash??0))):state;
 const destination=choice.moveTo==='home'?homeRegion(state.birth,state.age):choice.moveTo;
 const finance=destination&&funded.finance?{...funded.finance,region:destination,regionSince:state.age}:funded.finance;
 const next={...state,...(choice.pathway?{pathway:choice.pathway}:{}),finance,cash:state.finance?state.cash:state.cash+cash,health:cap(state.health+effects.health),wellbeing:cap(state.wellbeing+effects.wellbeing),skills:{...state.skills},story:{...state.story,flags,seen,pending:null,...(state.story.queue?{queue:state.story.queue.filter(id=>id!==pending.id)}:{})}};
 for(const[key,value]of Object.entries(effects.skills))next.skills[key]+=value;
 const last=state.history.at(-1);
 next.history=[...state.history.slice(0,-1),{...last,...(next.finance?{finance:{...(last.finance??{}),available:next.finance.available,reserve:next.finance.reserve,debt:next.finance.debt,...(destination?{region:destination,regionSince:state.age}:{})}}:{}),cash:next.cash,health:next.health,wellbeing:next.wellbeing,event:last.event+' '+seen.at(-1).outcome,storySkills:Object.fromEntries([...new Set([...Object.keys(last.storySkills??{}),...Object.keys(effects.skills)])].map(k=>[k,(last.storySkills?.[k]??0)+(effects.skills[k]??0)])),events:[...(last.events??[]),{type:choice.marker??(encounter.category==='health'?'recovery':encounter.category==='work'?'project':'connection'),encounter:encounter.id}]}];
 if(choice.risk&&roll<choice.risk){const y=birthYearOf(state);const age=y!==null&&encounter.year?Math.max(state.age,Math.min(state.age+4,encounter.year-y)):state.age;return {...next,stage:'recap',death:{age,cause:choice.deathCause,odds:choice.risk,chance:choice.risk,smoker:false,history:true}};}
 const sold=choice.sellAll?sellAll(next):next;
 const beatHere=state.story.seen.some(e=>e.age===state.age&&byId.get(e.id)?.arcBeat);
 const chain=(stateNow,roll,keep)=>{
  if(stateNow.story?.pending||stateNow.story.seen.filter(e=>e.age===stateNow.age).length>=2)return stateNow;
  return offerEncounter(stateNow,roll,keep,true);
 };
 const climaxDue=s=>s.age>=60&&s.age<=70&&!(s.story?.seen??[]).some(e=>e.id==='d_climax'||e.id==='d_climax_late');
 let carried=sold;
 const earlyGambles=(carried.story.seen??[]).filter(e=>byId.get(e.id)?.gamble).length,earlyDue=gambleDueId(carried);
 if(encounter.picked&&!beatHere)carried=chain(carried,encounterRoll(carried,'after-pick'),e=>(e.priority??2)<0&&!e.picked&&!e.returns);
 // The beat played. The callback follows at the next station. The last question, a way back, or a gamble can share this one.
 if(encounter.arcBeat){
  const callback=(carried.story.queue??[]).find(id=>byId.get(id)?.returns);
  const harsh=id=>{const scene=byId.get(id);return !!scene&&(scene.arcBeat||scene.director&&!scene.climax||(scene.options??[]).every(o=>(o.wellbeing??0)<=0&&(o.health??0)<=0));};
  if(callback&&!harsh(callback))carried=chain(carried,encounterRoll(carried,'after-beat-callback'),e=>e.id===callback);
  if(!carried.story?.pending&&climaxDue(carried))carried=chain(carried,encounterRoll(carried,'after-beat-climax'),e=>e.climax);
  if(!carried.story?.pending)carried=chain(carried,encounterRoll(carried,'after-beat-route'),e=>String(e.id).startsWith('r_'));
  if(!carried.story?.pending)carried=chain(carried,encounterRoll(carried,'after-beat-history'),e=>e.year||e.macro||e.bank||String(e.id).startsWith('h_'));
 }
 // A fall is answered at the next station. If a beat took that station, the way back follows it.
 if(!carried.story?.pending&&climaxDue(carried)&&!encounter.climax&&!eligibleEncounters({...carried,story:{...carried.story,pending:null}},true).some(e=>String(e.id).startsWith('r_'))){const climax=eligibleEncounters({...carried,story:{...carried.story,pending:null}},true).find(e=>e.climax);if(climax&&carried.story.seen.filter(e=>e.age===carried.age).length<2)carried={...carried,story:{...carried.story,pending:{id:climax.id,age:carried.age,candidates:[climax.id]}}};}
 if(!carried.story?.pending&&!encounter.gamble&&gambleDueId(carried)&&((carried.story.seen??[]).filter(e=>byId.get(e.id)?.gamble).length<2)&&carried.age<=35&&(!recoveryDue(carried)||carried.age-(lastFallAge(carried)??carried.age)<10)&&!String(encounter.id).startsWith('r_'))carried=chain(carried,encounterRoll(carried,'early-gamble'),e=>e.id===gambleDueId(carried));
 if(!carried.story?.pending&&carried.intake?.class&&recoveryDue(carried)&&!encounter.recovery&&!encounter.upswing&&!String(encounter.id).startsWith('r_')&&!eligibleEncounters({...carried,story:{...carried.story,pending:null}},true).some(e=>e.id==='b_teacher_coop'))carried=chain(carried,encounterRoll(carried,'after-recover'),e=>e.recovery||e.upswing);
 if(!carried.story?.pending&&(encounter.recovery||encounter.upswing))carried=chain(carried,encounterRoll(carried,'after-recover-route'),e=>String(e.id).startsWith('r_'));
 if(!carried.story?.pending&&carried.age>=50&&carried.age<=55&&!(carried.story.seen??[]).some(e=>String(e.id).startsWith('d_omen'))){const omen=['d_omen','d_omen_b','d_omen_c'][Math.floor(rand(carried.seed,0,'omen-kind')*3)];carried=chain(carried,encounterRoll(carried,'after-omen'),e=>e.id===omen);}
 const dramaGambles=(carried.story.seen??[]).filter(e=>byId.get(e.id)?.gamble).length,due=gambleDueId(carried);
 if(!carried.story?.pending&&!encounter.gamble&&due&&dramaGambles<2&&!String(encounter.id).startsWith('r_'))carried=chain(carried,encounterRoll(carried,'after-gamble'),e=>e.id===due);
 if(!carried.story?.pending)carried=chain(carried,encounterRoll(carried,'after-child'),e=>e.id==='child_school');
 if(!carried.story?.pending)carried=chain(carried,encounterRoll(carried,'after-loan'),e=>e.id==='b_teacher_coop');
 if(encounter.climax&&carried.story?.afterClimax&&!carried.story?.pending)return {...carried,stage:'recap',death:carried.story.afterClimax,story:{...carried.story,afterClimax:undefined}};
 return carried;
}
// A scene is chosen when the station opens. A question answered afterwards at the same station
// must not retroactively make that scene impossible, or the save would be lost.
const beforeStation=(state,age)=>{const b=[...(state?.pivots??[]),...(state?.history??[]).flatMap(r=>r.pivots??[])].find(r=>r.station===age)?.before;return b?{cash:b.cash,health:b.health,wellbeing:b.wellbeing,skills:b.skills,pivotFlags:b.pivotFlags,pathway:b.pathway}:null;};
// A follow-up at the same station is offered after that station's questions, so its eligibility
// uses the flags those answers wrote, not the flags from the station opening.
const afterStationPivots=(state,age)=>{
 const recs=[...(state?.pivots??[]),...(state?.history??[]).flatMap(r=>r.pivots??[])].filter(r=>r.station===age);
 if(!recs.length)return beforeStation(state,age);
 const flags={...(beforeStation(state,age)?.pivotFlags??{})};
 for(const r of recs)Object.assign(flags,r.flags??{});
 return {...(beforeStation(state,age)??{}),pivotFlags:flags};
};
// Money scenes are judged by the ledger of their own time, not by what has been repaid since.
const moneyThen=(state,age)=>{const i=state.history.findIndex(r=>r.age===age);return [i-1,i].map(n=>state.history[n]?.finance).filter(Boolean).map(f=>({...state.finance,...f}));};
export function validStory(story,age,state){
 if(story===undefined)return true;
 if(state&&!Array.isArray(state.history))return false;
 const axes=['physique','iq','eq','craft','drive'];
 const effects=e=>e&&['cash','health','wellbeing'].every(k=>Number.isFinite(e[k]))&&e.skills&&Object.entries(e.skills).every(([k,v])=>axes.includes(k)&&Number.isInteger(v)&&v>=0);
 if(!story||!story.people||!['friend','partner'].every(k=>typeof story.people[k]==='string'&&story.people[k].length<40)||!story.flags||!Array.isArray(story.seen)||story.seen.length>ENCOUNTERS.length)return false;
 if(story.queue!==undefined&&(!Array.isArray(story.queue)||story.queue.some(id=>typeof id!=='string'||!byId.has(id))||new Set(story.queue).size!==story.queue.length))return false;
 if(story.afterClimax!==undefined&&!(story.afterClimax&&Number.isInteger(story.afterClimax.age)&&typeof story.afterClimax.cause==='string'))return false;
 if(new Set(story.seen.map(e=>e?.id)).size!==story.seen.length)return false;
 const pairOk=id=>{const k=byId.get(id);return k?.picked||k?.arcBeat||k?.gamble||k?.climax||k?.recovery||k?.upswing||String(id).startsWith('d_omen')||id==='d_turnaround'||id==='d_turnaround_late'||String(id).startsWith('r_')||String(id).startsWith('h_')||k?.bank||k?.year||k?.macro||['love','commitment','parenthood','child_school'].includes(id);};
 if(story.seen.some(e=>story.seen.some(o=>o!==e&&o?.age===e?.age&&!pairOk(o.id)&&!pairOk(e.id))))return false;
 if(story.seen.some(e=>story.seen.filter(o=>o?.age===e?.age).length>2))return false;
 if(!story.seen.every(e=>e&&byId.has(e.id)&&Number.isInteger(e.age)&&e.age>=byId.get(e.id).min&&e.age<=byId.get(e.id).max&&e.age<=age&&byId.get(e.id).options.some(o=>o.id===e.choice)&&typeof e.outcome==='string'&&effects(e.effects)))return false;
 if(state){
  const flags={};let previousAge=-1;
  for(const seen of story.seen){
   if(seen.age<previousAge)return false;previousAge=seen.age;
   const row=state.history.find(r=>r.age===seen.age);if(!row)return false;
   const later=story.seen.filter(o=>o.age===seen.age&&story.seen.indexOf(o)>story.seen.indexOf(seen));
   const minus=(key,base)=>later.reduce((n,o)=>n-(o.effects?.[key]||0),base-(seen.effects[key]||0));
   const stationPivots=state.history.find(r=>r.from===seen.age)?.pivots??(state.pivots??[]).filter(r=>r.station===seen.age);
   const prior={...state,age:seen.age,health:minus('health',row.health),wellbeing:minus('wellbeing',row.wellbeing),cash:minus('cash',row.cash??state.cash),effort:row.effort,pathway:row.pathway,pivots:stationPivots,history:state.history.filter(r=>r.age<=seen.age),story:{...story,flags,pending:null},...(beforeStation(state,seen.age)?{pivotFlags:beforeStation(state,seen.age).pivotFlags}:{})};
   const entry=byId.get(seen.id);const follow=story.seen.some(o=>o!==seen&&o.age===seen.age&&story.seen.indexOf(o)<story.seen.indexOf(seen));const after=follow?afterStationPivots(state,seen.age):null;if(entry.id==='m_crash'){if(!recordedFundLoss(state,seen.age)&&!legacyMarketPrompt(prior))return false;}else if(!['flood_help','remember','remember_mother','th_unpaid_placement'].includes(entry.id)&&entry.eligible&&!entry.eligible(prior)&&!entry.eligible({...prior,health:row.health,wellbeing:row.wellbeing,cash:row.cash??state.cash})&&!(beforeStation(state,seen.age)&&entry.eligible({...prior,...beforeStation(state,seen.age)}))&&!(after&&entry.eligible({...prior,...after}))&&!moneyThen(state,seen.age).some(finance=>entry.eligible({...prior,finance})))return false;
   const flag=encounterChoice(entry.options.find(o=>o.id===seen.choice),state).flag;if(flag)flags[flag]=seen.age;
  }
 }
 const expectedFlags=Object.fromEntries(story.seen.flatMap(e=>{const flag=encounterChoice(byId.get(e.id).options.find(o=>o.id===e.choice),state).flag;return flag?[[flag,e.age]]:[]}));
 if(Object.keys(expectedFlags).length!==Object.keys(story.flags).length||Object.entries(expectedFlags).some(([key,value])=>story.flags[key]!==value))return false;
 if(story.pending===null)return true;
 const pending=story.pending;
 const followPending=story.seen.some(e=>e.age===age);const pendingPrior=followPending?(afterStationPivots(state,age)??beforeStation(state,age)):beforeStation(state,age);
 const followKind=byId.get(pending.id);const followOk=story.seen.some(e=>e.age===age)&&!!(followKind?.gamble||followKind?.climax||followKind?.recovery||followKind?.upswing||followKind?.bank||followKind?.year||followKind?.macro||String(pending.id).startsWith('d_omen')||followKind?.id==='d_turnaround'||followKind?.id==='d_turnaround_late'||String(pending.id).startsWith('r_')||String(pending.id).startsWith('h_')||['love','commitment','parenthood','child_school'].includes(pending.id));
 const held=byId.get(pending.id),heldScene=!!held&&age>=held.min&&age<=held.max;
 return !!pending&&byId.has(pending.id)&&pending.age===age&&(!metAt(story,age)||followOk||heldScene)&&!story.seen.some(e=>e.id===pending.id)&&Array.isArray(pending.candidates)&&pending.candidates.includes(pending.id)&&pending.candidates.every(id=>byId.has(id))&&(!state||heldScene||(eligibleEncounters({...state,...(pendingPrior??{}),story:{...story,pending:null}},followOk).some(e=>e.id===pending.id)||pending.id==='m_crash'&&legacyMarketPrompt(state)||pending.id==='th_mitr_cameo'&&age>=35&&birthYearOf(state)===null&&byId.get(pending.id).eligible(state)));
}
