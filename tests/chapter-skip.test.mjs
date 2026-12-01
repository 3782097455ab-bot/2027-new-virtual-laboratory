import test from 'node:test';
import assert from 'node:assert/strict';
import {CHAPTERS,chapterForNode,canSkipChapter,chapterNarration,skipChapter} from '../src/corridor/chapters.ts';
import {ORDER,freshJourney,writeJourney,readJourney,canAdvance,nextJourney,judge,patchFlags,viewCase,chooseInvitation,enterExperiment,finishExperiment,experimentSatisfied} from '../src/corridor/story.ts';
import {inquiryForNode,collectClue,submitInquiry,decideInquiry} from '../src/corridor/investigation.ts';
import {learningReport} from '../src/corridor/learning.ts';
import {callbacks} from '../src/corridor/narrative.ts';

function at(id,flags={}){
 const c=CHAPTERS[id];return {...judge(freshJourney(),'photo','同处发现，关系待查','摆放位置'),node:c.nodes[0],flags,
  area:id===2?'culture':id===8||id===9?'passage':'hub',board:id>=8?{layout:'columns',source:'designed'}:null};
}
test('the thirteen chapters use only two playable statuses, with four eligible recaps and two manual decisions',()=>{
 assert.equal(CHAPTERS.length,13);assert.deepEqual(new Set(CHAPTERS.filter(c=>!c.manualDecision).map(c=>c.status)),new Set(['必经','可跳']));
 assert.deepEqual(CHAPTERS.flatMap(c=>c.nodes),[...ORDER]);assert.deepEqual(CHAPTERS.filter(c=>c.status==='可跳').map(c=>c.id),[2,4,8,9]);
 assert.deepEqual(CHAPTERS.filter(c=>c.manualDecision).map(c=>c.id),[5,6]);
 for(const c of CHAPTERS.filter(c=>c.manualDecision))assert.equal(c.status,undefined,'Manual branches have not been assigned a playable status');
 for(const c of CHAPTERS)for(const node of c.nodes)assert.equal(chapterForNode(node).id,c.id);
 for(const type of ['identity','stages'])assert.equal(CHAPTERS.filter(c=>c.status==='可跳'&&c.judgmentType===type).length,1);
});
test('protected chapters and manual branch chapters never grant an automatic route',()=>{
 for(const c of CHAPTERS.filter(c=>c.status==='必经'||c.manualDecision))for(const node of c.nodes){const s={...freshJourney(),node};assert.equal(canSkipChapter(s),false);assert.equal(skipChapter(s,c.id),s);}
});
test('first personal judgment and first board are preserved before their later recap opportunities',()=>{
 const s={...freshJourney(),node:'P02',findings:['invite','nameplate']};assert.equal(canAdvance(s),false);
 assert.equal(canAdvance(judge(s,'photo','同一组','放在一起')),true);
 assert.equal(canSkipChapter({...at(2),judgments:{}}),false);assert.equal(canSkipChapter({...at(8),board:null}),false);
});
test('every state-aware paragraph obeys the voice, length and vocabulary contract',()=>{
 const variants=[at(2),at(2,{identity:'separate'}),at(4),at(4,{invited:true}),at(4,{inviteLater:true,invited:false}),at(4,{invited:true,inviteLater:true}),at(8),at(8,{decision_host:'keep'}),at(8,{decision_host:'compare'}),at(9),at(9,{openingPlan:'shared'})];
 for(const s of variants){const text=chapterNarration(s),id=chapterForNode(s.node).id;assert.ok(text.length>=150&&text.length<=200,`${id}: ${text.length} characters`);assert.ok((text.match(/[\u4e00-\u9fff]/g)||[]).length>=150,`${id}: too little prose`);assert.match(text,/你/);assert.match(text,/选择|选了/);assert.doesNotMatch(text,/[\r\n]|完成|进度|已跳过|系统默认|实验\s*[0-9一二三四五六七八九十Xx]|你不在场|你错过了|系统代你/);}
});
test('chapter two carries all five required facts and its chosen registration route into the save',()=>{
 const s=at(2),text=chapterNarration(s),before=JSON.parse(JSON.stringify(s));
 for(const fact of ['两份','分开登记','编号不同','来源那栏空着','参考样本'])assert.ok(text.includes(fact),fact);
 assert.match(text,/封套/);assert.deepEqual(s,before);assert.equal(s.flags.case2,undefined,'Preview must not grant a case record');
 const next=skipChapter(s,2);assert.equal(next.node,'M30');assert.equal(next.area,'archive');assert.equal(next.flags.chapterChoice_2,'separate');assert.equal(next.flags.materialPairSource,'pending');assert.equal(next.flags.materialPairNumbering,'distinct');assert.equal(next.flags.referenceEnvelopeSeen,true);assert.equal(next.flags.case2,true);
 assert.deepEqual(next.judgments,s.judgments);assert.deepEqual(next.completed,[]);assert.deepEqual(next.visited,[]);assert.deepEqual(s,before);
});
test('chapter four sends only when no earlier invitation decision exists',()=>{
 const fresh=skipChapter(at(4));assert.equal(fresh.flags.invited,true);assert.equal(fresh.flags.invitationSentAt,'chapter4-recap');assert.equal(fresh.flags.chapterChoice_4,'send-now');
 const sent=skipChapter(at(4,{invited:true,invitationSentAt:'chapter3',decision_paper:'private'}));
 assert.equal(sent.flags.invitationSentAt,'chapter3');assert.equal(sent.flags.chapterChoice_4,'retain-sent');assert.equal(sent.flags.decision_paper,'private');assert.match(chapterNarration(sent,4),/先前发出的邀请/);assert.doesNotMatch(chapterNarration(sent,4),/当晚发出邀请/);
 const later=skipChapter(at(4,{invited:false,inviteLater:true}));assert.equal(later.flags.invited,false);assert.equal(later.flags.inviteLater,true);assert.equal(later.flags.chapterChoice_4,'retain-later');assert.match(chapterNarration(later,4),/待发夹/);assert.doesNotMatch(chapterNarration(later,4),/回执亮起/);
 assert.equal(canAdvance(later),false,'The following scientific gate is still required');
});
test('normal invitation buttons and delayed contact cannot re-send a prior invitation',()=>{
 const before=at(4,{invited:true,invitationSentAt:'chapter3'});assert.equal(chooseInvitation(before,'now'),before);assert.equal(chooseInvitation(before,'later'),before);
 let delayed=chooseInvitation(at(4),'later');delayed={...delayed,node:'M42',flags:{...delayed.flags,photoVerified:true}};const contacted=nextJourney(nextJourney(delayed));
 assert.equal(contacted.node,'M43');assert.equal(contacted.flags.invited,true);assert.equal(contacted.flags.invitationSentAt,'M43');assert.match(callbacks('M43',contacted).join(''),/先前没发的邀请终于送出/);
 const already=nextJourney(nextJourney({...before,node:'M42',flags:{...before.flags,photoVerified:true}}));assert.equal(already.flags.invitationSentAt,'chapter3');assert.doesNotMatch(callbacks('M43',already).join(''),/先前没发/);
});
test('chapter eight preserves an existing display choice and all actual scientific judgments',()=>{
 for(const decision of [undefined,'keep','compare']){
  const s={...at(8,{material:'review',host:'checked',...(decision?{decision_host:decision}:{})}),side:{credit:'anonymous'}};
  const next=skipChapter(s,8);assert.equal(next.node,'M62');assert.equal(next.flags.chapterChoice_8,decision??'keep');assert.equal(next.flags.decision_host,decision??'keep');assert.equal(next.flags.material,'review');assert.deepEqual(next.side,s.side);assert.deepEqual(next.board,s.board);assert.deepEqual(next.judgments,s.judgments);assert.equal(next.flags.solved_host,undefined);assert.equal(next.flags.clue_host_transfer,undefined);
  if(decision==='compare')assert.match(chapterNarration(next,8),/对照页/);
  assert.equal(next.flags.case8,true);assert.deepEqual(next.completed,[]);assert.deepEqual(next.visited,[]);
 }
});
test('chapter nine records the opening choice while preserving material and host decisions',()=>{
 const s=at(9,{material:'review',decision_host:'compare',openingPlan:'shared'}),next=skipChapter(s,9);
 assert.equal(next.node,'M70');assert.equal(next.area,'observatory');assert.equal(next.flags.chapterChoice_9,'shared');assert.equal(next.flags.openingPlan,'shared');assert.equal(next.flags.contactFollowup,'specific-questions');assert.equal(next.flags.material,'review');assert.equal(next.flags.decision_host,'compare');assert.match(chapterNarration(next,9),/沿用了先前/);assert.equal(canSkipChapter(next),false);
});
test('accepted prose is an immutable snapshot, and repeated calls cannot apply the route twice',()=>{
 const s=at(4),before=chapterNarration(s),next=skipChapter(s);assert.equal(chapterNarration(next,4),before);
 const changed={...next,flags:{...next.flags,invited:false,inviteLater:true}};assert.equal(chapterNarration(changed,4),before);
 assert.equal(skipChapter(next,4),next);assert.equal(canSkipChapter({...next,node:'M31'}),false);
 const active={...s,entry:{id:1,node:'M31',area:'hub',pose:null,replay:true}};assert.equal(skipChapter(active,4),active);assert.equal(skipChapter(s,9),s);
});
test('case-based story eligibility is never reported as actual operation completion',()=>{
 for(const [chapter,id] of [[2,2],[8,8]]){
  let s=skipChapter(at(chapter));assert.equal(experimentSatisfied(s,id),true);
  let report=learningReport(s),row=report.experiments[id-1];assert.equal(report.actualCompletedCount,0);assert.equal(report.caseOnlyCount,1);assert.equal(row.actualCompleted,false);assert.equal(row.caseRead,true);assert.equal(row.caseViaRecap,true);assert.equal(row.operationVisited,false);
  s=enterExperiment(s,id,null);assert.ok(s.entry);assert.equal(learningReport(s).actualCompletedCount,0);
  s=finishExperiment(s,id);report=learningReport(s);assert.equal(report.actualCompletedCount,1);assert.equal(report.caseOnlyCount,0);assert.equal(report.caseReadCount,1);assert.equal(report.experiments[id-1].caseViaRecap,true);
 }
});
test('actual operations completed before a recap retain their genuine credit',()=>{
 const s={...at(2),completed:[1,2],visited:[1,2]},next=skipChapter(s);assert.deepEqual(next.completed,[1,2]);assert.equal(learningReport(next).actualCompletedCount,2);assert.equal(learningReport(next).caseOnlyCount,0);
});
test('existing save storage retains prose, choices, case provenance and independent operation records',()=>{
 const previous=globalThis.localStorage;let saved='';globalThis.localStorage={getItem:()=>saved,setItem:(_,v)=>{saved=v;}};
 try{const s=skipChapter({...at(2),completed:[1]});writeJourney(s);const loaded=readJourney();assert.equal(loaded.node,'M30');assert.equal(loaded.flags.chapterChoice_2,'separate');assert.equal(chapterNarration(loaded,2),chapterNarration(s,2));assert.deepEqual(loaded.completed,[1]);assert.equal(learningReport(loaded).caseOnlyCount,1);}finally{if(previous===undefined)delete globalThis.localStorage;else globalThis.localStorage=previous;}
});

