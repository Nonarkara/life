import {JULY_EPISODE,crisisQuestions} from './crisis-chapter.js';
// The spine of a life: thirty hard questions across the fourteen five-year
// stations from ten to seventy-five.
//
// Every question is a fork with a cost on both sides. None of them is a free
// win, and none of them asks what the player already knows. The answers are
// recorded in the history row, they lock part of the coming five years, and
// some of them are gambles where the same luck is shared with every branch.
//
// These are authored game decisions, not advice about a real life.
import {flagsOf,rand} from './sim.js';
import {hasPartner,namePartner} from './people.js';
import {siblingList} from './birth-order.js';
import {REGIONS,regionIdFor,homeRegion} from './regions.js';
import {MARKET_PIVOTS,marketFits} from './market-moments.js';
import {LEAGUE_PIVOTS,leagueFits} from './league-bets.js';
import {JOB_PIVOTS,jobFits} from './job-moves.js';
import {netWorth} from './finance.js';
import {sceneFits,birthYearOf} from './thai-history.js';

// A station is one of the fourteen five-year reviews a life passes through.
export const STATIONS=[10,15,20,25,30,35,40,45,50,55,60,65,70,75];
export const ERAS={
  childhood:{label:'Childhood',note:'The house decides for you.'},
  school:{label:'Schooling',note:'Your books and your people pull in different directions.'},
  building:{label:'Building',note:'The years when a life takes its shape.'},
  turning:{label:'Turning points',note:'The years when other people need you.'},
  later:{label:'Later years',note:'The years when you answer to yourself.'},
};
const era=station=>station<15?'childhood':station<20?'school':station<40?'building':station<60?'turning':'later';

