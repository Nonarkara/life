import test from 'node:test';
import assert from 'node:assert/strict';
import {findPieces,goneFrom,leftOut,shareInside} from '../../dist/course/whole-pieces.js';
import {createBatch} from '../../dist/course/diorama-kit.js';
const read=b=>{const g=b.geometry();return findPieces(g.attributes.position.array,g.index.array);};
test('a stall of several boxes is one piece, its neighbour another, and the road is no piece at all',()=>{
 const b=createBatch();b.box(0,0,-.02,20,2,.02,'#777777');b.box(1,1,0,1,.5,.5,'#aa0000');b.box(1,1,.5,1,.5,.03,'#00aa00');b.box(1.02,1.02,.53,.04,.04,.8,'#0000aa');b.box(6,1,0,.4,.4,1,'#aa0000');
 const pieces=read(b);assert.equal(pieces.length,2);assert.ok(pieces.some(p=>p.box[4]>1.3&&p.box[0]>.9&&p.box[3]<2.1));
});
test('every standing triangle belongs to exactly one piece',()=>{
 const b=createBatch();for(let i=0;i<30;i++)b.box(i*1.5,(i%5)*2,0,.8,.8,1+i%3,'#aa0000');
 const g=b.geometry(),pieces=findPieces(g.attributes.position.array,g.index.array),all=pieces.flatMap(p=>p.tris);
 assert.equal(pieces.length,30);assert.equal(new Set(all).size,all.length);
});
test('a thing across the edge is left out, one inside is kept, a wire that runs on is cut',()=>{
 const block=[0,0,10,10];
 assert.equal(shareInside([2,0,2,3,1,3],block),1);assert.ok(!leftOut([2,0,2,3,1,3],block));
 assert.ok(leftOut([9.5,0,2,11,1,3],block));assert.ok(!leftOut([9.9,0,2,10.1,1,12],block));assert.ok(leftOut([12,0,2,13,1,3],block));
});
test('what rests on a thing goes with it, and an empty plot is empty',()=>{
 const block=[0,0,10,10],desk={box:[9.5,0,2,11,.7,3]},laptop={box:[9.6,.71,2.2,9.8,.9,2.4]},table={box:[4,0,4,5,.7,5]},cup={box:[4.4,.71,4.4,4.5,.8,4.5]},chair={box:[7,0,7,7.4,.8,7.4]},lamp={box:[2,2,2,2.1,2.1,2.1]};
 const all=[desk,laptop,table,cup,chair,lamp];
 assert.deepEqual([...goneFrom(all,block)],[desk,laptop]);
 assert.deepEqual(new Set(goneFrom(all,block,{plots:[[6,6,8,8]]})),new Set([desk,laptop,chair]));
 assert.equal(goneFrom(all,block,{person:[9.8,2.5]}).size,0);
});
test('a goal that loses one post to the edge is not kept',()=>{
 assert.ok(leftOut([9,0,10,9.03,1,11.03],[0,0,10.9,10.9]));assert.ok(!leftOut([9,0,9.8,9.03,1,10.83],[0,0,10.9,10.9]));
});