function prepare(s,material){
 const q=inquiryForNode(s.node);
 if(q){const area=s.area;for(const c of q.clues)s=collectClue({...s,area:c.area},q.id,c.id);s=submitInquiry(s,q.id,q.answer,q.proof);s=decideInquiry(s,q.id,q.decisions[0].id);s={...s,area};}
 let p={};switch(s.node){case'P02':s=judge({...s,findings:['invite','lost']},'photo','同一组','同一格');break;case'M20':p.identity='separate';break;case'M40':p.range='target';break;case'M41':p={scopeChecked:true,material};break;case'M42':p.photoVerified=true;break;case'M50':p.ends='compatible';break;case'M51':p.handover=true;break;case'M52':s={...s,board:{layout:'columns',source:'designed'}};p.correction=true;break;case'M61':p={host:'checked',constructDoc:true,hostDoc:true,detectorDoc:true};break;case'M71':p.protein='limited';break;case'M73':s={...s,wall:{page:'photo',visibility:'anonymous'}};break;case'M74':p={observed:true,lights:true};break;case'E00':p.guardArrived=true;break;case'E01':p.qiaoEntered=true;break;}
 s=patchFlags(s,p);
 for(const id of ({M11:[1],M21:[2],M30:[3,4],M40:[5],M50:[6],M51:[7],M60:[8],M71:[9]}[s.node]??[]))s=viewCase(s,id);
 return s;
}
test('all sixteen skip combinations and both material routes reach the ending without false operation credit',()=>{
 for(let mask=0;mask<16;mask++)for(const material of ['backup','review']){
  let s=freshJourney();const choices=[2,4,8,9].filter((_,i)=>mask&(1<<i));let safety=0;
  while(s.node!=='E02'&&safety++<ORDER.length){const chapter=chapterForNode(s.node);if(choices.includes(chapter.id)&&s.node===chapter.nodes[0]){assert.equal(canSkipChapter(s),true);s=skipChapter(s);continue;}s=prepare(s,material);assert.equal(canAdvance(s),true,s.node);s=nextJourney(s);}
  assert.equal(s.node,'E02');assert.equal(s.flags.material,material);assert.equal(learningReport(s).actualCompletedCount,0);assert.deepEqual(s.completed,[]);assert.ok(s.board&&s.wall);
 }
});
