import type { Origin } from './construction';
export type Desk = 'identity' | 'control';
export type LangPair = [string,string];
export const levels = {identity:['handoff','missing','collision'],control:['isolated','shared','misfiled']} as const;
export type FileId = typeof levels[Desk][number];
export const headings:Record<FileId,LangPair> = {
  handoff:['换班时的两张照片','Two photographs at handover'],missing:['半页归档单','Half a page in the ledger'],collision:['重复的观察编号','A repeated observation ID'],
  isolated:['灯箱上的信号','A signal on the lightbox'],shared:['两本记录里的同一行','A shared entry in two ledgers'],misfiled:['重新装订的记录册','The rebound notebook']
};
export const conclusions = {
  both:['两份归属均有记录支持','Both assignments are supported'],one:['一份可归属，另一份待核','One assignment is supported; one remains open'],unknown:['两份都应保留待核','Both assignments remain open'],
  hold:['暂缓本批的结果解释','Hold this batch’s interpretation'],widen:['一起复核共用该来源的记录','Review all records using the shared source'],correct:['更正错挂的附件后按核对记录交接','Correct the misfiled attachment and hand over using the verified records']
} satisfies Record<string,LangPair>;
export type Conclusion=keyof typeof conclusions;
export const tasks = {
  ledger:['核对原始签收页','Inspect the original handover log'],manifest:['比对影像索引','Compare the original image index'],audit:['查重复编号的审计页','Inspect the duplicate-ID audit'],
  independent:['核对独立参考的来源和结果','Check the independent reference and its origin'],supply:['展开共用来源清单','Trace entries sharing the source'],original:['向记录员调取原图索引','Retrieve the original image manifest']
} satisfies Record<string,LangPair>;
export type Check=keyof typeof tasks;
export const reasons = {
  chain:['编号、批次与签收链逐项吻合','Image IDs, batches and custody receipts match'],gap:['缺少一张可核对的来源签收页','One receipt linking an image to its source is missing'],duplicate:['同一影像编号对应互相冲突的归档记录','The same image ID has incompatible archive entries'],
  distinct:['独立批次来源清楚，对照核查有效','A separately sourced batch has a valid control record'],linked:['两份记录共享一个异常的参考来源','Both records share the flagged reference source'],replaced:['原图索引和本批的有效对照共同支持更正','The original image index and valid in-batch control support the correction']
} satisfies Record<string,LangPair>;
export type Reason=keyof typeof reasons;
export const recovery = {
  signed:['补齐可追溯的原始签收链','Recover the signed chain of custody'],unique:['补查能区分两份记录的唯一原始编号','Obtain an unambiguous original identifier'],retain:['保留两份签收件和对应影像索引','Retain both receipts and the matching image index'],
  fresh:['本批取得来源清楚的有效对照复核','A traceable, valid control review for this batch'],each:['分别取得受影响各批的有效复核记录','A valid new review for each affected batch'],amend:['一并保存原件、更正说明和本批核对结果','Retain the original, the correction and the verified in-batch record']
} satisfies Record<string,LangPair>;
export type Recovery=keyof typeof recovery;
export type Placement='a'|'b'|'open';
type Spec = {desk:Desk;caseNo:string;conclusion:Conclusion;check:Check;reason:Reason;recovery:Recovery;positions:[Placement,Placement]};
const configs:Record<FileId,Spec> = {
  handoff:{desk:'identity',caseNo:'I-17',conclusion:'both',check:'ledger',reason:'chain',recovery:'retain',positions:['b','a']},
  missing:{desk:'identity',caseNo:'I-24',conclusion:'one',check:'ledger',reason:'gap',recovery:'signed',positions:['a','open']},
  collision:{desk:'identity',caseNo:'I-36',conclusion:'unknown',check:'audit',reason:'duplicate',recovery:'unique',positions:['open','open']},
  isolated:{desk:'control',caseNo:'N-18',conclusion:'hold',check:'independent',reason:'distinct',recovery:'fresh',positions:['a','b']},
  shared:{desk:'control',caseNo:'N-25',conclusion:'widen',check:'supply',reason:'linked',recovery:'each',positions:['a','a']},
  misfiled:{desk:'control',caseNo:'N-37',conclusion:'correct',check:'original',reason:'replaced',recovery:'amend',positions:['b','a']}
};
export const alternatives = {
  identity:{conclusion:['both','one','unknown'],check:['ledger','manifest','audit'],reason:['chain','gap','duplicate'],recovery:['retain','signed','unique']},
  control:{conclusion:['hold','widen','correct'],check:['independent','supply','original'],reason:['distinct','linked','replaced'],recovery:['fresh','each','amend']}
} as const;
export function dossier(id:FileId,route:Origin['route']){
  const spec=configs[id],transfer=route==='challenge',batch=spec.caseNo+(transfer?'-K':'-S');
  const swapped=transfer&&spec.desk==='identity';
  return {...spec,batch,images:(swapped?['F8','F3']:['F3','F8']).map(x=>batch+'/'+x),positions:swapped?[spec.positions[1],spec.positions[0]]:spec.positions};
}
export function supplement(id:FileId,choice:Check,batch:string):LangPair{
  if(choice!==configs[id].check){
    if(choice==='manifest')return ['拍摄索引只列出了外观相似的两张观察图；没有签收关系。','The image index lists two similar observations and contains no custody signatures.'];
    return ['这页保留了交接摘要，没有覆盖缺失或相互冲突的原始记录。','This handover summary does not resolve the missing or conflicting original records.'];
  }
  const a=batch+'/A',b=batch+'/B';
  switch(id){
    case 'handoff':return [`原始双签页：F3 随 ${b} 的封签交接，F8 随 ${a} 的封签交接。`,`Signed receipts: F3 accompanied seal ${b}. F8 accompanied seal ${a}.`];
    case 'missing':return [`F3 的签收号与 ${a} 吻合。F8 所在页缺失，收件台还登记了其他来源。`,`The F3 receipt matches ${a}. The F8 page is missing; other sources also passed this desk.`];
    case 'collision':return ['审计页显示 F3 与 F8 都曾被重复分配给 A、B 两个来源。原始影像的唯一索引缺失。','The audit shows that both F3 and F8 were reused across A and B. The unique original image index is missing.'];
    case 'isolated':return [`F3 来自 ${a}，其阴性对照有信号。F8 来自独立的 ${b}，其对应对照复核有效、未见信号。`,`F3 is from ${a}, whose negative control shows a signal. F8 is from independent batch ${b} with a valid, signal-free control review.`];
    case 'shared':return [`F3、F8 虽分属两批，但两张对照单的参考来源均为 ${a}，两份均记有异常信号。${b} 为独立登记参考。`,`F3 and F8 are filed under two batches. Both control sheets cite ${a} and both have flagged signals. ${b} is a separately registered reference.`];
    case 'misfiled':return [`F3 是误挂的旧参考图，原件来自 ${b}。F8 是 ${a} 的原始本批记录；时间、签收及该批有效阴性对照均已核对。`,`F3 is an old reference image from ${b}, attached in error. F8 is the current record from ${a}, with verified timestamp, receipt and valid negative control.`];
  }
}
export type Filing={claim:Conclusion;reason:Reason;next:Recovery;positions:[Placement,Placement]};
export type CaseState={initial:Conclusion|null;inspected:number[];checks:Check[];placements:[Placement|null,Placement|null];reviews:(Filing&{accepted:boolean})[];hints:number;completionHints:number|null};
export type CaseEvent={type:'initial';claim:Conclusion}|{type:'inspect';card:number}|{type:'check';check:Check}|{type:'place';index:0|1;value:Placement}|{type:'hint'}|{type:'file';claim:Conclusion;reason:Reason;next:Recovery};
export function emptyCase():CaseState{return {initial:null,inspected:[],checks:[],placements:[null,null],reviews:[],hints:0,completionHints:null};}
export function caseStep(s:CaseState,e:CaseEvent,id:FileId,route:Origin['route']):CaseState{
  const spec=dossier(id,route),opts=alternatives[spec.desk];
  if(e.type==='initial')return s.initial||!opts.conclusion.some(x=>x===e.claim)?s:{...s,initial:e.claim};
  if(!s.initial)return s;
  if(e.type==='hint')return s.hints<3?{...s,hints:s.hints+1}:s;
  if(e.type==='inspect')return [0,1,2].includes(e.card)&&!s.inspected.includes(e.card)?{...s,inspected:[...s.inspected,e.card]}:s;
  if(e.type==='check')return opts.check.some(x=>x===e.check)&&!s.checks.includes(e.check)?{...s,checks:[...s.checks,e.check]}:s;
  if(e.type==='place'){
    if(s.completionHints!==null||![0,1].includes(e.index)||!['a','b','open'].includes(e.value)||s.placements[e.index]===e.value)return s;
    const placements:[Placement|null,Placement|null]=[...s.placements];placements[e.index]=e.value;return {...s,placements};
  }
  if(e.type!=='file'||s.inspected.length!==3||!s.checks.length||s.completionHints!==null||s.placements.includes(null))return s;
  if(!opts.conclusion.some(x=>x===e.claim)||!opts.reason.some(x=>x===e.reason)||!opts.recovery.some(x=>x===e.next))return s;
  const positions=s.placements as [Placement,Placement];
  const accepted=e.claim===spec.conclusion&&e.reason===spec.reason&&e.next===spec.recovery&&s.checks.includes(spec.check)&&positions.every((p,i)=>p===spec.positions[i]);
  const review={claim:e.claim,reason:e.reason,next:e.next,positions:[...positions] as [Placement,Placement],accepted};
  if(JSON.stringify(s.reviews.at(-1))===JSON.stringify(review))return s;
  return {...s,reviews:[...s.reviews,review],completionHints:accepted?s.hints:null};
}
export function caseKey(o:Origin,id:FileId){return ['circure.casefiles.1',o.route,o.run||'local',o.batch||'example',id].join('/');}
export function recoverCase(raw:string|null,id:FileId,route:Origin['route']){
  let state=emptyCase();const events:CaseEvent[]=[];
  try{const input=JSON.parse(raw||'[]');if(Array.isArray(input))for(const e of input){if(!e||typeof e!=='object')continue;
    const next=caseStep(state,e,id,route);if(next!==state){events.push(e);state=next;}
  }}catch{/* Recover an unreadable record without awarding evidence. */}
  return {state,events};
}
