import test from 'node:test';
import {musicCue,soundCaptions} from '../src/corridor/music.ts';
import assert from 'node:assert/strict';
import {ORDER,freshJourney,nextJourney,canAdvance,patchFlags,viewCase,enterExperiment,finishExperiment,readJourney,writeJourney,judge,experimentSatisfied,STORY_SAVE} from '../src/corridor/story.ts';

import {inquiryForNode,collectClue,submitInquiry,decideInquiry} from '../src/corridor/investigation.ts';
function prepare(s,material,order){
  const q=inquiryForNode(s.node);
  if(q){const area=s.area;for(const c of q.clues)s=collectClue({...s,area:c.area},q.id,c.id);s=submitInquiry(s,q.id,q.answer,q.proof);s=decideInquiry(s,q.id,q.decisions[material==='backup'?0:1].id);s={...s,area};}
  let p={};switch(s.node){case'P02':s=judge({...s,findings:['invite','lost']},'photo','同处发现，关系待查','只有摆放位置');break;case'M20':p.identity='separate';break;case'M40':p.range='target';break;case'M41':p={scopeChecked:true,material};break;case'M42':p.photoVerified=true;break;case'M50':p.ends='compatible';break;case'M51':p.handover=true;break;case'M52':s={...s,board:{layout:'columns',source:'designed'}};p.correction=true;break;case'M61':p={host:'checked',constructDoc:true,hostDoc:true,detectorDoc:true};break;case'M71':p.protein='limited';break;case'M73':s={...s,wall:{page:'photo',visibility:'anonymous'}};break;case'M74':p={observed:true,lights:true};break;case'E00':p.guardArrived=true;break;case'E01':p.qiaoEntered=true;break;}
  s=patchFlags(s,p);
  const required={M11:[1],M21:[2],M30:order,M40:[5],M50:[6],M51:[7],M60:[8],M71:[9]}[s.node]??[];
  for(const id of required)s=viewCase(s,id);return s;
}
test('music changes with the actual story and workbench context; each cue has a distinct text equivalent',()=>{
  assert.equal(musicCue('P00','main',false),'investigation');
  assert.equal(musicCue('M41','main',false),'tension');
  assert.equal(musicCue('M41','main',true),'operation');
  assert.equal(musicCue('E02','artifact',false),'operation');
  assert.equal(musicCue('E02','journal',false),'closing');
  assert.equal(new Set(Object.values(soundCaptions)).size,4);
});
test('schema 2 preserves the original journey and normalises saved audio preferences',()=>{
  const previous=globalThis.localStorage; let raw;
  globalThis.localStorage={getItem:()=>raw,setItem:(_,v)=>{raw=v;}};
  try{
    raw=JSON.stringify({schema:2,node:'M71',area:'observatory',completed:[1,6],sound:true});
    let s=readJourney();assert.equal(s.volume,50);assert.equal(s.soundCaptions,false);assert.deepEqual(s.completed,[1,6]);
    writeJourney({...s,volume:0,soundCaptions:true});s=readJourney();
    assert.equal(s.volume,0);assert.equal(s.sound,true);assert.equal(s.soundCaptions,true);assert.equal(s.node,'M71');
    raw=JSON.stringify({...s,volume:243});assert.equal(readJourney().volume,100);
  }finally{if(previous===undefined)delete globalThis.localStorage;else globalThis.localStorage=previous;}
});
test('both material choices and either investigation order reach the ending without claiming lab completion',()=>{
  for(const material of ['backup','review'])for(const order of [[3,4],[4,3]])for(const early of [true,false]){
    let s=freshJourney();s.flags.earlyHost=early;
    for(const node of ORDER){assert.equal(s.node,node);if(node==='E02')break;s=prepare(s,material,order);assert.equal(canAdvance(s),true,node);s=nextJourney(s);}
    assert.equal(s.node,'E02');assert.deepEqual(s.completed,[]);assert.equal(s.flags.material,material);assert.ok(s.board&&s.wall);
  }
});
test('opening preserves a personal first judgment and allows either answer before moving on',()=>{
 for(const findings of [['invite','lost'],['lost','nameplate'],['nameplate','invite']]){
  const s={...freshJourney(),node:'P02',findings};assert.equal(canAdvance(s),false);
  for(const answer of ['同一组','关系待查'])assert.equal(canAdvance(judge(s,'photo',answer,'同一格')),true);
 }
});
test('visiting and returning early do not satisfy an experiment; other experiment cannot complete this entry',()=>{
  let s={...freshJourney(),node:'M11',area:'culture'};s=enterExperiment(s,1,{x:1,z:2,yaw:0,pitch:0});assert.equal(experimentSatisfied(s,1),false);assert.equal(finishExperiment(s,2),s);s=finishExperiment(s,1);assert.equal(canAdvance(s),true);assert.equal(s.entry.area,'culture');assert.equal(finishExperiment(s,1),s);
});
test('board is a real prerequisite and a reviewed case remains available for later actual practice',()=>{
  let s={...freshJourney(),node:'M52',flags:{correction:true}};assert.equal(canAdvance(s),false);s={...s,board:{layout:'stages',source:'template'}};assert.equal(canAdvance(s),true);
  s=viewCase({...s,node:'M71'},9);assert.equal(s.completed.includes(9),false);s={...s,node:'E02'};assert.ok(enterExperiment(s,9,null).entry);
});
test('judgment preserves first answer and its original evidence when revised',()=>{let s=judge(freshJourney(),'photo','同一份','只看见放在同一格');s=judge(s,'photo','来源不同','完整索引');assert.equal(s.judgments.photo.initial,'同一份');assert.equal(s.judgments.photo.initialEvidence,'只看见放在同一格');assert.equal(s.judgments.photo.current,'来源不同');});
test('schema one progress migrates without event log, export data, or losing completed first experiment',()=>{
  const previous=globalThis.localStorage;let value=JSON.stringify({schema:1,phase:'complete',metKeeper:true,findings:['invite','lost'],exp1:'completed',pose:{x:1,z:3,yaw:0,pitch:0},events:[{action:'click'}],run:'old'});
  globalThis.localStorage={getItem:()=>value,setItem:(key,next)=>{assert.equal(key,STORY_SAVE);value=next;}};
  try{const s=readJourney();assert.equal(s.node,'M20');assert.deepEqual(s.completed,[1]);assert.equal('events'in JSON.parse(value),false);writeJourney({...s,events:['unused']});assert.equal('events'in JSON.parse(value),false);}finally{if(previous===undefined)delete globalThis.localStorage;else globalThis.localStorage=previous;}
});
