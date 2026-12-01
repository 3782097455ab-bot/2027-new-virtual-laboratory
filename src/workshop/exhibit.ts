import {restore,storageKey,task,verified,type Origin,type Outcome} from './construction.ts';
import {packet,recoverSheet,sheetKey,type Claim} from './verification.ts';

export const designs=['signal','boundary'] as const;
export type Design=typeof designs[number];
export type Forecast='map'|'signal'|'identity';
export type Control='emptyVector'|'archive';
export type Revision='matched'|'specific';
export type ExhibitPlan={design:Design;forecast:Forecast;control:Control;revision:Revision|null;published:boolean};
export const orders={
  signal:{build:'orientation',test:'conditions',revision:'matched',claim:'signal'},
  boundary:{build:'empty',test:'reference',revision:'specific',claim:'overlap'}
} as const;
export function planKey(o:Origin){return ['circure.exhibit.1',o.route,o.run||'local',o.batch||'example'].join('/');}
export function childOrigin(o:Origin,design:Design):Origin{
  return {...o,run:(o.run||'local')+'/exhibit/'+design};
}
export function readPlan(raw:string|null):ExhibitPlan|null{
  try{
    const p=JSON.parse(raw||'null');
    if(!p||!designs.includes(p.design)||!['map','signal','identity'].includes(p.forecast)||!['emptyVector','archive'].includes(p.control))return null;
    return {design:p.design,forecast:p.forecast,control:p.control,revision:['matched','specific'].includes(p.revision)?p.revision:null,published:p.published===true};
  }catch{return null;}
}
type Source={getItem:(key:string)=>string|null};
export function projectEvidence(source:Source,origin:Origin,plan:ExhibitPlan){
  const order=orders[plan.design],child=childOrigin(origin,plan.design);
  const build=restore(source.getItem(storageKey(child,order.build,'guided')),order.build,'guided').state;
  const packetSpec=packet(order.test,'guided');
  const sheet=recoverSheet(source.getItem(sheetKey(child,order.test,'guided')),packetSpec).state;
  const first=build.attempts[0];
  const resolved=[...build.attempts].reverse().find(a=>a.result===task(order.build,'guided').target&&verified(a));
  const buildReady=!!(build.saved&&first&&resolved&&first.result!==resolved.result);
  const testReady=sheet.completionHints!==null&&sheet.reviews.some(r=>r.correct&&r.claim===order.claim);
  return {buildReady,testReady,buildBatch:task(order.build,'guided').id,observationBatch:packetSpec.batch,
    first:first?.result as Outcome|undefined,final:resolved?.result,firstPrediction:first?.prediction,
    firstEvidence:first?.reviews.find(r=>r.claim===first.result)?.evidence,
    lastEvidence:resolved?.reviews.find(r=>r.claim===resolved.result)?.evidence,
    runs:build.attempts.length,claim:sheet.reviews.find(r=>r.correct)?.claim as Claim|undefined,
    lanes:sheet.lanes.map(l=>'L'+(packetSpec.lanes.indexOf(l)+1)),checks:sheet.requests,
    source:sheet.reviews.find(r=>r.correct)?.source,hints:(build.completionHints||0)+(sheet.completionHints||0),
    explanations:build.completionExplained,ready:buildReady&&testReady&&plan.revision===order.revision};
}
