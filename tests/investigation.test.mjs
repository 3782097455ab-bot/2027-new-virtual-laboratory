import test from 'node:test';
import assert from 'node:assert/strict';
import {freshJourney,ORDER,availableAreas,NODE_AREAS,canAdvance,readJourney,writeJourney} from '../src/corridor/story.ts';
import {SCENES,sceneLines} from '../src/corridor/content.ts';
import {INQUIRIES,inquiryAvailable,collectClue,submitInquiry,decideInquiry} from '../src/corridor/investigation.ts';
import {storyChapter,episodeCallbacks} from '../src/corridor/episodes.ts';
function readAll(q){let s={...freshJourney(),node:q.gate};for(const c of [...q.clues].reverse())s=collectClue({...s,area:c.area},q.id,c.id);return s;}
test('every chapter scene has readable dialogue, an available destination and a valid continuation',()=>{
 assert.equal(ORDER.length,52);const chapters=new Set();
 for(const node of ORDER){const s={...freshJourney(),node,area:NODE_AREAS[node]};assert.ok(SCENES[node]?.title&&SCENES[node]?.task,node);assert.ok(sceneLines(node,s).length>=2,node);assert.ok(availableAreas(s).includes(s.area),node);chapters.add(storyChapter(node));}
 assert.ok(chapters.size>=12);
});
test('no future inquiry or remotely located clue can be collected',()=>{
 for(const q of INQUIRIES){const before={...freshJourney(),node:ORDER[ORDER.indexOf(q.unlock)-1]};assert.equal(inquiryAvailable(before,q),false);for(const c of q.clues){assert.equal(collectClue({...before,area:c.area},q.id,c.id).flags['clue_'+q.id+'_'+c.id],undefined);const at={...freshJourney(),node:q.gate,area:c.area==='hub'?'culture':'hub'};assert.equal(collectClue(at,q.id,c.id),at);}}
 const draft=INQUIRIES.find(q=>q.id==='draft');assert.equal(inquiryAvailable({...freshJourney(),node:'M51'},draft),false);
});
test('all six inquiries require evidence and a decision; revisions retain the first judgment',()=>{
 assert.equal(INQUIRIES.length,6);assert.equal(INQUIRIES.flatMap(q=>q.clues).length,24);
 for(const q of INQUIRIES){let s={...freshJourney(),node:q.gate};assert.equal(canAdvance(s),false);assert.equal(submitInquiry(s,q.id,q.answer,q.proof),s);s=readAll(q);
  assert.equal(submitInquiry(s,q.id,q.answer,[q.proof[0],q.proof[0]]),s);
  assert.equal(decideInquiry(s,q.id,q.decisions[0].id),s);
  const wrong=q.answers.find(a=>a.id!==q.answer);s=submitInquiry(s,q.id,wrong.id,q.proof);assert.equal(s.flags['solved_'+q.id],false);assert.equal(canAdvance(s),false);
  s=submitInquiry(s,q.id,q.answer,q.clues.map(c=>c.id).filter(c=>!q.proof.includes(c)));assert.equal(s.flags['solved_'+q.id],false);
  s=submitInquiry(s,q.id,q.answer,q.proof);assert.equal(s.flags['solved_'+q.id],true);assert.equal(canAdvance(s),false);assert.equal(s.judgments['inquiry_'+q.id].initial,wrong.text);
  for(const d of q.decisions){const branch=decideInquiry(s,q.id,d.id);assert.equal(canAdvance(branch),true);assert.equal(decideInquiry(branch,q.id,q.decisions.find(o=>o.id!==d.id).id),branch);assert.equal(submitInquiry(branch,q.id,wrong.id,q.proof),branch);}
 }
});
test('new branches only acknowledge choices that the player actually made',()=>{
 const fresh=freshJourney();for(const node of ORDER)assert.equal(episodeCallbacks(node,{...fresh,node}).length,0);
});
test('each inquiry accepts its other logically supporting evidence route',()=>{
 for(const q of INQUIRIES)for(const pair of q.proofOptions??[]){assert.equal(pair.length,2);assert.ok(pair.every(id=>q.clues.some(c=>c.id===id)),q.id);const s=submitInquiry(readAll(q),q.id,q.answer,pair);assert.equal(s.flags['solved_'+q.id],true,q.id);assert.ok(s.judgments['inquiry_'+q.id].evidence);}
});
test('collected clues and final arrangements survive a save and reload without an event log',()=>{
 const previous=globalThis.localStorage;let value='';globalThis.localStorage={getItem:()=>value,setItem:(_,v)=>{value=v;}};
 try{const q=INQUIRIES[0];let s=submitInquiry(readAll(q),q.id,q.answer,q.proof);s=decideInquiry(s,q.id,q.decisions[1].id);writeJourney(s);const loaded=readJourney();assert.deepEqual(loaded.flags,s.flags);assert.deepEqual(loaded.judgments,s.judgments);assert.equal('events' in JSON.parse(value),false);}finally{if(previous===undefined)delete globalThis.localStorage;else globalThis.localStorage=previous;}
});
