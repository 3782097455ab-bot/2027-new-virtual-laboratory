import test from 'node:test';
import assert from 'node:assert/strict';
import {childOrigin,orders,projectEvidence,readPlan} from '../src/workshop/exhibit.ts';
import {storageKey,task} from '../src/workshop/construction.ts';
import {sheetKey,packet} from '../src/workshop/verification.ts';

for(const design of ['signal','boundary'])test('Exhibit requires real, linked and revised records: '+design,()=>{
  const storage=new Map(),read={getItem:k=>storage.get(k)||null};
  const origin={route:'story',run:'one',batch:'backup'},child=childOrigin(origin,design),order=orders[design];
  const plan={design,forecast:'identity',control:'archive',revision:order.revision,published:true};
  assert.equal(projectEvidence(read,origin,plan).ready,false);
  const cfg=task(order.build,'guided'),first=design==='signal'?'reverse':'empty';
  const build=[
    {type:'predict',value:'forward'},{type:'run'},
    {type:'review',claim:first,evidence:design==='signal'?'arrow':'index',note:'first'},
    {type:'revise'},{type:'edit',insert:'twin',direction:'forward'},
    {type:'predict',value:'forward'},{type:'run'},{type:'review',claim:'forward',evidence:'arrow',change:design==='signal'?'direction':'insert',note:'revised'}
  ];
  storage.set(storageKey(origin,order.build,'guided'),JSON.stringify(build));
  assert.equal(projectEvidence(read,origin,plan).buildReady,false);
  storage.set(storageKey(child,order.build,'guided'),JSON.stringify(build));
  assert.equal(projectEvidence(read,origin,plan).buildReady,true);
  const p=packet(order.test,'guided'),events=[
    {type:'predict',value:'identity'},{type:'full'},{type:'lane',value:'candidate'},{type:'lane',value:'reference'},
    {type:'check',value:p.required,purpose:design==='signal'?'signal':'identity'},
    {type:'review',claim:order.claim,source:design==='signal'?'images':'gel'}
  ];
  storage.set(sheetKey(child,order.test,'guided'),JSON.stringify(events));
  const actual=projectEvidence(read,origin,plan);
  assert.equal(actual.ready,true);assert.equal(actual.buildBatch,cfg.id);assert.equal(actual.runs,2);assert.equal(actual.first,first);
  assert.equal(actual.final,'forward');assert.equal(actual.observationBatch,p.batch);
  assert.equal(projectEvidence(read,{...origin,run:'other'},plan).ready,false);
  assert.equal(projectEvidence(read,origin,{...plan,revision:null}).ready,false);
});
test('missing or invalid local exhibit plans remain unaccepted',()=>{
  assert.equal(readPlan(null),null);assert.equal(readPlan('{"design":"unknown","published":true}'),null);
});
