import type {Mode,Origin} from './construction';
export const copyCases=['edge','extra','arrows'] as const;
export type CopyCase=typeof copyCases[number];
export const coverage=['exact','short','extra','unbounded'] as const;
export type Coverage=typeof coverage[number];
export type Scope={left:number;right:number;inward:boolean};
export function copyOrder(id:CopyCase,mode:Mode){
  const left=mode==='check'?2:1,right=mode==='check'?5:4;
  const start:Scope={left,right,inward:true};
  if(id==='edge')start.right--;
  if(id==='extra')start.left--;
  if(id==='arrows')start.inward=false;
  return {left,right,start,batch:{edge:'CP-16',extra:'CP-27',arrows:'CP-39'}[id]+(mode==='check'?'-B':'-A')};
}
export function copied(config:Scope,order:{left:number;right:number}):Coverage{
  if(!config.inward||config.left>=config.right)return 'unbounded';
  if(config.left===order.left&&config.right===order.right)return 'exact';
  return config.left<order.left||config.right>order.right?'extra':'short';
}
export const reasons=['bounds','uncovered','outside','facing'] as const;
export type Reason=typeof reasons[number];
export const scopeReason:Record<Coverage,Reason>={exact:'bounds',short:'uncovered',extra:'outside',unbounded:'facing'};
export type CopyAttempt={config:Scope;prediction:Coverage;observed:Coverage;reviews:{claim:Coverage;reason:Reason}[]};
export type CopySheet={config:Scope;prediction:Coverage|null;editing:boolean;runs:CopyAttempt[];hints:number;complete:number|null};
export type CopyEvent={type:'edit';config:Scope}|{type:'predict';value:Coverage}|{type:'run'|'revise'|'hint'}|{type:'review';claim:Coverage;reason:Reason};
export function checked(a:CopyAttempt){return a.reviews.some(r=>r.claim===a.observed&&r.reason===scopeReason[a.observed]);}
export function copyInitial(id:CopyCase,mode:Mode):CopySheet{return {config:copyOrder(id,mode).start,prediction:null,editing:true,runs:[],hints:0,complete:null};}
export function copyStep(s:CopySheet,a:CopyEvent,id:CopyCase,mode:Mode):CopySheet{
  const last=s.runs.at(-1);
  switch(a.type){
    case 'edit':{
      const c=a.config;if(!s.editing||(!last&&mode!=='explore')||!c||![0,1,2].includes(c.left)||![3,4,5,6].includes(c.right)||typeof c.inward!=='boolean')return s;
      if(c.left===s.config.left&&c.right===s.config.right&&c.inward===s.config.inward)return s;
      return {...s,config:{left:c.left,right:c.right,inward:c.inward},prediction:null};
    }
    case 'predict':return s.editing&&coverage.includes(a.value)&&s.prediction!==a.value?{...s,prediction:a.value}:s;
    case 'run':{
      if(!s.editing||!s.prediction||last&&s.config.left===last.config.left&&s.config.right===last.config.right&&s.config.inward===last.config.inward)return s;
      return {...s,editing:false,runs:[...s.runs,{config:{...s.config},prediction:s.prediction,observed:copied(s.config,copyOrder(id,mode)),reviews:[]}]};
    }
    case 'hint':return s.hints<3?{...s,hints:s.hints+1}:s;
    case 'revise':return !s.editing&&last&&checked(last)?{...s,editing:true,prediction:null}:s;
    case 'review':{
      if(!last||s.editing||checked(last)||!coverage.includes(a.claim)||!reasons.includes(a.reason))return s;
      const before=last.reviews.at(-1);if(before&&before.claim===a.claim&&before.reason===a.reason)return s;
      const updated={...last,reviews:[...last.reviews,{claim:a.claim,reason:a.reason}]};
      const complete=s.complete??(checked(updated)&&updated.observed==='exact'&&s.runs.slice(0,-1).some(r=>checked(r)&&r.observed!=='exact')?s.hints:null);
      return {...s,runs:[...s.runs.slice(0,-1),updated],complete};
    }
  }
}
export function loadCopy(raw:string|null,id:CopyCase,mode:Mode){
  let state=copyInitial(id,mode);const events:CopyEvent[]=[];
  try{const input=JSON.parse(raw||'[]');if(Array.isArray(input))for(const a of input){if(!a||!['edit','predict','run','revise','review','hint'].includes(a.type))continue;const next=copyStep(state,a,id,mode);if(next!==state){events.push(a);state=next;}}}catch{/* Recover a fresh case. */}
  return {state,events};
}
export function copyKey(o:Origin,id:CopyCase,mode:Mode){return ['circure.copy.1',o.route,o.run||'local',o.batch||'example',id,mode].join('/');}
