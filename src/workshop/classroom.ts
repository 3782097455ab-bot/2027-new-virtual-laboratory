import {restore,storageKey,type Origin} from './construction.ts';
import {packet,recoverSheet,sheetKey} from './verification.ts';

export type Answer = 'sufficient'|'compare'|'unresolved';
export type Lesson = {
  pre:Answer|null;
  fragment:'new'|'visited'|'performed';
  returns:number;
  post:Answer|null;
  discussion:string;
};
export const classroomOrigin:Origin={route:'class',run:'gfp-lesson-1'};
export const lessonKey='circure.classroom.1/lesson';
export function emptyLesson():Lesson{return {pre:null,fragment:'new',returns:0,post:null,discussion:''};}
export function readLesson(raw:string|null):Lesson{
  try{
    const x=JSON.parse(raw||'null');
    if(!x || typeof x!=='object')return emptyLesson();
    const answer=(v:unknown):Answer|null=>v==='sufficient'||v==='compare'||v==='unresolved'?v:null;
    return {pre:answer(x.pre),fragment:x.fragment==='performed'||x.fragment==='visited'?x.fragment:'new',
      returns:Number.isSafeInteger(x.returns)&&x.returns>=0?x.returns:0,post:answer(x.post),discussion:typeof x.discussion==='string'?x.discussion.slice(0,800):''};
  }catch{return emptyLesson();}
}
export function lessonEvidence(get:(k:string)=>string|null,lesson:Lesson,origin:Origin=classroomOrigin){

  const build=restore(get(storageKey(origin,'orientation','guided')),'orientation','guided').state;
  const first=packet('reference','guided'),transfer=packet('conditions','check');
  const control=recoverSheet(get(sheetKey(origin,'reference','guided')),first).state;
  const novel=recoverSheet(get(sheetKey(origin,'conditions','check')),transfer).state;
  const pre=lesson.pre!==null,operation=pre&&lesson.fragment==='performed',assembled=operation&&build.saved;
  const interpreted=assembled&&control.completionHints!==null,transferred=interpreted&&novel.completionHints!==null;
  return {pre,operation,assembled,interpreted,transferred,finished:transferred&&lesson.post!==null,
    build,control,novel,first,transfer};
}
