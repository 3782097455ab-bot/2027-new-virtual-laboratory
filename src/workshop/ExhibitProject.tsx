import {useEffect,useRef,useState} from 'react';
import {childOrigin,orders,planKey,projectEvidence,readPlan} from './exhibit';
import type {Control,Design,ExhibitPlan,Forecast,Revision} from './exhibit';
import type {Language,Origin,Outcome} from './construction';
import './workshop.css';

type Pair=[string,string];
const choices={
  signal:['比较两份展示材料的可见信号','Compare visible signals from two display samples'],
  boundary:['给疑似目标条带写一则证据说明','Explain what a putative target band establishes'],
  map:['构建图应与目标方向一致','The map should match the ordered orientation'],
  identity:['我预计这条带就是 GFP','I predict the band is GFP'],
  signalForecast:['我预计候选信号更强','I predict a stronger candidate signal'],
  emptyVector:['同批空载体参考','Same-batch empty-vector reference'],archive:['先引用旧展示照片','Start with an archived exhibition photo'],
  matched:['改用同条件的候选与空载体观察，核对信号差异','Use matched candidate and empty-vector observations to compare signals'],
  specific:['保留空载体泳道并追查独立身份记录，限定展签结论','Keep the empty-vector lane and seek independent identity evidence before labelling the band']
} satisfies Record<string,Pair>;
const product:Record<Outcome,Pair>={open:['未闭合','Open'],empty:['闭合、无插入','Closed, no insert'],forward:['闭合、箭头向右','Closed, right-facing insert'],reverse:['闭合、箭头向左','Closed, left-facing insert']};
type Props={origin:Origin;language:Language;onLanguage:()=>void;onClose:()=>void;onStation:(station:'construction'|'verification',origin:Origin)=>void};
export default function ExhibitProject({origin,language,onLanguage,onClose,onStation}:Props){
  const t=(p:Pair)=>p[language==='zh'?0:1],key=planKey(origin),dialog=useRef<HTMLDialogElement>(null);
  const [plan,setPlan]=useState(()=>{
    try{const active=localStorage.getItem(key+'/active');return active?readPlan(localStorage.getItem(key+'/'+active)):null;}catch{return null;}
  });
  const [design,setDesign]=useState<Design|''>(''),[forecast,setForecast]=useState<Forecast|''>(''),[control,setControl]=useState<Control|''>('');
  const [revision,setRevision]=useState<Revision|''>(''),[notice,setNotice]=useState<Pair|null>(null);
  const [finalChoice,setFinalChoice]=useState('');
  useEffect(()=>{const el=dialog.current;if(el&&!el.open)el.showModal();return()=>el?.close();},[]);
  function save(p:ExhibitPlan){
    try{localStorage.setItem(key+'/'+p.design,JSON.stringify(p));localStorage.setItem(key+'/active',p.design);setPlan(p);setNotice(null);}
    catch{setNotice(['本机存储不可用，暂时无法保存展示交接。','Device storage is unavailable; the handover could not be saved.']);}
  }
  const read={getItem:(k:string)=>{try{return localStorage.getItem(k);}catch{return null;}}};
  const evidence=plan?projectEvidence(read,origin,plan):null;
  const forecastLabel=(value:Forecast)=>t(choices[value==='signal'?'signalForecast':value]);
  const bounded=t(['条带位置相近，特异身份仍需独立证据。','The bands share a position; specific identity still needs independent evidence.']);
  const signal=t(['在本批同条件观察中候选信号较强，具体条带身份仍待核。','The candidate signal is stronger under matched conditions in this batch. The specific band identity remains open.']);
  const rows: [string,string][]=[];
  if(plan&&evidence){
    rows.push([t(['展示目标','Exhibition goal']),t(choices[plan.design])],
      [t(['材料与关系','Parts and relationship']),t(['载体图谱与 GFP 片段；片段方向以工单为准。','Backbone map with a GFP insert; the order defines its orientation.'])],
      [t(['初始设计','Initial design']),forecastLabel(plan.forecast)+' / '+t(choices[plan.control])],
      [t(['实际构建','Assembly performed']),evidence.buildBatch+' · '+(evidence.first?t(product[evidence.first]):'—')+' → '+(evidence.final?t(product[evidence.final]):'—')+' · '+evidence.runs+' '+t(['次组装','runs'])]);
    if(plan.revision)rows.push([t(['修订后的验证','Revised verification']),t(choices[plan.revision])]);
    if(evidence.testReady)rows.push([t(['核查材料','Evidence inspected']),evidence.buildBatch+' → '+evidence.observationBatch+' · '+evidence.lanes.join(' / ')],
      [t(['本批结论与待核项','Conclusion and open question']),plan.design==='signal'?signal:bounded],
      [t(['求助记录','Support used']),t(['分层提示','Hint levels'])+' · '+evidence.hints+(evidence.explanations?' / '+t(['已读现象解释','Consulted observation explanation']):'')]);
  }
  function openStation(station:'construction'|'verification'){
    if(!plan)return;
    const order=orders[plan.design];
    onStation(station,{...childOrigin(origin,plan.design),assignment:station==='construction'?order.build:order.test,parentBatch:station==='verification'?evidence?.buildBatch:undefined});
  }
  function download(){
    const body=['# '+t(['下一次展示由你负责','Your next exhibition']),'',...rows.map(([k,v])=>'**'+k+'**　'+v+'\n')].join('\n');
    const url=URL.createObjectURL(new Blob([body],{type:'text/markdown;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='GFP-exhibit-'+plan?.design+'.md';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  return <dialog ref={dialog} className="workshop" data-no-translate aria-labelledby="exhibition-title" onKeyDown={e=>e.stopPropagation()} onCancel={e=>{e.preventDefault();onClose();}}>
    <header className="workshop-head"><div><small>{t(['中央环庭 · 展示委托','Central court · Exhibition commission'])}</small><h1 id="exhibition-title">{t(['下一次展示由你负责','Your next exhibition'])}</h1></div><div><button onClick={onLanguage}>{language==='zh'?'English':'中文'}</button><button onClick={onClose}>{t(['返回原处','Return'])}</button></div></header>
    <div className="workshop-body">{!plan?<section className="workshop-panel"><h2>{t(['设计展示','Design the exhibit'])}</h2><p>{t(['记录员送来两份 GFP 展示需求。选一份委托，先写下希望看到的结果和用于比较的材料。','The recorder has two GFP exhibition requests. Choose one, predict the result and identify a comparison before collecting evidence.'])}</p>
      <label>{t(['委托目标','Commission'])}<select aria-label={t(['委托目标','Commission'])} value={design} onChange={e=>setDesign(e.target.value as Design)}><option value="">{t(['选择目标','Select goal'])}</option>{(['signal','boundary'] as const).map(v=><option key={v} value={v}>{t(choices[v])}</option>)}</select></label>
      <label>{t(['结果预测','Outcome forecast'])}<select value={forecast} onChange={e=>setForecast(e.target.value as Forecast)}><option value="">{t(['选择预测','Select forecast'])}</option>{(['map','signal','identity'] as const).map(v=><option key={v} value={v}>{forecastLabel(v)}</option>)}</select></label>
      <label>{t(['初始对照','Initial comparison'])}<select value={control} onChange={e=>setControl(e.target.value as Control)}><option value="">{t(['选择材料','Select material'])}</option>{(['emptyVector','archive'] as const).map(v=><option key={v} value={v}>{t(choices[v])}</option>)}</select></label>
      <button disabled={!design||!forecast||!control} onClick={()=>design&&forecast&&control&&save({design,forecast,control,revision:null,published:false})}>{t(['签收委托','Accept commission'])}</button></section>:
      <><section className="workshop-panel"><h2>{t(choices[plan.design])}</h2><p>{forecastLabel(plan.forecast)} · {t(choices[plan.control])}</p>
      <button onClick={()=>openStation('construction')}>{t(['进入委托构建台','Open commissioned assembly'])}</button></section>
      {evidence?.buildReady&&<section className="workshop-panel"><h2>{t(['根据产物修订方案','Revise the plan from the product'])}</h2><p>{rows[3][1]}</p><p>{t(['方向图能核对这一次的组装。下一步，选择能回答这份委托的验证资料。','The map establishes this assembly. Choose a follow-up that addresses the exhibition request.'])}</p>
      {!plan.revision?<><label>{t(['修订方案','Revised plan'])}<select value={revision} onChange={e=>setRevision(e.target.value as Revision)}><option value="">{t(['选择验证','Select verification'])}</option>{(['matched','specific'] as const).map(v=><option key={v} value={v}>{t(choices[v])}</option>)}</select></label>
      <button disabled={!revision} onClick={()=>{if(revision===orders[plan.design].revision)save({...plan,revision});else setNotice(['这项核查回答的是另一份委托的问题。对照你的展示目标再选。','This check answers the other commission. Revisit your exhibition goal.']);}}>{t(['登记修订','Record revision'])}</button></>:
      <><p>{t(choices[plan.revision])}</p><button onClick={()=>openStation('verification')}>{t(['核对本次交接的观察','Inspect linked observations'])}</button></>}</section>}
      {evidence?.ready&&!plan.published&&<section className="workshop-panel"><label>{t(['展签结论','Exhibition claim'])}<select value={finalChoice} onChange={e=>setFinalChoice(e.target.value)}><option value="">{t(['选择展签表述','Choose claim'])}</option><option value="identity">{t(['带位已证实蛋白身份','Band position establishes identity'])}</option><option value="signal">{signal}</option><option value="boundary">{bounded}</option></select></label><button disabled={!finalChoice} onClick={()=>{if(finalChoice===plan.design)save({...plan,published:true});else setNotice(['这句展签与本次已核查的证据范围不符。','This label does not match the scope of the evidence you checked.']);}}>{t(['生成展示页','Create exhibition page'])}</button></section>}
      {plan.published&&evidence?.ready&&<section className="workshop-panel"><h2>{t(['我的展示页','My exhibition page'])}</h2><dl>{rows.map(([k,v])=><div key={k} className="ws-log"><dt><b>{k}</b></dt><dd>{v}</dd></div>)}</dl><button onClick={download}>{t(['导出展示说明','Export exhibition notes'])}</button> <button onClick={()=>{const other=plan.design==='signal'?'boundary':'signal';try{const existing=readPlan(localStorage.getItem(key+'/'+other));if(existing)save(existing);else {localStorage.removeItem(key+'/active');setPlan(null);setDesign(other);setForecast('');setControl('');setRevision('');setFinalChoice('');setNotice(null);}}catch{setNotice(['无法读取另一份委托。','Could not read the other commission.']);}}}>{t(['查看另一份委托','Open other commission'])}</button></section>}</>}
      {notice&&<p role="status">{t(notice)}</p>}</div></dialog>;
}