export const PIVOTS=[
 // ---- station 10: childhood -------------------------------------------------
 {
  id:'child-roof',station:10,
  prompt:'The house needs a new roof and the market stall needs hands. There is only one of you to give.',
  context:'Your mother is at the stall before dawn. The school fee is due on Friday.',
  options:[
   {id:'stall',label:'Work the stall with your mother after school',cost:'Your books slip. The household gets two pairs of hands.',
    effects:{cash:9000,health:-2,wellbeing:1,skills:{drive:1,eq:1}},locks:{drive:2},
    note:'You carried crates at the stall after school.'},
   {id:'books',label:'Keep your books and let the household carry it',cost:'The roof waits another year. Your mother works later.',
    effects:{cash:-1500,wellbeing:-3,skills:{iq:1}},locks:{iq:3},
    note:'You kept your books while the roof waited.'},
   {id:'scholarship',label:'Ask the teacher about a scholarship',cost:'It depends entirely on who is listening.',
    luck:{chance:.45,success:{cash:7000,skills:{iq:1}},failure:{wellbeing:-2}},
    note:'You asked the teacher about a scholarship.'}
  ]
 },
 {
  id:'child-sponsor',station:10,
  prompt:'A man from the next soi offers to pay your school fees for three years of work in his workshop afterwards.',
  context:'He is not a bad man. He is a man who counts.',
  options:[
   {id:'accept',label:'Accept, and keep the promise',cost:'Three years are spoken for before you are fifteen.',
    effects:{cash:4000,skills:{craft:1}},locks:{craft:3},flags:{sponsored:true},
    note:'A workshop owner paid your way, and the years after it were his.'},
   {id:'refuse',label:'Refuse. The debt is yours or no one’s',cost:'The stall stays short-handed for another year.',
    effects:{cash:-2000,wellbeing:-1},
    note:'You turned down the workshop man and kept your freedom.'},
   {id:'terms',label:'Ask him to put the promise in writing',cost:'He may respect the question, or he may not.',
    luck:{chance:.5,success:{cash:12000,skills:{craft:1},flags:{sponsored:true}},failure:{wellbeing:-3,cash:-2000}},
    note:'You asked for the promise in writing.'}
  ]
 },
 {
  id:'child-water-bike',station:10,
  prompt:'The older kids are teaching themselves to swim in the canal and ride the borrowed bicycle down the lane. Both leave scrapes.',
  context:'Nobody learns to balance without learning how to fall first.',
  options:[
   {id:'dive',label:'Jump in, take the scrapes, and learn both',cost:'Skinned knees and swallowed canal water before you find your balance.',
    effects:{health:2,wellbeing:2,skills:{physique:1,drive:1}},locks:{physique:2},flags:{learnedSwimBike:true},
    note:'You learned to fall, to swim in the canal, and to ride the borrowed bike.'},
   {id:'swim',label:'Learn to swim first and keep your feet on the ground',cost:'You stay safe in deep water, though the bicycle waits.',
    effects:{health:1,wellbeing:1,skills:{physique:1}},locks:{physique:2},flags:{learnedSwim:true},
    note:'You learned to swim in the canal and kept a steady footing.'},
   {id:'mend',label:'Patch the bicycle tyres and watch how the gears work',cost:'You miss the races, but your hands learn the machine.',
    effects:{cash:1500,skills:{craft:1,iq:1}},locks:{craft:2},flags:{fixedBikes:true},
    note:'You learned how the bicycle worked before you rode it.'}
  ]
 },
 // ---- station 15: schooling -------------------------------------------------
 {
  id:'school-apprentice',station:15,
  prompt:'School says continue. The workshop says start now and earn while you learn.',
  context:'Your hands are better than your marks. Your marks are better than your hands.',
  options:[
   {id:'school',label:'Continue school',cost:'Two years of fees and no earnings.',
    effects:{cash:-6000,skills:{iq:1}},locks:{iq:2},pathway:'school',
    note:'You stayed in school when work was offered.'},
   {id:'apprentice',label:'Start the apprenticeship',cost:'The learning is paid in hours, not in pay.',
    effects:{cash:8000,health:-1,skills:{craft:1,physique:1}},locks:{craft:3},pathway:'vocational',
    note:'You took the apprenticeship and learned by doing.'},
   {id:'both',label:'Ask to do the school work in the evenings',cost:'Both, at the price of sleep.',
    effects:{cash:4000,health:-3,wellbeing:-2,skills:{iq:1,craft:1}},locks:{craft:2},
    note:'You did the workshop by day and the books by lamplight.'}
  ]
 },
 {
  id:'school-leave',station:15,
  prompt:'Your friends have a place on a building site in Bangkok for the summer. It pays more than your family needs.',
  context:'The site is in the heat. The money is real.',
  options:[
   {id:'go',label:'Go with them for the summer',cost:'The heat takes something out of you. The money comes in.',
    effects:{cash:12000,health:-4,wellbeing:1,skills:{physique:1,drive:1}},locks:{physique:2},
    note:'You spent a summer on a building site in Bangkok.'},
   {id:'stay',label:'Stay and keep the term',cost:'Your friends moved on without you.',
    effects:{wellbeing:-2,skills:{iq:1}},locks:{iq:2},
    note:'You stayed in school while your friends went to the site.'},
   {id:'send',label:'Send your earnings home and take night classes',cost:'Your body pays first.',
    effects:{cash:9000,health:-5,skills:{iq:1}},locks:{iq:2},
    note:'You worked the site and studied at night.'}
  ]
 },
 {
  id:'school-fall-climb',station:15,
  prompt:'A hard fall during the district trial leaves your wrist sprained and your confidence shaken right before the practical exam.',
  context:'Getting back up hurts more at fifteen than it did at five.',
  options:[
   {id:'rise',label:'Strap the wrist and finish the trial anyway',cost:'The wrist aches all term, but you do not let the fall define you.',
    effects:{health:-2,wellbeing:3,skills:{drive:1,physique:1}},locks:{drive:2},flags:{roseAfterFall:true},
    note:'You strapped your wrist after a hard fall and finished the trial.'},
   {id:'retrain',label:'Switch to the written and design bench while you heal',cost:'You give up the field medal to sharpen your mind and hands.',
    effects:{wellbeing:1,skills:{iq:1,craft:1}},locks:{iq:2},
    note:'You turned a painful fall into quiet study at the design bench.'},
   {id:'rest-work',label:'Step back from the trial and cover shifts at home',cost:'You heal cleanly and help the house, though the medal goes to someone else.',
    effects:{cash:5000,health:2,wellbeing:-1,skills:{eq:1}},
    note:'You stepped back after the fall to heal and help at home.'}
  ]
 },
 // ---- station 20: building --------------------------------------------------
 {
  // The fork a provincial life of this age actually met. Nobody here is under twenty.
  id:'three-roads',station:20,heading:'College, family work, or marriage?',
  prompt:'You are twenty and the family still counts on you. The people who own the oil press in town have sent an aunt to speak to them about you. Under the rice tin there is a letter from a college in Bangkok.',
  context:'Nobody at home has said which they want. Someone has started wiping the same shelf.',
  options:[
   {id:'stay',label:'Stay and carry on the family’s work',cost:'The same road and the same people, for life.',
    effects:{cash:6000,wellbeing:1,skills:{craft:1}},flags:{keptShop:true},pathway:'work',
    note:'You stayed. You still keep a Bangkok bus timetable in the drawer.'},
   {id:'marry',label:'Say yes to the oil press family',cost:'A big house, and their name on everything.',
    effects:{cash:40000,wellbeing:2},flags:{married:20,oilPress:true},pathway:'work',
    note:'You said yes. The wedding took three days and you learned the price of everything in that house.'},
   {id:'go',label:'Take the letter and go to Bangkok',cost:'The fare, the fees, and the faces at the bus.',
    effects:{cash:-12000,wellbeing:3,skills:{iq:2}},locks:{iq:3},flags:{wentBangkok:20},pathway:'college',moveTo:'bang-na',
    note:'You left on the morning bus. The aunt from the oil press was at the stop and looked the other way.'}
  ]
 },
 {
  id:'college-cost',station:20,
  prompt:'College costs more than the family can pay. A loan would follow you for a decade.',
  context:'The figures are clear. What they do not say is what a decade feels like.',
  options:[
   {id:'merit',label:'Sit the provincial scholarship examination',cost:'Every evening goes to exam papers and tutoring younger students.',
    requires:{iq:8},effects:{cash:-2000,health:-1,wellbeing:2,skills:{iq:2,drive:1}},locks:{iq:3},pathway:'college',flags:{meritScholar:true},
    note:'You won a provincial merit scholarship to attend college.'},
   {id:'loan',label:'Take the loan and go',cost:'A decade of your income, decided now.',
    requires:{cash:8000},effects:{cash:-20000,wellbeing:-2,skills:{iq:1}},locks:{iq:3},pathway:'college',
    note:'You took the loan and went.'},
   {id:'work',label:'Start work and pay for it yourself',cost:'The first years of your life are given to a wage.',
    effects:{cash:15000,skills:{drive:1}},locks:{drive:2},pathway:'work',
    note:'You started work and paid your own way.'},
   {id:'half',label:'Study part time while you work',cost:'Everything at once, nothing at full strength.',
    effects:{cash:6000,health:-2,skills:{iq:1,eq:1}},locks:{iq:2},
    note:'You studied in the evenings and worked in the days.'}
  ]
 },
 {
  id:'stall-paper',station:20,
  prompt:'Your mother asks you to put your name on the stall’s paperwork so it can survive this year.',
  context:'The stall is hers and your grandmother’s. After your name, it is half yours.',
  options:[
   {id:'sign',label:'Sign. The stall is the family’s only floor',cost:'Half the stall is yours to keep or to lose.',
    effects:{cash:8000,wellbeing:2},flags:{stallShare:true},locks:{eq:2},
    note:'You put your name on the stall’s paperwork.'},
   {id:'refuse',label:'Refuse. Your life cannot be tied to a stall',cost:'Your mother carries the year alone.',
    effects:{wellbeing:-5,cash:0},flags:{stallRefused:true},
    note:'You refused to sign the stall’s papers.'},
   {id:'buy',label:'Offer to buy the stall outright',cost:'Most of what you have, for a business that never sleeps.',
    effects:{cash:-14000,wellbeing:1,skills:{drive:1}},flags:{stallOwner:true},locks:{drive:3},
    note:'You bought the stall your family had kept for two generations.'}
  ]
 },
 // ---- station 25: building --------------------------------------------------
 {
  id:'city-pay',station:25,
  prompt:'A job in Bangkok pays three times what your work here pays. The work here is the work you love.',
  context:'The offer is real and it is dated. The city is not the same as the room you are in now.',
  options:[
   {id:'take',label:'Take the offer',cost:'The city takes the years you would have spent making things.',
    effects:{cash:25000,wellbeing:-3,skills:{drive:1}},locks:{drive:3},pathway:'work',
    note:'You took the Bangkok offer.'},
   {id:'stay',label:'Stay and build it slowly here',cost:'Slower, smaller, yours.',
    effects:{cash:4000,wellbeing:3,skills:{craft:2}},locks:{craft:3},pathway:'independent',
    note:'You stayed and built your work slowly.'},
   {id:'negotiate',label:'Ask for more money to stay',cost:'The offer may survive the asking, or it may not.',
    luck:{chance:.55,success:{cash:20000,wellbeing:2,skills:{craft:1}},failure:{cash:3000,wellbeing:-4}},
    note:'You asked for more to stay.'}
  ]
 },
 {
  id:'partner-choice',station:25,
  prompt:'There is the person your family approves of, and the person you actually want. You can only have one road.',
  context:'Your mother has already started talking to the first family.',
  options:[
   {id:'family',label:'Take the family’s road',cost:'A safer marriage, and a quieter room.',
    effects:{wellbeing:-2,cash:6000},flags:{married:25},locks:{eq:2},
    note:'You married {partner}. Your family had smoothed the road for you.'},
   {id:'your-own',label:'Choose the person you want',cost:'Your mother is disappointed, and says so for years.',
    effects:{wellbeing:4,skills:{eq:1}},flags:{married:25,defiedFamily:true},
    note:'You chose {partner}, the person your family did not choose for you.'},
   {id:'wait',label:'Wait a year and decide with more distance',cost:'A year of waiting is not a year of yours.',
    effects:{wellbeing:-1,skills:{iq:1}},
    note:'You waited a year before choosing anyone.'}
  ]
 },
 // ---- station 30: the flood year --------------------------------------------
 {
  id:'flood-repair',station:30,heading:'Spend the household’s savings on flood repairs?',
  prompt:'The flood has taken the roof, the wiring and half the furniture. The repairs would take ฿30,000 from the household account.',
  context:'The house is your mother’s and your father’s. It is also where you sleep.',
  options:[
   {id:'repair',label:'Repair the house',cost:'Thirty thousand baht of the household’s money, into a building that is not yours alone.',
    effects:{cash:-30000,wellbeing:2},locks:{eq:2},
    note:'The household paid ฿30,000 to put the roof back.'},
   {id:'savings',label:'Keep the money and rebuild your own',cost:'The family finds another way to live.',
    effects:{wellbeing:-4},flags:{leftTheHouse:true},
    note:'The household kept its money, and you let the house go.'},
   {id:'split',label:'Split it: repair half, keep half',cost:'฿15,000 of the household’s money. Half a house is still a house to live in.',
    effects:{cash:-15000,wellbeing:-1},
    note:'The household paid ฿15,000. Half the house is repaired.'}
  ]
 },
 {
  id:'flood-move',station:30,
  prompt:'Your father’s cousin has land in the provinces and a house with space. Staying means rebuilding in the same lane.',
  context:'In the provinces nobody knows your name. In the lane everybody does.',
  options:[
   {id:'move',label:'Move the family to the provinces',cost:'Your mother leaves the stall and the neighbourhood.',
    effects:{cash:15000,wellbeing:-5,skills:{craft:1}},flags:{movedProvince:true},locks:{craft:2},
    note:'You moved the family to the provinces after the flood.'},
   {id:'stay',label:'Stay in the lane and rebuild',cost:'You rebuild in the same water that took it.',
    effects:{cash:-10000,wellbeing:3,skills:{drive:1}},
    note:'You stayed in the lane and rebuilt what the flood took.'}
  ]
 },
 // ---- station 35: building --------------------------------------------------
 {
  id:'year-abroad',station:35,
  prompt:'A year of study abroad is offered to you. If it fails, no money comes back.',
  context:'One year away from everyone you have made. The work you have built stays behind.',
  options:[
   {id:'go',label:'Go for the year',cost:'A year away, and the risk that it is a wasted year.',
    effects:{cash:-18000,skills:{iq:2}},locks:{iq:3},
    note:'You spent a year studying abroad.'},
   {id:'stay',label:'Stay and go deeper where you are',cost:'The year passes without the horizon changing.',
    effects:{cash:6000,skills:{craft:1}},locks:{craft:2},
    note:'You stayed and went deeper into your own work.'},
   {id:'half-year',label:'Go for half a year, leave the rest',cost:'Neither the year nor the work gets your full self.',
    effects:{cash:-6000,health:-2,skills:{iq:1,craft:1}},
    note:'You went abroad for half a year and came back early.'}
  ]
 },
 {
  id:'partner-business',station:35,
  prompt:'A friend asks you to put your name and your savings into a small workshop with him.',
  context:'He is good with his hands and careless with money. You are the opposite.',
  options:[
   {id:'join',label:'Put your name and savings in',cost:'Your savings, your name, your friend’s habits.',
    effects:{cash:-20000,skills:{drive:2,craft:1}},flags:{founder:35},locks:{drive:3},
    note:'You put your name and your savings into the workshop.'},
   {id:'lend',label:'Lend the money, keep your name out',cost:'He has your money and none of your risk.',
    effects:{cash:-12000,wellbeing:-1,flags:{lentToFriend:true}},
    note:'You lent your friend the money and kept your name off it.'},
   {id:'decline',label:'Decline',cost:'The friendship cools. The workshop does well anyway.',
    effects:{wellbeing:-2,cash:3000},
    note:'You turned your friend down.'}
  ]
 },
 // ---- station 40: turning ---------------------------------------------------
 {
  id:'promotion-away',station:40,
  prompt:'The promotion comes with relocation. The salary doubles. The family stays where it is.',
  context:'You have a child’s school year and a parent’s bad back to think about.',
  options:[
   {id:'go',label:'Take it',cost:'You commute from another city, or you commute alone.',
    effects:{cash:30000,wellbeing:-4,skills:{drive:1}},locks:{drive:2},
    note:'You took the promotion in another city.'},
   {id:'stay',label:'Refuse and stay',cost:'The ceiling stays where it is.',
    effects:{cash:5000,wellbeing:4,skills:{eq:1}},locks:{eq:3},
    note:'You turned the promotion down and stayed.'},
   {id:'negotiate',from:2012,label:'Ask whether the work can be done from home',cost:'A question that may end the offer.',
    luck:{chance:.5,success:{cash:22000,wellbeing:2},failure:{cash:4000,wellbeing:-5}},
    note:'You asked if the job could be done from home.'}
  ]
 },
 {
  id:'parent-ill',station:40,
  prompt:'Your mother is ill and the family needs someone home for the months it will take.',
  context:'Your partner is working. Your work is waiting. Someone has to be at the bedside.',
  alone:{context:'Your work is waiting. Someone has to be at the bedside.'},
  options:[
   {id:'care',label:'You go home and care for her',cost:'Your own work stops for a while.',
    effects:{cash:-15000,wellbeing:3,skills:{eq:2}},flags:{caredForMother:true},locks:{eq:3},
    note:'You went home to care for your mother.'},
   {id:'split',together:true,label:'Share it with your partner',cost:'Neither of you is fully there.',
    effects:{cash:-5000,wellbeing:-1,skills:{eq:1}},
    note:'You shared the caring with your partner.'},
   {id:'pay',label:'Pay for care and stay at work',cost:'Care is bought, not given. She notices.',
    effects:{cash:-10000,wellbeing:-4},
    note:'You paid for the care and stayed at work.'}
  ]
 },
 // ---- station 45: turning ---------------------------------------------------
 {
  id:'share-offer',station:45,
  prompt:'The firm offers you a share of the business: less pay now, and a piece of it later.',
  context:'The offer is in writing. The firm is small. The share is real.',
  options:[
   {id:'accept',label:'Take the share',cost:'Your pay drops now. Your claim grows later.',
    effects:{cash:-8000,wellbeing:1,skills:{drive:1}},flags:{partnered:45},locks:{drive:2},
    note:'You took a share of the firm instead of a raise.'},
   {id:'raise',label:'Take the raise instead',cost:'You own nothing but your hours.',
    effects:{cash:22000,skills:{drive:1}},
    note:'You took the raise and no share.'},
   {id:'both',label:'Ask for a smaller share and a smaller cut',cost:'Less of everything, but not nothing.',
    effects:{cash:8000,flags:{partnered:45}},
    note:'You negotiated a smaller share and a smaller cut.'}
  ]
 },
 {
  id:'buy-house',station:45,
  prompt:'The house your family rents is for sale. The price is a number you can just about reach.',
  context:'Renting keeps the money liquid. Buying keeps the walls.',
  options:[
   {id:'buy',label:'Buy it',cost:'Your savings become bricks and land.',
    requires:{cash:24000},effects:{cash:-30000,wellbeing:4,flags:{ownsHouse:true}},
    note:'You bought the house your family had been renting.'},
   {id:'rent',label:'Keep renting and keep the money',cost:'Another landlord, another decade.',
    effects:{cash:15000,wellbeing:-2},
    note:'You kept renting and kept the money.'},
   {id:'share',label:'Buy it with your mother',cost:'Shared walls, shared costs, shared decisions.',
    effects:{cash:-15000,wellbeing:3,flags:{sharedHouse:true}},
    note:'You bought the house together with your mother.'}
  ]
 },
 // ---- station 50: turning ---------------------------------------------------
 {
  id:'child-city',station:50,
  prompt:'Your child has a place at a school in another city. You could go with them.',
  context:'Your work is here. Their school is there. There is no version where both are easy.',
  options:[
   {id:'move',label:'Move the family with them',cost:'Your work, your network, your routine.',
    effects:{cash:-10000,wellbeing:3,skills:{eq:2}},flags:{movedForChild:true},locks:{eq:2},
    note:'You moved the family for your child’s school.'},
   {id:'stay',label:'Stay and support them from here',cost:'They will be on their own sooner than you would like.',
    effects:{cash:5000,wellbeing:-3},
    note:'You stayed and supported your child from a distance.'},
   {id:'split-year',label:'Split the year between both places',cost:'Neither place is home for long.',
    effects:{cash:-3000,health:-3,wellbeing:-1},
    note:'You split your year between two cities.'}
  ]
 },
 {
  id:'leave',station:50,
  prompt:'You can take six months unpaid to travel with your family, or you can keep the position.',
  context:'Your family will remember one of these. You will remember the other.',
  options:[
   {id:'travel',label:'Take the six months',cost:'Half a year of pay and the chance it matters more than money.',
    effects:{cash:-15000,wellbeing:6,skills:{eq:2}},flags:{tookLeave:true},
    note:'You took six months off and went with your family.'},
   {id:'work',label:'Keep the position',cost:'The family stays at home, and you stay at work.',
    effects:{cash:18000,wellbeing:-3},
    note:'You kept the position and the family stayed home.'}
  ]
 },
 // ---- station 55: the father's death ----------------------------------------
 {
  id:'father-tools',station:55,
  prompt:'Your father is gone. His tools, his debts and his wish that you keep the trade are yours to carry.',
  context:'His wish was not a request, and he was not a man who asked.',
  options:[
   {id:'tools',label:'Take the tools and the trade',cost:'The trade pays slowly and never stops paying.',
    effects:{cash:8000,skills:{craft:2},wellbeing:1},flags:{keptTrade:true},locks:{craft:3},
    note:'You took your father’s tools and kept the trade.'},
   {id:'sell',label:'Sell the tools and clear the debts',cost:'The debts go. The trade goes with them.',
    effects:{cash:16000,wellbeing:-4},flags:{soldTools:true},
    note:'You sold your father’s tools and cleared the debts.'},
   {id:'split',label:'Sell half, keep half',cost:'Enough to live, not enough to be the trade.',
    effects:{cash:10000,skills:{craft:1},wellbeing:-1},
    note:'You sold half the tools and kept half.'}
  ]
 },
 {
  id:'stall-takeover',station:55,
  prompt:'Your mother asks you to take over the stall. She is tired and the stall is hers to give.',
  context:'The stall has a roof over it. Your own work does not.',
  options:[
   {id:'take',label:'Take over the stall',cost:'Your working life becomes a working day and a working night.',
    effects:{cash:10000,skills:{eq:1,drive:1},wellbeing:-1},flags:{ranStall:true},locks:{drive:2},
    note:'You took over the stall from your mother.'},
   {id:'keep-both',label:'Say no and keep your own work',cost:'Your mother runs it alone for longer.',
    effects:{cash:4000,wellbeing:-3,flags:{stallRefused:true}},
    note:'You said no to the stall and kept your own work.'},
   {id:'together',label:'Work it together, part-time',cost:'Neither job gets your full attention.',
    effects:{cash:7000,health:-2,skills:{eq:1},flags:{ranStall:true}},
    note:'You worked the stall alongside your own work.'}
  ]
 },
 // ---- station 60: later -----------------------------------------------------
 {
  id:'stay-on',station:60,
  prompt:'Your employer asks for five more years. They say it kindly. Your back has an opinion.',
  context:'Your body is the thing that has been keeping the promises for everyone else.',
  options:[
   {id:'stay',label:'Stay five more years',cost:'Your body pays the difference.',
    effects:{cash:25000,health:-6,wellbeing:-2},locks:{drive:2},
    note:'You stayed five more years than you meant to.'},
   {id:'stop',label:'Stop, and take what you have',cost:'The money stops and the mornings come back.',
    effects:{cash:3000,wellbeing:6,health:2,flags:{retiredAt:60}},locks:{eq:2},
    note:'You stopped working at sixty.'},
   {id:'teach',label:'Take less work and teach the trade instead',cost:'Half the pay, and a different kind of day.',
    effects:{cash:12000,wellbeing:3,skills:{eq:2,craft:1}},flags:{retiredAt:60},
    note:'You took less work and taught the trade instead.'}
  ]
 },
 {
  id:'nephew',station:60,
  prompt:'Your nephew asks to learn your trade. He is seventeen and good with his hands.',
  context:'Teaching takes the hours you were going to spend on yourself.',
  options:[
   {id:'teach',label:'Teach him',cost:'Your evenings and your patience.',
    effects:{cash:-5000,wellbeing:4,skills:{eq:1,craft:1}},flags:{apprentice:true},locks:{craft:2},
    note:'You took your nephew on as an apprentice.'},
   {id:'refer',label:'Refer him to someone else',cost:'He learns from someone with a full life of their own.',
    effects:{wellbeing:-1,skills:{drive:1}},
    note:'You sent your nephew to someone else to learn.'}
  ]
 },
 // ---- station 65: later -----------------------------------------------------
 {
  id:'treatment',station:65,
  prompt:'A treatment is offered. How will your household handle the cost?',
  context:'The health changes here are game values. No option promises extra years of life.',
  options:[
   {id:'pay',label:'Pay for the treatment',cost:'Household cost: ฿35,000. Less remains for other needs.',
    requires:{cash:35000},effects:{cash:-35000,health:12,wellbeing:3},
    note:'You paid for the treatment.'},
   {id:'keep',label:'Keep the savings',cost:'You keep the money and take the years as they come.',
    effects:{health:-6,wellbeing:-2},
    note:'You kept the savings and declined the treatment.'},
   {id:'family',label:'Ask relatives to share the cost',cost:'Household cost: ฿15,000. Relatives carry the rest in this scenario.',
    requires:{cash:15000},effects:{cash:-15000,health:8,wellbeing:2,flags:{familyPaid:true}},
    note:'Your family helped carry the cost of the treatment.'}
  ]
 },
 {
  id:'house-travel',station:65,
  prompt:'Your partner wants to sell the house and travel while you are still able. The family is close by.',
  context:'Selling is easy once. The people who would visit are not coming back.',
  alone:{prompt:'There is a fair offer for the house. You could sell it and travel while you are still able. The family is close by.'},
  options:[
   {id:'sell',label:'Sell the house and go',cost:'The money and the leaving, together.',
    effects:{cash:20000,wellbeing:5,health:-2,flags:{soldHouse:true}},
    note:'You sold the house and travelled while you could.'},
   {id:'keep',label:'Keep the house and the family close',cost:'The walls stay, and the days stay inside them.',
    effects:{wellbeing:3,skills:{eq:1}},
    note:'You kept the house and the family close.'}
  ]
 },
 // ---- station 70: the mother's death -----------------------------------------
 {
  id:'empty-house',station:70,
  prompt:'The house is empty now. Your mother’s things are still in the rooms.',
  context:'Selling clears the rooms and fills an account. Keeping leaves the rooms as they are.',
  options:[
   {id:'sell',label:'Sell it',cost:'Her things go to strangers, and so do the rooms.',
    effects:{cash:30000,wellbeing:-5},
    note:'You sold the family house after your mother died.'},
   {id:'keep',label:'Keep it',cost:'An empty house with a full mortgage, and the family in it.',
    effects:{cash:-6000,wellbeing:4,flags:{keptHouse:true}},
    note:'You kept the family house and lived in it.'},
   {id:'give',label:'Give it to a niece who has no home',cost:'You get no money from it.',
    effects:{cash:0,wellbeing:6,skills:{eq:1},flags:{gaveHouse:true}},
    note:'You gave the family house to a niece who had nowhere.'}
  ]
 },
 {
  id:'take-in',station:70,
  prompt:'A relative of yours has no income and nowhere to go. There is a room.',
  context:'They will be in your house for as long as it takes, and they will not forget it.',
  options:[
   {id:'take-in',label:'Take them in',cost:'A room, a share of food, and the household rearranged.',
    effects:{cash:-8000,wellbeing:4,skills:{eq:1}},flags:{tookInRelative:true},
    note:'You took a relative in when they had nowhere to go.'},
   {id:'support',label:'Help them another way',cost:'Money does less than a room, and they know it.',
    effects:{cash:-12000,wellbeing:-3},
    note:'You supported your relative with money instead of a room.'},
   {id:'refuse',label:'Say no',cost:'The door closes, and you know it closes.',
    effects:{wellbeing:-6,skills:{drive:1}},
    note:'You said no when a relative needed a room.'}
  ]
 },
 // ---- station 75: the last station ------------------------------------------
 {
  id:'legacy',station:75,
  prompt:'What do you leave behind: money, the house, or the work of your hands?',
  context:'Your family will argue about this for longer than you will be there to answer.',
  options:[
   {id:'money',label:'Money, and the practical sense it buys',cost:'It is the only inheritance that cannot be argued with.',
    effects:{cash:20000,wellbeing:2},
    note:'You left money behind.'},
   {id:'house',label:'The house, for whoever is still living in it',cost:'The house holds its value; the family holds it too.',
    effects:{cash:-8000,wellbeing:4,flags:{leftHouse:true}},
    note:'You left the house to the family.'},
   {id:'work',label:'The work, and someone to carry it',cost:'A trade only survives if a young person takes it up.',
    effects:{cash:5000,wellbeing:3,skills:{craft:1},flags:{leftTrade:true}},
    note:'You left the trade, and someone young to carry it.'}
  ]
 },
 {
  id:'remembered',station:75,
  prompt:'One question left. What do you want to be remembered for?',
  context:'Nobody has asked you this before. It is not a plan. It is an answer.',
  options:[
   {id:'provider',label:'As the one who provided',cost:'You will be remembered for what you carried.',
    effects:{wellbeing:3,skills:{drive:1}},locks:{drive:2},
    note:'You wanted to be remembered as the one who provided.'},
   {id:'teacher',label:'As the one who taught someone',cost:'A small number of people will say your name for years.',
    effects:{wellbeing:4,skills:{eq:1,craft:1}},locks:{eq:2},
    note:'You wanted to be remembered as the one who taught someone.'},
   {id:'home',label:'As the one who stayed',cost:'You were here. That was the whole of it.',
    effects:{wellbeing:5,skills:{eq:1}},locks:{eq:2},
    note:'You wanted to be remembered as the one who stayed.'}
  ]
 },
  {id:'parent-language',station:10,prompt:'Your grandfather still counts in Teochew. He is trying to teach you the words for food, and your friends have started doing his accent.',context:'Nobody has told you this will matter.',options:[
   {id:'learn',label:'Learn the words',cost:'Your friends have a new joke.',effects:{skills:{eq:1}},note:'You learned the words for food, which was most of what he had to say in that language.'},
   {id:'answer',label:'Answer him in Thai',cost:'He will stop trying sooner than you expect.',effects:{wellbeing:1},flags:{lostLanguage:10},note:'You answered in Thai. One year he stopped asking.'}]},
  {id:'coast-boat',station:10,prompt:'Your uncle’s boat needs another pair of hands for the season. The teacher says a child who misses a season does not usually come back.',context:'The catch pays for the school shoes.',options:[
   {id:'school',label:'Stay in school',cost:'Your uncle hires someone, and the family pays for it.',effects:{cash:-1500,skills:{iq:2}},note:'You stayed in school. Your uncle stopped asking you to the boat.'},
   {id:'boat',label:'Go out on the boat',cost:'School will go on without you.',effects:{cash:3000,skills:{physique:2}},note:'You learned the water. You did not go back to school that year.'}]},
  {id:'village-buffalo',station:10,prompt:'One child has to stay home to mind the buffalo, and you are the one old enough. The teacher walks out to the house to ask your parents not to choose you.',context:'Your parents have not said no to the teacher, and they have not said yes.',options:[
   {id:'mind',label:'Stay with the buffalo',cost:'A younger child gets the school.',effects:{skills:{physique:1,eq:1}},note:'You stayed with the buffalo. The younger one read to you at night, for a while.'},
   {id:'ask',label:'Ask to go to school',cost:'A younger child stays home instead.',effects:{wellbeing:-1,skills:{iq:2}},note:'You went to school. A younger child stayed home for you, and nobody mentioned it.'}]},
  {id:'girl-school',station:15,prompt:'There is money for one child to go on to secondary school, and your parents have decided it is your brother. He is not the one with the marks.',context:'Your teacher has offered to come and speak to them.',options:[
   {id:'leave',label:'Leave it',cost:'You will be the one who stays.',effects:{wellbeing:-2,skills:{craft:1}},note:'You left school that March. Your brother did not thank you, because nobody told him.'},
   {id:'teacher',label:'Let the teacher speak to them',cost:'Your parents will not forget being told in their own house.',effects:{cash:-2000,wellbeing:-1,skills:{iq:2}},note:'The teacher came. You went on to the secondary school, and your parents paid without once looking at your report.'}]},
  {id:'temple-boy',station:15,prompt:'The abbot says a boy who ordains as a novice can go to the temple school in the city and eat for free. It is how the poor get to Bangkok.',context:'It also means leaving, at fifteen, in a robe.',options:[
   {id:'stay',label:'Stay and work the land',cost:'The abbot does not ask twice.',effects:{skills:{physique:2}},note:'You stayed. The abbot took the boy from the next house.'},
   {id:'ordain',label:'Ordain and go',cost:'You will not come home for a long time.',effects:{wellbeing:-1,skills:{iq:2,eq:1}},flags:{novice:15},note:'You ordained and went. You learned to read Pali and to be hungry after noon.'}]},
  {id:'go-abroad',station:30,prompt:'They are short of trained people in America and they have written to you. The visa is real. Your parents are getting older.',context:'If you go you will tell yourself it is for five years.',options:[
   {id:'stay',label:'Stay in Thailand',cost:'You will always know what the salary was.',effects:{wellbeing:1},note:'You stayed. You kept the letter for a long time, in the drawer with the deeds.'},
   {id:'go',label:'Go to America',cost:'You will hear about the funerals by telephone.',effects:{cash:-30000,wellbeing:-3},moveTo:'boston',flags:{emigrated:30},note:'You went. It was not five years.'}]},
  {id:'gifted-child',station:40,prompt:'Your child’s teacher says a child like this comes along once in a career, and there is a place at a university abroad. It would take the house.',context:'Your child has not asked. Your child has stopped mentioning it.',options:[
   {id:'keep',label:'Keep the house',cost:'Your child will find a way, or will not, and will remember.',effects:{wellbeing:1},note:'You kept the house. The child found a way, and told people they had found it alone.'},
   {id:'sell',label:'Sell the house',cost:'You will rent, at your age, and you may never be thanked.',effects:{cash:-60000,wellbeing:-2},note:'You sold the house and rented the one behind it. The letters home were short and the results were good.'}]},
];

