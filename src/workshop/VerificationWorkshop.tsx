import {useEffect,useRef,useState} from 'react';
import type {Language,Mode,Origin} from './construction';
import {checks,claims,inspect,packet,purposes,recoverSheet,sheetKey,verificationCases} from './verification';
import type {Check,Claim,Event,Lane,Packet,Purpose,Review,VerificationId} from './verification';
import './workshop.css';
import './verification.css';

const titles={reference:['展板旁的胶图','The exhibition gel'],labels:['拆下的泳道标签','Detached lane labels'],conditions:['两张观测照片','Two observation images']};
const claimText={
  identity:['这个位置的条带已经可以确认为 GFP。','The band at this position is identified as GFP.'],
  overlap:['样本与空载体参考在标记位置都有带，条带身份待核。','Sample and empty-vector reference both have a band at the marked position. Its identity remains open.'],
  assignment:['编号记录可以确认样本泳道的归属，条带身份待核。','The lane ledger establishes the sample assignment. Band identity remains open.'],
  signal:['相同观察条件下候选样本信号更强，胶上条带的身份待核。','The candidate shows a stronger signal under matched viewing conditions. Band identity remains open.'],
};
const checkText={specific:['查找条带身份的独立记录','Look up independent band identification'],manifest:['核对原始泳道登记','Retrieve the original lane ledger'],matched:['调取同条件对照照片','Retrieve a matched image pair']};
const sourceText={gel:['完整胶图与身份核查记录','Full gel and identity check'],ledger:['原始编号与泳道登记','Original IDs and lane ledger'],images:['同条件的两张观察图','Matched observation pair'],crop:['局部截图','Cropped image']};
const modeText={guided:['引导任务','Guided task'],explore:['自由比较','Free comparison'],check:['独立检查','Independent check']};
const purposeText={identity:['区分带位与蛋白身份','Distinguish band position from protein identity'],assignment:['确定编号与泳道的对应关系','Establish the sample-to-lane assignment'],signal:['比较同条件下的可见信号','Compare signals under matched viewing conditions']};
const trFor=(language:Language)=>(pair:string[])=>pair[language==='zh'?0:1];
type Props={origin:Origin;language:Language;onLanguage:()=>void;onClose:()=>void};
function laneNumber(spec:Packet,lane:Lane){return spec.lanes.indexOf(lane)+1;}

export default function VerificationWorkshop({origin,language,onLanguage,onClose}:Props){
  const t=trFor(language),dialog=useRef<HTMLDialogElement>(null);
  const key=['circure.verification.place',origin.route,origin.run,origin.batch].join('/');
  const [place,setPlace]=useState<{id:VerificationId;mode:Mode}>(()=>{
    if(origin.assignment && verificationCases.some(id=>id===origin.assignment))return {id:origin.assignment as VerificationId,mode:origin.assignmentMode||'guided'};
    try{const p=JSON.parse(localStorage.getItem(key)||'null');if(p&&verificationCases.includes(p.id)&&Object.hasOwn(modeText,p.mode))return p;}catch{/* Use default work order. */}
    return {id:'reference',mode:origin.route==='challenge'?'check':'guided'};
  });
  function change(id:VerificationId,mode:Mode){setPlace({id,mode});try{localStorage.setItem(key,JSON.stringify({id,mode}));}catch{/* In-memory navigation. */}}
  useEffect(()=>{const el=dialog.current;if(el&&!el.open)el.showModal();return ()=>el?.close();},[]);
  return <dialog data-no-translate className="workshop" ref={dialog} aria-labelledby="verify-title" onKeyDown={e=>e.stopPropagation()} onCancel={e=>{e.preventDefault();onClose();}}>
    <header className="workshop-head"><div><small>{t(['观测厅 · 结果验证','Observatory · Result verification'])}</small><h1 id="verify-title">{t(['这条带能证明什么？','What can this band establish?'])}</h1></div>
      <div><button onClick={onLanguage}>{language==='zh'?'English':'中文'}</button><button onClick={onClose}>{t(['返回原处','Return'])}</button></div></header>
    <nav className="workshop-nav"><label>{t(['案卷','Case file'])} <select disabled={!!origin.assignment} value={place.id} onChange={e=>change(e.target.value as VerificationId,place.mode)}>{verificationCases.map(id=><option key={id} value={id}>{t(titles[id])}</option>)}</select></label>
    <div>{(Object.keys(modeText) as Mode[]).map(m=><button disabled={!!origin.assignment} key={m} aria-pressed={m===place.mode} onClick={()=>change(place.id,m)}>{t(modeText[m])}</button>)}</div></nav>
    {origin.parentBatch&&<p className="workshop-brief">{t(['本案模拟观察对应的交接工单','Handover linked to this simulated observation'])} · {origin.parentBatch}</p>}
    <EvidenceSheet key={sheetKey(origin,place.id,place.mode)} origin={origin} language={language} {...place}/></dialog>;
}

