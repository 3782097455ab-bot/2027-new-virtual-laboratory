import {lazy,Suspense,useRef,useState} from 'react';
import type {Language,Origin} from './construction';
import {classroomOrigin,lessonEvidence,lessonKey,readLesson,type Answer,type Lesson} from './classroom';
import './workshop.css';
import './classroom.css';

const ExperimentFragment=lazy(()=>import('../pages/ExperimentPage7').then(m=>({default:m.ExperimentPage})));
type Pair=[string,string];
type Props={sessionOrigin?:Origin;language:Language;onBack:()=>void;onStation:(station:'construction'|'verification',origin:Origin)=>void};
const preOptions:Record<Answer,Pair>={
  sufficient:['直接把成功展签放上去','Use the success label immediately'],compare:['核对本批的构建图谱与对照','Check this batch’s map and controls'],unresolved:['先移走全部展品','Remove all exhibits immediately']
};
const postOptions:Record<Answer,Pair>={
  sufficient:['这一条带已确认是 GFP','This band is confirmed as GFP'],compare:['只需重复阅读相同的局部图片','Re-read the same crop'],unresolved:['可以描述观察差异，蛋白身份还需要独立依据','Describe the observed difference and leave specific protein identity open']
};
function readLocal(k:string){try{return localStorage.getItem(k);}catch{return null;}}
export default function ClassroomPage({language,onBack,onStation,sessionOrigin}:Props){
  const t=(p:Pair)=>p[language==='zh'?0:1],origin=sessionOrigin||classroomOrigin;
  const savedKey=sessionOrigin?lessonKey+'/'+sessionOrigin.route+'/'+sessionOrigin.run:lessonKey;
  const [lesson,setLesson]=useState(()=>readLesson(readLocal(savedKey))),current=useRef(lesson);
  const [fragment,setFragment]=useState(false),[revision,setRevision]=useState(0),[error,setError]=useState(false);
  const [answer,setAnswer]=useState<Answer|''>(''),[post,setPost]=useState<Answer|''>('');
  const ev=lessonEvidence(readLocal,lesson,origin);
  function update(patch:Partial<Lesson>){
    const next={...current.current,...patch};current.current=next;setLesson(next);
    try{localStorage.setItem(savedKey,JSON.stringify(next));}catch{setError(true);}
  }
  const dims:[Pair,string][]=[
    [['操作流程','Procedure'],lesson.fragment==='performed'?t(['实验 7 · 已操作关键片段','Experiment 7 · fragment performed']):lesson.fragment==='visited'?t(['已进入实验片段','Fragment visited']):'—'],
    [['机制解释','Mechanism'],ev.build.saved?t(['能依据构建图谱完成修订','Verified a revised construct against its map'])+' · '+ev.build.attempts.length:t(['尚待构建核查','Assembly check outstanding'])],
    [['对照判读','Control interpretation'],ev.control.completionHints===null?'—':ev.first.batch+' · '+ev.control.lanes.map(x=>'L'+(ev.first.lanes.indexOf(x)+1)).join(' / ')],
    [['材料追溯','Provenance'],ev.interpreted?'RW-17-A → '+ev.first.batch:t(['待交接','Handover pending'])],
    [['结论边界','Limits of inference'],ev.novel.completionHints===null?'—':ev.transfer.batch+' · '+t(['在配对观察中比较信号，保留条带身份待核','Compared matched signals, kept band identity unresolved'])]
  ];
  function summary(){
    const lines=[t(['《基因回廊》课堂学习摘要','Gene Corridor classroom learning summary']),...dims.map(([a,b])=>t(a)+' · '+b),
      t(['前测','Pretest'])+' · '+(lesson.pre?t(preOptions[lesson.pre]):'—'),t(['后测','Posttest'])+' · '+(lesson.post?t(postOptions[lesson.post]):'—'),
      t(['构建时使用的提示层数','Assembly hint levels'])+' · '+(ev.build.completionHints??'—'),t(['构建时是否查阅现象解释','Assembly explanation consulted'])+' · '+String(ev.build.completionExplained),
      t(['迁移任务完成时提示层数','Transfer hint levels at completion'])+' · '+(ev.novel.completionHints??'—'),t(['学生讲评记录','Discussion note'])+' · '+lesson.discussion];
    const url=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='GFP-classroom-summary.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  if(fragment)return <Suspense fallback={<p>{t(['正在打开实验片段…','Opening experiment fragment…'])}</p>}><ExperimentFragment key={revision}
    onBack={()=>{if(current.current.fragment!=='performed')update({returns:current.current.returns+1});setFragment(false);}}
    onRestart={()=>setRevision(revision+1)} onFragmentComplete={()=>update({fragment:'performed'})}/></Suspense>;
  return <main data-no-translate className="classroom-page"><article className="workshop teaching-sheet"><header className="workshop-head"><div><small>{t(['高中生物 · 教学单元','Secondary biology · Teaching unit'])}</small><h1>{t(['证据够写上展签了吗？','Is the evidence ready for a label?'])}</h1></div><button onClick={onBack}>{t(['返回平台','Return to platform'])}</button></header>
    <div className="workshop-body"><section className="workshop-brief"><h2>{t(['教师给定的起始资料','Teacher-supplied starting packet'])}</h2><p>{t(['展览柜收到两份外观相似的观察图、一张带 GFP 标记的构建工单和一份空载体参考。前置事实是材料已经登记。本节要由你操作、核查、改判，并在新情境中给出证据边界。','The cabinet received two similar images, a marked GFP work order and an empty-vector reference. Their registration is supplied. Your task is to operate, check, revise and state what a new observation establishes.'])}</p></section>
    <section className="workshop-panel"><h2>{t(['导入与前测','Opening question'])}</h2><p>{t(['收到候选材料，旁边放着过去的成功照片。现在应怎样决定是否使用成功展签？','A candidate arrives alongside an old success photo. How should you decide whether to use that label?'])}</p>
      {lesson.pre?<p>{t(preOptions[lesson.pre])}</p>:<><label>{t(['前测选择','Pretest answer'])}<select value={answer} onChange={e=>setAnswer(e.target.value as Answer)}><option value="">—</option>{(Object.keys(preOptions) as Answer[]).map(a=><option key={a} value={a}>{t(preOptions[a])}</option>)}</select></label><button disabled={!answer} onClick={()=>answer&&update({pre:answer})}>{t(['提交前测','Record pretest'])}</button></>}</section>
    {ev.pre&&<section className="workshop-panel"><h2>{t(['实验 7 · 交接材料','Experiment 7 · Receive the materials'])}</h2><p>{t(['从原实验台领取高亮的材料架。等到界面提示材料就绪，使用实验左上角返回，再开始核查工单。','Collect the highlighted rack in the original experiment. When the materials are ready, use the upper-left back button to return and inspect the work order.'])}</p><button onClick={()=>{if(lesson.fragment==='new')update({fragment:'visited'});setFragment(true);}}>{t(['进入实验片段','Open experiment fragment'])}</button><p>{dims[0][1]} · {t(['操作前提前返回','Returns before the operation'])} {lesson.returns}</p></section>}
    {ev.operation&&<section className="workshop-panel"><h2>{t(['构建与结果核查','Assembly and evidence'])}</h2><div className="ws-buttons"><button onClick={()=>onStation('construction',{...origin,assignment:'orientation'})}>{t(['打开课堂构建工单','Open class assembly'])}</button>
      {ev.assembled&&<button onClick={()=>onStation('verification',{...origin,assignment:'reference',parentBatch:'RW-17-A'})}>{t(['核查条带与对照','Inspect band and control'])}</button>}</div>
      {ev.interpreted&&<><p>{t(['新情境给出观察条件不同的资料。独立决定需要哪项追加核查。','A new case has images taken under different viewing conditions. Decide which additional check is needed.'])}</p><button onClick={()=>onStation('verification',{...origin,assignment:'conditions',assignmentMode:'check'})}>{t(['进入迁移任务','Open transfer task'])}</button></>}</section>}
    {ev.transferred&&<section className="workshop-panel"><h2>{t(['后测与讲评','Posttest and discussion'])}</h2><p>{t(['同条件照片支持信号差异，空载体参考也在标记位置有一条带。你会在展签上写什么？','Matched images support a signal difference. The empty-vector reference also has a band at the marked position. What will you put on the label?'])}</p>
      {lesson.post?<p>{t(postOptions[lesson.post])}</p>:<><label>{t(['后测选择','Posttest answer'])}<select value={post} onChange={e=>setPost(e.target.value as Answer)}><option value="">—</option>{(Object.keys(postOptions) as Answer[]).map(a=><option key={a} value={a}>{t(postOptions[a])}</option>)}</select></label><button disabled={!post} onClick={()=>post&&update({post})}>{t(['提交后测','Record posttest'])}</button></>}
      {ev.finished&&<label>{t(['讲评记录：哪条证据改变了你的判断？','Discussion: which evidence changed your judgment?'])}<textarea maxLength={800} value={lesson.discussion} onChange={e=>update({discussion:e.target.value})}/></label>}</section>}
    <section className="workshop-panel"><h2>{t(['本机学习摘要','Device learning summary'])}</h2><dl>{dims.map(([k,v])=><div key={k[0]} className="ws-log"><dt><b>{t(k)}</b></dt><dd>{v}</dd></div>)}</dl>
    <p>{t(['下一项练习','Next practice'])} · {!ev.operation?t(['领取实验材料并返回','Collect the experiment materials and return']):!ev.assembled?t(['修订一次方向不符的构建','Revise a reversed construct']):!ev.interpreted?t(['比较候选和空载体参考','Compare candidate and empty-vector reference']):!ev.transferred?t(['在独立案卷核对观察条件','Check viewing conditions in the independent case']):t(['说明哪条结论还需要独立证据','Explain which claim still needs independent evidence'])}</p><button onClick={summary}>{t(['导出当前课堂摘要','Export classroom summary'])}</button></section>
    <details className="workshop-panel"><summary>{t(['教师讲评卡','Teacher discussion card'])}</summary><p>{t(['引导学生依次描述自己操作过的步骤、看到的变化、引用的本批对照和仍未解决的问题。把“本批图谱符合工单”“同条件观察有差异”和“特定条带已确认身份”分别写在黑板上，让学生为每句贴证据。最后一句可保留待核。','Ask students to describe their own action, its observed consequence, the batch control and an open question. On the board, separate map agreement, matched-image difference and specific band identity. Ask for direct evidence for each; the last claim may remain open.'])}</p><p>{t(['前测收下每位学生的初始想法；后测与迁移题结合记录。以学生导出的匿名摘要汇总真实结果，并单列提示使用。','Retain each initial response. Read posttest answers alongside the transfer task. Aggregate actual anonymous summaries and distinguish assisted work.'])}</p></details>
    {error&&<p role="alert">{t(['本机存储不可用。课堂摘要仍可导出。','Device storage unavailable. You can still export the displayed summary.'])}</p>}</div></article></main>;
}
