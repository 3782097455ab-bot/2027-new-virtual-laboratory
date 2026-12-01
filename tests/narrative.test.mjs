import test from 'node:test';
import assert from 'node:assert/strict';
import {freshJourney,ORDER} from '../src/corridor/story.ts';
import {SIDES,SCENES,sceneLines} from '../src/corridor/content.ts';
import {PEOPLE,conversations,resolveSide,sideClue,sideOutcome,followup,callbacks} from '../src/corridor/narrative.ts';

test('all twelve optional investigations have reachable clues and distinct usable branches',()=>{
 assert.equal(Object.keys(SIDES).length,12);const known=new Set(['hub','culture','archive','gel','copy','build','passage','observatory']);
 for(const [id,q]of Object.entries(SIDES)){
  assert.ok(ORDER.includes(q.unlock));assert.ok(q.intro.length>=2);assert.ok(q.items.length>=2);assert.equal(new Set(q.items.map(i=>i.id)).size,q.items.length);
  for(const i of q.items){assert.ok(known.has(i.area));assert.ok(sideClue(q,id,i.id).join('').length>30);}
  let s={...freshJourney(),node:'E02'};
  assert.equal(resolveSide(s,q,id,q.choices[0].value),s,'Unread clues cannot be skipped: '+id);
  s.flags=Object.fromEntries(q.items.map(i=>['side_'+id+'_'+i.id,true]));
  const endings=[];
  for(const c of q.choices){const next=resolveSide(s,q,id,c.value);assert.equal(next.side[id],c.value);assert.ok(sideOutcome(q,id,c.value).length>=3);assert.ok(followup(id,next).length);assert.equal(resolveSide(next,q,id,'other'),next,'Final choice cannot silently change');endings.push(sideOutcome(q,id,c.value).join(''));}
  assert.equal(new Set(endings).size,q.choices.length);
  assert.equal(resolveSide(s,q,id,'unknown'),s);
 }
});
test('future quests and future character confessions stay unavailable',()=>{
 for(const [id,q]of Object.entries(SIDES)){const s={...freshJourney(),flags:Object.fromEntries(q.items.map(i=>['side_'+id+'_'+i.id,true]))};assert.equal(resolveSide(s,q,id,q.choices[0].value),s);}
 const s=freshJourney();assert.match(conversations('闻舟',s)[0].lines.join(''),/尚未接通/);assert.doesNotMatch(conversations('阿沅',s)[0].lines.join(''),/发出去那句/);
});
test('side quests are optional; callbacks cannot invent completed actions or backfill late work',()=>{
 const fresh=freshJourney();for(const node of ORDER)assert.equal(callbacks(node,{...fresh,node}).length,0);
 const s={...fresh,node:'E02',side:{visitor:'pair',consent:'replace',rehearsal:'question'},flags:{sideLate_visitor:true,sideLate_consent:true,sideLate_rehearsal:true}};
 assert.deepEqual(callbacks('E02',s),[]);assert.deepEqual(callbacks('E01',s),[]);
 assert.ok(callbacks('M62',{...fresh,side:{visitor:'pair'}}).join('').includes('结对'));
});
test('protected scenes and the premature draft chronology survive expansion',()=>{
 const s=freshJourney();assert.match(sceneLines('P03',s).join(''),/连‘这次’是哪一次都没写/);
 assert.doesNotMatch(sceneLines('M51',s).join(''),/独立发出了初稿/);
 assert.match(sceneLines('M51',{...s,flags:{draftSent:true}}).join(''),/连接还没结束/);
 assert.match(sceneLines('M74',s).join(''),/先别开大灯/);
 assert.match(SCENES.E00.lines.join(''),/还差一个/);
});
test('every character has nonempty conversations before, during and after the night',()=>{
 for(const p of PEOPLE)for(const node of ['P00','M52','E02']){const topics=conversations(p,{...freshJourney(),node});assert.ok(topics.length);for(const t of topics)assert.ok(t.title&&t.lines.length>=2);}
});
