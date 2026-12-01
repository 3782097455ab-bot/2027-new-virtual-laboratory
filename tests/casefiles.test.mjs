import test from 'node:test';
import assert from 'node:assert/strict';
import {alternatives,caseKey,caseStep,dossier,emptyCase,levels,recoverCase,supplement} from '../src/workshop/casefiles.ts';

for(const id of [...levels.identity,...levels.control])for(const route of ['story','challenge']){
  test(`case file ${id} / ${route} requires checked sources, scope and next evidence`,()=>{
    const spec=dossier(id,route),options=alternatives[spec.desk];
    let state=emptyCase();const events=[];
    function apply(a){events.push(a);state=caseStep(state,a,id,route);}
    apply({type:'inspect',card:1});assert.deepEqual(state.inspected,[]);
    const wrong=options.conclusion.find(c=>c!==spec.conclusion);
    apply({type:'initial',claim:wrong});for(const card of [2,0,1])apply({type:'inspect',card});
    apply({type:'place',index:0,value:spec.positions[0]});apply({type:'place',index:1,value:spec.positions[1]});
    apply({type:'check',check:options.check.find(c=>c!==spec.check)});
    const final={type:'file',claim:spec.conclusion,reason:spec.reason,next:spec.recovery};apply(final);assert.equal(state.completionHints,null);
    apply({type:'check',check:spec.check});apply({...final,next:options.recovery.find(r=>r!==spec.recovery)});
    assert.equal(state.completionHints,null);
    apply({type:'place',index:0,value:spec.positions[0]==='a'?'b':'a'});apply(final);assert.equal(state.completionHints,null);
    apply({type:'place',index:0,value:spec.positions[0]});if(route==='story')apply({type:'hint'});
    apply(final);assert.equal(state.completionHints,route==='story'?1:0);assert.equal(state.initial,wrong);
    apply({type:'hint'});assert.equal(state.completionHints,route==='story'?1:0);
    assert.deepEqual(recoverCase(JSON.stringify(events),id,route).state,state);
    assert.ok(supplement(id,spec.check,spec.batch).every(x=>x.length>20));
  });
}
test('two partial or unresolved assignments can be filed, and independent batches have separate keys',()=>{
  assert.deepEqual(dossier('missing','challenge').positions,['open','a']);
  assert.deepEqual(dossier('collision','story').positions,['open','open']);
  assert.deepEqual(dossier('shared','story').positions,['a','a']);
  assert.notEqual(caseKey({route:'challenge'},'missing'),caseKey({route:'story',run:'a'},'missing'));
  assert.deepEqual(recoverCase('[null,{"type":"file"},{"type":"initial","claim":"bad"}]','collision','story').state,emptyCase());
});
