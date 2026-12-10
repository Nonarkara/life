import {preferences, renderedLanguage, selectedLanguageReady, t} from '../course/i18n.js';
import {encounterById} from '../course/encounters.js';
import {opening, encounter, chapterResult, saveKey} from './pixel-chapter-state.js';
import {start, stops, streetArtist, walkable} from './pixel-chapter-art.js';

const copy = {
  en:[
    'Street scene','A house and its motorbike on the left, a private clinic on the right. A lane connects them.',
    'Walk','Walk left','Walk up','Walk down','Walk right','Look closer','Home','Motorbike','Private clinic',
    'Walk with the arrows or select a place.','Step closer to a marked place.','Five years later','Replay chapter',
    'Cash','Health','Wellbeing','Play Life2.0','Next station','The chapter could not be saved on this device.'
  ],
  th:[
    'ถนนในชุมชน','บ้านและมอเตอร์ไซค์อยู่ทางซ้าย คลินิกเอกชนอยู่ทางขวา มีถนนเชื่อมถึงกัน',
    'เดิน','เดินไปทางซ้าย','เดินขึ้น','เดินลง','เดินไปทางขวา','เข้าไปดู','บ้าน','มอเตอร์ไซค์','คลินิกเอกชน',
    'ใช้ลูกศรเดิน หรือเลือกสถานที่','เดินเข้าใกล้จุดที่ทำเครื่องหมายไว้','ห้าปีต่อมา','เล่นบทนี้อีกครั้ง',
    'เงินสด','สุขภาพ','ความเป็นอยู่','เล่น Life2.0','ช่วงชีวิตถัดไป','บันทึกบทนี้ในอุปกรณ์ไม่ได้'
  ],
  'zh-CN':[
    '街道场景','左边是家和摩托车，右边是私人诊所，中间有一条小路。',
    '行走','向左走','向上走','向下走','向右走','走近看看','家','摩托车','私人诊所',
    '用方向键行走，或直接选择地点。','请走近带标记的地点。','五年后','重玩本章',
    '现金','健康','幸福感','玩 Life2.0','下一个人生阶段','无法在此设备上保存本章。'
  ],
  ja:[
    '通りの風景','左に家とバイク、右に民間の診療所があり、道でつながっています。',
    '歩く','左へ歩く','上へ歩く','下へ歩く','右へ歩く','近くで見る','家','バイク','民間の診療所',
    '矢印キーで歩くか、場所を選んでください。','印のある場所に近づいてください。','5年後','この章をやり直す',
    '現金','健康','幸福度','Life2.0をプレイ','次の人生の節目','この端末に章を保存できませんでした。'
  ],
  ko:[
    '거리 풍경','왼쪽에 집과 오토바이, 오른쪽에 개인 병원이 있고 골목으로 이어집니다.',
    '걷기','왼쪽으로 걷기','위로 걷기','아래로 걷기','오른쪽으로 걷기','가까이 보기','집','오토바이','개인 병원',
    '화살표 키로 걷거나 장소를 선택하세요.','표시된 장소에 가까이 가세요.','5년 후','이 장 다시 하기',
    '현금','건강','행복도','Life2.0 플레이','다음 생애 단계','이 기기에 장을 저장할 수 없습니다.'
  ]
};
const keys = [
  'scene','description','walk','west','north','south','east','inspect','home','bike','clinic',
  'help','near','later','replay','cash','health','wellbeing','play','station','saveError'
];
const motion = {west:[-4,0],north:[0,-4],south:[0,4],east:[4,0]};
const arrow = {ArrowLeft:'west',ArrowUp:'north',ArrowDown:'south',ArrowRight:'east',a:'west',w:'north',s:'south',d:'east'};
const optionFor = {bike:'wait',clinic:'sell'};
const locationFor = {wait:'bike',sell:'clinic'};
const immediateWait = {
  en:'The pain went quiet.',
  th:'อาการเงียบไป',
  'zh-CN':'疼痛消停了。',
  ja:'痛みは静まった。',
  ko:'통증이 잠잠해졌다.'
};
const $ = selector => document.querySelector(selector);
const canvas = $('#street');
const draw = streetArtist(canvas);
const actions = $('#chapter-actions');
const body = $('#chapter-copy');
const status = $('#status');
const inspect = $('#inspect');

let actor = {...start};
let room = 'home';
let choice = null;
let result = null;
let saved = true;
let locale = 'en';
let messages;
let nearby = 'home';