export const pivotById=id=>PIVOTS.find(p=>p.id===id)??MARKET_PIVOTS.find(p=>p.id===id)??LEAGUE_PIVOTS.find(p=>p.id===id)??JOB_PIVOTS.find(p=>p.id===id);
export const pivotsForStation=age=>PIVOTS.filter(p=>p.station===age);
// A question tied to a plot point is asked only in the worlds where that happened.
const WHEN={'flood-repair':/Floodwater/,'flood-move':/Floodwater/,'father-tools':/(?<!grand)father dies/,'stall-takeover':/(?<!grand)father dies/,'empty-house':/(?<!grand)mother dies/,'take-in':/(?<!grand)mother dies/};
// A question that assumes a stall, a workshop or a site is asked only of the households that have one; the rest of the table is open to all.
const STALL=['low_class','working_class','middle_class'],NOT_RICH=['low_class','working_class','middle_class','bureaucratic_class'];
const FOR={'child-roof':STALL,'child-sponsor':STALL,'school-apprentice':STALL,'school-leave':STALL,'stall-paper':STALL,'stall-takeover':STALL,'father-tools':STALL,'nephew':STALL,'partner-business':STALL,'college-cost':NOT_RICH,'buy-house':NOT_RICH,'year-abroad':['working_class','middle_class','bureaucratic_class','high_class']};
const MARKET_STALL = new Set(['child-roof','child-sponsor','stall-paper','stall-takeover','flood-move']);
// Every up-country birthplace: the North, the Northeast, the East, the West, the South and Central join the first five.
const PROVINCES=['nakhon-sawan','isan-village','pak-phanang','udon-thani','hua-hin',...Object.keys(REGIONS).filter(id=>REGIONS[id].lanna||REGIONS[id].isan||REGIONS[id].east||REGIONS[id].west||REGIONS[id].south||(REGIONS[id].central&&id!=='yaowarat'))];
const forkDue=state=>{const y=birthYearOf(state);return y!==null&&y<=1990&&PROVINCES.includes(homeRegion(state.birth,state.age))&&['low_class','working_class','middle_class'].includes(state.intake?.class??state.birth?.class);};
const savingsOf=s=>s.finance?netWorth(s.finance):s.cash;
const during=(s,a,b)=>{const y=birthYearOf(s);return y!==null&&y>=a&&y<=b;},regionOf=s=>REGIONS[regionIdFor(s.birth)],sexOf=s=>s.intake?.sex??s.birth?.sex,bornClass=s=>s.intake?.class??s.birth?.class,notRich=s=>!['high_class'].includes(bornClass(s));
const hasSchoolAgeChild=s=>{
 const flags=flagsOf(s);
 const childAge=s.age-flags.parent;
 return flags.childLost===undefined&&childAge>=6&&childAge<=20;
};
export const leftSchool=s=>{
 const records=[...(s.pivots??[]),...(s.history??[]).flatMap(row=>row.pivots??[])];
 const buildingSite=records.some(r=>r.station===15&&r.pivot==='school-leave'&&r.choice==='go');
 const workedAsChild=s.childhood?.choices.some(c=>c.age===9&&c.choice==='school_say');
 return (buildingSite||workedAsChild)&&!['school','college'].includes(s.history?.at(-1)?.pathway);
};
const ADDED={
 'parent-language':s=>during(s,1930,1985)&&s.seed%2===0&&['market','slum','condo','villa'].includes(regionOf(s)?.style),
 'coast-boat':s=>during(s,1930,1990)&&regionOf(s)?.style==='coast',
 'village-buffalo':s=>during(s,1930,1985)&&regionOf(s)?.style==='village',
 'girl-school':s=>siblingList(s).some(x=>x.male)&&during(s,1930,1975)&&sexOf(s)==='female'&&['low_class','working_class'].includes(bornClass(s)),
 'temple-boy':s=>during(s,1930,1975)&&sexOf(s)==='male'&&notRich(s)&&PROVINCES.includes(homeRegion(s.birth,s.age)),
 'go-abroad':s=>during(s,1935,1985)&&(s.pathway==='college'||!!s.major)&&regionOf(s)?.country==='TH',
 'child-city':hasSchoolAgeChild,
 'gifted-child':s=>hasSchoolAgeChild(s)&&s.age-flagsOf(s).parent>=15
};
// Each big question reaches under half of the lives it fits, fixed per life, so two lives seldom share their questions.
const SPINE={'flood-repair':.45,'child-water-bike':.4,'partner-business':.45,'city-pay':.4,'share-offer':.35,'parent-ill':.45,'stay-on':.45,leave:.45,'promotion-away':.4,'father-tools':.5,'buy-house':.45,'child-city':.4,'partner-choice':.45,'school-fall-climb':.4,'house-travel':.5,'year-abroad':.4,nephew:.5};
export function fits(pivot,state){
  if(pivot.job)return jobFits(pivot,birthYearOf(state));
  if(pivot.league)return leagueFits(pivot,savingsOf(state),birthYearOf(state));
  if(pivot.market)return marketFits(pivot,savingsOf(state),birthYearOf(state));
  if(ADDED[pivot.id])return ADDED[pivot.id](state);
  if(MARKET_STALL.has(pivot.id)&&state.birth?.home!=='a market-stall household')return false;
  const collegeOnOffer=!leftSchool(state);
  if(pivot.id==='three-roads')return collegeOnOffer&&forkDue(state)&&!(state.story?.seen??[]).some(e=>e.age===20&&/^r_/.test(e.id));
  if(pivot.id==='college-cost'&&(!collegeOnOffer||state.cash>=18000||forkDue(state)))return false;
  if(pivot.id==='partner-choice'&&state.pivotFlags?.married!==undefined)return false;
  const birthClass=state.intake?.class??state.birth?.class;
  return !FOR[pivot.id]||birthClass===undefined||FOR[pivot.id].includes(birthClass);
}
export const occurred=(pivot,state)=>!WHEN[pivot.id]||(state.history??[]).some(r=>r.age===pivot.station&&WHEN[pivot.id].test(r.event??''));
export const pivotCount=PIVOTS.length;

