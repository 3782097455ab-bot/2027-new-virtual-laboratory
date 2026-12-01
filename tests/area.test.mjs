import test from 'node:test';
import assert from 'node:assert/strict';
import {freshJourney,readJourney,writeJourney} from '../src/corridor/story.ts';
test('gel side area, saved viewpoint and experiment return survive reload',()=>{
 const previous=globalThis.localStorage;let value=null;
 globalThis.localStorage={getItem:()=>value,setItem:(_,v)=>{value=v;}};
 try{
  const pose={x:1,z:3,yaw:.2,pitch:.1};
  writeJourney({...freshJourney(),node:'M74',area:'gel',positions:{gel:pose},entry:{id:4,node:'M74',area:'gel',pose,replay:false}});
  const restored=readJourney();assert.equal(restored.area,'gel');assert.deepEqual(restored.positions.gel,pose);assert.equal(restored.entry.area,'gel');
  writeJourney({...freshJourney(),node:'P00',area:'gel'});assert.equal(readJourney().area,'hub');
 }finally{if(previous===undefined)delete globalThis.localStorage;else globalThis.localStorage=previous;}
});
