// A dare for the next five years: something to try for, said out loud before the years begin.
// Two are dealt from this life's own situation and one may be taken, or neither. Nothing is lost by
// leaving them. A dare taken is settled by the record alone, never by a roll of its own, so every one
// can be planned for. Rewards and costs are authored game tuning.
import {rand} from './rand.js';
import {netWorth} from './finance.js';
import {chapterPlans} from './chapter-play.js';
export const DARE_KEPT=4,DARE_BROKEN=-2;
const AXIS=['physique','iq','eq','craft','drive'];
const worth=s=>s.finance?netWorth(s.finance):s.cash??0;
const effort=(row,k)=>row?.effort?.[k]??0;
// Only what none of the offered plans already gives: a dare has to bend the plan to be one.
const stretch=(s,k)=>chapterPlans(s).every(p=>(p.effort[k]??0)<4);
export const weakest=s=>AXIS.reduce((x,y)=>s.skills[y]<s.skills[x]?y:x);
const gained=(a,b,k)=>b.skills[k]-a.skills[k];
// `open` says when a dare means something. `met` reads the life before, the life after and the row
// that records the years between.
export const DARES={
 lighter:{label:'Come out happier than you go in',open:s=>s.wellbeing<=88,met:(a,b)=>Math.round(b.wellbeing)>Math.round(a.wellbeing)},
 strong:{label:'Come out as strong as you go in',open:s=>s.age>=20&&s.health>=40,met:(a,b)=>Math.round(b.health)>=Math.round(a.health)},
 quarter:{label:'Add a quarter to what you own',open:s=>s.age>=20&&worth(s)>=20000,met:(a,b)=>worth(b)>=worth(a)*1.25},
 clear:{label:'Owe nobody by the end',open:s=>s.age>=20&&s.finance?.debt>0,met:(a,b)=>b.finance?.debt===0},
 body:{label:'Give your body four points or more',plan:true,open:s=>stretch(s,'physique'),met:(a,b,row)=>effort(row,'physique')>=4},
 mind:{label:'Give your mind four points or more',plan:true,open:s=>stretch(s,'iq'),met:(a,b,row)=>effort(row,'iq')>=4},
 people:{label:'Give people four points or more',plan:true,open:s=>stretch(s,'eq'),met:(a,b,row)=>effort(row,'eq')>=4},
 maker:{label:'Make things: four points or more',plan:true,open:s=>stretch(s,'craft'),met:(a,b,row)=>effort(row,'craft')>=4},
 road:{label:'See one new place on the road',plan:true,open:s=>s.age>=25,met:(a,b)=>(b.stops??[]).some(x=>x.age===a.age)},
 smoke:{label:'Put the cigarettes down',open:s=>s.age>=20&&s.profile?.smoke==='yes',met:(a,b,row)=>row?.profile?.smoke!=='yes'},
 weakest:{label:'Gain three in your weakest skill',about:weakest,open:()=>true,met:(a,b)=>gained(a,b,weakest(a))>=3}
};
const list=s=>Array.isArray(s?.dares)?s.dares:[];
export const canDare=s=>s?.stage==='review'&&s.age>=10&&s.age<80;
// At most one of the pair is decided by the plan alone; the other has to be lived to be known.
// The two dealt at one review are always the same two, and a dare already kept is not dealt again
// until every other one has had its turn.
export function dealtDares(s){
 if(!canDare(s))return [];
 const done=new Map();for(const d of list(s))if(d.age!==s.age)done.set(d.id,(done.get(d.id)??0)+1);
 return Object.keys(DARES).filter(id=>DARES[id].open(s)).map(id=>[(done.get(id)??0)+rand(s.seed,s.age,'dare-'+id),id]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]).reduce((pair,id)=>pair.length<2&&!(DARES[id].plan&&pair.some(p=>DARES[p].plan))?[...pair,id]:pair,[]);
}
// A dare the plan alone decides can be answered before the years begin: true, false, or null for the rest.
export function dareOnPlan(s){const d=dareAt(s);return d&&DARES[d.id].plan?!!DARES[d.id].met(s,s,{effort:s.effort,profile:s.profile}):null;}
export const dareAt=(s,age=s?.age)=>list(s).find(d=>d.age===age)??null;
// Taking the same dare twice puts it down again.
export function takeDare(s,id){
 if(!canDare(s)||!dealtDares(s).includes(id))return s;
 const rest=list(s).filter(d=>d.age!==s.age),same=dareAt(s)?.id===id;
 return {...s,dares:same?rest:[...rest,{age:s.age,id}]};
}
// Settled once, when the years are over. A life that ended inside them leaves the dare open.
export function settleDare(before,after){
 const dare=dareAt(before);if(!dare||after.stage!=='review')return after;
 const row=after.history.at(-1),kept=!!DARES[dare.id].met(before,after,row);
 const wellbeing=Math.max(0,Math.min(100,after.wellbeing+(kept?DARE_KEPT:DARE_BROKEN)));
 return {...after,wellbeing,dares:list(after).map(d=>d.age===dare.age?{...d,kept}:d),history:[...after.history.slice(0,-1),{...row,wellbeing,dare:{id:dare.id,kept}}]};
}
export function dareTally(s){const settled=list(s).filter(d=>typeof d.kept==='boolean');return {kept:settled.filter(d=>d.kept).length,taken:settled.length};}
export const validDares=s=>s.dares===undefined||Array.isArray(s.dares)&&s.dares.length<=16&&new Set(s.dares.map(d=>d?.age)).size===s.dares.length&&s.dares.every(d=>d&&Object.hasOwn(DARES,d.id)&&Number.isInteger(d.age)&&d.age>=10&&d.age<=s.age&&(d.kept===undefined||typeof d.kept==='boolean'));
