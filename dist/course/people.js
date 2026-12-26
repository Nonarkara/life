// Who this life actually has. A scene that names a brother, a child or a partner is offered only to a
// life that has one, and a partner with a name is called by it. Offer-time only: saved lives stay valid.
import {flagsOf} from './sim.js';
import {siblingList} from './birth-order.js';
const buried=s=>(s.story?.seen??[]).some(e=>e.id==='d_partner');
export const hasPartner=s=>{const f=flagsOf(s);return [f.married,f.committed,f.apart,f.dating].some(x=>x!==undefined)&&f.separated===undefined&&!buried(s);};
const parentFor=(s,years)=>{const f=flagsOf(s);return f.parent!==undefined&&f.childLost===undefined&&s.age-f.parent>=years;};
const A='\\byour (?:own )?(?:older |elder |younger |little |big )?';
const SIBLING=new RegExp(A+'siblings?\\b','i'),BROTHER=new RegExp(A+'brothers?\\b(?!-in-law)','i'),SISTER=new RegExp(A+'sisters?\\b(?!-in-law)','i');
const CHILD=/\byour (?:own |older |elder |eldest |younger |youngest |little )?(?:(?:grand)?(?:sons?|daughters?|child|children)|kids?)\b(?!-in-law)/i,PARTNER=/\byour (?:partner|wife|husband|spouse|girlfriend|boyfriend)\b|\{partner\}/i;
// These scenes are where the person comes into the story, or follow the one that did.
const MEETS={child:new Set(['l_early_family','r_isan_daughter_2','r_isan_daughter_3','r_isan_daughter_4','r_isan_daughter_5','r_rice_debt_2','r_rice_debt_4','care_returns']),partner:new Set(['love','pick_love','pick_wedding','r_rice_debt_1','teen_boundaries','teen_parenthood','care_returns'])};
// How old the child has to be for the scene to make sense.
const CHILD_AGE={g_gift:10,g_margin:10,class_family_time:4,s_1997:4,s_alone:20};
export function claimsOf(scene){
 const said=scene.title+' '+scene.prompt,tests=[];
 // A route is one long story: only what its scene opens with is checked, not every ending.
 const whole=scene.id.startsWith('r_')?said:[said,...scene.options.flatMap(o=>[o.label,o.outcome,...(o.later??[]).map(l=>l.text)])].join(' ');
 if(SIBLING.test(whole))tests.push(s=>siblingList(s).length>0);
 for(const [pattern,male] of [[BROTHER,true],[SISTER,false]]){const m=whole.match(pattern)?.[0];if(m)tests.push(s=>siblingList(s).some(x=>x.male===male&&(!/older|elder|big/i.test(m)||x.older)&&(!/younger|little/i.test(m)||!x.older)));}
 if(CHILD.test(whole)&&!MEETS.child.has(scene.id))tests.push(s=>parentFor(s,CHILD_AGE[scene.id]??0));
 if(PARTNER.test(whole)&&!MEETS.partner.has(scene.id))tests.push(hasPartner);
 return tests;
}
// "Your partner" is what you say about someone you have not met.
export const namePartner=(text,state)=>{const name=state?.story?.people?.partner;return text&&name&&hasPartner(state)?text.replace(/\byour partner\b/gi,name):text;};
// A question written for two people has its own words for someone on their own.
export const questionFor=(pivot,state)=>{const alone=hasPartner(state)?{}:pivot.alone??{};return {prompt:namePartner(alone.prompt??pivot.prompt,state),context:namePartner(alone.context??pivot.context,state)};};
