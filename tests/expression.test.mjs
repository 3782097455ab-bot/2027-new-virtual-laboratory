import test from 'node:test';
import assert from 'node:assert/strict';
import {batchId,cellCases,cellAction,cellKey,initialCell,observation,readCell} from '../src/workshop/expression.ts';
for(const id of cellCases)for(const mode of ['guided','explore','check'])test(`cell records: ${id} / ${mode}`,()=>{
  let s=initialCell();const events=[];
  const run=a=>{events.push(a);s=cellAction(s,a,id,mode);};
  run({type:'observe',stage:'map',sample:'candidate'});assert.equal(s.entries.length,0);
  run({type:'predict',claim:'selectionOnly'});run({type:'observe',stage:'selection',sample:'candidate'});
  run({type:'review',claim:'pairedSignal',basis:'selection'});assert.equal(s.reviews[0].correct,false);
  const expected={handover:'missingMarker',pair:'unmatched',comparison:mode==='check'?'referenceStronger':'pairedSignal'}[id];
  const basis=id==='handover'?'map':'signal';
  run({type:'observe',stage:'map',sample:'candidate'});run({type:'observe',stage:basis,sample:'candidate'});
  run({type:'review',claim:expected,basis});assert.equal(s.completion,null);
  run({type:'observe',stage:basis,sample:'reference'});
  if(mode==='guided')run({type:'hint'});
  run({type:'review',claim:expected,basis});assert.equal(s.completion,mode==='guided'?1:0);
  assert.equal(s.prediction,'selectionOnly');assert.equal(s.reviews.at(-1).correct,true);
  assert.deepEqual(readCell(JSON.stringify(events),id,mode).state,s);
});
test('independent packets change the observable signal or the identity of the missing image',()=>{
  assert.equal(observation('comparison','candidate','signal','check'),'dim');
  assert.equal(observation('comparison','reference','signal','check'),'bright');
  assert.equal(observation('pair','candidate','signal','check'),'noImage');
  assert.equal(observation('pair','reference','signal','guided'),'noImage');
  assert.notEqual(batchId('handover','check'),batchId('handover','guided'));
  assert.notEqual(cellKey({route:'course'},'pair','check'),cellKey({route:'challenge'},'pair','check'));
});
