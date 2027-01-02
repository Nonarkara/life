// Drama rules for a 10–15 minute life: beats that land, a way back after a fall,
// gambles with visible odds, a last question, and the people who still matter.
// Effects are authored game tuning, not forecasts.
import {rand} from './rand.js';
import {directorDueId} from './life-tragedies.js';
import {birthYearOf} from './thai-history.js';
import {partnerNature,together} from './life-choices.js';

const opt=(id,label,effects,outcome,extra={})=>({id,label,...effects,outcome,...extra});
const seenIds=s=>new Set((s.story?.seen??[]).map(e=>e.id));
const lastBeat=s=>(s.story?.seen??[]).filter(e=>e.id?.startsWith('d_')&&e.id!=='d_reckon'&&e.id!=='d_climax'&&e.id!=='d_climax_late'&&e.id!=='d_recover'&&e.id!=='d_upswing'&&e.id!=='d_upswing_late'&&e.id!=='d_turnaround'&&e.id!=='d_turnaround_late').at(-1);
const fellHard=s=>{
 const rows=s.history??[];
 if(rows.length<2)return false;
 const a=rows.at(-2),b=rows.at(-1);
 return (a.wellbeing-b.wellbeing)>=15||(a.health-b.health)>=15;
};
const worth=s=>s.finance?(s.finance.available+s.finance.reserve-(s.finance.debt??0)):s.cash??0;

export function beatIsDue(state,id){
 return directorDueId(state)===id;
}

const CAREFUL=new Set(['tell','ask','truth','family','police','learn','funeral','leave','no','refuse','quiet','part','settle','drop']);
export function recoveryChance(state){
 const beat=lastBeat(state);if(!beat)return lastFall(state)?.age?0.5:0;
 const plan=state.history?.at(-1)?.profile?.priority??state.profile?.priority;
 let chance=.42;
 if(CAREFUL.has(beat.choice))chance+=.28;
 if(['health','family','love','balance','community'].includes(plan))chance+=.18;
 if((state.skills?.eq??0)>=8)chance+=.08;
 return Math.min(.92,chance);
}

export function climaxAge(state){
 const year=birthYearOf(state)??1981;
 return rand(state.seed,0,year===1981?'climax':'climax:'+year)<.5?60:65;
}

const worstYear=state=>{
 const rows=(state.history??[]).filter(r=>r.age>=15);
 let low=rows[0];
 for(const row of rows)if((row.wellbeing??100)<(low?.wellbeing??100))low=row;
 return low?.age??state.age;
};
export function dramaLine(state,text){
 const beat=lastBeat(state),year=beat?.age??worstYear(state);
 const loss=beat?.id==='d_loved'||beat?.id==='d_partner'?'the person you lost':beat?.id==='d_limb'?'the leg':beat?.id==='d_evict'?'the house':beat?.id==='d_job'?'the job':'the hard year';
 const people=state.story?.people??{};
 return String(text??'').replaceAll('{year}',String(year)).replaceAll('{loss}',loss).replaceAll('{friend}',people.friend??'your friend').replaceAll('{partner}',people.partner??'your partner');
}
export function climaxEnding(state){
 const seen=(state.story?.seen??[]).find(e=>e.id==='d_climax'||e.id==='d_climax_late');
 if(!seen)return null;
 if(seen.choice==='hold')return 'You kept the promise from the worst year, and the last years rose again.';
 if(seen.choice==='spend')return 'You spent the quiet on the people still here, and the line came back up.';
 return 'You gave the last of it away, and someone else carried a lighter year.';
}

export function bondPeople(state){
 const people=state.story?.people??{},flags={...state.pivotFlags,...state.story?.flags};
 const rows=[];
 if(people.friend)rows.push({role:'Friend',name:people.friend,note:flags.friendLost?'apart':flags.friend?'close':'known'});
 if(people.partner&&(flags.dating!==undefined||flags.married!==undefined||flags.committed!==undefined)){
  const nature=together(state)?partnerNature(state):null;
  rows.push({role:'Partner',name:people.partner,note:flags.separated!==undefined?'apart':nature==='difficult'?'hard':nature==='kind'?'kind':'together'});
 }
 if(flags.parent!==undefined)rows.push({role:'Child',name:'Your child',note:flags.childLost?'gone':'growing'});
 return rows.slice(0,3);
}

