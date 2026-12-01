import { useEffect, useRef, useState } from 'react';
import notes from '../../server/workshop-notes.json';
import type { Language, Outcome, Route } from './construction';

type Props = { language: Language; observed: Outcome; prediction: Outcome; route: Route; batch: string; onHelp: () => void };

export function WorkshopHelp({ language, observed, prediction, route, batch, onHelp }: Props) {
  const [open, setOpen] = useState(false), [configured,setConfigured] = useState(false);
  const [reply,setReply] = useState(''), [failed,setFailed] = useState(false), [busy,setBusy] = useState(false);
  const request = useRef<AbortController | null>(null);
  const zh = language === 'zh';
  useEffect(() => {
    const c = new AbortController();
    fetch('/api/assistant/status',{signal:c.signal}).then(r=>r.ok?r.json():null)
      .then(data=>{if(!c.signal.aborted)setConfigured(data?.configured===true);}).catch(()=>{});
    return ()=>{c.abort();request.current?.abort();};
  },[]);
  useEffect(()=>{request.current?.abort();setBusy(false);setReply('');setFailed(false);},[language,observed,prediction]);
  async function explain() {
    const c = new AbortController(); request.current=c;
    setBusy(true);setFailed(false);
    try {
      const res=await fetch('/api/assistant/chat',{method:'POST',signal:c.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({
        mode:'model',messages:[{role:'user',content:zh?'请解释我已核查的这次示意结果。':'Explain the diagram result I have already checked.'}],
        context:{ workshop:'construction',observed,prediction,route,language },
      })});
      if(!res.ok) throw new Error('unavailable');
      const response=await res.json();
      if(!c.signal.aborted){setReply(response.mode==='model'?response.answer:'');setFailed(response.mode!=='model');}
    } catch { if(!c.signal.aborted)setFailed(true); }
    finally { if(!c.signal.aborted)setBusy(false); }
  }
  return <div><button aria-expanded={open} onClick={()=>{if(!open)onHelp();setOpen(!open);}}>
    {zh?'解释这次现象':'Explain this observation'}</button>
    {open && <div><p>{batch} · {notes[observed][language]}</p>
      <small>{zh?'资料 1 · 修配工坊本批图谱、片段索引与接口记录':'Source 1 · this batch’s map, insert index and interface records'}</small>
      {configured && <button disabled={busy} onClick={explain}>{busy?(zh?'环环正在阅读记录…':'Reading the record…'):(zh?'请已连接的模型解释':'Ask the connected model')}</button>}
      {reply && <p>{reply}</p>}
      {failed && <p role="status">{zh?'模型服务暂不可用，已显示本地课程解释。':'The model is unavailable. The local course explanation is shown.'}</p>}
    </div>}</div>;
}

