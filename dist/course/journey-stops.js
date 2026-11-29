// Authored journey-stop catalogue. Data only: safe to read before the simulation starts.
export const STOPS={
 s_huahin:{kind:'sea',label:'The sea at Hua Hin'},s_samui:{kind:'sea',label:'The sea at Ko Samui'},s_krabi:{kind:'sea',label:'The cliffs at Krabi'},
 h_inthanon:{kind:'hills',label:'The cold at Doi Inthanon'},h_maehong:{kind:'hills',label:'The mist at Mae Hong Son'},h_khaoyai:{kind:'hills',label:'The forest at Khao Yai'},
 t_suthep:{kind:'holy',label:'The steps at Doi Suthep'},t_phanom:{kind:'holy',label:'The chedi at That Phanom'},t_mahathat:{kind:'holy',label:'The chedi at Nakhon Si Thammarat'},
 m_soi:{kind:'meal',label:'Khao soi in Chiang Mai'},m_somtam:{kind:'meal',label:'Som tam by the road in Isan'},m_taipla:{kind:'meal',label:'Gaeng tai pla in the south'},m_boat:{kind:'meal',label:'Boat noodles in Ayutthaya'},m_mango:{kind:'meal',label:'Mango and sticky rice at the market'},m_hoi:{kind:'meal',label:'Oyster omelette on Yaowarat'},
 r_ranong:{kind:'rest',label:'The hot springs at Ranong'},r_sankam:{kind:'rest',label:'The hot springs at San Kamphaeng'},
 g_alms:{kind:'give',label:'Give at dawn to the alms bowl'},g_school:{kind:'give',label:'Pay a stranger’s school fees'},g_temple:{kind:'give',label:'Give to rebuild a village temple'}
};

// A stop is planned at the review that begins its chapter. The stop earns
// credit only after the life has moved past that review.
export const roadPlans=state=>Array.isArray(state?.stops)?state.stops.filter(stop=>stop&&typeof stop.id==='string'&&Number.isInteger(stop.age)):[];
export const visitedStops=state=>roadPlans(state).filter(stop=>stop.age<state.age);

export const roadBudgetAllows=state=>(state.finance?.budget?.fun??10)>=10;
export function settleRoadPlan(state){
 const plans=roadPlans(state);
 if(roadBudgetAllows(state)||!plans.some(stop=>stop.age===state.age))return state;
 return {...state,stops:plans.filter(stop=>stop.age!==state.age)};
}