export function swingOf(before,after){
 const dw=Math.round((after.wellbeing??0)-(before.wellbeing??0));
 const dh=Math.round((after.health??0)-(before.health??0));
 const cashBefore=worth(before),cashAfter=worth(after);
 const money=cashAfter-cashBefore;
 const big=Math.abs(dw)>=15||Math.abs(dh)>=15||(Math.abs(cashBefore)>=50000&&Math.abs(money)>Math.abs(cashBefore)*.3);
 return {dw,dh,money,big,up:dw>=15||dh>=15||money>0&&Math.abs(cashBefore)>=50000&&money>Math.abs(cashBefore)*.3};
}

export function stakesLine(scene){
 if(scene?.stakes)return scene.stakes;
 if(scene?.director)return 'What you do here will still be true in ten years.';
 if(scene?.gamble)return 'The odds are on the table. The result is not.';
 return '';
}

export function spreadDirectorOptions(options){
 const well=options.map(o=>o.wellbeing??0),health=options.map(o=>o.health??0),cash=options.map(o=>o.cash??0);
 const dw=Math.max(...well)-Math.min(...well),dh=Math.max(...health)-Math.min(...health),dc=Math.max(...cash)-Math.min(...cash);
 if(dw>=10||dh>=15||dc>=20000)return options;
 const next=options.map(o=>({...o}));
 let lo=0,hi=0;
 for(let i=1;i<next.length;i++){if((next[i].wellbeing??0)<(next[lo].wellbeing??0))lo=i;if((next[i].wellbeing??0)>(next[hi].wellbeing??0))hi=i;}
 next[lo]={...next[lo],wellbeing:Math.min(-8,(next[lo].wellbeing??0)-8)};
 next[hi]={...next[hi],wellbeing:Math.max(6,(next[hi].wellbeing??0)+6)};
 return next;
}

const RECOVER_IDS=['d_recover','d_recover_late','d_upswing','d_upswing_late','d_recover_2','d_recover_2_late','d_upswing_2','d_upswing_2_late','d_recover_3','d_recover_3_late','d_upswing_3','d_upswing_3_late'];
export function lastFallAge(s){return lastFall(s)?.age??null;}
const lastFall=s=>{
 const rows=s.history??[];
 for(let i=rows.length-1;i>0;i--){
  const drop=(rows[i-1].wellbeing??0)-(rows[i].wellbeing??0),hurt=(rows[i-1].health??0)-(rows[i].health??0);
  if(drop>=15||hurt>=15)return rows[i];
 }
 return lastBeat(s)?{age:lastBeat(s).age}:null;
};
const recoveryIds=s=>(s.story?.seen??[]).filter(e=>/^d_recover/.test(e.id)||/^d_upswing/.test(e.id));
const recoveredSince=(s,age)=>recoveryIds(s).some(e=>e.age>age);
export function recoveryDue(state){
 const fall=lastFall(state);if(!fall||state.age<20)return false;
 if(recoveredSince(state,fall.age))return false;
 const gap=state.age-fall.age;
 return gap>=5&&gap<=10;
}
export function recoveryRound(state){
 return recoveryIds(state).length;
}
export function recoveryLift(state,wellbeing){
 if(!(wellbeing>0))return wellbeing;
 if((state.health??100)<30)return Math.min(wellbeing,6);
 const lift=Math.round(wellbeing*(.75+recoveryChance(state)*.4));
 return Math.max(15,lift);
}
const recoveryOpen=s=>recoveryDue(s);
const recoverEligible=s=>recoveryOpen(s)||(s.story?.seen??[]).some(e=>/^d_recover/.test(e.id));
const upswingEligible=s=>{
 if((s.story?.seen??[]).some(e=>/^d_upswing/.test(e.id))&&!recoveryOpen(s))return true;
 if(s.age<25)return false;
 return recoveryOpen(s)||fellHard(s);
};
const turnEligible=s=>s.story?.seen?.some(e=>e.id==='d_turnaround'||e.id==='d_turnaround_late')||s.age>=20&&(s.wellbeing<=50||(s.history??[]).some(r=>r.wellbeing<=50));
const rivalEligible=s=>s.story?.seen?.some(e=>e.id==='d_rival')||together(s)&&partnerNature(s)==='difficult'&&s.age>=35;
const GAMBLE_SLOTS=[
 {ids:['g_tip','g_fair'],ages:[25,30,35]},
 {ids:['g_side','g_roof'],ages:[40,45,50]},
 {ids:['g_last','g_boat'],ages:[55,60,65]}
];
export function scheduledGambleId(state,slot){
 const row=GAMBLE_SLOTS[slot];
 return row.ids[rand(state.seed,slot,'gamble-pick')<.5?0:1];
}
export function gambleDueId(state){
 if(!state.intake?.class)return null;
 const seen=seenIds(state);
 for(let slot=0;slot<GAMBLE_SLOTS.length;slot++){
  const id=scheduledGambleId(state,slot),ages=GAMBLE_SLOTS[slot].ages;
  if(seen.has(id)||state.age<ages[0]||state.age>ages.at(-1))continue;
  return id;
 }
 return null;
}
const gambleEligible=id=>s=>!!s.intake?.class&&(seenIds(s).has(id)||gambleDueId(s)===id);
const gambleDue=id=>s=>gambleDueId(s)===id&&s.age===GAMBLE_SLOTS.find(row=>row.ids.includes(id)).ages.at(-1);

