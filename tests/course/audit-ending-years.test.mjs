import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {storyText,encounterById} from '../../dist/course/encounters.js';
import {lifeArc} from '../../dist/course/life-verdict.js';
import {chapterStory} from '../../dist/course/recap.js';
import {translate} from '../../dist/course/i18n.js';

test('the ending fills partner and friend names instead of leaving the braces',()=>{
 const story={people:{friend:'Mali',partner:'Arun'}};
 assert.equal(storyText(encounterById('d_partner').title,story),'Arun did not come home');
 assert.equal(storyText(translate('{partner} did not come home','th'),story),'Arun ไม่ได้กลับบ้าน');
 assert.equal(storyText('The letter about {friend}',story),'The letter about Mali');
 const ending=readFileSync(new URL('../../dist/course/ending.js',import.meta.url),'utf8');
 assert.match(ending,/named\(arc\.twist\.what\)/);
 assert.match(ending,/storyText\(t\(item\.title\),state\.story\)/);
 assert.doesNotMatch(ending,/t\(arc\.twist\.what\)/);
});

test('lifeArc still names the raw encounter title; the ending is what fills the name',()=>{
 const row=(age,wellbeing)=>({age,wellbeing,health:80,cash:0});
 const state={history:[row(10,70),row(55,80),row(60,20)],story:{seen:[{id:'d_partner',age:60,effects:{wellbeing:-20}}]}};
 const arc=lifeArc(state,id=>encounterById(id)?.title??null);
 assert.equal(arc.twist.what,'{partner} did not come home');
 assert.equal(storyText(arc.twist.what,{people:{partner:'Arun'}}),'Arun did not come home');
});

test('a 1997 baht paragraph inside the age-20 chapter keeps the year 1997',()=>{
 const row={age:20,event:'You fell asleep on the bus home so often the driver knew your stop. The baht collapses. Factories close. Finance companies shut their doors. People you know lose everything.',events:[{origin:'era',id:'era_1997_the_baht_falls',year:1997,text:'The baht collapses. Factories close. Finance companies shut their doors. People you know lose everything.',wellbeing:-4}]};
 const lines=chapterStory(row,1981);
 assert.ok(lines.some(line=>line.startsWith('1997 · The baht collapses.')),lines.join(' | '));
 assert.ok(!lines.some(line=>line==='The baht collapses. Factories close. Finance companies shut their doors. People you know lose everything.'));
 const sameYear=chapterStory({age:16,event:row.event,events:row.events},1981);
 assert.ok(sameYear.some(line=>line.startsWith('The baht collapses.')),sameYear.join(' | '));
});

test('the Thai 2000 birth card asks for the Buddhist year, and the 1981 card stays 2524',()=>{
 const intake=readFileSync(new URL('../../dist/intake/intake.js',import.meta.url),'utf8');
 assert.match(intake,/พ\.ศ\. '\+yearText\(born\)/);
 assert.match(intake,/2524 · 1981/);
});