function read() {
  try {
    const record = JSON.parse(localStorage.getItem(saveKey));
    if (!record) return;
    const restored = chapterResult(record.choice, record.advanced === true);
    if (restored) {
      choice = record.choice;
      result = restored;
    }
    if (Number.isInteger(record.actor?.x) && Number.isInteger(record.actor?.y) &&
        walkable(record.actor.x, record.actor.y) && Object.hasOwn(motion,record.actor.direction)) {
      actor = {...record.actor,stride:0};
    }
    if (Object.hasOwn(stops,record.room)) room = record.room;
    nearby = closestStop();
  } catch {}
}
function save() {
  try {
    localStorage.setItem(saveKey, JSON.stringify({choice, advanced:!!result?.next, actor, room}));
    saved = true;
  } catch {
    saved = false;
  }
}
function closestStop() {
  return Object.keys(stops).find(id => Math.hypot(actor.x-stops[id].x,actor.y-stops[id].y) <= 9);
}
function refreshStreet() {
  draw(actor, nearby, choice, !!result?.next);
  inspect.disabled = !!choice;
  inspect.textContent = messages.inspect;
  inspect.setAttribute('aria-label',nearby && !choice ? messages.inspect+' · '+messages[nearby] : messages.inspect);
}
function move(direction) {
  if (choice) return;
  const [dx,dy] = motion[direction];
  const x = actor.x+dx, y = actor.y+dy;
  actor.direction = direction;
  if (walkable(x,y)) actor = {x,y,direction,stride:actor.stride===1?2:1};
  const prior = nearby;
  nearby = closestStop();
  refreshStreet();
  save();
  if (nearby !== prior || !saved) announce(nearby ? messages[nearby] : '');
}
function announce(message) {
  status.textContent = saved ? message : messages.saveError;
}
function paragraph(message) {
  const item = document.createElement('p');
  item.textContent = message;
  body.append(item);
  return item;
}
function button(label, action, primary = false) {
  const item = document.createElement('button');
  item.type = 'button';
  if (primary) item.className = 'primary';
  item.textContent = label;
  item.addEventListener('click',action);
  actions.append(item);
}
function effects(record) {
  const list = document.createElement('dl');
  list.className = 'effects';
  const integer = new Intl.NumberFormat(locale,{signDisplay:'exceptZero',maximumFractionDigits:0});
  for (const key of ['cash','health','wellbeing']) {
    const amount = Math.round(record.effects[key]);
    if (!amount) continue;
    const row = document.createElement('div');
    const label = document.createElement('dt');
    const value = document.createElement('dd');
    label.textContent = messages[key];
    value.textContent = integer.format(amount)+(key==='cash'?' ฿':'');
    row.append(label,value);
    list.append(row);
  }
  body.append(list);
}
function firstSentence(line) {
  const index = line.search(/[.!?。！？](?:\s|$)|[。！？]/u);
  return index < 0 ? line : line.slice(0,index+1);
}
function visit(id, direct = false) {
  room = id;
  if (direct) actor = {...stops[id],direction:'north',stride:0};
  nearby = id;
  save();
  render();
  actions.querySelector('button')?.focus();
}
function commit(id) {
  const updated = chapterResult(id);
  if (!updated) return;
  choice = id;
  result = updated;
  room = locationFor[id];
  save();
  render(true);
}
function advance() {
  const updated = chapterResult(choice, true);
  if (!updated) return;
  result = updated;
  actor = choice==='wait'
    ? {x:stops.home.x+12,y:97,direction:'south',stride:0}
    : {x:129,y:119,direction:'west',stride:0};
  save();
  render(true);
}
function replay() {
  choice = result = null;
  room = nearby = 'home';
  actor = {...start};
  save();
  render(true);
}
function render(focusCopy = false) {
  locale = renderedLanguage();
  messages = Object.fromEntries(keys.map((key,i)=>[key,copy[locale][i]]));
  document.documentElement.lang = locale;
  document.documentElement.dataset.textSize = preferences.size;
  document.title = 'Life2.0 · '+t(encounter.title);
  $('#chapter-title').textContent = t(encounter.title);
  $('.scene').setAttribute('aria-label',messages.scene);
  canvas.setAttribute('aria-label',messages.description);
  $('.directions').setAttribute('aria-label',messages.walk);
  for (const item of document.querySelectorAll('[data-direction]')) {
    item.setAttribute('aria-label',messages[item.dataset.direction]);
    item.disabled = !!choice;
  }
  $('.return').textContent = messages.play;
  const year = opening.birth.birthYear + (result?.next?.age ?? opening.age);
  $('#date').textContent = new Intl.NumberFormat(locale,{useGrouping:false}).format(year);
  body.replaceChildren();
  actions.replaceChildren();
  let lead;
  if (result) {
    const line = t(result.record.outcome);
    const first = choice==='wait' ? immediateWait[locale] : firstSentence(line);
    const laterLine = choice==='wait' ? line : line.slice(first.length).trim() || line;
    lead = paragraph(result.next ? laterLine : first);
    if (result.next) {
      const later = encounterById(result.next.story.pending?.id);
      if (later) {
        const heading = document.createElement('h2');
        heading.textContent = messages.station;
        body.append(heading);
        paragraph(t(later.title));
      }
      button(messages.replay,replay,true);
    } else {
      effects(result.record);
      button(messages.later,advance,true);
      button(messages.replay,replay);
    }
  } else {
    lead = paragraph(t(encounter.prompt));
    if (room !== 'home') {
      const option = encounter.options.find(item=>item.id===optionFor[room]);
      button(t(option.label),()=>commit(option.id),true);
    }
    for (const id of Object.keys(stops)) {
      if (id!==room) button(messages[id],()=>visit(id,true));
    }
  }
  announce(result ? '' : messages.help);
  refreshStreet();
  if (focusCopy) {
    lead.tabIndex = -1;
    lead.focus();
  }
}

read();
await selectedLanguageReady();
render();
window.addEventListener('life-language-ready',()=>render());
for (const item of document.querySelectorAll('[data-direction]')) {
  item.addEventListener('click',()=>move(item.dataset.direction));
}
inspect.addEventListener('click',()=>{
  if (nearby) visit(nearby);
  else announce(messages.near);
});
window.addEventListener('keydown',event=>{
  if (choice || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
  const direction = arrow[event.key.length===1 ? event.key.toLowerCase() : event.key];
  if (direction) {
    event.preventDefault();
    move(direction);
  }
  if (event.key==='Enter' && !event.repeat && !event.target.closest?.('button,a')) {
    event.preventDefault();
    inspect.click();
  }
});
