import {useState,useRef,useEffect} from 'react';
import type {Mode,Origin,Language} from './construction';
import {checked,copyCases,copyKey,copyOrder,copyStep,coverage,loadCopy,reasons} from './copy';
import type {CopyCase,CopyEvent,Coverage,Reason} from './copy';
import './workshop.css';
import './copy.css';
const cases={edge:['档案柜留样','Archive sample'],extra:['灯箱边的草图','Lightbox drawing'],arrows:['换班记录','Shift change']};
const modes={guided:['引导任务','Guided task'],explore:['自由比较','Free comparison'],check:['独立检查','Independent check']};
const labels={exact:['与目标区段一致','Matches the target'],short:['只覆盖目标的一部分','Covers part of the target'],extra:['含有目标以外的区段','Includes a region outside the target'],unbounded:['两端未界定本题产物','Arrows do not bound a product here']};
const evidence={bounds:['产物的两处边界都与目标相同','Both product boundaries match the target'],uncovered:['目标区内还留有未覆盖的格子','Part of the target remains uncovered'],outside:['产物跨出了标记边界','Product extends beyond a target boundary'],facing:['延伸箭头不能从两端界定区间','Extension arrows do not bracket the interval']};
const phases=[['结合位置','Binding sites'],['延伸方向','Extension directions'],['覆盖范围','Coverage'],['产物对照','Product comparison']];
type Props={origin:Origin;language:Language;onLanguage:()=>void;onClose:()=>void};
export default function CopyWorkshop({origin,language,onLanguage,onClose}:Props){
  const t=(p:string[])=>p[language==='zh'?0:1],dialog=useRef<HTMLDialogElement>(null);
  const key=['circure.copy.place',origin.route,origin.run,origin.batch].join('/');
  const [p,setP]=useState<{id:CopyCase;mode:Mode}>(()=>{try{const v=JSON.parse(localStorage.getItem(key)||'null');if(v&&copyCases.includes(v.id)&&Object.hasOwn(modes,v.mode))return v;}catch{/* Default entry. */}return {id:'edge',mode:origin.route==='challenge'?'check':'guided'};});
  function choose(id:CopyCase,mode:Mode){setP({id,mode});try{localStorage.setItem(key,JSON.stringify({id,mode}));}catch{/* In-memory navigation. */}}
  useEffect(()=>{const el=dialog.current;if(el&&!el.open)el.showModal();return()=>el?.close();},[]);
  return <dialog data-no-translate ref={dialog} className="workshop" aria-labelledby="copy-title" onCancel={e=>{e.preventDefault();onClose();}} onKeyDown={e=>e.stopPropagation()}>
    <header className="workshop-head"><div><small>{t(['复制工坊 · 范围核查','Copy workshop · Range check'])}</small><h1 id="copy-title">{t(['复制到了哪里？','Which region was copied?'])}</h1></div><div><button onClick={onLanguage}>{language==='zh'?'English':'中文'}</button><button onClick={onClose}>{t(['返回原处','Return'])}</button></div></header>
    <nav className="workshop-nav"><label>{t(['工单','Work order'])} <select value={p.id} onChange={e=>choose(e.target.value as CopyCase,p.mode)}>{copyCases.map(id=><option key={id} value={id}>{t(cases[id])}</option>)}</select></label><div>{(Object.keys(modes) as Mode[]).map(m=><button key={m} aria-pressed={m===p.mode} onClick={()=>choose(p.id,m)}>{t(modes[m])}</button>)}</div></nav>
    <RangeBench key={copyKey(origin,p.id,p.mode)} {...p} origin={origin} language={language}/></dialog>;
}
function RangeBench({id,mode,origin,language}:{id:CopyCase;mode:Mode;origin:Origin;language:Language}){
  const t=(p:string[])=>p[language==='zh'?0:1],spec=copyOrder(id,mode),k=copyKey(origin,id,mode);
  const [record,setRecord]=useState(()=>{let raw=null;try{raw=localStorage.getItem(k);}catch{/* In-memory record. */}return loadCopy(raw,id,mode);});
  const current=useRef(record),s=record.state,last=s.runs.at(-1),conf=s.config;
  const [claim,setClaim]=useState<Coverage|''>(''),[reason,setReason]=useState<Reason|''>(''),[failed,setFailed]=useState(false);
  const [phase,setPhase]=useState(s.editing?0:3),[playing,setPlaying]=useState(false);
  useEffect(()=>{if(!playing)return;const tm=window.setTimeout(()=>{if(phase<3)setPhase(phase+1);if(phase>=2)setPlaying(false);},600);return()=>clearTimeout(tm);},[phase,playing]);
  function send(a:CopyEvent){const old=current.current,next=copyStep(old.state,a,id,mode);if(old.state===next)return;
    const updated={state:next,events:[...old.events,a]};current.current=updated;setRecord(updated);
    if(a.type==='run'||a.type==='revise'){setPhase(a.type==='run'?3:0);setPlaying(false);setClaim('');setReason('');}
    try{localStorage.setItem(k,JSON.stringify(updated.events));}catch{setFailed(true);}}
  const editable=s.editing&&(!!last||mode==='explore');
  const different=!last||last.config.left!==conf.left||last.config.right!==conf.right||last.config.inward!==conf.inward;
  const showProduct=!s.editing&&phase>=2&&conf.inward;
  const hints=[['先读目标区的两个编号，再找示意结合点。','Read the target boundaries and locate both binding marks.'],['沿两只箭头看它们是否界定同一段，再比较两端的位置。','Trace the arrows to see whether they bracket a region, then compare its ends.'],['覆盖了目标的一部分、覆盖了目标外的区段和恰好覆盖是不同结论。','Partial coverage, extension beyond the target and an exact match are different claims.']];
  return <div className="workshop-body"><section className="workshop-brief"><small>{spec.batch} · {origin.route}</small><h2>{t(cases[id])}</h2>
    <p>{t(['展板需要的 GFP 示意区段从边界','The exhibition needs the GFP diagram region bounded by'])} {spec.left} – {spec.right}。</p>
    <details><summary>{t(['材料来源与读图约定','Material source and reading convention'])}</summary><p>{t(['实验 5 课程配套的原创位置示意。每格代表一段图示范围，编号指边界。箭头按各自链的 5′→3′ 延伸方向画出。图中只判断题设区间；长度、信号强度与真实序列未参与计算。','Original position diagram for experiment 5. Numbers label interval boundaries. Each arrow indicates 5′ to 3′ extension on its strand. The model describes this interval only; lengths, signal strength and actual sequences are outside the calculation.'])}</p></details></section>
    <section className="workshop-panel"><h2>{t(['目标与观察','Target and observation'])}</h2>
    <div className="copy-track">{Array.from({length:6},(_,n)=><div key={n} className={(n>=spec.left&&n<spec.right?'copy-target ':'')+(showProduct&&n>=conf.left&&n<conf.right?'copy-covered':'')}><small>{n}–{n+1}</small><b>{n>=spec.left&&n<spec.right?'GFP':'·'}</b><span>{showProduct&&n>=conf.left&&n<conf.right?'━':'　'}</span></div>)}</div>
    <p>{t(['结合点','Binding marks'])} · {conf.left} {conf.inward?'→':'←'}　{conf.inward?'←':'→'} {conf.right}</p>
    <p aria-live="polite">{t(phases[phase])} · {phase===0?t(['编号表示示意结合位置','Numbers mark the binding sites']):phase===1?t(['沿两只箭头读取方向','Follow the two extension arrows']):conf.inward?t(['示意覆盖','Covered interval'])+' '+conf.left+'–'+conf.right:t(['该图未界定目标产物','No bounded product in this diagram'])}</p>
    {!s.editing&&<><label>{t(['过程位置','Process position'])}<input type="range" min="0" max="3" value={phase} onChange={e=>{setPlaying(false);setPhase(Number(e.target.value));}}/></label><div className="ws-buttons"><button disabled={phase===0} onClick={()=>{setPlaying(false);setPhase(phase-1);}}>←</button><button onClick={()=>{if(phase===3)setPhase(0);setPlaying(!playing);}}>{playing?t(['暂停','Pause']):t(['播放','Play'])}</button><button disabled={phase===3} onClick={()=>{setPlaying(false);setPhase(phase+1);}}>→</button></div></>}</section>
    <section className="workshop-panel"><h2>{t(['结合位置与方向','Binding positions and directions'])}</h2>
    <div className="ws-inputs">{(['left','right'] as const).map(side=><label key={side}>{side==='left'?t(['左结合点','Left binding mark']):t(['右结合点','Right binding mark'])}<select disabled={!editable} value={conf[side]} onChange={e=>send({type:'edit',config:{...conf,[side]:Number(e.target.value)}})}>{(side==='left'?[0,1,2]:[3,4,5,6]).map(n=><option value={n} key={n}>{n}</option>)}</select></label>)}
    <label>{t(['方向组合','Arrow pair'])}<select disabled={!editable} value={conf.inward?'in':'out'} onChange={e=>send({type:'edit',config:{...conf,inward:e.target.value==='in'}})}><option value="in">→　←</option><option value="out">←　→</option></select></label></div>
    {s.editing&&<><label>{t(['我的预测','My prediction'])}<select value={s.prediction||''} onChange={e=>send({type:'predict',value:e.target.value as Coverage})}><option value="" disabled>{t(['选择预测','Select prediction'])}</option>{coverage.map(v=><option key={v} value={v}>{t(labels[v])}</option>)}</select></label><button disabled={!s.prediction||!different} onClick={()=>send({type:'run'})}>{t(['运行范围示意','Run range model'])}</button></>}
    {!s.editing&&last&&!checked(last)&&<><label>{t(['本次判断','Current judgment'])}<select value={claim} onChange={e=>setClaim(e.target.value as Coverage)}><option value="">{t(['选择判断','Select claim'])}</option>{coverage.map(v=><option key={v} value={v}>{t(labels[v])}</option>)}</select></label><label>{t(['图上依据','Diagram evidence'])}<select value={reason} onChange={e=>setReason(e.target.value as Reason)}><option value="">{t(['选择依据','Select evidence'])}</option>{reasons.map(v=><option key={v} value={v}>{t(evidence[v])}</option>)}</select></label><button disabled={!claim||!reason} onClick={()=>claim&&reason&&send({type:'review',claim,reason})}>{t(['登记判断','Record judgment'])}</button>
    {last.reviews.length>0&&<p role="status">{t(['再核对箭头或覆盖边界，然后修订判断。','Recheck the arrow pair or coverage boundaries, then revise the judgment.'])}</p>}</>}
    {!s.editing&&last&&checked(last)&&<><p role="status">{s.complete!==null?t(['已交接，原预测、修订配置和两次结果已保留。','Filed. The initial prediction, revised configuration and both results are retained.']):t(['已核查，可以改动配置再比较。','Inspection recorded. Change the configuration and compare.'])}</p><button onClick={()=>send({type:'revise'})}>{t(['修订配置','Revise configuration'])}</button></>}</section>
    <section className="workshop-panel"><h2>{t(['本批记录','Batch record'])}</h2>{s.runs.map((r,i)=><article className="ws-log" key={i}><strong>#{i+1} · {r.config.left} {r.config.inward?'→ ←':'← →'} {r.config.right}</strong><p>{t(['预测','Prediction'])} · {t(labels[r.prediction])} / {t(['观察','Observed'])} · {t(labels[r.observed])}</p>{r.reviews.map((v,j)=><p key={j}>{t(labels[v.claim])} · {t(evidence[v.reason])}</p>)}</article>)}
    {mode==='guided'&&<p>{t(['环环：先看收到的配置，再用标记范围核查。','Circure: inspect the received configuration, then compare it to the marked target.'])}</p>}
    {hints.slice(0,s.hints).map(h=><p key={h[0]}>{t(h)}</p>)}{s.hints<3&&<button onClick={()=>send({type:'hint'})}>{t(['环环 · 给我一层提示','Circure · Reveal one hint'])}</button>}</section>
    {failed&&<p role="alert">{t(['浏览器存储不可用，本次记录保存在当前页面。','Storage is unavailable. This page retains the current record.'])}</p>}</div>;
}
