import test from 'node:test';
import assert from 'node:assert/strict';
import {BOARD,WHOLE,blockFor,clearArea,fillTallArea,fitCamera,viewAxes} from '../../dist/course/model-frame.js';

const FOV=9,VIEW=viewAxes([.62,.86,.86]);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
// Where a world point lands on a canvas, worked out here on its own terms.
function project(p,{dist,target},{width,height}){
 const rel=p.map((v,i)=>v-target[i]),depth=dist-dot(rel,VIEW.n),k=height/2/(depth*Math.tan(FOV*Math.PI/360));
 return [width/2+dot(rel,VIEW.r)*k,height/2-dot(rel,VIEW.u)*k];
}
const model=(b,tall)=>{const out=[],h=b.size/2;for(const x of [b.x-h,b.x+h])for(const z of [b.z-h,b.z+h])for(const y of [-.9,tall])out.push([x,y,z]);return out;};

test('the block never leaves the board, at any age, wherever the person stands',()=>{
 for(const phone of [false,true])for(let age=0;age<=100;age+=5)for(const x of [-5.6,2,9,18.6])for(const z of [-5.6,5,18.6]){
  const b=blockFor(age,{x,z},{phone}),h=b.size/2;
  assert.ok(b.x-h>=-5.6-1e-6&&b.x+h<=18.6+1e-6&&b.z-h>=-5.6-1e-6&&b.z+h<=18.6+1e-6,`age ${age} at ${x},${z}`);
 }
});
test('the world grows with age and is never larger than the whole town',()=>{
 for(const phone of [false,true]){let last=0;for(let age=0;age<=60;age+=1){const {size}=blockFor(age,{x:5,z:5},{phone});assert.ok(size>=last-1e-9);assert.ok(size<=WHOLE.size);last=size;}}
 assert.ok(BOARD);
});
test('every corner of the model lands inside the clear area, on every screen',()=>{
 for(const [width,height] of [[320,300],[390,327],[768,560],[1024,700],[1000,870],[1440,870]])for(const age of [0,5,12,20,60]){
  const b=blockFor(age,{x:9,z:5},{phone:width<=720}),points=model(b,4.5),size={width,height};
  for(const area of [{x0:0,y0:0,x1:width,y1:height},{x0:0,y0:0,x1:width*.65,y1:height}]){
   const camera=fitCamera(points,VIEW,area,{...size,fov:FOV});let left=1e9,right=-1e9,top=1e9,low=-1e9;
   for(const p of points){const [x,y]=project(p,camera,size);assert.ok(x>=area.x0-1&&x<=area.x1+1&&y>=area.y0-1&&y<=area.y1+1,`${width}x${height} age ${age}: ${x|0},${y|0}`);left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);low=Math.max(low,y);}
   assert.ok(Math.max((right-left)/(area.x1-area.x0),(low-top)/(area.y1-area.y0))>.85,'the model fills one side of its room');
  }
 }
});
test('a panel over the world takes its room away from the model; one elsewhere does not',()=>{
 const canvas={left:0,top:0,right:1440,bottom:860};
 assert.deepEqual(clearArea(canvas,[]),{x0:0,y0:0,x1:1440,y1:860});
 assert.equal(clearArea(canvas,[{left:960,top:400,right:1430,bottom:850}]).x1,948);
 assert.deepEqual(clearArea(canvas,[{left:0,top:900,right:1440,bottom:1000}]),{x0:0,y0:0,x1:1440,y1:860});
});

test('beside the house the block holds the whole plot; away at work it follows the person',()=>{
 for(const phone of [true,false])for(const [x,z] of [[8.5,8],[4.3,8.7],[5,5]]){const b=blockFor(25,{x,z},{phone}),h=b.size/2;assert.ok(b.x-h<=2.51&&b.x+h>=7.29&&b.z-h<=2.51&&b.z+h>=7.29,`${phone} ${x},${z}`);assert.ok(Math.abs(b.x-x)<h-1&&Math.abs(b.z-z)<h-1);}
 const far=blockFor(25,{x:11.3,z:5.8},{phone:true});assert.ok(Math.abs(far.x-11.3)<=.8+1e-6);
});
test('a phone at school age holds both the home and the school',()=>{
 for(const age of [5,10,15,19])for(const [x,z] of [[4.3,5],[5,5],[7.9,4]]){const b=blockFor(age,{x,z},{phone:true}),h=b.size/2;assert.ok(b.x-h<=2.6&&b.x+h>=11.4&&b.z-h<=1.6&&b.z+h>=7.2,`${age} ${x},${z} ${JSON.stringify(b)}`);}
});
test('a tall phone stage brings the town closer until it fills the height',()=>{
 const width=390,height=520,b=blockFor(6,{x:5,z:5},{phone:true}),points=model(b,4.5),size={width,height,fov:FOV},area={x0:0,y0:0,x1:width,y1:height};
 const fit=fitCamera(points,VIEW,area,size),filled=fillTallArea(fit,points,VIEW,area,size);
 const ys=points.map(p=>project(p,filled,size)[1]),modelH=Math.max(...ys)-Math.min(...ys);
 assert.ok(modelH>=height*.82,'filled height '+modelH);
 assert.ok(filled.dist<=fit.dist);
});
