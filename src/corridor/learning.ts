import type {Journey} from './story.ts';

// Teacher/report consumers must use actualCompleted, never experimentSatisfied:
// that helper allows the narrative to proceed after a teaching case.
export function experimentLearning(s:Journey,id:number){
 const actualCompleted=s.completed.includes(id),caseRead=s.flags['case'+id]===true;
 return {id,actualCompleted,caseRead,caseViaRecap:s.flags['caseRecap'+id]===true,operationVisited:s.visited.includes(id),
  label:actualCompleted?'实际操作已完成':caseRead?'案例阅览 · 操作未完成':s.visited.includes(id)?'已进入操作页 · 未完成':'尚未学习'};
}
export function learningReport(s:Journey){
 const experiments=Array.from({length:9},(_,i)=>experimentLearning(s,i+1));
 return {experiments,actualCompletedCount:experiments.filter(e=>e.actualCompleted).length,
  caseReadCount:experiments.filter(e=>e.caseRead).length,caseOnlyCount:experiments.filter(e=>e.caseRead&&!e.actualCompleted).length,
  caseViaRecapCount:experiments.filter(e=>e.caseViaRecap).length};
}