export const DRAMA_ENCOUNTERS=[
 ...['d_recover','d_recover_late','d_recover_2','d_recover_2_late','d_recover_3','d_recover_3_late'].map(id=>({id,category:'connection',min:25,max:75,priority:2,recovery:true,
  stakes:'Someone from before the fall is offering a way back. Taking it changes the week.',
  title:id.includes('late')?'The chair by the door':'Someone left the light on',
  prompt:'After {loss}, at {year}, {friend} called anyway. Not to ask if you are fine. To ask if you will eat.',
  eligible:s=>{
   if(s.story?.seen?.some(e=>e.id===id))return true;
   if(!recoveryOpen(s))return false;
   const round=Math.min(3,recoveryRound(s)+1),late=rand(s.seed,round,'recover-kind')>=.5;
   const want=round===1?(late?'d_recover_late':'d_recover'):late?'d_recover_'+round+'_late':'d_recover_'+round;
   return want===id;
  },
  options:[
   opt('go','Go, and let them see you',{wellbeing:16,skills:{eq:1}},'You went. They had kept your seat. Nothing was fixed, and the week had a person in it again.'),
   opt('later','Say later, and mean it',{wellbeing:16},'You named a day and kept it. That was the way back.'),
   opt('hide','Stay in and keep the door shut',{wellbeing:-4},'The evening passed. The quiet was easier, and it did not lift anything.')
  ]})),
 ...['d_upswing','d_upswing_late','d_upswing_2','d_upswing_2_late','d_upswing_3','d_upswing_3_late'].map(id=>({id,category:'connection',min:25,max:70,priority:2,upswing:true,
  stakes:'This lift comes from what you already lived. Taking it moves the week.',
  title:id.includes('late')?'A small door opens':'The year turns',
  prompt:'After {loss} at {year}, {partner} or {friend} brings ordinary news that lands harder than it should.',
  eligible:s=>{
   if(s.story?.seen?.some(e=>e.id===id))return true;
   if(!recoveryOpen(s)&&!(s.age>=25&&fellHard(s)))return false;
   const round=Math.min(3,recoveryRound(s)+1),late=rand(s.seed,round,'upswing-kind')>=.5;
   const want=round===1?(late?'d_upswing_late':'d_upswing'):late?'d_upswing_'+round+'_late':'d_upswing_'+round;
   return want===id;
  },
  options:[
   opt('take','Take it with both hands',{wellbeing:18,cash:25000},'You took it. The number moved, and so did the week.'),
   opt('share','Share it the same day',{wellbeing:18,cash:8000,skills:{eq:1}},'You split it before you could get used to holding it. The lift stayed.'),
   opt('wait','Take the careful half',{wellbeing:15},'You took only half, and half was still enough to feel the floor again.')
  ]})),
 ...['d_turnaround','d_turnaround_late'].map(id=>({id,category:'health',min:20,max:75,priority:2,
  stakes:'Mood is low enough that the next choice can turn the year.',
  title:'The week has gone thin',
  prompt:'You have been getting through the days and not much else. One small decision would change the shape of the month.',
  eligible:s=>turnEligible(s)&&(s.story?.seen?.some(e=>e.id===id)||(!(s.story?.seen??[]).some(e=>e.id==='d_turnaround'||e.id==='d_turnaround_late')&&(rand(s.seed,0,'turn-kind')<.5?'d_turnaround':'d_turnaround_late')===id)),
  options:[
   opt('ask','Ask one person for a real hour',{wellbeing:16,skills:{eq:1}},'You asked. They came. The month did not become easy, and it stopped being empty.'),
   opt('walk','Walk until the street looks different',{wellbeing:12,health:3},'You walked past the end of the soi. Coming back, the rooms were the same size and you were not.'),
   opt('push','Push through and say nothing',{wellbeing:-6,health:-3},'You pushed. The work got done. The thin week became a thin month.')
  ]})),
 {id:'d_rival',category:'connection',min:35,max:65,priority:2,
  stakes:'The person at home can make the next five years heavier or lighter.',
  title:'The house has a second weather',
  prompt:'{partner} has been keeping score of small things. Tonight the score is on the table, and so is the door.',
  eligible:rivalEligible,
  options:[
   opt('talk','Stay and say the hard sentence',{wellbeing:8,skills:{eq:2}},'You said it. The night was long. In the morning the score was still there, and so were you.'),
   opt('space','Take a night at your friend’s',{wellbeing:2,cash:-800},'The night away cooled it. Nothing was settled, and nobody threw a plate.'),
   opt('match','Match the score, point for point',{wellbeing:-12},'You matched it. Both of you won a round. The house lost.')
  ]},
 {id:'g_tip',category:'money',min:25,max:35,priority:2,gamble:true,
  stakes:'About half the time this pays. The other half, the money is gone.',
  title:'A tip that sounds like a sure thing',
  prompt:'Someone you half-trust has a stall, a cousin, and a week in which the price will jump. They want an answer before Friday.',
  eligible:gambleEligible('g_tip'),
  options:[
   opt('pass','Keep the money in the tin',{wellbeing:6},'You kept it. Friday came and went. You never found out if the price jumped.'),
   opt('small','Put in a little, odds on the table',{cash:-8000,wellbeing:-1,luck:{chance:.55,success:{cash:28000,wellbeing:12},failure:{cash:0,wellbeing:-10}}},'You put in a little.'),
   opt('heavy','Put in a month of pay',{cash:-25000,wellbeing:-2,luck:{chance:.4,success:{cash:70000,wellbeing:16},failure:{cash:0,wellbeing:-14}}},'You put in a month of pay.')
  ]},
 {id:'g_side',category:'work',min:40,max:50,priority:2,gamble:true,
  stakes:'The work might land. If it does not, the week still costs you.',
  title:'A side job with no paper',
  prompt:'A former colleague has weekend work that pays in cash. No contract. They need a yes tonight.',
  eligible:gambleEligible('g_side'),
  options:[
   opt('pass','Keep the weekend',{wellbeing:6},'You kept the weekend. The colleague found someone else by Sunday.'),
   opt('take','Take it, and see',{cash:0,luck:{chance:.5,success:{cash:40000,wellbeing:10},failure:{cash:-12000,wellbeing:-16,health:-4}}},'You took the weekend work.'),
   opt('half','Take half the days only',{luck:{chance:.6,success:{cash:18000,wellbeing:8},failure:{cash:-4000,wellbeing:-8}}},'You took half the days.')
  ]},
 {id:'g_last',category:'money',min:55,max:65,priority:2,gamble:true,
  stakes:'Late money can double, or it can take the cushion with it.',
  title:'One last roll before the years slow',
  prompt:'A cousin is opening a shop and wants a partner, not a lender. The papers are thin. The soup, they say, will sell itself.',
  eligible:gambleEligible('g_last'),
  options:[
   opt('pass','Wish them well and keep the cushion',{wellbeing:6},'You wished them well. The cushion stayed a cushion.'),
   opt('in','Go in as partner',{cash:-30000,luck:{chance:.45,success:{cash:90000,wellbeing:14},failure:{cash:0,wellbeing:-16}}},'You went in as partner.'),
   opt('lend','Lend a smaller sum, with a date',{cash:-12000,luck:{chance:.58,success:{cash:22000,wellbeing:8},failure:{cash:0,wellbeing:-9}}},'You lent a smaller sum, with a date.')
  ]},
 {id:'g_fair',category:'money',min:25,max:35,priority:2,gamble:true,
  stakes:'The stall might double the tin, or the tin might not come home.',
  title:'A fair stall for one weekend',
  prompt:'A neighbour has a spare table at the weekend market and wants a partner for the deposit. The crowd is real. So is the chance of rain and an empty aisle.',
  eligible:gambleEligible('g_fair'),
  options:[
   opt('pass','Keep the weekend and the tin',{wellbeing:6},'You kept both. Monday the neighbour counted a thin profit and did not mention your name.'),
   opt('half','Put in half the deposit',{cash:-9000,luck:{chance:.58,success:{cash:26000,wellbeing:11},failure:{cash:0,wellbeing:-9}}},'You put in half the deposit.'),
   opt('all','Put in the whole deposit',{cash:-22000,luck:{chance:.42,success:{cash:64000,wellbeing:15},failure:{cash:0,wellbeing:-13}}},'You put in the whole deposit.')
  ]},
 {id:'g_roof',category:'work',min:40,max:50,priority:2,gamble:true,
  stakes:'The roof job pays if the weather holds. If it does not, the week is still gone.',
  title:'A roof that cannot wait for paper',
  prompt:'Rain is due Thursday. A builder you know needs two more pairs of hands and will pay cash if the sheets go on in time.',
  eligible:gambleEligible('g_roof'),
  options:[
   opt('pass','Keep your own week',{wellbeing:6},'You kept your week. The roof went on without you, late, and nobody called.'),
   opt('days','Give two days',{luck:{chance:.57,success:{cash:24000,wellbeing:9},failure:{cash:-6000,wellbeing:-8,health:-3}}},'You gave two days.'),
   opt('week','Give the whole week',{luck:{chance:.46,success:{cash:48000,wellbeing:13},failure:{cash:-14000,wellbeing:-12,health:-5}}},'You gave the whole week.')
  ]},
 {id:'g_boat',category:'money',min:55,max:65,priority:2,gamble:true,
  stakes:'A share in the boat can pay for the quiet years, or it can take the quiet with it.',
  title:'A share in a boat that still floats',
  prompt:'An old classmate is selling a share in a working boat. The engine was rebuilt. The papers are a photocopy. They want an answer before the next tide.',
  eligible:gambleEligible('g_boat'),
  options:[
   opt('pass','Stay on shore with what you have',{wellbeing:6},'You stayed on shore. The boat went out without your name on it.'),
   opt('small','Buy a small share',{cash:-14000,luck:{chance:.56,success:{cash:32000,wellbeing:10},failure:{cash:0,wellbeing:-10}}},'You bought a small share.'),
   opt('big','Buy the larger share',{cash:-32000,luck:{chance:.4,success:{cash:86000,wellbeing:15},failure:{cash:0,wellbeing:-15}}},'You bought the larger share.')
  ]},
 {id:'d_omen',category:'connection',min:45,max:55,priority:1,
  stakes:'This is only a warning. The real question comes later.',
  title:'A sentence you keep not finishing',
  prompt:'You start to say what the worst year taught you, and stop. Someone who was there then is still alive to hear it.',
  eligible:s=>!!s.intake?.class&&(s.story?.seen?.some(e=>e.id==='d_omen')||s.age>=50&&s.age<=55&&rand(s.seed,0,'omen-kind')<1/3),
  options:[
   opt('keep','Keep it for later',{wellbeing:1,flag:'omenKept'},'You kept it. The sentence stayed unfinished, and it did not go away.'),
   opt('hint','Say half of it',{wellbeing:3,skills:{eq:1},flag:'omenHint'},'You said half. They nodded as if they had been waiting.'),
   opt('joke','Make a joke and change the subject',{wellbeing:-2,flag:'omenJoke'},'The joke landed. The subject did not leave the room.')
  ]},
 {id:'d_omen_b',category:'connection',min:45,max:55,priority:1,
  stakes:'This is only a warning. The real question comes later.',
  title:'The receipt you did not throw away',
  prompt:'{friend} finds the old receipt and laughs. You do not. The worst year is still in the drawer, and the last question is not here yet.',
  eligible:s=>!!s.intake?.class&&(s.story?.seen?.some(e=>e.id==='d_omen_b')||s.age>=50&&s.age<=55&&rand(s.seed,0,'omen-kind')>=1/3&&rand(s.seed,0,'omen-kind')<2/3),
  options:[
   opt('keep','Put it back in the drawer',{wellbeing:1,flag:'omenKept'},'You put it back. The drawer shut. The year did not.'),
   opt('hint','Tell {friend} half the story',{wellbeing:3,skills:{eq:1},flag:'omenHint'},'You told half. They kept the receipt on the table.'),
   opt('joke','Say it was a cheap year',{wellbeing:2,flag:'omenJoke'},'They laughed. You almost did.')
  ]},
 {id:'d_omen_c',category:'connection',min:45,max:55,priority:1,
  stakes:'This is only a warning. The real question comes later.',
  title:'A song from the bad year',
  prompt:'The radio plays the song from {year}. {partner} looks over. You can leave it, or you can say why your hand stopped.',
  eligible:s=>!!s.intake?.class&&(s.story?.seen?.some(e=>e.id==='d_omen_c')||s.age>=50&&s.age<=55&&rand(s.seed,0,'omen-kind')>=2/3),
  options:[
   opt('keep','Let the song finish',{wellbeing:1,flag:'omenKept'},'The song finished. You did not.'),
   opt('hint','Say why the song stuck',{wellbeing:3,skills:{eq:1},flag:'omenHint'},'You said why. They turned the radio down, not off.'),
   opt('joke','Change the station and grin',{wellbeing:2,flag:'omenJoke'},'The grin held for one street. The song came back in the next shop.')
  ]},
 ...['d_climax','d_climax_late'].map(id=>({id,category:'connection',min:55,max:70,priority:-4,director:true,climax:true,
  stakes:'This answer writes the last part of the life, and the ending will remember it.',
  title:id==='d_climax'?'What you do with what is left':'The last ordinary evening',
  prompt:'The fall at {year} is still in the room, and so is {loss}. One question is left: what do you do with what remains?',
  eligible:s=>!!s.intake?.class&&(s.story?.seen?.some(e=>e.id===id)||(!(s.story?.seen??[]).some(e=>e.id==='d_climax'||e.id==='d_climax_late')&&s.age>=60&&s.age<=70&&(rand(s.seed,0,'climax-kind')<.5?'d_climax':'d_climax_late')===id)),
  options:[
   opt('hold','Keep the promise from {year}',{wellbeing:16,flag:'climaxHeld'},'You kept it. The last years had a spine, even on the quiet days.'),
   opt('spend','Spend it on the people still here',{wellbeing:20,cash:-20000,flag:'climaxSpent'},'You spent it. The rooms were louder, and the number on the page was smaller.'),
   opt('give','Give the last of it away',{wellbeing:8,cash:-40000,skills:{eq:2},flag:'climaxGave'},'You gave it. Someone else carried a lighter year because you did.')
  ]}))
];

