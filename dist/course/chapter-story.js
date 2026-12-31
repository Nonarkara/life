import {t,localise,yearText} from './i18n.js';
import {DARES,DARE_KEPT,DARE_BROKEN} from './chapter-dares.js';
// A line that already carries its own year is translated after the year, so the
// dictionary still sees the authored sentence.
function chapterLine(text){
 const dated=/^(\d{4}) · ([\s\S]+)$/.exec(text);
 return dated?yearText(Number(dated[1]))+' · '+t(dated[2]):t(text);
}
// The five years just lived, read once on their own before the next decision.
export function chapterStoryView(lines,{age,year,dare,onContinue}){
 const root=document.createElement('section');root.id='chapter-story';
 const heading=document.createElement('h2');heading.id='chapter-story-title';heading.textContent=t('Age {n}').replace('{n}',age)+(year?' · '+yearText(year):'');
 const next=document.createElement('button');next.type='button';next.id='chapter-story-continue';next.textContent='Continue →';next.onclick=onContinue;
 const verdict=[];if(dare&&DARES[dare.id]){const p=document.createElement('p');p.className='dare-verdict';p.dataset.kept=String(dare.kept);const name=document.createElement('b');name.textContent=t(DARES[dare.id].label);const n=dare.kept?DARE_KEPT:DARE_BROKEN;p.append(name,' '+t(dare.kept?'You did it.':'Not this time.')+' '+t('Wellbeing')+' '+(n>0?'+':'−')+Math.abs(n));verdict.push(p);}
 root.append(heading,...verdict,...lines.map(text=>{const p=document.createElement('p');p.className='decision-context';p.textContent=chapterLine(text);p.dataset.native='';return p;}),next);
 heading.dataset.native='';
 localise(root);return root;
}
