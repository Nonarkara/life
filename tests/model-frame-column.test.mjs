import test from 'node:test';
import assert from 'node:assert/strict';
import {fitBeside,project,viewAxes} from '../dist/course/model-frame.js';

test('beside a standing column the model rests in the middle of the clear side, whatever the column holds',()=>{
 const axes=viewAxes([1,.8,1]),points=[];for(const x of [0,10])for(const y of [0,6])for(const z of [0,10])points.push([x,y,z]);
 const canvas={left:0,top:0,right:1920,bottom:1040},lens={width:1920,height:1040,fov:9,centred:true};
 const span=bottom=>{const fit=fitBeside(points,axes,canvas,[{left:1440,right:1920,top:0,bottom}],lens),xs=project(points,axes,fit,lens).map(p=>p[0]);return [Math.min(...xs),Math.max(...xs)];};
 const [a,b]=span(1000),[c,d]=span(600);
 assert.ok(Math.abs(a-(1440-b))<30,`left ${a}, right ${1440-b}`);
 assert.ok(Math.abs(a-c)<1&&Math.abs(b-d)<1,'the model moved when the column got shorter');
});