export function resolveLuck(option,roll){
 if(!option?.luck)return {option,won:null};
 const won=roll<option.luck.chance,extra=won?option.luck.success:option.luck.failure;
 const next={...option};
 for(const [k,v] of Object.entries(extra??{})){
  if(k==='skills')next.skills={...(option.skills??{}),...v};
  else if(k==='cash'||k==='health'||k==='wellbeing')next[k]=(option[k]??0)+v;
  else next[k]=v;
 }
 next.outcome=(option.outcome??'')+(won?' It paid.':' It did not pay.');
 next.luckWon=won;
 return {option:next,won};
}

export function crisisPlanOrder(state,plans){
 if(!plans.length)return plans;
 const last=state.history?.at(-1),prev=last?.profile?.priority;
 const crisis=!!lastBeat(state)&&state.age-(lastBeat(state)?.age??0)<=5||fellHard(state)||(state.wellbeing??70)<=30;
 if(!crisis)return plans;
 const prefer=last?.health<(last?.wellbeing??70)?'health':(state.wellbeing??70)<=30?'family':'balance';
 const ranked=[...plans].sort((a,b)=>{
  const score=p=>(p.id===prefer?0:1)+(p.id===prev?2:0);
  return score(a)-score(b);
 });
 return ranked;
}

export function crisisPlanCue(state,planId){
 const last=state.history?.at(-1);
 if(!last)return null;
 if(fellHard(state)||(lastBeat(state)&&state.age-(lastBeat(state)?.age??0)<=5)){
  if(planId==='health')return 'The body took the last blow. Give it this chapter.';
  if(planId==='family'||planId==='love')return 'People held you up. Put them first this time.';
  if(planId===last.profile?.priority)return 'The same plan again will not answer what just happened.';
 }
 if((state.wellbeing??70)<=30&&(planId==='family'||planId==='love'||planId==='friends'))return 'Mood is low. A chapter with people in it can turn it.';
 return null;
}
