import {t,localise} from './i18n.js';
// The five years just lived, read once on their own before the next decision.
export function chapterStoryView(lines,{age,year,onContinue}){
 const root=document.createElement('section');root.id='chapter-story';
 const heading=document.createElement('h2');heading.id='chapter-story-title';heading.textContent=t('Age {n}').replace('{n}',age)+(year?' · '+year:'');
 const next=document.createElement('button');next.type='button';next.id='chapter-story-continue';next.textContent='Continue →';next.onclick=onContinue;
 root.append(heading,...lines.map(text=>{const p=document.createElement('p');p.className='decision-context';p.textContent=text;return p;}),next);
 localise(root);return root;
}