function EvidenceSheet({id,origin,language,mode}:{id:VerificationId;origin:Origin;language:Language;mode:Mode}){
  const t=trFor(language),spec=packet(id,mode),key=sheetKey(origin,id,mode);
  const [record,setRecord]=useState(()=>{let raw=null;try{raw=localStorage.getItem(key);}catch{/* Storage unavailable. */}return recoverSheet(raw,spec);});
  const stateRef=useRef(record),s=record.state;
  const [prediction,setPrediction]=useState<Claim|''>(''),[claim,setClaim]=useState<Claim|''>(''),[source,setSource]=useState<Review['source']|''>('');
  const [storageError,setStorageError]=useState(false),[purpose,setPurpose]=useState<Purpose|''>('');
  const [probe,setProbe]=useState(spec.target);
  function send(a:Event){const old=stateRef.current,next=inspect(old.state,a,spec);if(next===old.state)return;
    const updated={state:next,events:[...old.events,a]};stateRef.current=updated;setRecord(updated);
    try{localStorage.setItem(key,JSON.stringify(updated.events));}catch{setStorageError(true);}
  }
  const missingLedger=id==='labels'&&!s.checks.includes('manifest');
  function label(l:Lane){if(l==='guide')return t(['位置参照','Position guide']);if(l==='blank')return t(['空白','Blank']);
    if(missingLedger)return t(['未归属','Unassigned']);
    return l==='candidate'?t(['候选样本','Candidate'])+' · '+spec.candidate:t(['空载体参考','Empty-vector reference'])+' · '+spec.reference;}
  const compared=s.lanes.includes('candidate')&&s.lanes.includes('reference');
  function result(c:Check){
    if(c==='specific')return t(['本批档案未收录针对这一条带的独立身份确认。现有图像只记录相对位置。','This batch has no independent identity measurement for that band. The image records relative position.']);
    if(c==='manifest')return t(['原始登记','Original ledger'])+' · '+spec.candidate+' → L'+laneNumber(spec,'candidate')+' / '+spec.reference+' → L'+laneNumber(spec,'reference');
    return id==='conditions'?t(['同条件重拍，两张图分别对应本批候选与参考，候选的可见信号更强。','Matched images of the candidate and reference from this batch show stronger visible signal in the candidate.']):t(['附件中没有同批、同条件的一对图像。','The packet contains no matched image pair from this batch.']);
  }
  return <div className="workshop-body"><section className="workshop-brief"><small>{spec.batch} · {origin.route} · {t(['教学模拟资料','Simulated course record'])}</small>
    <h2>{t(titles[id])}</h2><p>{t({reference:['展签旁只留下一条带的局部图。核对它能支持的结论。','A display label has a crop of one band. Determine what that observation supports.'],labels:['两张泳道标签在转交时脱落。找出候选样本属于哪一列。','Two lane labels came loose in transit. Determine which lane belongs to the candidate.'],conditions:['初次观察照片使用了不同的显示条件。确认两份材料是否有可比较的信号。','The initial images used different display settings. Determine whether the signals can be compared.']}[id])}</p>
    <details><summary>{t(['资料来路和读图约定','Source and reading convention'])}</summary><p>{t(['本项目为实验 3、4、9 编写的原创教学案卷。图像、编号与泳道均为示意数据；虚线是案卷标注的位置，纵坐标只用于比较相对带位。','Original illustrative records for experiments 3, 4 and 9. Images, IDs and lanes are simulated. The dashed line marks the case position; vertical coordinates indicate relative position only.'])}</p></details></section>
    <section className="workshop-panel"><h2>{s.full?t(['原始全幅记录','Full gel record']):t(['收到的局部图','Cropped image received'])}</h2>
      {s.full?<div className="gel-columns">{spec.lanes.map((l,i)=><button key={l} className="gel-lane" aria-label={'L'+(i+1)+' '+label(l)} aria-pressed={s.lanes.includes(l)} onClick={()=>send({type:'lane',value:l})}>
        <span className="gel-field"><i className="gel-mark" style={{top:spec.target+'%'}}/>{mode==='explore'&&<i className="gel-probe" style={{top:probe+'%'}}/>}{spec.bands[l].map(y=><i key={y} className="gel-band" style={{top:y+'%'}}/>)}</span>
        <strong>L{i+1} {s.lanes.includes(l)?'✓':''}</strong><small>{label(l)}</small></button>)}</div>:
      <div className="gel-crop" role="img" aria-label={t(['裁切图只显示标记位置的一条带，泳道和对照均在图外','One band at the marked position. Lane labels and controls are outside the crop.'])}><i className="gel-band"/></div>}
      {id==='conditions'&&<p>{t(['初次照片：候选图增亮显示，参考图常规显示。','Initial images: candidate displayed with increased brightness, reference with standard brightness.'])}</p>}
      {s.full&&<p>{t(['选择泳道加入证据板，可逐一比较标记位置。','Select lanes for the evidence board to compare their marked positions.'])}</p>}
      {mode==='guided'&&<p>{s.full?t(['环环：把候选和参考在虚线位置的记录并排读出来，再决定还缺哪一份记录。','Circure: read the candidate and reference at the dashed line, then decide which record is missing.']):t(['环环：局部图的上下文缺失，先写下你的初判，稍后可以修订。','Circure: the crop lacks context. Record an initial interpretation; you can revise it.'])}</p>}
      {mode==='explore'&&s.full&&<label>{t(['移动比较线','Move comparison line'])}<input type="range" min="0" max="100" value={probe} onChange={e=>setProbe(Number(e.target.value))}/><output>{t(['此位置附近有带的泳道','Lanes with a band near this position'])} · {spec.lanes.map((l,i)=>spec.bands[l].some(y=>Math.abs(y-probe)<=2)?'L'+(i+1):'').filter(Boolean).join(' / ')||'∅'}</output></label>}
      {!s.prediction?<><label>{t(['我的初判','My first judgment'])}<select value={prediction} onChange={e=>setPrediction(e.target.value as Claim)}><option value="">{t(['选择暂定结论','Choose an initial claim'])}</option>{claims.map(c=><option key={c} value={c}>{t(claimText[c])}</option>)}</select></label>
      <button disabled={!prediction} onClick={()=>prediction&&send({type:'predict',value:prediction})}>{t(['保留初判','Record first judgment'])}</button></>:
      <p>{t(['初判已保留','First judgment retained'])} · {t(claimText[s.prediction])}</p>}
      {s.prediction&&!s.full&&<button className="ws-primary" onClick={()=>send({type:'full'})}>{t(['展开完整胶图','Open full gel'])}</button>}</section>
    {s.full&&<section className="workshop-panel"><h2>{t(['证据板','Evidence board'])}</h2>
      {s.lanes.map(l=><p key={l}>L{laneNumber(spec,l)} · {label(l)} · {spec.bands[l].includes(spec.target)?t(['标记位置有带','Band at marked position']):t(['标记位置未见带','No band at marked position'])}</p>)}
      <h3>{t(['追加核查','Additional checks'])}</h3><label>{t(['这次核查要解决什么问题？','Purpose of this check'])}<select value={purpose} onChange={e=>setPurpose(e.target.value as Purpose)}><option value="">{t(['选择核查目的','Select purpose'])}</option>{purposes.map(p=><option key={p} value={p}>{t(purposeText[p])}</option>)}</select></label>
      <div className="ws-buttons">{checks.map(c=><button key={c} disabled={!purpose} aria-pressed={s.checks.includes(c)} onClick={()=>purpose&&send({type:'check',value:c,purpose})}>{t(checkText[c])}</button>)}</div>
      {s.requests.map(r=><small key={r.check+r.purpose}>{t(checkText[r.check])} → {t(purposeText[r.purpose])}</small>)}
      {s.checks.map(c=><article key={c} className="ws-log"><strong>{t(checkText[c])}</strong><p>{result(c)}</p>
        {c==='matched'&&id==='conditions'&&<div className="gel-observations">{[spec.candidate,spec.reference].map((v,i)=><figure key={v}><span className={'gel-image '+(i?'dim':'bright')} role="img" aria-label={i?t(['参考信号弱','Weak reference signal']):t(['候选信号强','Stronger candidate signal'])}/><figcaption>{v} · {t(['相同显示条件','Matched settings'])}</figcaption></figure>)}</div>}</article>)}
      {s.completionHints===null&&<><label>{t(['本次结论','Current conclusion'])}<select value={claim} onChange={e=>setClaim(e.target.value as Claim)}><option value="">{t(['选择结论','Select conclusion'])}</option>{claims.map(c=><option value={c} key={c}>{t(claimText[c])}</option>)}</select></label>
      <label>{t(['直接依据','Direct evidence'])}<select value={source} onChange={e=>setSource(e.target.value as Review['source'])}><option value="">{t(['选择依据','Select evidence'])}</option>{(Object.keys(sourceText) as Review['source'][]).map(r=><option key={r} value={r}>{t(sourceText[r])}</option>)}</select></label>
      {!compared&&<p>{t(['请先比较候选与参考两条泳道。','Inspect the candidate and reference lanes before filing.'])}</p>}
      <button disabled={!compared||!claim||!source} onClick={()=>claim&&source&&send({type:'review',claim,source})}>{t(['提交证据判断','File conclusion'])}</button></>}
      {s.reviews.map((r,i)=><p key={i}>{r.correct?'✓':'◇'} #{i+1} · {t(claimText[r.claim])} / {t(sourceText[r.source])}</p>)}
      {s.reviews.length>0&&<p role="status">{s.completionHints!==null?t(['已归档。保留初判、采用的观察和条带身份的待核项。','Filed. The initial claim, observations and open identity question have been retained.']):t(['这组材料还无法支持所选结论，核对批次、对照和追加记录后可以改判。','These records do not yet support the claim. Recheck the batch, controls and follow-up records, then revise.'])}</p>}</section>}
    {s.prediction&&<section className="workshop-panel"><h2>{t(['环环提示','Circure hints'])}</h2>
    {[[ '先找出局部图裁去了什么。','Look for what the crop excluded.' ],['把候选和参考放在一起，再核对材料编号与观察条件。','Compare candidate and reference, then check batch IDs and viewing conditions.'],['泳道归属、观察信号、条带身份是三个不同问题。选择能回答本案问题的记录。','Lane assignment, observed signal and band identity are three separate questions. Look for a record that addresses the case question.']].slice(0,s.hint).map(h=><p key={h[0]}>{t(h)}</p>)}
    {s.hint<3&&<button onClick={()=>send({type:'hint'})}>{t(['给我一层提示','Reveal one hint'])} ({s.hint}/3)</button>}</section>}
    {storageError&&<p role="alert">{t(['浏览器存储不可用，记录暂存在此页面。','Storage is unavailable. This page is keeping the current record in memory.'])}</p>}</div>;
}