// Some options are only open to a person in that situation.
function available(option,state){
  const need=option.requires??{};
  if(need.cash!==undefined&&state.cash<need.cash)return false;
  if(need.health!==undefined&&state.health<need.health)return false;
  if(need.wellbeing!==undefined&&state.wellbeing<need.wellbeing)return false;
  if(need.age!==undefined&&state.age<need.age)return false;
  if(need.iq!==undefined&&(state.skills?.iq??0)<need.iq)return false;
  if(need.craft!==undefined&&(state.skills?.craft??0)<need.craft)return false;
  if(need.drive!==undefined&&(state.skills?.drive??0)<need.drive)return false;
  if(need.flags&&!Object.entries(need.flags).every(([key,value])=>!!state.story?.flags?.[key]===value))return false;
  return true;
}
export const openOptions=(pivot,state)=>{
 const year=birthYearOf(state),open=pivot.options.filter(option=>(!option.together||hasPartner(state))&&available(option,state)&&(option.from===undefined||year===null||year+state.age>=option.from));
 // A question with no answer would be a dead end. If the circumstances close
 // every door, the question is asked plainly instead.
 return open.length?open:pivot.options;
};

// The luck of a gamble is shared by every branch of the life: the same seed,
// the same station, the same question.
function resolveLuck(option,state){
  if(!option.luck)return{roll:null};
  const roll=rand(state.seed,state.age,'pivot-'+option.id);
  return{roll,won:roll<option.luck.chance};
}

