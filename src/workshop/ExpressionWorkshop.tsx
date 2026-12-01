import {useEffect,useRef,useState} from 'react';
import type {Language,Mode,Origin} from './construction';
import {batchId,cellAction,cellCases,cellClaims,cellKey,observation,readCell,stages} from './expression';
import type {CellAction,CellCase,CellClaim,Sample,Stage} from './expression';
import './workshop.css';
import './expression.css';

const caseNames={handover:['渡口交接单','Ferry handover'],pair:['观测柜底片','Observation negatives'],comparison:['展览候选材料','Exhibition candidates']};
const stageText={selection:['筛选记录','Selection record'],map:['构建核查','Construct check'],signal:['荧光观察','Signal observation']};
const observedText={selected:['有候选记录','Candidate recorded'],noMarker:['图谱未登记 GFP 标记','No GFP marker in the map'],hasMarker:['图谱登记了 GFP 标记','GFP marker recorded in map'],dim:['可见信号较弱','Low visible signal'],bright:['可见信号较强','High visible signal'],noImage:['本批缺少对应照片','Matching image missing']};
const claimText={selectionOnly:['仅能确认有候选材料','Only candidate selection is established'],missingMarker:['候选构建未登记目标标记','The candidate map lacks the requested marker'],unmatched:['缺少配对观察，信号差异待核','Paired observation is incomplete; signal difference is unresolved'],pairedSignal:['同条件下候选信号强于参考','Candidate signal exceeds the reference under matched conditions'],referenceStronger:['同条件下参考信号更强，候选的标记不能解释这项差异','Reference signal is stronger under matched conditions; a candidate marker does not explain this difference']};
const modeText={guided:['引导任务','Guided task'],explore:['自由比较','Free comparison'],check:['独立检查','Independent check']};
const phaseText=[['进入细胞','Entry into the cell'],['转录示意','Transcription'],['翻译示意','Translation'],['蛋白成熟示意','Protein maturation'],['观察信号','Observe signal']];
type Props={origin:Origin;language:Language;onLanguage:()=>void;onClose:()=>void};
export default function ExpressionWorkshop({origin,language,onLanguage,onClose}:Props){
  const t=(s:string[])=>s[language==='zh'?0:1],dialog=useRef<HTMLDialogElement>(null);
  const key=['circure.cell.place',origin.route,origin.run,origin.batch].join('/');
  const [place,setPlace]=useState<{id:CellCase;mode:Mode}>(()=>{try{const p=JSON.parse(localStorage.getItem(key)||'null');
    if(p&&cellCases.includes(p.id)&&Object.hasOwn(modeText,p.mode))return p;}catch{/* Default entry. */}
    return {id:'handover',mode:origin.route==='challenge'?'check':'guided'};});
  function change(id:CellCase,mode:Mode){const p={id,mode};setPlace(p);try{localStorage.setItem(key,JSON.stringify(p));}catch{/* In-memory navigation. */}}
  useEffect(()=>{const el=dialog.current;if(el&&!el.open)el.showModal();return ()=>el?.close();},[]);
  return <dialog data-no-translate ref={dialog} className="workshop" aria-labelledby="cell-title" onCancel={e=>{e.preventDefault();onClose();}} onKeyDown={e=>e.stopPropagation()}>
    <header className="workshop-head"><div><small>{t(['膜际渡口 · 细胞与表达','Membrane ferry · Cells and expression'])}</small><h1 id="cell-title">{t(['有菌落，绿光在哪里？','Colonies are present. What about the signal?'])}</h1></div><div><button onClick={onLanguage}>{language==='zh'?'English':'中文'}</button><button onClick={onClose}>{t(['返回原处','Return'])}</button></div></header>
    <nav className="workshop-nav"><label>{t(['案卷','Case file'])} <select value={place.id} onChange={e=>change(e.target.value as CellCase,place.mode)}>{cellCases.map(id=><option key={id} value={id}>{t(caseNames[id])}</option>)}</select></label><div>{(Object.keys(modeText) as Mode[]).map(m=><button key={m} aria-pressed={m===place.mode} onClick={()=>change(place.id,m)}>{t(modeText[m])}</button>)}</div></nav>
    <CellBench key={cellKey(origin,place.id,place.mode)} {...place} origin={origin} language={language}/></dialog>;
}
function CellBench({id,mode,origin,language}:{id:CellCase;mode:Mode;origin:Origin;language:Language}){
  const t=(s:string[])=>s[language==='zh'?0:1],k=cellKey(origin,id,mode),batch=batchId(id,mode);
  const [record,setRecord]=useState(()=>{let raw=null;try{raw=localStorage.getItem(k);}catch{/* In-memory record. */}return readCell(raw,id,mode);});
  const current=useRef(record),s=record.state;
  const [claim,setClaim]=useState<CellClaim|''>(''),[basis,setBasis]=useState<Stage|''>(''),[failed,setFailed]=useState(false);
  const [phase,setPhase]=useState(0),[playing,setPlaying]=useState(false),[marker,setMarker]=useState(true),[host,setHost]=useState('illustrated');
  useEffect(()=>{if(!playing)return;const timer=window.setTimeout(()=>{if(phase<4)setPhase(phase+1);if(phase>=3)setPlaying(false);},730);return()=>clearTimeout(timer);},[phase,playing]);
  function send(a:CellAction){const old=current.current,next=cellAction(old.state,a,id,mode);if(old.state===next)return;const updated={state:next,events:[...old.events,a]};current.current=updated;setRecord(updated);try{localStorage.setItem(k,JSON.stringify(updated.events));}catch{setFailed(true);}}
  const hintText=[['先核对筛选记录里实际写了什么。','Inspect what the selection record actually says.'],['分别打开图谱和观察图，把候选与参考并排读。','Open the maps and observation images; compare candidate and reference.'],['缺失观察应记为未知。图谱登记了标记，也需要同条件观察才能比较可见信号。','Record missing observations as unknown. A marker on the map still requires matched observations to compare visible signals.']];
  const enablesMarker=marker&&host==='illustrated';
  const visual=phase===0?'◯':!enablesMarker?'—':['','∿','●–●–●','◆','✳'][phase];
  const claimSelect=<label>{s.prediction?t(['本次结论','Current conclusion']):t(['初步判断','First judgment'])}<select value={claim} onChange={e=>setClaim(e.target.value as CellClaim)}>
    <option value="">{t(['选择判断','Select claim'])}</option>{cellClaims.map(c=><option value={c} key={c}>{t(claimText[c])}</option>)}</select></label>;
  return <div className="workshop-body"><section className="workshop-brief"><small>{batch} · {origin.route} · {t(['预设学习批次','Course fixture'])}</small><h2>{t(caseNames[id])}</h2>
    <p>{t(['交接台只确认收到了候选材料。挑选下一项核查，说明这个批次能支持什么结论。','The handover confirms receipt of candidates. Choose what to inspect next and decide what the batch supports.'])}</p>
    <details><summary>{t(['资料与教学简化','Sources and model limits'])}</summary><p>{t(['原始材料：本项目实验 8、9。个案数据为原创教学示意。机制演示与案卷观察分别记录；演示中的发光由选中的预设决定。','Source: course experiments 8 and 9. All case observations are original simulations. The mechanism view and case evidence are separate; preset cards determine the model display.'])}</p><a href="https://www.nobelprize.org/prizes/chemistry/2008/shimomura/biographical/" target="_blank" rel="noreferrer">{t(['背景阅读 · 下村脩谈 GFP','Background · Shimomura on GFP'])}</a></details></section>
    <section className="workshop-panel"><h2>{t(['微观过程回看','Mechanism viewer'])}</h2><div className="ws-inputs">
      <label>{t(['构建预设','Construct preset'])}<select value={marker?'marker':'empty'} onChange={e=>{setMarker(e.target.value==='marker');setPhase(0);setPlaying(false);}}><option value="marker">{t(['带标记示意卡','Marker card'])}</option><option value="empty">{t(['空白示意卡','Blank card'])}</option></select></label>
      <label>{t(['细胞情境','Cell context'])}<select value={host} onChange={e=>{setHost(e.target.value);setPhase(0);setPlaying(false);}}><option value="illustrated">{t(['展示表达过程','Expression illustrated'])}</option><option value="entry">{t(['仅登记进入','Entry recorded only'])}</option></select></label></div>
      <div className={'cell-view '+(phase===4&&enablesMarker?'lit':'')}><span aria-hidden="true">{visual}</span><strong>{t(phaseText[phase])}</strong>
      <small>{phase===0?t(['登记模型中的进入事件','Entry event in the model']):host==='entry'?t(['这张卡缺少此阶段的观测','This card has no observation for this stage']):!marker?t(['此卡没有 GFP 标记','This card has no GFP marker']):t(['带标记示意过程','Illustrated marker pathway'])}</small></div>
      <label>{t(['过程位置','Process position'])}<input type="range" min="0" max="4" value={phase} onChange={e=>{setPlaying(false);setPhase(Number(e.target.value));}}/></label><div className="ws-buttons"><button disabled={phase===0} onClick={()=>{setPhase(phase-1);setPlaying(false);}}>←</button><button onClick={()=>{if(phase===4)setPhase(0);setPlaying(!playing);}}>{playing?t(['暂停','Pause']):t(['播放','Play'])}</button><button disabled={phase===4} onClick={()=>{setPhase(phase+1);setPlaying(false);}}>→</button></div></section>
    <section className="workshop-panel"><h2>{t(['本批的实际记录','Batch observations'])}</h2>
      {!s.prediction?<>{claimSelect}<button disabled={!claim} onClick={()=>{if(claim){send({type:'predict',claim});setClaim('');}}}>{t(['保留初判','Record first judgment'])}</button></>:<>
      <p>{t(['最初判断','First judgment'])} · {t(claimText[s.prediction])}</p><div className="cell-pair">{(['candidate','reference'] as Sample[]).map(sample=><article key={sample}><h3>{sample==='candidate'?t(['候选','Candidate']):t(['参考','Reference'])}</h3><small>{batch}/{sample==='candidate'?'C':'R'}</small>{stages.map(stage=>{
        const seen=s.entries.some(e=>e.sample===sample&&e.stage===stage);return <div key={stage}><button aria-pressed={seen} onClick={()=>send({type:'observe',sample,stage})}>{t(stageText[stage])}</button>{seen&&<p>✓ {t(observedText[observation(id,sample,stage,mode)])}</p>}</div>;})}</article>)}</div>
      <p>{t(['在同一案卷中，已收录的候选图与参考图采用相同显示条件。缺图单独标记。','Within each case, available images use matched viewing conditions. Missing images are marked separately.'])}</p>
      {mode==='guided'&&<p>{t(hintText[0])}</p>}
      {s.completion===null&&<>{claimSelect}<label>{t(['直接依据','Direct evidence'])}<select value={basis} onChange={e=>setBasis(e.target.value as Stage)}><option value="">{t(['选择记录','Select record'])}</option>{stages.map(x=><option key={x} value={x}>{t(stageText[x])}</option>)}</select></label>
      <button disabled={!claim||!basis||!s.entries.some(e=>e.sample==='candidate'&&e.stage==='selection')||!s.entries.some(e=>e.sample==='candidate'&&e.stage===basis)} onClick={()=>claim&&basis&&send({type:'review',claim,basis})}>{t(['核对结论','Check conclusion'])}</button></>}
      {s.reviews.map((r,i)=><p key={i}>{r.correct?'✓':'◇'} #{i+1} · {t(claimText[r.claim])} / {t(stageText[r.basis])}</p>)}
      {s.reviews.length>0&&<p role="status">{s.completion===null?t(['继续核查本批候选与参考，选择与主张对应的直接依据。','Inspect candidate and reference from the same batch and choose direct evidence for the claim.']):t(['已归档，初判与采用的依据已保留。','Filed. The initial claim and supporting record are retained.'])}</p>}
      <details><summary>{t(['核查顺序','Inspection order'])}</summary>{s.entries.map((e,i)=><p key={i}>{i+1}. {e.sample==='candidate'?'C':'R'} · {t(stageText[e.stage])}</p>)}</details>
      {hintText.slice(0,s.hints).map(h=><p key={h[0]}>{t(h)}</p>)}{s.hints<3&&<button onClick={()=>send({type:'hint'})}>{t(['环环 · 给我一层提示','Circure · Reveal one hint'])}</button>}</>}</section>
    {failed&&<p role="alert">{t(['浏览器存储不可用，当前页面保留本次操作。','Storage unavailable. This page retains the current session.'])}</p>}</div>;
}
