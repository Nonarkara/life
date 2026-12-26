// What a player puts first between fifteen and thirty opens its own scene at the end of those five
// years, and what they do in it comes back later. Nothing here is drawn by lot: the pick is the cause.
// Everyone is born in 1981 (B.E. 2524): twenty in 2001, thirty in 2011, forty in 2021. They learned to
// wait on paper and were then asked to answer on a screen, so each scene turns on a thing of its year.
import {BIRTH_YEAR,birthYearOf} from './thai-history.js';
import {REGIONS,homeRegion} from './regions.js';
const O=(id,label,fx,outcome,later)=>({id,label,...fx,outcome,...(later?{later}:{})});
const F=s=>s.story?.flags??{};
// The chapter that has just been lived. The row is saved with the life, so an old answer stays checkable.
const lived=(s,from,pick)=>{if(birthYearOf(s)!==BIRTH_YEAR)return false;const row=s.history?.at(-1);return row?.from===from&&row.profile?.priority===pick;};
const from=(start,pick,id,category,title,prompt,options,extra={})=>({id,category,min:start+5,max:start+5,priority:-3,picked:pick,...extra,eligible:s=>!!s.intake?.class&&(extra.starts??[start]).some(age=>lived(s,age,pick))&&(!extra.when||extra.when(s)),title,prompt,options});
// The act a scene comes back from: a mark it left, or the answer itself ('scene/answer').
const actAge=(s,act)=>{if(!act.includes('/'))return F(s)[act];const [id,choice]=act.split('/');return s.story?.seen?.find(e=>e.id===id&&e.choice===choice)?.age;};
const back=(act,min,max,id,category,title,prompt,options)=>({id,category,min,max,priority:-1,returns:act,eligible:s=>s.age-actAge(s,act)>=10,title,prompt,options});
// Someone already living in another country has no two buses to choose between; they have a ticket home.
export const livesAbroad=s=>(REGIONS[s.finance?.region??homeRegion(s.birth,s.age)]?.country??'TH')!=='TH';
const gone=s=>F(s).walked_out!==undefined;