// Answering a question changes the life: money, body, mind, skills, the record,
// and a commitment that holds for the coming five years.
export function applyPivot(state,pivot,optionId){
  if(state.stage!=='review'||state.age!==pivot.station||!occurred(pivot,state)||(state.pivots??[]).some(r=>r.station===state.age&&r.pivot===pivot.id)||!openOptions(pivot,state).some(o=>o.id===optionId))return state;
  const option=pivot.options.find(o=>o.id===optionId);
  if(!option)return state;
  const luck=resolveLuck(option,state);
  const effects={...(option.effects??{})};
  const skills={...(option.effects?.skills??{})};
  const flags={...(option.flags??{})};
  // In a real-record life the equity fund is the same index, so what is already in it is not staked again.
  if(option.tenthStake)flags[option.tenthStake]=Math.round(Math.max(0,state.finance?.available??savingsOf(state))/10);
  if(option.halfStake)flags[option.halfStake]=Math.max(0,Math.round((savingsOf(state)-(state.economy?.version===3?state.finance?.holdings?.equity?.value??0:0))/2));
  if(luck.roll!==null){
    const outcome=luck.won?option.luck.success:option.luck.failure;
    for(const[key,value]of Object.entries(outcome??{})){
      if(key==='skills')for(const[axis,gain]of Object.entries(value))skills[axis]=(skills[axis]??0)+gain;
      else if(key==='flags')Object.assign(flags,value);
      else if(key==='cash')effects.cash=(effects.cash??0)+value;
      else if(key==='health')effects.health=(effects.health??0)+value;
      else if(key==='wellbeing')effects.wellbeing=(effects.wellbeing??0)+value;
    }
  }
  const next={
    ...state,
    cash:state.cash+(effects.cash??0),
    health:Math.max(0,Math.min(100,state.health+(effects.health??0))),
    wellbeing:Math.max(0,Math.min(100,state.wellbeing+(effects.wellbeing??0))),
    skills:{...state.skills},
    // The story belongs to the encounters. A question keeps its own flags, so
    // the story's own record stays exactly what the encounters wrote.
    pivotFlags:{...(state.pivotFlags??{})},
  };
  for(const[axis,gain]of Object.entries(skills))next.skills[axis]=(next.skills[axis]??0)+gain;
  for(const[key,value]of Object.entries(flags))next.pivotFlags[key]=value;
  if(option.pathway)next.pathway=option.pathway;
  // A move takes effect at the next station: scenes already asked at this age belong to the place you were.
  if(option.moveTo&&next.finance)next.finance={...next.finance,region:option.moveTo,regionSince:state.age+5};
  const record={
    station:state.age,pivot:pivot.id,choice:option.id,note:namePartner(option.note?.replaceAll('{partner}',state.story?.people?.partner??'your partner'),state),
    locks:{...(option.locks??{})},effects,skills,flags,
    pathway:option.pathway,
    moved:option.moveTo?{region:state.finance?.region,regionSince:state.finance?.regionSince,to:option.moveTo,since:state.age+5}:undefined,
    before:{cash:state.cash,health:state.health,wellbeing:state.wellbeing,skills:{...state.skills},flags:{...state.story?.flags},pivotFlags:{...(state.pivotFlags??{})},pathway:state.pathway},
    luck:luck.roll===null?undefined:{roll:Number(luck.roll.toFixed(3)),won:luck.won},
  };
  next.pivots=[...(state.pivots??[]),record];
  return next;
}

