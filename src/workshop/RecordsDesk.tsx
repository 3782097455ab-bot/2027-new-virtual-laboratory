import {useEffect,useRef,useState} from 'react';
import type {Language,Origin} from './construction';
import {alternatives,caseKey,caseStep,conclusions,dossier,headings,levels,reasons,recoverCase,recovery,supplement,tasks} from './casefiles';
import type {CaseEvent,Conclusion,Desk,FileId,LangPair,Placement,Reason,Recovery} from './casefiles';
import './workshop.css';
import './records.css';

export const deskNames:Record<Desk,LangPair>={identity:['两份相像的材料','Two look-alike samples'],control:['对照也出现了信号','A signal in the control']};
type Props={origin:Origin;desk:Desk;language:Language;onLanguage:()=>void;onClose:()=>void};
export default function RecordsDesk({origin,desk,language,onLanguage,onClose}:Props){
  const t=(p:LangPair)=>p[language==='zh'?0:1], dialog=useRef<HTMLDialogElement>(null);
  const key=['circure.records.place',desk,origin.route,origin.run,origin.batch].join('/');
  const [id,setId]=useState<FileId>(()=>{try{const saved=localStorage.getItem(key);if(levels[desk].some(x=>x===saved))return saved as FileId;}catch{/* Default file. */}return levels[desk][0];});
  useEffect(()=>{const el=dialog.current;if(el&&!el.open)el.showModal();return()=>el?.close();},[]);
  return <dialog ref={dialog} className="workshop" data-no-translate aria-labelledby="case-desk-title" onKeyDown={e=>e.stopPropagation()} onCancel={e=>{e.preventDefault();onClose();}}>
    <header className="workshop-head"><div><small>{desk==='identity'?t(['材料档案库','Material archive']):t(['复制工坊 · 调查台','Copy workshop · Investigation desk'])}</small><h1 id="case-desk-title">{t(deskNames[desk])}</h1></div><div><button onClick={onLanguage}>{language==='zh'?'English':'中文'}</button><button onClick={onClose}>{t(['返回原处','Return'])}</button></div></header>
    <nav className="workshop-nav"><label>{t(['案卷','Case file'])} <select value={id} onChange={e=>{const next=e.target.value as FileId;setId(next);try{localStorage.setItem(key,next);}catch{/* In-memory navigation. */}}}>{levels[desk].map(x=><option value={x} key={x}>{t(headings[x])}</option>)}</select></label></nav>
    <FileSheet key={caseKey(origin,id)} id={id} origin={origin} language={language}/></dialog>;
}
function FileSheet({id,origin,language}:{id:FileId;origin:Origin;language:Language}){
  const spec=dossier(id,origin.route),identity=spec.desk==='identity',opts=alternatives[spec.desk];
  const t=(p:LangPair)=>p[language==='zh'?0:1],key=caseKey(origin,id);
  const [record,setRecord]=useState(()=>{let raw=null;try{raw=localStorage.getItem(key);}catch{/* Memory-only session. */}return recoverCase(raw,id,origin.route);});
  const current=useRef(record),s=record.state;
  const [claim,setClaim]=useState<Conclusion|''>(''),[reason,setReason]=useState<Reason|''>(''),[next,setNext]=useState<Recovery|''>(''),[error,setError]=useState(false);
  function send(e:CaseEvent){const old=current.current,state=caseStep(old.state,e,id,origin.route);if(state===old.state)return;const update={state,events:[...old.events,e]};current.current=update;setRecord(update);try{localStorage.setItem(key,JSON.stringify(update.events));}catch{setError(true);}}
  const title=(index:number)=>index<2?spec.images[index]:t(['本批登记册','Batch register']);
  const traceHints:LangPair[]=[
    ['先找影像页脚、批次号和签收号。外观相似只是一条观察。','Look for image IDs, batch codes and receipts. Similar appearance is one observation.'],
    ['把两份来源卡逐项对照。留意登记缺页或编号冲突。','Compare the two source cards. Look for missing pages or conflicting IDs.'],
    ['只有编号与来源关系都能复核，才归入相应批次。缺失项可以留待核。','Assign a batch when both ID and source can be verified. An unresolved assignment can be filed.']
  ];
  const controlHints:LangPair[]=[
    ['先辨认哪一份是本批、哪一份是独立材料。','Identify the current batch and the separately sourced record.'],
    ['比较两个附件的来源字段，再决定异常能影响哪些材料。','Compare the source fields to decide which records are affected.'],
    ['按共同来源划定范围。恢复解释需要与受影响批次对应的有效记录。','Use shared provenance to set the review scope. Each affected batch needs a relevant valid record.']
  ];
  const claimInput=<label>{s.initial?t(['最终判断','Final judgment']):t(['初步判断','First judgment'])}<select value={claim} onChange={e=>setClaim(e.target.value as Conclusion)}><option value="">{t(['选择判断','Select judgment'])}</option>{opts.conclusion.map(k=><option key={k} value={k}>{t(conclusions[k])}</option>)}</select></label>;
  return <div className="workshop-body"><section className="workshop-brief"><small>{spec.batch} · {origin.route==='story'?t(['剧情交接批','Story batch']):t(['演练批','Practice batch'])}</small><h2>{t(headings[id])}</h2>
    <p>{identity?t(['两张观察图看起来相似，交接桌上另有两份来源卡。为每张图登记可证实的来源。','Two observation images look alike. Two source cards were left at handover. Register the source you can establish for each image.']):t(['值班记录写着“阴性对照有信号”。核对本批、独立参考和记录来路，再决定哪些判断需要暂缓。','The shift log reports a signal in a negative control. Compare the current batch, independent reference and provenance before deciding what to hold.'])}</p>
    <small>{t(['原创建模案卷 · 图像、编号和记录均为课程示例','Original teaching case · all images, IDs and records are simulated'])}</small></section>
    {!s.initial?<section className="workshop-panel">{claimInput}<button disabled={!claim} onClick={()=>{if(claim){send({type:'initial',claim});setClaim('');}}}>{t(['保留初判','Record first judgment'])}</button></section>:<>
    <section className="workshop-panel"><h2>{t(['证物桌','Evidence table'])}</h2><p>{t(['已保留初判','Initial judgment retained'])} · {t(conclusions[s.initial])}</p>
      <div className="record-cards">{[0,1,2].map(i=><article key={i}><button onClick={()=>send({type:'inspect',card:i})} aria-pressed={s.inspected.includes(i)}>{title(i)}</button>
        {s.inspected.includes(i)&&(i<2?<><div aria-hidden="true" className={(identity?'record-photo':'record-strip')+' record-'+i}/><p>{identity?t(['观察图上可见相近的圆形斑点，页脚只保留了影像编号。','Similar round marks are visible. Only the image ID remains in the footer.']):i===0?t(['转交摘要：异常信号图片。页脚注明附件归属待核。','Handover summary: flagged signal image. Its source assignment requires checking.']):t(['独立留档页：原件与摘要的关联需向记录台核对。','Separate archive page: verify its relation to the handover summary.'])}</p></>:<><p>{spec.batch}/A · {t(['本轮签收来源','Current registered source'])}</p><p>{spec.batch}/B · {t(['另行归档的来源','Separately filed source'])}</p></>)}</article>)}</div></section>
    <section className="workshop-panel"><h2>{t(['追加核查','Additional checks'])}</h2><div className="ws-buttons">{opts.check.map(k=><button key={k} aria-pressed={s.checks.includes(k)} onClick={()=>send({type:'check',check:k})}>{t(tasks[k])}</button>)}</div>{s.checks.map(k=><p key={k}><b>{t(tasks[k])}</b> · {t(supplement(id,k,spec.batch))}</p>)}</section>
    <section className="workshop-panel"><h2>{identity?t(['影像归属','Image assignments']):t(['对照记录的来源','Control record sources'])}</h2>
      {spec.images.map((image,i)=><label key={image}>{image}<select disabled={s.completionHints!==null} value={s.placements[i]||''} onChange={e=>send({type:'place',index:i as 0|1,value:e.target.value as Placement})}><option value="" disabled>{t(['选择来源','Select source'])}</option><option value="a">{spec.batch}/A</option><option value="b">{spec.batch}/B</option><option value="open">{t(['来源待核','Unresolved source'])}</option></select></label>)}
      {s.completionHints===null&&<>{claimInput}<label>{t(['判断依据','Supporting reason'])}<select value={reason} onChange={e=>setReason(e.target.value as Reason)}><option value="">{t(['选择依据','Select evidence'])}</option>{opts.reason.map(k=><option key={k} value={k}>{t(reasons[k])}</option>)}</select></label>
      <label>{identity?t(['交接时保留或补查什么','Record to retain or recover']):t(['恢复使用所需的证据','Evidence required for release'])}<select value={next} onChange={e=>setNext(e.target.value as Recovery)}><option value="">{t(['选择下一项','Select next action'])}</option>{opts.recovery.map(k=><option key={k} value={k}>{t(recovery[k])}</option>)}</select></label>
      <button disabled={!claim||!reason||!next||s.placements.includes(null)||s.inspected.length!==3||!s.checks.length} onClick={()=>claim&&reason&&next&&send({type:'file',claim,reason,next})}>{t(['提交交接记录','File handover'])}</button></>}
      {s.reviews.map((r,i)=><p key={i}>{r.accepted?'✓':'◇'} #{i+1} · {r.positions.map(p=>p==='open'?'?':p.toUpperCase()).join(' / ')} · {t(conclusions[r.claim])} · {t(reasons[r.reason])} · {t(recovery[r.next])}</p>)}
      {!!s.reviews.length&&<p role="status">{s.completionHints!==null?t(['已归档。初判、来源分配、采用的记录和待核项均可复查。','Filed. Your initial judgment, assignments, evidence and outstanding checks are retained.']):t(['这份交接与已查材料尚有出入。核对两份附件的来源和下一项核查，再次提交。','This handover differs from the inspected records. Recheck both sources and the follow-up before refiling.'])}</p>}</section>
    <section className="workshop-panel"><h2>{t(['环环提示','Circure hints'])}</h2>{(identity?traceHints:controlHints).slice(0,s.hints).map(h=><p key={h[0]}>{t(h)}</p>)}{s.hints<3&&<button onClick={()=>send({type:'hint'})}>{t(['给我一层提示','Reveal one hint'])} ({s.hints}/3)</button>}</section></>}
    {error&&<p role="alert">{t(['存储不可用，本次操作暂存在当前页面。','Storage unavailable; this page retains your current session.'])}</p>}</div>;
}
