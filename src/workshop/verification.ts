import type { Mode, Origin } from './construction';

export const verificationCases = ['reference', 'labels', 'conditions'] as const;
export type VerificationId = typeof verificationCases[number];
export const claims = ['identity', 'overlap', 'assignment', 'signal'] as const;
export type Claim = typeof claims[number];
export const checks = ['specific', 'manifest', 'matched'] as const;
export type Check = typeof checks[number];
export const purposes = ['identity','assignment','signal'] as const;
export type Purpose = typeof purposes[number];
export const checkPurpose: Record<Check,Purpose> = {specific:'identity',manifest:'assignment',matched:'signal'};
export type Lane = 'guide' | 'blank' | 'candidate' | 'reference';
export type Packet = {batch:string; candidate:string; reference:string; lanes: Lane[]; bands:Record<Lane,number[]>; target:number; required:Check; conclusion:Claim};

export function packet(id:VerificationId, mode:Mode): Packet {
  const independent = mode === 'check';
  const target = independent ? 57 : 44;
  const batch = {reference:'GV-21',labels:'GV-43',conditions:'GV-65'}[id] + (independent ? '-B' : '-A');
  const order:Lane[] = independent ? ['guide','reference','blank','candidate'] : ['guide','candidate','reference','blank'];
  if (id === 'labels') [order[1],order[3]] = [order[3],order[1]];
  return {batch,candidate:batch+'/C',reference:batch+'/V',lanes:order,target,
    bands:{guide:[15,32,50,70,85],blank:[],candidate:[22,target,78],reference:id==='reference'?[29,target,81]:[29,73]},
    required:{reference:'specific',labels:'manifest',conditions:'matched'}[id] as Check,
    conclusion:{reference:'overlap',labels:'assignment',conditions:'signal'}[id] as Claim};
}
export type Review = {claim:Claim; source:'gel'|'ledger'|'images'|'crop'; correct:boolean};
export type Sheet = {prediction:Claim|null; full:boolean; lanes:Lane[]; checks:Check[]; requests:{check:Check;purpose:Purpose}[]; reviews:Review[]; hint:number; completionHints:number|null};
export type Event = {type:'predict';value:Claim}|{type:'full'|'hint'}|{type:'lane';value:Lane}|{type:'check';value:Check;purpose:Purpose}|{type:'review';claim:Claim;source:Review['source']};
export function blankSheet():Sheet { return {prediction:null,full:false,lanes:[],checks:[],requests:[],reviews:[],hint:0,completionHints:null}; }
export function inspect(state:Sheet, a:Event, spec:Packet):Sheet {
  if (a.type==='predict') return !state.prediction && claims.includes(a.value) ? {...state,prediction:a.value} : state;
  if (!state.prediction) return state;
  switch(a.type) {
    case 'full': return !state.full ? {...state,full:true} : state;
    case 'hint': return state.hint<3 ? {...state,hint:state.hint+1} : state;
    case 'lane': return state.full && spec.lanes.includes(a.value) && !state.lanes.includes(a.value) ? {...state,lanes:[...state.lanes,a.value]} : state;
    case 'check': {
      if(!state.full || !checks.includes(a.value) || !purposes.includes(a.purpose) || state.requests.some(r=>r.check===a.value && r.purpose===a.purpose))return state;
      return {...state,checks:state.checks.includes(a.value)?state.checks:[...state.checks,a.value],requests:[...state.requests,{check:a.value,purpose:a.purpose}]};
    }
    case 'review': {
      if (!state.full || !state.lanes.includes('candidate') || !state.lanes.includes('reference') || state.completionHints!==null) return state;
      if (!claims.includes(a.claim) || !['gel','ledger','images','crop'].includes(a.source)) return state;
      const source = {specific:'gel',manifest:'ledger',matched:'images'}[spec.required];
      const correct = a.claim===spec.conclusion && a.source===source && state.requests.some(r=>r.check===spec.required && r.purpose===checkPurpose[spec.required]);
      const prev=state.reviews[state.reviews.length-1];
      if(prev && prev.claim===a.claim && prev.source===a.source && prev.correct===correct) return state;
      return {...state,reviews:[...state.reviews,{claim:a.claim,source:a.source,correct}],completionHints:correct?state.hint:null};
    }
  }
}
export function recoverSheet(raw:string|null,spec:Packet) {
  let state=blankSheet();
  const events:Event[]=[];
  try {
    const parsed:unknown=JSON.parse(raw||'[]');
    if(Array.isArray(parsed)) for(const action of parsed){
      if(!action || typeof action!=='object' || !['predict','full','lane','check','review','hint'].includes(action.type))continue;
      const next=inspect(state,action,spec);
      if(next!==state){state=next;events.push(action);}
    }
  } catch { /* Recover an unreadable record as a fresh case. */ }
  return {state,events};
}
export function sheetKey(origin:Origin,id:VerificationId,mode:Mode) {
  return ['circure.verification.1',origin.route,origin.run||'local',origin.batch||'example',id,mode].join('/');
}