// The questions a station still asks, and the ones already answered.
export function pendingPivots(state,{includeLeague=false,includeOffers=false}={}){
  // A station asks the questions its plot points force (the flood, a parent's death) and ONE of its open questions, drawn by this life's seed, so no two lives are asked the same thing.
  const answered = new Set((state.pivots??[]).filter(record=>record.station===state.age).map(record=>record.pivot));
  const markets = includeOffers ? MARKET_PIVOTS.filter(pivot=>pivot.station===state.age&&!answered.has(pivot.id)&&marketFits(pivot,savingsOf(state),birthYearOf(state))) : [];
  // The old spine appeared in most lives. Each big question now reaches only some of them, fixed per life.
  const open = pivotsForStation(state.age).filter(pivot=>(SPINE[pivot.id]===undefined||(!state.intake?.class&&pivot.id!=='leave')||rand(state.seed,0,'spine:'+pivot.id)<SPINE[pivot.id])&&occurred(pivot,state)&&fits(pivot,state)&&sceneFits(pivot.id,state));
  const free = [...answered].some(id=>!WHEN[id]&&!id.startsWith('mkt-')&&!id.startsWith('lg-')&&!id.startsWith('job-'))?[]:open.filter(pivot=>!WHEN[pivot.id]);
  const pick = (state.seed===1||rand(state.seed,20,'three-roads')<.55?free.find(pivot=>pivot.id==='three-roads'):null)??free.map(pivot=>[rand(state.seed,state.age,'pivot:'+pivot.id),pivot]).sort((a,b)=>a[0]-b[0])[0]?.[1];
  // One English-league bet at most per station, and not every station: drawn by this life's seed from the seasons in its next five years.
  const bets = [...answered].some(id=>id.startsWith('lg-'))?[]:LEAGUE_PIVOTS.filter(pivot=>pivot.station===state.age&&leagueFits(pivot,savingsOf(state),birthYearOf(state)));
  const bet = includeLeague&&bets.length?[bets[Math.floor(rand(state.seed,state.age,'league-year')*bets.length)]]:[];
  // One real job offer at most per station, same drawing.
  const jobs = JOB_PIVOTS.filter(pivot=>pivot.station===state.age&&!answered.has(pivot.id)&&jobFits(pivot,birthYearOf(state)));
  const job = jobs.length&&rand(state.seed,state.age,'job-offer')<.5?[jobs[Math.floor(rand(state.seed,state.age,'job-year')*jobs.length)]]:[];
  const crisis=crisisQuestions(state,answered,jobs);
  if(state.episode===JULY_EPISODE)return crisis??[];
  return [...bet,...(crisis??[]),...open.filter(pivot=>(WHEN[pivot.id]||pivot===pick)&&!answered.has(pivot.id)),...markets,...(includeOffers&&crisis===null?job:[])];
}

