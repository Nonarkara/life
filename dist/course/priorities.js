// What a person puts first for the next five years. The choices change with age.
// Effects are authored game tuning: pay is a share of earnings, mood and body are small nudges.
export const PRIORITIES={
 school:{label:'School',cue:'Books first while childhood passes',aim:'balance',focus:'growth',mood:-1},
 friends:{label:'Friends',cue:'Soi afternoons that stay for life',aim:'connection',focus:'connection',mood:2},
 play:{label:'Playing outside',cue:'Canal swims, bikes and skinned knees',aim:'sport',focus:'variety',mood:1,body:2},
 help:{label:'Helping at home',cue:'Carry a share of the household early',aim:'security',focus:'contribution',care:1},
 exams:{label:'Exams',cue:'Cram schools, scholarships, little rest',aim:'balance',focus:'growth',mood:-2},
 love:{label:'Love',cue:'Build your days around someone else',aim:'connection',focus:'connection',mood:1},
 earn:{label:'Earning early',cue:'Bring home wages before your peers',aim:'security',focus:'security',pay:.08,mood:-1},
 sport:{label:'A sport',cue:'Sweat, discipline and a team',aim:'sport',focus:'recognition',mood:1,body:1},
 band:{label:'Playing in a band',cue:'Rehearsal rooms over the safe track',aim:'art',focus:'recognition',mood:1},
 career:{label:'Career',cue:'Climb faster, paid in long hours',aim:'security',focus:'recognition',pay:.08,mood:-1},
 money:{label:'Money',cue:'Build a buffer for the next storm',aim:'security',focus:'security',pay:.05,body:-1},
 study:{label:'New skills',cue:'Relearn your craft mid-road',aim:'balance',focus:'growth',pay:-.04},
 adventure:{label:'Leaving and seeing',cue:'Leave the familiar road behind',aim:'art',focus:'variety',pay:-.05,mood:2},
 family:{label:'Family',cue:'Put the household ahead of yourself',aim:'connection',focus:'connection',pay:-.03,mood:1,care:1},
 home:{label:'A home of your own',cue:'Save for walls that are truly yours',aim:'security',focus:'security',mood:1},
 balance:{label:'Balance',cue:'Guard your body and quiet evenings',aim:'balance',focus:'variety',pay:-.02,mood:2,body:1},
 children:{label:'Your children',cue:'Give your best hours to the next generation',aim:'connection',focus:'contribution',pay:-.03,care:1},
 parents:{label:'Your parents',cue:'Stay close as their strength fades',aim:'connection',focus:'contribution',pay:-.04,mood:-1,care:1},
 health:{label:'Your health',cue:'Protect the body that carries you',aim:'balance',focus:'security',pay:-.02,body:3},
 community:{label:'Your community',cue:'Show up for the soi and neighbors',aim:'connection',focus:'contribution',pay:-.02,mood:1,duty:1},
 grandchildren:{label:'Grandchildren',cue:'Sit at the table while the house is full',aim:'connection',focus:'connection',mood:2,care:1},
 merit:{label:'Temple and merit',cue:'Temple bells, dawn alms, letting go',aim:'balance',focus:'contribution',mood:2,duty:1},
 travel:{label:'Seeing places',cue:'See the provinces while you still can',aim:'art',focus:'variety',pay:-.03,mood:2},
 legacy:{label:'What you leave behind',cue:'Shape what stays after you leave',aim:'security',focus:'contribution',duty:1}
};
const BANDS=[[10,15,['school','friends','play','help']],[15,20,['exams','friends','love','earn','sport','band']],[20,30,['career','money','love','study','adventure']],[30,45,['family','career','money','home','balance']],[45,60,['children','parents','money','health','community']],[60,200,['health','grandchildren','merit','travel','legacy']]];
export const prioritiesFor=age=>BANDS.find(([a,b])=>age>=a&&age<b)?.[2]??[];
export const priorityFx=id=>Object.hasOwn(PRIORITIES,id)?PRIORITIES[id]:null;
