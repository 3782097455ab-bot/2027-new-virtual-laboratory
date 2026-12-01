import {useState} from 'react';
import {INQUIRIES,clueRead,collectClue,decideInquiry,inquiryAvailable,inquiryForNode,submitInquiry} from './investigation';
import {AREAS,type Area} from './worldMap';
import type {Journey} from './story';
import './inquiry.css';

export function InquiryPanel({state:s,onCommit,onTravel}:{state:Journey;onCommit:(s:Journey)=>void;onTravel:(area:Area,inquiry:string)=>void}){
 const [id,setId]=useState(()=>inquiryForNode(s.node)?.id??(typeof s.flags.trackedInquiry==='string'?s.flags.trackedInquiry:'lamp'));
 const [reading,setReading]=useState(''),[proof,setProof]=useState<string[]>([]),[answer,setAnswer]=useState(''),[feedback,setFeedback]=useState('');
 const q=INQUIRIES.find(q=>q.id===id)!,available=inquiryAvailable(s,q),item=q.clues.find(c=>c.id===reading);
 const solved=s.flags['solved_'+id]===true,decision=q.decisions.find(d=>d.id===s.flags['decision_'+id]);
 const select=(id:string)=>{setId(id);setReading('');setProof([]);setAnswer('');setFeedback('');};
 function submit(){
  const next=submitInquiry(s,id,answer,proof);onCommit(next);
  if(next.flags['solved_'+id])setFeedback('这两份材料能接上这个解释。');
  else{
   const a=q.answers.find(a=>a.id===answer);
   setFeedback(a?.id===q.answer?'你的解释还缺关键依据。再对一下这两份材料能证明到哪儿。':a?.reply.join('\n')??'先选一个解释。');
  }
 }
 return <div className="inquiry"><span className="gene-eyebrow">夜班调查册</span><h2>把线索放在一起</h2><div className="inquiry-tabs">{INQUIRIES.map((entry,i)=><button key={entry.id} disabled={!inquiryAvailable(s,entry)} aria-pressed={id===entry.id} onClick={()=>select(entry.id)}><small>{String(i+1).padStart(2,'0')}</small>{inquiryAvailable(s,entry)?entry.title:'尚未遇见的事'}<span>{s.flags['solved_'+entry.id]?'已核对':inquiryAvailable(s,entry)?'调查中':'尚未遇见'}</span></button>)}</div>
 {available&&<><h3>{q.title}</h3><p>{q.question}</p><div className="inquiry-clues">{q.clues.map(c=><button key={c.id} className={reading===c.id?'active':''} onClick={()=>{setReading(c.id);setFeedback('');}}><span>{clueRead(s,id,c.id)?'✓ 已读':'查看材料'}</span><strong>{c.name}</strong><small>{AREAS[c.area].name}</small></button>)}</div>
 {item&&<article className="inquiry-reader"><small>{AREAS[item.area].name} · {item.name}</small>{s.area===item.area?<> {item.lines.map((p,i)=><p key={i}>{p}</p>)}<button className="gene-choice" onClick={()=>{onCommit(collectClue(s,id,item.id));setReading('');}}>{clueRead(s,id,item.id)?'合上这份材料':'记下这条线索'}</button></>:<><p>这份材料在{AREAS[item.area].name}。到现场查看后会保留在调查册里。</p><button className="gene-primary" onClick={()=>onTravel(item.area,id)}>前往{AREAS[item.area].name}</button>{clueRead(s,id,item.id)&&<details><summary>翻看已记下的内容</summary>{item.lines.map((p,i)=><p key={i}>{p}</p>)}</details>}</>}</article>}
 {!solved?<section className="inquiry-deduction"><h3>你现在怎样解释？</h3><p className="gene-note">选一个解释，再选两份已经读过的材料作依据。第一次判断会留在你的页上，之后可以补证和改判。</p><div className="inquiry-answers">{q.answers.map(a=><button key={a.id} aria-pressed={answer===a.id} onClick={()=>setAnswer(a.id)}>{a.text}</button>)}</div><div className="inquiry-proof">{q.clues.filter(c=>clueRead(s,id,c.id)).map(c=><label key={c.id}><input type="checkbox" checked={proof.includes(c.id)} onChange={()=>setProof(p=>p.includes(c.id)?p.filter(id=>id!==c.id):p.length<2?[...p,c.id]:p)}/>{c.name}</label>)}</div><button className="gene-primary" disabled={!answer||proof.length!==2} onClick={submit}>把解释和证据交给大家</button>{feedback&&<p className="inquiry-feedback" role="status">{feedback}</p>}</section>:<section className="inquiry-resolution"><h3>接上之后</h3>{q.reveal.map((p,i)=><p key={i}>{p}</p>)}{!decision?<><h3>下一步由你安排</h3>{q.decisions.map(d=><button className="gene-choice" key={d.id} onClick={()=>onCommit(decideInquiry(s,id,d.id))}>{d.text}</button>)}</>:<><p className="inquiry-chosen">你的安排：{decision.text}</p>{decision.lines.map((p,i)=><p key={i}>{p}</p>)}</>}<details><summary>你当时怎样判断</summary><p>{s.judgments['inquiry_'+id]?.initial}</p><p>当时依据：{s.judgments['inquiry_'+id]?.initialEvidence}</p><p>后来核对：{s.judgments['inquiry_'+id]?.current}</p><p>依据：{s.judgments['inquiry_'+id]?.evidence}</p></details></section>}
 </>}{!available&&<p>先接着眼前的故事，遇到这件事后再来查看。</p>}<p className="gene-note">调查页会随剧情存入本机。看完可以关闭，回到记录员身边继续。</p></div>;
}
