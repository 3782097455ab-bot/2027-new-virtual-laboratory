import test from 'node:test';
import assert from 'node:assert/strict';
import {blankSheet,checkPurpose,inspect,packet,recoverSheet,sheetKey,verificationCases} from '../src/workshop/verification.ts';
for(const id of verificationCases)for(const mode of ['guided','explore','check']){
  test(`verification ${id}/${mode}: preserves first inference, distinct controls, purpose, revision and support`,()=>{
    const p=packet(id,mode);let s=blankSheet();const events=[];
    function act(a){events.push(a);s=inspect(s,a,p);}
    act({type:'full'});assert.equal(s.full,false);
    act({type:'predict',value:'identity'});act({type:'full'});
    act({type:'predict',value:'signal'});assert.equal(s.prediction,'identity');
    const source={specific:'gel',matched:'images',manifest:'ledger'}[p.required];
    const claim={type:'review',source,claim:p.conclusion};
    act(claim);assert.equal(s.reviews.length,0);
    for(const value of ['reference','candidate'])act({type:'lane',value});
    act({type:'review',claim:'identity',source:'crop'});
    act({type:'check',value:p.required,purpose:checkPurpose[p.required]==='signal'?'identity':'signal'});
    act(claim);assert.equal(s.completionHints,null);
    act({type:'check',value:p.required,purpose:checkPurpose[p.required]});
    if(mode==='guided')act({type:'hint'});
    act(claim);assert.equal(s.completionHints,mode==='guided'?1:0);
    assert.equal(s.reviews[0].correct,false);assert.equal(s.reviews.at(-1).correct,true);
    act({type:'hint'});assert.equal(s.completionHints,mode==='guided'?1:0);
    assert.deepEqual(recoverSheet(JSON.stringify(events),p).state,s);
  });
}
test('lane assignment, band patterns and follow-up records differ between evidence packets',()=>{
  const a=packet('reference','check'),b=packet('labels','check'),c=packet('conditions','check');
  assert.ok(a.bands.reference.includes(a.target));assert.ok(!c.bands.reference.includes(c.target));
  assert.notDeepEqual(b.lanes,c.lanes);assert.equal(new Set([a.required,b.required,c.required]).size,3);
  assert.notDeepEqual(packet('reference','guided').lanes,a.lanes);
});
test('verification: read-only visits, invalid log records and re-opening do not create achievements',()=>{
  const p=packet('labels','check');
  for(const raw of ['{','[null,{},{"type":"full"},{"type":"predict","value":"other"},{"completed":true}]'])assert.deepEqual(recoverSheet(raw,p).state,blankSheet());
  assert.notEqual(sheetKey({route:'challenge'},'labels','check'),sheetKey({route:'story',run:'a'},'labels','check'));
});
