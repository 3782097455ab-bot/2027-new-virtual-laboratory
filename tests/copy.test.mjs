import test from 'node:test';
import assert from 'node:assert/strict';
import {copyCases,copyInitial,copyKey,copyOrder,copyStep,loadCopy,scopeReason} from '../src/workshop/copy.ts';
for(const id of copyCases)for(const mode of ['guided','explore','check'])test(`copy bounds: ${id}/${mode}`,()=>{
  let s=copyInitial(id,mode);const log=[];
  function use(a){log.push(a);s=copyStep(s,a,id,mode);}
  use({type:'run'});assert.equal(s.runs.length,0);
  const expect={edge:'short',extra:'extra',arrows:'unbounded'}[id],o=copyOrder(id,mode);
  use({type:'predict',value:'exact'});use({type:'run'});assert.equal(s.runs[0].observed,expect);
  use({type:'review',claim:'exact',reason:'bounds'});use({type:'revise'});assert.equal(s.editing,false);
  use({type:'review',claim:expect,reason:scopeReason[expect]});use({type:'revise'});
  use({type:'predict',value:'exact'});use({type:'run'});assert.equal(s.runs.length,1);
  use({type:'edit',config:{left:o.left,right:o.right,inward:true}});assert.equal(s.prediction,null);
  use({type:'predict',value:'exact'});use({type:'run'});use({type:'review',claim:'exact',reason:'bounds'});assert.equal(s.complete,0);
  assert.equal(s.runs[0].reviews.length,2);assert.deepEqual(loadCopy(JSON.stringify(log),id,mode).state,s);
});
test('free comparison accepts only diagram positions and preserves incompatible endpoint evidence',()=>{
  const base=copyInitial('edge','explore');assert.deepEqual(copyStep(base,{type:'edit',config:{left:500,right:600,inward:true}},'edge','explore'),base);
  assert.notEqual(copyKey({route:'course'},'edge','check'),copyKey({route:'challenge'},'edge','check'));
});
