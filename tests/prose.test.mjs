import test from 'node:test';
import assert from 'node:assert/strict';
import {freshJourney,inviteQiao,canAdvance,nextJourney} from '../src/corridor/story.ts';
import {sceneLines} from '../src/corridor/content.ts';
import {INQUIRIES,collectClue,submitInquiry} from '../src/corridor/investigation.ts';
test('lamp deduction joins the timed light with the voice outside; lighting alone cannot resolve it',()=>{
 const q=INQUIRIES.find(q=>q.id==='lamp');let s={...freshJourney(),node:'N02'};
 for(const c of q.clues)s=collectClue({...s,area:c.area},q.id,c.id);
 assert.equal(submitInquiry(s,'lamp','timer',['cart','program']).flags.solved_lamp,false);
 assert.equal(submitInquiry(s,'lamp','timer',['program','voice']).flags.solved_lamp,true);
 assert.equal(submitInquiry(s,'lamp','timer',['door','voice']).flags.solved_lamp,true);
 assert.match(q.answers.find(a=>a.id==='timer').text,/小渡/);
});
test('Qiao enters only after the player calls her in; the scene then continues without laboratory credit',()=>{
 const early=freshJourney();assert.equal(inviteQiao(early),early);
 let s={...freshJourney(),node:'E01',flags:{guardArrived:true}};
 assert.equal(canAdvance(s),false);assert.doesNotMatch(sceneLines('E01',s).join(''),/乔禾把那把椅子搬过门槛/);
 s=inviteQiao(s);assert.equal(canAdvance(s),true);assert.match(sceneLines('E01',s).join(''),/台阶铺平了，进来吧/);
 assert.match(sceneLines('E01',s).at(-1),/乔禾把那把椅子搬过门槛/);
 assert.equal(inviteQiao(s),s);assert.equal(nextJourney(s).node,'N60');assert.deepEqual(s.completed,[]);
});