// A station question that barely moves the life still spends a tap. Most of them should land.
for(const pivot of PIVOTS){
 if(!pivot.options||pivot.options.length<2||pivot.options.some(o=>o.luck))continue;
 const well=pivot.options.map(o=>o.effects?.wellbeing??0),health=pivot.options.map(o=>o.effects?.health??0),cash=pivot.options.map(o=>o.effects?.cash??0);
 if(pivot.options.every(o=>Math.abs(o.effects?.wellbeing??0)>=5||Math.abs(o.effects?.health??0)>=5||Math.abs(o.effects?.cash??0)>=20000||o.flags||o.effects?.flags||o.pathway||o.moveTo||o.luck))continue;
 const options=pivot.options.map(o=>({...o,effects:{...(o.effects??{})}}));
 let lo=1,hi=1;
 for(let i=1;i<options.length;i++){if((options[i].effects.wellbeing??0)<(options[lo].effects.wellbeing??0))lo=i;if((options[i].effects.wellbeing??0)>(options[hi].effects.wellbeing??0))hi=i;}
 if(lo===hi)hi=options.length-1;
 options[hi].effects.wellbeing=Math.max(6,(options[hi].effects.wellbeing??0)+6);
 options[lo].effects.wellbeing=Math.min(-6,(options[lo].effects.wellbeing??0)-6);
 if(Math.abs(options[0].effects.wellbeing??0)<5&&Math.abs(options[0].effects.health??0)<5&&Math.abs(options[0].effects.cash??0)<20000&&!options[0].flags&&!options[0].effects.flags&&!options[0].pathway)options[0].effects.wellbeing=(options[0].effects.wellbeing??0)>=0?5:-5;
 pivot.options=options;
}

// The commitment a question made: an axis cannot go below this for five years.
export function locksFor(state){
  const locks={};
  for(const record of state.pivots??[])if(record.station===state.age)for(const[axis,value]of Object.entries(record.locks??{}))locks[axis]=Math.max(locks[axis]??0,value);
  return locks;
}