export const PICKED_ENCOUNTERS=[
 // ---- put first at fifteen, met at twenty
 from(15,'exams','pick_exams','family','The list on the wall','At the internet shop the results went up at midnight, so you already know. At school they are only now being pinned to the wall. Your name is on it, and there is a party. {friend} is reading the paper, slowly, and has started again from the top.',[
  O('wait','Say nothing until {friend} finds out',{wellbeing:-6,flag:'said_nothing'},'{friend} read it three times. You walked home on opposite sides of the road.'),
  O('sit','Miss the party and sit down with {friend}',{wellbeing:4,skills:{eq:3},flag:'sat_with'},'You sat on the kerb until the lights went out. Neither of you said the word “list”.'),
  O('party','Go to the party',{wellbeing:9,skills:{drive:3},flag:'left_at_wall'},'They lifted you off the ground. When you looked back, there was nobody at the wall.')]),
 from(15,'sport','pick_sport','health','One more half on that knee','The knee is the size of a guava. A man from the big club is in the stand with a video camera, for today only. The coach is holding a needle.',[
  O('sit','Sit down',{wellbeing:-8,skills:{iq:1},flag:'sat_out'},'The man watched for ten minutes and left with somebody else’s name. You still walk without thinking about it.'),
  O('play','Take the needle and play',{health:-8,wellbeing:12,skills:{physique:3,drive:2},flag:'bad_knee'},'You scored. You did not feel anything until the evening, and then you felt all of it.')]),
 from(15,'band','pick_band','work','The singer has not come','The place is full, somebody has put a cassette in to record it, and the singer is not here. The owner pays for a band that sings. The others are all looking at you, and the microphone is on.',[
  O('pack','Pack up and go home',{wellbeing:-6,flag:'packed_up'},'You carried everything home without talking. On the stairs somebody hummed the first song, and stopped.'),
  O('push','Push {friend} forward',{wellbeing:3,skills:{eq:2},flag:'pushed_friend'},'{friend} was better than all of you. By the end of the rains {friend} had another band, and a name.'),
  O('sing','Walk to the microphone',{cash:800,wellbeing:11,skills:{craft:3},flag:'sang'},'Your voice broke on the second line, and the whole room sang it for you.')]),
 // ---- put first at twenty, met at twenty-five
 from(20,'career','pick_career','work','A signature before five','The form says the building is safe. You have been inside the building. Your boss needs a name on it before five, and has already signed your raise.',[
  O('refuse','Hand the pen back',{wellbeing:-4,skills:{iq:1},flag:'pen_back'},'The raise went back in the drawer. Your desk was moved beside the toilet.'),
  O('copy','Sign, and photograph it with your phone',{cash:25000,wellbeing:-7,skills:{iq:1},flag:'kept_copy'},'It made a small grey picture. When you bought the next phone, the old one went into a drawer, and you always knew which drawer.'),
  O('sign','Sign it',{cash:40000,wellbeing:-2,skills:{drive:3},flag:'signed_wall'},'Everyone went out to dinner and your boss paid. You took the long way home so as not to pass it.')]),
 from(20,'love','pick_love','connection','{partner}’s family pours the tea','The first thing {partner} ever typed to you was “Are you watching this?”, on a Tuesday night in September 2001. You were both good at typing. Tonight you have to use your face. {partner}’s grandmother looks at your shoes, then at your hands, and asks only one thing: what do you have?',[
  O('truth','“Nothing yet.”',{wellbeing:6,skills:{eq:2},flag:'dating'},'She put the best piece of the fish on your plate. She had not decided, but she had stopped looking at your shoes.'),
  O('land','“Some land. It is coming to me.”',{wellbeing:4,skills:{drive:1},flag:'dating'},'She smiled for the first time. On the way home {partner} asked, “Which land?”'),
  O('out','Thank her, and do not come back',{wellbeing:-13,flag:'walked_out'},'You told yourself it was about the shoes. You still go the long way round that street.')],{starts:[20,25],max:30,when:s=>!gone(s)&&F(s).dating===undefined}),
 from(20,'adventure','pick_leaving','connection','Two buses at nine','Your visa interview was booked for the twelfth of September 2001. Nobody ever said no. They said wait, and you have waited five years. Tonight there are two buses, one north and one south, with one seat left on each. {friend} has carried your bag this far and is still holding the strap. Your phone is switched off. Nobody at home knows.',[
  O('home','Go home before anyone wakes',{wellbeing:-8,flag:'went_home'},'You were back before the rice was on.'),
  O('north','Take the bus north',{cash:-1500,wellbeing:12,skills:{craft:2,physique:1},flag:'took_bus',moveTo:'chiang-rai'},'You woke to cold air and a hill you had no word for. It was the lightest you had ever been.'),
  O('south','Take the bus south',{cash:-1500,wellbeing:12,skills:{craft:2,physique:1},flag:'took_bus',moveTo:'phuket'},'You smelled the sea before you saw it. You had one shirt and nobody to explain it to.')]),
 from(20,'adventure','pick_ticket','connection','The return half','The return half of your ticket runs out tonight. It is paper, and it says Bangkok. {friend} has driven you this far and is still holding the strap of your bag. You have told your family you are coming, and you have told your landlord you are staying.',[
  O('stay','Let the flight go',{wellbeing:9,skills:{craft:2,drive:1}},'You watched it take off from the car park. {friend} drove you back and did not ask, and in the morning you rang home and said it had been full.'),
  O('home','Get on the plane',{wellbeing:7,skills:{eq:2},moveTo:'home'},'They had cooked for ten at home. Nobody asked what it had been like, so you told them it had been cold.')]),
 // ---- put first at twenty-five, met at thirty
 from(25,'career','pick_list','work','Six names','They have given you the desk by the window. The first job is a file with six rows: the people who will not be here on Monday. {friend} is row three. The cursor is waiting.',[
  O('own','Delete {friend} and type your own name',{wellbeing:3,skills:{eq:3},flag:'own_name'},'They were embarrassed for a week, and then they accepted it. {friend} stayed.',[{after:5,cash:-60000,text:'The work you found after you typed your own name paid less for years.'}]),
  O('other','Delete {friend} and type somebody else',{cash:20000,wellbeing:-11,flag:'other_name'},'You chose the one you did not know. That was the reason. You heard about the two children afterwards.'),
  O('leave','Leave {friend} on it and press send',{cash:50000,wellbeing:-15,skills:{drive:3},flag:'cut_friend'},'{friend} shook your hand at the lift. It was the most polite the two of you had ever been.')],{when:s=>F(s).pushed_friend===undefined}),
 from(25,'career','pick_rows','work','Row three','They have given you the desk by the window. The first job is a file with six rows: the people who will not be here on Monday. Row three taught you this job. The cursor is waiting.',[
  O('own','Delete row three and type your own name',{wellbeing:3,skills:{eq:3}},'They were embarrassed for a week, and then they accepted it. Row three sends you mangoes every April.',[{after:5,cash:-60000,text:'The work you found after you typed your own name paid less for years.'}]),
  O('other','Delete row three and type somebody else',{cash:20000,wellbeing:-11,flag:'other_name'},'You chose the one you did not know. That was the reason. You heard about the two children afterwards.'),
  O('leave','Leave row three on it and press send',{cash:50000,wellbeing:-15,skills:{drive:3}},'Row three cleared the desk by noon, and left you the good stapler.')],{when:s=>F(s).pushed_friend!==undefined}),
 from(25,'love','pick_letter','connection','{partner} has work in another city','It is good work, eleven hours away, and it starts on Monday. {partner} has told you everything about it and asked you for nothing. That is how you know.',[
  O('wait','Say you will wait',{wellbeing:-7,skills:{eq:1}},'You talked every night on a screen. The picture froze whenever it mattered, and you both became very good at the weather.'),
  O('follow','Pack your things too',{cash:-8000,wellbeing:10,skills:{craft:1},flag:'followed'},'You left your desk for a room with one chair. You took turns.'),
  O('ask','Ask {partner} to stay',{wellbeing:4,flag:'asked_stay'},'{partner} stayed. The letter went into a drawer.')],{when:s=>!gone(s)&&F(s).dating!==undefined}),
 from(25,'love','pick_wedding','connection','{partner} is at table nine','Four hundred people were invited with one press of a button, and you were one of them. {partner} is at table nine, laughing, in a colour you had forgotten. There is an empty chair, and a grandmother beside it who remembers your shoes.',[
  O('stay','Stay where you are and eat',{wellbeing:-9},'You ate all eight dishes and could not have named one. {partner} left before the cake.'),
  O('sit','Take the empty chair',{wellbeing:11,skills:{eq:2},flag:'dating'},'“You are late,” the grandmother said, and moved her bag. {partner} looked at the tablecloth for a long time and then passed you the rice.')],{when:gone}),
 from(25,'adventure','pick_guesthouse','work','Six rooms by the river','There is no signal here. You came for one night and stayed nine. The owner is old and wants to sell: six rooms, a leaking roof, a river. The price is on the back of a menu.',[
  O('go','Pay the bill and go',{wellbeing:-7,flag:'roof_in_head'},'On the road out you mended the roof in your head, room by room, as far as the main road.'),
  O('season','Work one season for a bed',{wellbeing:7,health:3,skills:{craft:3}},'You learned roofs, and boats, and how to say “full” in six languages.'),
  O('buy','Put it all on the table',{cash:-90000,wellbeing:13,skills:{drive:2,craft:2},flag:'river_rooms'},'The old owner counted it twice, gave you the keys, and told you which stair was rotten.',[{after:5,cash:45000,health:-3,text:'The six rooms were full every cold season. You had not had a day off since the keys.'}])]),

 // ---- and what comes back
 back('sat_with',35,50,'back_kerb','connection','Paper again','The system is down, so it is paper again, and the queue goes out of the door. The person behind the desk looks up. It is {friend}, in a uniform shirt. A long time ago you sat on a kerb together until the lights went out.',[
  O('queue','Say hello, and stay in the queue',{wellbeing:8,skills:{eq:1}},'{friend} came out at noon with the paper and two iced coffees.'),
  O('ask','Ask to go first',{wellbeing:3},'It was done in a minute. {friend} said, “We are even,” and you saw that somebody had been counting.')]),
 back('left_at_wall',35,50,'back_wall','connection','The person behind the desk is {friend}','The system is down, so it is paper again. {friend}, in a uniform shirt, reads your form slowly, and starts again from the top.',[
  O('sorry','Say it: “I should have stayed.”',{wellbeing:5,skills:{eq:3}},'{friend} did not look up. Then the stamp came down. “It was a good party. I could hear it from the road.”'),
  O('wait','Wait and say nothing',{wellbeing:-9},'It was missing one signature. It would always be missing one signature.')]),
 back('bad_knee',40,55,'back_knee','health','The stairs at the station','Forty-one stairs, and the train is in. You used to take them three at a time. The knee has been waiting for this since the needle.',[
  O('miss','Let the train go',{wellbeing:-4,health:2},'You sat on the bottom stair and told a child about the goal. The child asked if you had won. You could not remember.'),
  O('run','Run',{health:-9,wellbeing:6},'You caught it. You stood the whole way, because you knew what sitting down would do.')]),
 back('sang',35,55,'back_song','connection','Somebody is singing your song','It is coming from a stranger’s phone: the one your voice broke on. Somebody found the cassette. A young singer has made it slow and sad and very good, and has left the crack in the second line in, on purpose.',[
  O('listen','Listen to the end and walk on',{wellbeing:9},'You stood there with your shopping. The room sang it for you again, and nobody knew.'),
  O('claim','Go and find who owes you',{cash:35000,wellbeing:-3,skills:{drive:1}},'There was some money. After that, when it came on, you heard the money.')]),
 back('pushed_friend',35,55,'back_poster','connection','{friend} on every screen','{friend} is on every screen this month. Then something comes in the post, which nothing does any more. It is one ticket. On the back, in pen: “You pushed.”',[
  O('go','Go, and stand at the back',{wellbeing:10,skills:{craft:1}},'Before the last song {friend} stopped, and looked for you in the dark, and could not find you, and sang it to the back wall anyway.'),
  O('keep','Keep the ticket and stay home',{wellbeing:-7},'You heard later that a song had been dedicated to an empty seat.')]),
 back('signed_wall',35,45,'back_crack','work','It is on your phone before it is on the news','You know the building before anyone says its name. It came down at ten past four, on a weekday. They are reading the names out. They have not yet read out yours.',[
  O('silent','Put the phone face down',{wellbeing:-22},'Nobody ever came. Every year, on that day, you find a reason to be out of the house.'),
  O('tell','Go to the police before they come',{cash:-120000,wellbeing:-12,skills:{eq:3},aftermath:true},'They gave you water in a paper cup. A woman whose husband had been on the third floor asked to see your face, and you let her.')]),
 back('kept_copy',35,45,'back_drawer','work','The picture in the drawer','The building has come down. Your old boss has said there was never any warning. The picture is in the drawer, inside a phone that will not turn on. Nobody sells that charger now.',[
  O('leave','Leave it in the drawer',{wellbeing:-20},'You moved house twice after that. The drawer came with you both times.'),
  O('give','Find the charger',{cash:-40000,wellbeing:9,skills:{eq:2,drive:1},aftermath:true},'A boy at a market stall had a box of them. The screen lit up as if it were still that year. Your own name was in the picture too, and when you met the families you said so first.')]),
 back('pen_back',35,45,'back_pen','work','The only clean name','They have all gone, one after another, in the same month. A stranger from head office walks past the good desks to the one beside the toilet. “Yours is the only name that is not on anything.”',[
  O('no','Say you like the desk',{wellbeing:8},'It turned out to be true. It had the only window that opened.'),
  O('chair','Take the big chair',{cash:180000,wellbeing:4,skills:{drive:3}},'The first form on the desk said that a building was safe. You went to look at the building.')]),
 back('pick_love/land',35,50,'back_land','family','She wants to see the land','{partner}’s grandmother is ninety and has put on her good shoes. She would like to see the land before she dies. You have had all these years to tell her.',[
  O('confess','Tell her there is no land',{wellbeing:5,skills:{eq:3}},'“I know,” she said. “I asked at the land office that same week. I wanted to see how long you could carry it.”'),
  O('buy','Buy some, tonight, from anyone',{cash:-80000,wellbeing:-2},'She stood in a wet field in her good shoes and said it was smaller than she had imagined.')]),
 back('took_bus',40,55,'back_strap','connection','{friend} still has the strap','It came off in {friend}’s hand the night the bus left. It has hung on a nail by the door ever since. {friend} tells you this as if it were nothing.',[
  O('laugh','Laugh, and change the subject',{wellbeing:-6},'You both laughed. When you left, you saw the nail.'),
  O('stay','Stay until the last bus has gone',{wellbeing:12,skills:{eq:2}},'You missed it on purpose. {friend} made up the floor, and said, “So. What was on the other side?”')]),
 back('own_name',55,65,'back_monday','connection','{friend} is retiring','There is a cake, and a gold watch. {friend} thanks everyone in the room, and then says: “I was on a list once. I never found out who took me off it.”',[
  O('quiet','Clap with the others',{wellbeing:12},'You clapped until your hands hurt. It was the best secret you ever had.'),
  O('tell','Tell {friend} at the door',{wellbeing:4,skills:{eq:1}},'{friend} could not say anything at all, and after that found it hard to look at you.')]),
 back('other_name',45,60,'back_child','work','The applicant','She is twenty-four and the best you have seen all week. You know the surname. On the form, beside “father’s occupation”, she has written: “Dismissed.”',[
  O('hire','Give her the job and say nothing',{wellbeing:5,skills:{eq:1}},'She was very good. She once asked why you never came to the staff dinner when she brought her father.'),
  O('tell','Tell her whose hand it was',{wellbeing:-8,skills:{eq:3}},'She thanked you for the interview. She left her pen on your desk, and you have never moved it.')]),
 back('cut_friend',45,60,'back_lift','connection','The same lift','The doors open and {friend} is in it. There are eleven floors and nobody else.',[
  O('floor','Look at the numbers',{wellbeing:-12},'Eleven, ten, nine. {friend} held the door for you at the bottom, very politely.'),
  O('say','“You were third on the list.”',{wellbeing:3,skills:{eq:3}},'“I know. I saw it on your desk on the Thursday.” {friend} let the doors close again. “I waited all day for you to come and tell me.”')]),
 back('asked_stay',40,55,'back_letter','family','The letter in the drawer','You were looking for the scissors, to cut some string. The letter from the other city is still there, and it has been folded and unfolded many times.',[
  O('back','Put it back exactly as it was',{wellbeing:-9},'You cut the string with a knife.'),
  O('table','Put it on the table',{wellbeing:6,skills:{eq:2}},'{partner} looked at it for a while. “I would have hated the weather,” {partner} said, and cried, and then the two of you looked up the bus.')]),

 // ---- the falls. A door opens here because of the time you lost, not in spite of it.
 back('said_nothing',35,50,'back_silence','connection','The one who would not say','{friend} has had bad news from a doctor and has told nobody at home. “You are the only person I know,” {friend} says, “who lets somebody finish reading.”',[
  O('sit','Sit there and let {friend} read it again',{wellbeing:7,skills:{eq:3}},'After the third time {friend} folded it and said, “Now I can tell them.” You drove.'),
  O('advice','Say what you think {friend} should do',{wellbeing:-6},'It was good advice. {friend} thanked you and did not call again until it was over.')]),
 back('sat_out',35,50,'back_coach','work','The team nobody wants','The children’s team has lost eleven matches and its coach. A mother has come to your door. “You are the one who sat down,” she says. “My son would play on a broken leg if a man told him to.”',[
  O('no','Say you have forgotten the game',{wellbeing:-7},'You heard them lose the twelfth from your kitchen.'),
  O('yes','Go on Saturday',{wellbeing:13,health:3,skills:{eq:2,physique:1},flag:'coach'},'You taught them to sit down first. Then you taught them everything else.')]),
 back('coach',45,65,'back_stand','connection','The man from the big club','He is old now, and he has driven four hours to see one of your players. He does not know you. He holds the envelope the way your coach once held the needle.',[
  O('ask','Let the player answer',{wellbeing:14,skills:{eq:2}},'She looked at you, and then at him. “Can I finish school first?” He wrote it down. It was not a question he had met before.'),
  O('tell','Tell him who you were',{wellbeing:6},'He went through his whole memory for you, politely, and did not find you. It did not hurt as much as you had saved up for.')]),
 back('packed_up',35,55,'back_stairs','work','The tune on the stairs','The song somebody hummed on the stairs, the night you all went home, has never left you. You hummed it into a cassette, and later into four different phones. Now it is finished, and it is not like anything else.',[
  O('hum','Keep it for the washing-up',{wellbeing:4},'Your whole street can hum it. None of them knows it is a song.'),
  O('play','Play it for a stranger who buys songs',{cash:120000,wellbeing:12,skills:{craft:3}},'He asked how many others you had. “If the singer had come that night,” you said, “none.”')]),
 back('went_home',35,55,'back_bag','family','The bag is still packed','It has been on top of the wardrobe since the night of the two buses. One shirt, one paper map, a phone card with eleven baht left on it. There is a bus tonight. There is only one now.',[
  O('unpack','Unpack it at last',{wellbeing:5,skills:{eq:1}},'The shirt would have fitted somebody you used to be. You gave it to the boy next door, who was leaving.'),
  O('go','Take it down and go',{cash:-6000,wellbeing:14,skills:{craft:2,drive:1}},'You were the oldest person on the bus and the only one who was not afraid.')]),
 back('roof_in_head',40,55,'back_roof','work','You already know how','The storm took forty roofs in one night. People stand about in the road holding pieces of their houses. You have been mending a roof in your head for years, room by room.',[
  O('own','Mend your own and go to bed',{wellbeing:-6},'It never leaked again. You could hear the others from under it.'),
  O('all','Start with the first house',{health:-3,wellbeing:13,skills:{craft:3,eq:1},cash:30000},'By the ninth house there were twenty of you. By the fortieth it was a business, and nobody could say when that had happened.')]),
 back('followed',35,45,'blow_fire','family','In the street at three in the morning','Nobody saw it start. The room is gone, and the street, and everything you had bought two of. {partner} is on the night shift. You are standing on the road in one shoe. You are holding the chair.',[
  O('carry','Carry the chair to whoever will take you in',{wellbeing:-14,health:-4,flag:'the_chair'},'A woman who mended umbrellas moved her bed over. She did not ask how long.'),
  O('money','Rent the first room you can find',{cash:-30000,wellbeing:-9},'It had two windows and no smell of anything. You kept buying one of things.')]),
 back('the_chair',45,60,'back_chair','work','She has left you the umbrellas','The woman who moved her bed over has died. In the box with the ribs and the handles is a list of nine people she took in after fires, floods and husbands. You are the seventh. The last line is empty.',[
  O('close','Close the shop and keep the list',{wellbeing:-4},'You have never lost an umbrella since.'),
  O('open','Open the door in the mornings',{wellbeing:15,skills:{eq:3,craft:2}},'The tenth came in the rains with a child and a birdcage. You moved your bed over. You gave her the chair.')])
];
// Ten and fifteen. Everyone is that age in 1991 and 1996, so these are the things of those two years;
// which of them a life meets is drawn by lot among everything else that station can hold.
const then=(age,id,category,title,prompt,options,extra={})=>({id,category,min:age,max:age,born1981:true,...(age<15?{child:true}:{}),...extra,eligible:s=>!!s.intake?.class&&birthYearOf(s)===BIRTH_YEAR,title,prompt,options});
export const THEN_ENCOUNTERS=[
 then(10,'y10_tape','connection','Side B','You borrowed a tape from {friend} and the player at home has eaten half of it. The brown ribbon is all over the floor. {friend} wants it back tomorrow.',[
  O('wind','Wind it back with a pencil',{skills:{craft:2}},'It played, with one bend in the second song. {friend} still sings that line the bent way.'),
  O('tell','Take it back as it is and say what happened',{wellbeing:-2,skills:{eq:2}},'{friend} looked at the ribbon for a long time, then said the second song was the bad one anyway.'),
  O('buy','Spend your own money on a new one',{cash:-35,wellbeing:2,skills:{drive:1}},'The new one had a different picture on the cover. {friend} noticed, and said nothing.')]),
 then(10,'y10_march','family','No cartoons this Saturday','Every channel is showing the same picture and the radio plays marching songs. The cartoon should be on. The grown-ups have stopped talking.',[
  O('ask','Ask what has happened',{skills:{iq:2},wellbeing:-1},'You were told it was nothing for children. You listened from behind the door and learned the word for it.'),
  O('out','Go out and play',{wellbeing:3,skills:{physique:1}},'The lane looked the same as always. At dusk a neighbour made everyone go in early.'),
  O('wait','Sit in front of the set until it comes back',{skills:{drive:1}},'The cartoon did not come back until the next week. You can still hum the march.')]),
 then(10,'y10_coins','family','Three one-baht coins','Someone you love is working far away and has given you the number of a dormitory. The telephone by the shop takes coins, and a man at the other end says to wait.',[
  O('wait','Feed it your last coin and wait',{cash:-3,wellbeing:4},'You heard running on a concrete stair. There was time to say your school marks and one other thing.'),
  O('write','Hang up and write a letter',{cash:-2,skills:{iq:1,eq:1}},'You drew the house at the bottom. The answer came back with a banknote folded inside.'),
  O('home','Keep the coins for a snack',{wellbeing:-3},'The fried bananas were good. You did not say you had not called.')]),
 then(10,'y10_album','school','The last sticker','Your album needs one sticker, number forty-seven. A bigger child has two of them and wants your whole spare pile for one.',[
  O('trade','Give the whole pile',{wellbeing:4,flag:'album_full'},'The album was full for one afternoon. Then somebody brought out a new album.'),
  O('half','Offer half and walk away',{skills:{eq:2}},'You were at the gate when your name was called.'),
  O('draw','Draw number forty-seven yourself',{skills:{craft:3}},'It fooled nobody. Three children asked you to draw theirs.')]),
 then(10,'y10_case','school','The pencil case with buttons','A new pencil case is going round the class. It opens on both sides and a sharpener jumps out when you press a button. Yours is a plastic bag with a knot.',[
  O('ask','Ask at home for one',{cash:-90,wellbeing:2},'It arrived before the exams, on one side only. The button stuck by the second week.'),
  O('press','Ask to press the buttons',{wellbeing:1,skills:{eq:2}},'You were allowed two presses. After that you were the one who looked after it at break.'),
  O('bag','Keep your bag and say you like it',{skills:{drive:2},wellbeing:-1},'By the end of term you nearly did.')]),
 then(10,'y10_comic','study','Two baht a day','You have rented a comic from the shop by the school. Rain got into your bag. The last ten pages have dried into one piece.',[
  O('show','Show the woman at the shop',{cash:-20,skills:{eq:1}},'She took the money and gave you the wrecked copy. You read the ending with a razor blade.'),
  O('press','Iron it flat and slip it back on the shelf',{skills:{craft:2},wellbeing:-2},'It passed. You walked the long way past the shop for a month all the same.'),
  O('tell','Tell the next reader how it ends',{wellbeing:1,skills:{iq:1}},'You made up the last ten pages. They argued when they finally read them.')]),
 then(10,'y10_bands','health','The rope of rubber bands','The rope is at chest height and the whole class is watching. It is made of a thousand bands, and some of them are yours.',[
  O('jump','Cartwheel over it',{health:-2,wellbeing:8,skills:{physique:3}},'Your foot cleared it and your elbow did not clear the ground. They raised the rope for you the next day.'),
  O('hold','Hold the end for the others',{wellbeing:2,skills:{eq:2}},'You learned who counted honestly and who did not.'),
  O('sell','Sell them your spare bands',{cash:12,wellbeing:-3,skills:{drive:2}},'By Friday you had twelve baht and no friends at break.')]),
 then(10,'y10_dark','family','A power cut on the lane','The whole lane is dark. Somebody has lit a candle, and your homework is due in the morning.',[
  O('candle','Finish it by the candle',{skills:{iq:2,drive:1}},'There is a drop of wax on page six. The teacher scraped it off with a fingernail and gave you the mark.'),
  O('shadow','Make shadow animals on the wall',{wellbeing:6,skills:{craft:2}},'Someone old showed you a deer that needs both hands. You had not known they could do anything like it.'),
  O('step','Sit on the step with the neighbours',{wellbeing:3,skills:{eq:2}},'They told a ghost story and then nobody would walk home.')]),
 then(15,'y15_pager','connection','Please call back','{friend} has lent you a pager for one night. It buzzes. An operator has typed the message word for word, very politely: “I am at the bus stop and I am not going home.”',[
  O('go','Go to the bus stop',{wellbeing:-2,skills:{eq:3}},'You sat together until the last bus. {friend} went home after you did.'),
  O('call','Ring the shop beside the bus stop',{cash:-3,skills:{eq:1}},'You shouted it to a noodle seller, who passed it on. You chose very short words.'),
  O('tell','Tell an adult',{wellbeing:-4,skills:{iq:1}},'{friend} got home safely and did not lend you anything again for a year.')]),
 then(15,'y15_medal','health','The first gold','A Thai boxer is in the final in Atlanta. Somebody’s television has been carried out to the lane. Your mock exam is at eight.',[
  O('watch','Watch every round',{wellbeing:10,health:-2},'Strangers lifted you off your feet. You answered question one with your ears still ringing.'),
  O('study','Shut the window and study',{wellbeing:-5,skills:{iq:3,drive:1}},'You knew the result from the noise. You have been asked many times where you were.'),
  O('both','Take your book out to the lane',{wellbeing:4,skills:{eq:1,iq:1}},'You read the same page for three rounds. It did not come up.')]),
 then(15,'y15_booth','connection','Sixteen tiny stickers','A new booth at the mall prints your face sixteen times on stickers. {friend} wants you both in it, and paying would take your bus fare too.',[
  O('booth','Get in the booth and walk home',{cash:-40,wellbeing:8},'One sticker is still on the inside of a drawer. The colours have gone orange.'),
  O('bus','Keep the bus fare',{wellbeing:-4,skills:{drive:1}},'{friend} did it alone and gave you one anyway.'),
  O('ask','Borrow from the woman at the noodle stall',{cash:-40,wellbeing:3,skills:{eq:2}},'You paid it back in two weeks. The second half was in coins.')]),
 then(15,'y15_film','school','Thirty-six pictures','On the school trip you have a borrowed camera and one roll of film. There is one frame left, and both the sea and {friend} asleep on the bus are in front of you.',[
  O('friend','Take {friend} asleep',{wellbeing:4,skills:{eq:2}},'The prints came back a week later. {friend} took that one and has never said where it is.'),
  O('sea','Take the sea',{skills:{craft:3}},'It came back grey with a thin line across it. You remember it as blue.'),
  O('keep','Save the last one',{skills:{drive:1}},'The roll stayed in the camera until the owner developed it. There is a picture of their cat.')]),
 then(15,'y15_radio','work','The request show','The radio plays requests until midnight. You have a blank tape in, your finger on the button, and the song {friend} likes has not come on.',[
  O('phone','Ring the station and ask for it',{cash:-10,skills:{craft:1,drive:2}},'The host said your name wrong on air. It is on the tape.'),
  O('wait','Stay up until it comes',{health:-3,wellbeing:6},'It came at five to twelve, with the host talking over the start.'),
  O('other','Record the next good one instead',{skills:{eq:1},wellbeing:2},'{friend} said it was the wrong song and played it until the tape wore thin.')]),
 then(15,'y15_uniform','school','The hem','The fashion this term is a skirt or trousers cut the way the teachers hate. A tailor by the market will do it for your lunch money. Inspection is on Monday.',[
  O('cut','Have it cut',{cash:-60,wellbeing:7},'The teacher unpicked one side in front of the line. You wore it like that all day, on purpose.'),
  O('roll','Roll it up after the gate',{wellbeing:3,skills:{craft:2}},'You could do it walking. So could half the school.'),
  O('leave','Leave it as it is',{skills:{drive:2},wellbeing:-2},'Nobody noticed you, which was the idea, mostly.')])
];
// The five years ahead, in things: everyone in 2524 crosses from paper to screens at the same ages.
const YEARS={
 1991:'Cassettes, pagers, and tanks at the crossroads',
 1996:'Payphones, and then the baht falls',
 2001:'Internet shops and first mobile phones',
 2006:'Camera phones, and shirts in two colours',
 2011:'The flood, and a screen in every hand',
 2016:'A year in black, and QR codes at the noodle stall',
 2021:'Masks, and funerals by video'
};
export const yearsAhead=(birthYear,year)=>birthYear===BIRTH_YEAR?YEARS[year]??null:null;
// What a pick promises. It stands under the name of the pick, in place of its usual line.
const HOOKS={
 15:{exams:'A list goes up, and not every name is on it',sport:'A man is coming to watch, with a camera',band:'The room is full and the singer is late'},
 20:{career:'Your boss needs a signature before five',love:'Somebody’s grandmother will look at your shoes',adventure:'Two buses leave at nine'},
 25:{career:'A file with six names, and you know one',love:'There is work in another city, but not for you',adventure:'Six rooms by a river are for sale'}
};
export const hookFor=(state,pick)=>state.age===20&&pick==='adventure'&&livesAbroad(state)?'Your ticket home runs out tonight':state.age===25&&pick==='love'&&gone(state)?'You are invited to somebody else’s wedding':state.age===25&&pick==='love'&&F(state).dating===undefined?HOOKS[20].love:HOOKS[state.age]?.[pick]??null;
// Which of the player's own acts a scene comes from, for the line above its title.
export function becauseOf(scene,state){
 if(scene?.picked)return {pick:scene.picked};
 if(scene?.returns)return {age:actAge(state,scene.returns)};
 return null;
}
