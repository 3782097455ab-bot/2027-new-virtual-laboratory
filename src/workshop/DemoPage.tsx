import {lazy,Suspense,useEffect,useRef,useState} from 'react';
import {freshJourney} from '../corridor/story';
import type {createWorld,Point} from '../corridor/World';
import type {Language,Origin} from './construction';
import {childOrigin,planKey,projectEvidence,readPlan,type ExhibitPlan} from './exhibit';
import './workshop.css';
import './classroom.css';

const Classroom=lazy(()=>import('./ClassroomPage'));
type Pair=[string,string];
type Demo={run:string;handover:boolean;classViewed:boolean};
const slot='circure.presentation.1';
const startingPlan:ExhibitPlan={design:'signal',forecast:'signal',control:'emptyVector',revision:null,published:false};
function freshDemo():Demo{return {run:crypto.randomUUID(),handover:false,classViewed:false};}
function get(key:string){try{return localStorage.getItem(key);}catch{return null;}}
function boot():Demo{
  try{const p=JSON.parse(get(slot)||'null');if(p&&typeof p.run==='string'&&p.run.length<100)return {run:p.run,handover:p.handover===true,classViewed:p.classViewed===true};}catch{/* New presentation. */}
  return freshDemo();
}
function Hub({language,onRead}:{language:Language;onRead:()=>void}){
  const host=useRef<HTMLDivElement>(null),world=useRef<ReturnType<typeof createWorld>|null>(null),callback=useRef(onRead);
  const [point,setPoint]=useState<Point|null>(null),[err,setErr]=useState(false);
  const nearest=useRef<Point|null>(null);
  callback.current=onRead;
  useEffect(()=>{
    const element=host.current;
    if(!element)return;
    let disposed=false;
    const story=freshJourney();story.node='E02';story.area='hub';story.lowMotion=true;
    story.positions.hub={x:-2.35,z:.45,yaw:0,pitch:0};
    void import('../corridor/World').then(({createWorld})=>{
      if(disposed)return;
      world.current=createWorld(element,story,p=>{nearest.current=p;setPoint(p);},()=>{if(nearest.current?.id==='artifact')callback.current();});
    }).catch(()=>{if(!disposed)setErr(true);});
    return ()=>{disposed=true;world.current?.dispose();world.current=null;};
  },[]);
  return <div><div ref={host} className="demo-hub" aria-label={language==='zh'?'中央环庭三维实景':'Live central court'}>
    {!err&&<span className="hub-loading" role="status">{language==='zh'?'正在打开交班台三维场景…':'Opening the handover desk scene…'}</span>}</div>
    {err&&<p role="status">{language==='zh'?'设备未能显示三维场景，可打开同一份交接记录。':'The renderer is unavailable. The same handover record is accessible below.'}</p>}
    <button onClick={onRead}>{language==='zh'?'查看交班台的材料来源':'Inspect the handover source'}</button>
    {point?.id==='artifact'&&<small> · {point.label}</small>}</div>;
}
type Props={language:Language;onBack:()=>void;onStation:(station:'construction'|'verification',origin:Origin)=>void;onExhibit:(origin:Origin)=>void};
export default function DemoPage({language,onBack,onStation,onExhibit}:Props){
  const t=(p:Pair)=>p[language==='zh'?0:1];
  const [demo,setDemo]=useState(boot),[showClass,setShowClass]=useState(false),[confirm,setConfirm]=useState(false),[error,setError]=useState(false);
  const origin:Origin={route:'demo',run:demo.run,batch:'backup'};
  const key=planKey(origin),plan=readPlan(get(key+'/signal'))||startingPlan;
  const ev=projectEvidence({getItem:get},origin,plan);
  function persist(d:Demo){try{localStorage.setItem(slot,JSON.stringify(d));setDemo(d);setError(false);}catch{setError(true);}}
  function savePlan(p:ExhibitPlan){try{localStorage.setItem(key+'/signal',JSON.stringify(p));localStorage.setItem(key+'/active','signal');setDemo({...demo});return true;}catch{setError(true);return false;}}
  if(showClass)return <Suspense fallback={null}><Classroom language={language} sessionOrigin={{route:'demo',run:demo.run+'/classroom'}} onBack={()=>setShowClass(false)} onStation={onStation}/></Suspense>;
  return <main data-no-translate className="classroom-page"><article className="workshop teaching-sheet"><header className="workshop-head"><div><small>{t(['示例存档 · 与学生记录分开','Demonstration save · separate from learner records'])}</small><h1>{t(['参赛演示','Competition demonstration'])}</h1></div><div><button onClick={()=>setConfirm(!confirm)}>{t(['复位演示','Reset demo'])}</button><button onClick={onBack}>{t(['返回平台','Return to platform'])}</button></div></header>
    <div className="workshop-body">{confirm&&<section className="workshop-panel"><p>{t(['下一场从交班台开始，使用新的演示编号。','The next run starts at the handover desk with a new demonstration ID.'])}</p><button onClick={()=>{persist(freshDemo());setConfirm(false);}}>{t(['开始新的演示','Start fresh demo'])}</button></section>}
    <section className="workshop-brief"><h2>{t(['教学问题：闭合的图谱能说明候选更亮吗？','Teaching question: can a closed map establish a brighter candidate?'])}</h2><p>{t(['从中央环庭的浅湾备份领取材料。现场核查工单，修订检测方案，最后用这一场的实际证据制作展签。','Collect the bay backup from the central court. Inspect the work order, revise the test plan and make an exhibit label from this run’s evidence.'])}</p>
    {!demo.handover?<Hub key={demo.run} language={language} onRead={()=>{if(savePlan({...startingPlan}))persist({...demo,handover:true});}}/>:
    <p>{t(['已签收 · 浅湾备份 → 修配工坊 RW-17-A。示例资料提供材料来源和预测，后续结果由现场操作生成。','Received · bay backup → repair order RW-17-A. The demo supplies provenance and a prediction. Subsequent results come from live actions.'])}</p>}</section>
    {demo.handover&&<section className="workshop-panel"><h2>{t(['现场构建与补证','Live assembly and evidence'])}</h2><button onClick={()=>onStation('construction',{...childOrigin(origin,'signal'),assignment:'orientation'})}>{t(['开始现场构建','Open live assembly'])}</button>
    <p>{t(['核查原始图谱时，可打开环环的一层提示和完成观察后的现象解释，查看其引用的课程记录。','During inspection, reveal a Circure hint and then open the explanation after verifying the observation to see its course source.'])}</p>
    {ev.buildReady&&<><p>{ev.buildBatch} · {t(['反向图谱已核查并完成修订','Reversed map checked and revised'])} · {ev.runs} {t(['次操作','runs'])}</p>
    {!plan.revision?<button onClick={()=>savePlan({...plan,revision:'matched'})}>{t(['修订为同条件配对观察','Revise to matched observations'])}</button>:<button onClick={()=>onStation('verification',{...childOrigin(origin,'signal'),assignment:'conditions',parentBatch:ev.buildBatch})}>{t(['进入现场补证','Open live evidence check'])}</button>}</>}</section>}
    {ev.ready&&<section className="workshop-panel"><h2>{t(['本场学习记录','This run’s learning record'])}</h2><p>{ev.buildBatch} → {ev.observationBatch} · {ev.lanes.join(' / ')}</p><p>{t(['已依据图谱修订构建，核对了配对图像；展签应区分可见信号与条带身份。','The construct was revised against its map and paired images were inspected. The label must distinguish visible signal from band identity.'])}</p>
      <p>{t(['完成时使用的提示层数','Hint levels at completion'])} · {ev.hints}　{ev.explanations?t(['已读现象解释','Observation explanation consulted']):t(['未读现象解释','Observation explanation not consulted'])}</p>
      <button onClick={()=>{persist({...demo,classViewed:true});setShowClass(true);}}>{t(['查看独立课堂路线','View isolated classroom route'])}</button>
      {demo.classViewed&&<button onClick={()=>{if(savePlan(plan))onExhibit(origin);}}>{t(['打开本场综合展示页','Open this run’s exhibition'])}</button>}
      {plan.published&&<p role="status">{t(['本场展示页已生成，可回看或导出。','This run’s exhibition is ready to revisit or export.'])}</p>}</section>}
    {error&&<p role="alert">{t(['本机存储不可用，演示检查点未保存。','Device storage is unavailable; the demonstration checkpoint was not saved.'])}</p>}</div></article></main>;
}
