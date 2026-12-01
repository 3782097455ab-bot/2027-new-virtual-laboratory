import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceStory, newRun, readStory, STORY_SAVE } from '../src/corridor/playtest.ts';

test('P02 accepts any two tasks in either order, after meeting keeper',()=>{
  for(const findings of [['invite','lost'],['nameplate','invite'],['lost','nameplate']]) {
    const s=advanceStory(newRun(),{phase:'investigate',metKeeper:true,findings});
    assert.equal(s.phase,'door');
  }
});
test('prior exploration is retained but does not bypass meeting keeper',()=>{
  let s=advanceStory(newRun(),{phase:'investigate',findings:['invite','lost']});
  assert.equal(s.phase,'investigate');
  s=advanceStory(s,{metKeeper:true});assert.equal(s.phase,'door');
});
test('visiting or returning early cannot finish chapter one',()=>{
  const s=advanceStory(newRun(),{phase:'complete',exp1:'visited',inExperiment:false});
  assert.equal(s.phase,'practice');
});
test('completed experiment still needs chapter handover',()=>{
  let s=advanceStory(newRun(),{phase:'practice',exp1:'completed'});
  assert.equal(s.phase,'practice');
  s=advanceStory(s,{phase:'complete'});assert.equal(s.phase,'complete');
});
test('story interpretation remains available without an event log',()=>{
  let s=advanceStory(newRun(),{interpretation:'先认定同一组'});
  s=advanceStory(s,{});
  assert.equal(s.interpretation,'先认定同一组');assert.equal('events' in s,false);
});


test('old saves keep progress but discard trial telemetry',()=>{
  const oldStorage=globalThis.localStorage;
  let value=JSON.stringify({...newRun(),phase:'practice',metKeeper:true,findings:['invite','lost'],interpretation:'同处发现，关系待查',exp1:'visited',pose:{x:1,z:3,yaw:0,pitch:0},run:'old-run',startedAt:'old-time',events:[{action:'click',at:'old-time'}]});
  globalThis.localStorage={getItem:key=>key===STORY_SAVE?value:null,setItem:(key,next)=>{assert.equal(key,STORY_SAVE);value=next;}};
  try { const s=readStory();assert.equal(s.phase,'practice');assert.equal(s.exp1,'visited');assert.equal(s.interpretation,'同处发现，关系待查');assert.deepEqual(s.pose,{x:1,z:3,yaw:0,pitch:0});const saved=JSON.parse(value);for(const field of ['events','run','startedAt'])assert.equal(field in saved,false); }
  finally { if(oldStorage===undefined)delete globalThis.localStorage;else globalThis.localStorage=oldStorage; }
});
