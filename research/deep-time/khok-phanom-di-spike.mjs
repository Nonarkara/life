import assert from 'node:assert/strict';
import {getTimeGrain} from '../../dist/course/era-table.js';

const pack={
 id:'khok-phanom-di',
 // Conventional BCE year here only selects the existing era table row.
 eraYear:-1900,
 source:'https://link.springer.com/article/10.1007/s41826-024-00094-8',
 setting:'An estuary household inspired by the excavated remains at Khok Phanom Di.',
 reconstruction:'The household, choice, seasons and effects are authored. Food and care use abstract game units.',
 seasons:['wet','dry'],
 choices:{forage:{food:2,care:0},shelter:{food:0,care:2}}
};
const initial={version:1,pack:pack.id,season:'wet',turn:0,food:2,care:0,record:[]};
function nextSeason(state,choice){
 if(state.version!==1||state.pack!==pack.id||state.turn!==0||state.season!=='wet')throw new Error('This choice belongs to the wet season.');
 if(!Object.hasOwn(pack.choices,choice))throw new Error('Unknown choice.');
 assert.equal(getTimeGrain(pack.eraYear),'season');
 const outcome=pack.choices[choice];
 return {...state,season:pack.seasons[1],turn:1,food:state.food+outcome.food,care:state.care+outcome.care,record:[{season:state.season,choice}]};
}
const snapshot=JSON.stringify(initial);
const forage=nextSeason(initial,'forage');
const shelter=nextSeason(initial,'shelter');
assert.deepEqual(nextSeason(JSON.parse(snapshot),'forage'),forage);
assert.deepEqual(nextSeason(JSON.parse(snapshot),'shelter'),shelter);
assert.deepEqual([forage.food,forage.care],[4,0]);
assert.deepEqual([shelter.food,shelter.care],[2,2]);
assert.throws(()=>nextSeason(JSON.parse(JSON.stringify(forage)),'forage'),/wet season/);
assert.throws(()=>nextSeason(initial,'sell'),/Unknown choice/);
console.log(JSON.stringify({pack,forage,shelter},null,2));
