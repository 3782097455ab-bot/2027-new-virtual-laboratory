import type {Mode,Origin} from './construction';

export const cellCases=['handover','pair','comparison'] as const;
export type CellCase=typeof cellCases[number];
export type Sample='candidate'|'reference';
export const stages=['selection','map','signal'] as const;
export type Stage=typeof stages[number];
export const cellClaims=['selectionOnly','missingMarker','unmatched','pairedSignal','referenceStronger'] as const;
export type CellClaim=typeof cellClaims[number];
export function observation(id:CellCase,sample:Sample,stage:Stage,mode:Mode){
  switch(stage){
    case 'selection': return 'selected' as const;
    case 'map': return id==='handover'?(sample==='reference'&&mode==='check'?'hasMarker':'noMarker'):sample==='reference'?'noMarker':'hasMarker';
    case 'signal':
      if(id==='pair'&&sample===(mode==='check'?'candidate':'reference'))return 'noImage';
      if(id==='comparison'&&mode==='check')return sample==='reference'?'bright':'dim';
      return sample==='candidate'&&id!=='handover'?'bright':'dim';
  }
}
export function batchId(id:CellCase,mode:Mode){return ({handover:'CX-14',pair:'CX-25',comparison:'CX-38'}[id])+(mode==='check'?'-B':'-A');}
export type Entry={sample:Sample;stage:Stage};
export type Judgment={claim:CellClaim;basis:Stage;correct:boolean};
export type CellSheet={prediction:CellClaim|null;entries:Entry[];reviews:Judgment[];hints:number;completion:number|null};
export type CellAction={type:'predict';claim:CellClaim}|{type:'observe';sample:Sample;stage:Stage}|{type:'review';claim:CellClaim;basis:Stage}|{type:'hint'};
export function initialCell():CellSheet{return {prediction:null,entries:[],reviews:[],hints:0,completion:null};}
export function cellAction(s:CellSheet,a:CellAction,id:CellCase,mode:Mode):CellSheet{
  if(a.type==='predict')return s.prediction||!cellClaims.includes(a.claim)?s:{...s,prediction:a.claim};
  if(!s.prediction)return s;
  if(a.type==='hint')return s.hints<3?{...s,hints:s.hints+1}:s;
  if(a.type==='observe'){
    if(!stages.includes(a.stage)||!['candidate','reference'].includes(a.sample)||s.entries.some(e=>e.stage===a.stage&&e.sample===a.sample))return s;
    return {...s,entries:[...s.entries,{sample:a.sample,stage:a.stage}]};
  }
  if(a.type!=='review'||s.completion!==null||!cellClaims.includes(a.claim)||!stages.includes(a.basis))return s;
  const has=(sample:Sample,stage:Stage)=>s.entries.some(e=>e.sample===sample&&e.stage===stage);
  if(!has('candidate','selection')||!has('candidate',a.basis))return s;
  const expected:CellClaim={handover:'missingMarker',pair:'unmatched',comparison:mode==='check'?'referenceStronger':'pairedSignal'}[id] as CellClaim;
  const basis:Stage=id==='handover'?'map':'signal';
  const correct=a.claim===expected&&a.basis===basis&&has('candidate','map')&&has('reference',basis);
  const prev=s.reviews.at(-1);
  if(prev?.claim===a.claim&&prev.basis===a.basis&&prev.correct===correct)return s;
  return {...s,reviews:[...s.reviews,{claim:a.claim,basis:a.basis,correct}],completion:correct?s.hints:null};
}
export function readCell(raw:string|null,id:CellCase,mode:Mode){
  const events:CellAction[]=[];let state=initialCell();
  try{const values=JSON.parse(raw||'[]');if(Array.isArray(values))for(const a of values){
    if(!a||typeof a!=='object')continue;
    const next=cellAction(state,a,id,mode);if(next!==state){events.push(a);state=next;}
  }}catch{/* Damaged data opens a fresh case. */}
  return {events,state};
}
export function cellKey(origin:Origin,id:CellCase,mode:Mode){return ['circure.cell.1',origin.route,origin.run||'local',origin.batch||'example',id,mode].join('/');}
