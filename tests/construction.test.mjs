import test from 'node:test';
import assert from 'node:assert/strict';
import {advance, cases, evidenceFor, initial, restore, simulate, storageKey, task, verified} from '../src/workshop/construction.ts';

const firstResult = {orientation: 'reverse', empty: 'empty', interfaces: 'open'};
for (const id of cases) for (const mode of ['guided','check','explore']) {
  test(`construction: ${id}/${mode} requires a prediction, evidence and a verified revision`, () => {
    let s = initial(id,mode);
    const log = [];
    const use = a => { log.push(a); s=advance(s,a,id,mode); };
    const unchanged = s;
    use({type:'run'}); assert.equal(s,unchanged);
    const spec = task(id,mode);
    const received = id === 'orientation' && mode==='check' ? 'forward' : firstResult[id];
    use({type:'predict',value:spec.target});
    use({type:'run'}); assert.equal(s.attempts[0].result,received);
    use({type:'review',claim:spec.target,evidence:'glow',note:'an earlier exhibition'});
    assert.equal(verified(s.attempts[0]),false);
    use({type:'revise'}); assert.equal(s.editing,false);
    if (mode === 'guided') use({type:'hint'});
    use({type:'review',claim:received,evidence:evidenceFor(received),note:'this batch'});
    use({type:'revise'}); use({type:'predict',value:spec.target});
    use({type:'run'}); assert.equal(s.attempts.length,1);
    use({type:'edit',insert:id==='interfaces'?'split':'twin',direction:spec.target});
    assert.equal(s.prediction,null);
    use({type:'predict',value:spec.target}); use({type:'run'});
    assert.equal(s.attempts[1].result,spec.target);
    assert.equal(s.saved,false);
    const change = id === 'orientation' ? 'direction' : 'insert';
    use({type:'review',claim:spec.target,evidence:'arrow',note:'new drawing matches',change:'both'});
    assert.equal(s.saved,false);
    use({type:'review',claim:spec.target,evidence:'arrow',note:'new drawing matches',change});
    assert.equal(s.saved,true);
    assert.equal(s.attempts[0].reviews[0].evidence,'glow');
    assert.equal(s.hints,mode==='guided'?1:0);
    assert.deepEqual(restore(JSON.stringify(log),id,mode).state,s);
  });
}
test('interface direction, empty closure and both junctions affect the modeled map',()=>{
  assert.equal(simulate('interfaces','guided',{insert:'split',direction:'reverse'}),'open');
  assert.equal(simulate('interfaces','guided',{insert:'none',direction:'forward'}),'open');
  assert.equal(simulate('empty','guided',{insert:'none',direction:'reverse'}),'empty');
  assert.equal(simulate('orientation','guided',{insert:'twin',direction:'reverse'}),'reverse');
});
test('corrupted logs and imported completion flags cannot create results',()=>{
  const base=initial('empty','guided');
  assert.deepEqual(restore('{','empty','guided').state,base);
  assert.deepEqual(restore(JSON.stringify([{},null,{saved:true},{type:'predict',value:'other'},{type:'review',note:55},{type:'run'}]),'empty','guided').state,base);
});
test('sources, story restarts, material branches and independent checks have separate storage',()=>{
  const origins=[{route:'course'},{route:'challenge'},{route:'class'},{route:'demo'},{route:'story',run:'a',batch:'backup'},{route:'story',run:'a',batch:'current'},{route:'story',run:'b',batch:'backup'}];
  const keys=origins.flatMap(o=>cases.flatMap(i=>['guided','check','explore'].map(m=>storageKey(o,i,m))));
  assert.equal(new Set(keys).size,keys.length);
});

