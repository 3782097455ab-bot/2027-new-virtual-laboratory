import { useEffect, useRef, useState } from 'react';
import { ConstructView } from './ConstructView';
import { WorkshopHelp } from './WorkshopHelp';
import { advance, cases, changedCondition, evidenceFor, interfacesOf, restore, simulate, storageKey, task, verified } from './construction';
import type { Action, CaseId, Change, Direction, Evidence, Insert, Language, Mode, Origin, Outcome } from './construction';
import './workshop.css';

type Props = { origin: Origin; language: Language; onLanguage: () => void; onClose: () => void };
const titles = {
  orientation: ['陈列柜的交接图', 'The display cabinet handover'],
  empty: ['标本柜的片段索引', 'The archive insert index'],
  interfaces: ['两份接口登记单', 'Two interface records'],
};
const outcomeLabels = {
  forward: ['闭合 · 箭头向右', 'Closed · arrow right'],
  reverse: ['闭合 · 箭头向左', 'Closed · arrow left'],
  empty: ['闭合 · 无插入', 'Closed · no insert'],
  open: ['未闭合', 'Open map'],
};
const sourceLabels = {
  story: ['剧情交接批', 'Story handover'], course: ['课程练习批', 'Course exercise'],
  challenge: ['独立演练批', 'Challenge batch'], class: ['课堂起始资料', 'Class packet'], demo: ['演示资料', 'Demo packet'],
};
const evidenceLabels = {
  ends: ['左右接口记录', 'Left and right interface record'], index: ['产物片段索引', 'Product insert index'],
  arrow: ['产物方向图谱', 'Product orientation map'], glow: ['旧展示照片', 'Archived exhibition photo'],
};
const modeLabels = { guided: ['引导任务', 'Guided task'], explore: ['自由比较', 'Free comparison'], check: ['独立检查', 'Independent check'] };
const stageLabels = [['分开观察', 'Inspect parts'], ['对齐', 'Align'], ['比较接口', 'Compare interfaces'], ['读取图谱', 'Read map']];
const changeLabels = {insert:['更换或加入片段','Changed the insert'],direction:['调整原片段方向','Turned the same insert'],both:['更换片段并调整方向','Changed the insert and direction']};
const evidenceIds = Object.keys(evidenceLabels) as Evidence[];
const outcomeIds = Object.keys(outcomeLabels) as Outcome[];
const modes = Object.keys(modeLabels) as Mode[];

export default function ConstructionWorkshop(props: Props) {
  const { origin, language, onClose, onLanguage } = props;
  const t = (zh: string, en: string) => language === 'zh' ? zh : en;
  const dialog = useRef<HTMLDialogElement>(null);
  const navKey = ['circure.construct.location', origin.route, origin.run || 'local', origin.batch || 'example'].join('/');
  const [place, setPlace] = useState<{ id: CaseId; mode: Mode }>(() => {
    if(origin.assignment && cases.some(id=>id===origin.assignment))return {id:origin.assignment as CaseId,mode:origin.assignmentMode||'guided'};
    try {
      const p = JSON.parse(localStorage.getItem(navKey) || '{}');
      if (p && cases.includes(p.id) && modes.includes(p.mode)) return { id: p.id, mode: p.mode };
    } catch { /* Default to the received work order. */ }
    return { id: 'orientation', mode: origin.route === 'challenge' ? 'check' : 'guided' };
  });
  useEffect(() => {
    const el = dialog.current;
    if (el && !el.open) el.showModal();
    return () => el?.close();
  }, []);
  function navigate(id: CaseId, mode: Mode) {
    const p = { id, mode };
    setPlace(p);
    try { localStorage.setItem(navKey, JSON.stringify(p)); } catch { /* Task remains usable in memory. */ }
  }
  const tr = (pair: string[]) => pair[language === 'zh' ? 0 : 1];
  return <dialog ref={dialog} className="workshop" data-no-translate aria-labelledby="construct-name"
    onCancel={e => { e.preventDefault(); onClose(); }}
    onKeyDown={e => e.stopPropagation()}>
    <header className="workshop-head"><div><small>{tr(sourceLabels[origin.route])} / {t('修配工坊', 'Repair workshop')}</small>
      <h1 id="construct-name">{t('接成了什么？', 'What did we assemble?')}</h1></div>
      <div><button onClick={onLanguage}>{language === 'zh' ? 'English' : '中文'}</button>
      <button onClick={onClose}>{t('返回原处', 'Return')}</button></div></header>
    <nav className="workshop-nav" aria-label={t('案例与模式', 'Case and mode')}>
      <label>{t('工单', 'Work order')} <select disabled={!!origin.assignment} value={place.id} onChange={e => navigate(e.target.value as CaseId, place.mode)}>
        {cases.map(id => <option value={id} key={id}>{tr(titles[id])}</option>)}</select></label>
      <div>{modes.map(mode => <button disabled={!!origin.assignment} key={mode} aria-pressed={place.mode === mode} onClick={() => navigate(place.id, mode)}>{tr(modeLabels[mode])}</button>)}</div>
    </nav>
    <WorkOrder key={storageKey(origin, place.id, place.mode)} {...props} {...place} />
  </dialog>;
}

function WorkOrder({ origin, language, id, mode }: Props & { id: CaseId; mode: Mode }) {
  const t = (zh: string, en: string) => language === 'zh' ? zh : en;
  const tr = (pair: string[]) => pair[language === 'zh' ? 0 : 1];
  const key = storageKey(origin, id, mode);
  const [record, setRecord] = useState(() => {
    let raw: string | null = null;
    try { raw = localStorage.getItem(key); } catch { /* In-memory session. */ }
    return restore(raw, id, mode);
  });
  const ref = useRef(record);
  const [noStorage, setNoStorage] = useState(false);
  const [claim, setClaim] = useState<Outcome | ''>(''), [proof, setProof] = useState<Evidence | ''>('');
  const [note, setNote] = useState('');
  const [change, setChange] = useState<Change | ''>(''), [changeError, setChangeError] = useState(false);
  const s = record.state, spec = task(id, mode), last = s.attempts[s.attempts.length - 1];
  const [frame, setFrame] = useState(last && !s.editing ? 3 : 0), [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      if (frame < 3) setFrame(frame + 1);
      if (frame >= 2) setPlaying(false);
    }, 540);
    return () => clearTimeout(timer);
  }, [playing, frame]);
  function send(a: Action) {
    const current = ref.current;
    const next = advance(current.state, a, id, mode);
    if (next === current.state) return;
    const updated = { state: next, actions: [...current.actions, a] };
    ref.current = updated; setRecord(updated);
    try { localStorage.setItem(key, JSON.stringify(updated.actions)); } catch { setNoStorage(true); }
    if (a.type === 'run' || a.type === 'revise') {
      setFrame(a.type === 'run' ? 3 : 0); setPlaying(false);
      setClaim(''); setProof(''); setNote(''); setChange(''); setChangeError(false);
    }
  }
  const socket = interfacesOf(spec.socket, spec.target);
  const ends = s.config.insert === 'none' ? null : interfacesOf(s.config.insert, s.config.direction);
  const batch = spec.id + '/' + origin.route + (origin.batch ? '/' + origin.batch : '');
  const result = simulate(id, mode, s.config);
  const editable = s.editing && (mode === 'explore' || !!last);
  const unchanged = !!last && s.config.direction === last.config.direction && s.config.insert === last.config.insert;
  const currentResult = !s.editing && last;
  const hintText = [
    t('先找工单箭头，然后查本批图谱。旧照片来自另一批。', 'Locate the order arrow, then check this batch’s map. The archived photo belongs to another batch.'),
    t('分别比较左右接口，再在片段索引里找 GFP。最后把产物箭头与工单重叠比较。', 'Compare both interfaces, look for GFP in the insert index, then compare the product arrow with the order.'),
    t('本模型中接口相容才可能闭合；闭合的图谱可以缺少片段，也可以带相反方向的片段。用当前批次的对应记录说明判断。', 'In this model compatible interfaces permit closure. A closed product can lack an insert or contain a reversed insert. Cite the corresponding batch record.'),
  ];
  const which = (value: Direction) => value === 'forward' ? '→' : '←';
  const insertName = (i: Insert) => i === 'none' ? t('无片段', 'No insert') : i === 'twin' ? 'GFP ○○' : 'GFP ○△';
  function mapText() {
    if (!currentResult || frame < 3) return t('正在查看配置', 'Configuration view');
    if (result === 'open') return t('载体两端断开｜无闭合产物', 'Open backbone | no closed product');
    if (result === 'empty') return t('闭合环｜片段索引为空', 'Closed ring | insert index empty');
    return t('闭合环', 'Closed ring') + ' | GFP ' + which(result);
  }
  return <div className="workshop-body"><section className="workshop-brief">
    <div><small>{batch}</small><h2>{tr(titles[id])}</h2>
      <p>{t('交付目标：闭合的图谱含一个 GFP 标记，箭头按订单指向', 'Order: a closed map containing one GFP marker pointing')} <b>{which(spec.target)}</b></p>
      <p>{mode === 'explore' ? t('自由挑选配置并比较结果。要留下修订记录，请先核查一次偏离工单的产物。', 'Compare any configurations. To record a revision, first inspect a product that differs from the order.') :
        t('先预测并核查收到的那份交接材料，再改动条件完成工单。', 'Predict and inspect the received handover first. Then revise the parts to fulfil the order.')}</p></div>
    <details><summary>{t('材料来路与模型说明', 'Material provenance and model')}</summary>
      <p>{tr(sourceLabels[origin.route])} · {batch} · {t('载体来自本工单留档的示意库存，GFP 为课程示意片段。', 'The backbone comes from this order’s diagram inventory. GFP is a course marker.')}</p>
      {origin.batch && <p>{origin.batch === 'backup' ? t('剧情交接采用浅湾备份。', 'The story handover uses the bay backup.') : t('剧情交接采用本轮登记材料。', 'The story handover uses the registered current material.')}</p>}
      <p>{t('来源：本项目实验 6、7 的概念与本工单原创示意数据。○、△ 只表达本例的接口关系；箭头以工单的读图方向为准。图谱说明连接关系，表达状态需要独立观察。', 'Source: course concepts from experiments 6 and 7 with original illustrative data. Symbols encode compatibility within this case. Arrows use the drawing’s reference direction. An assembly map describes connections; expression requires separate observation.')}</p></details></section>
    <div className="workshop-grid"><section className="workshop-panel"><h2>{t('交接材料', 'Handover parts')}</h2>
      <p>{t('载体接口（左 / 右）', 'Backbone sockets (left / right)')} <b>{socket.join(' / ')}</b></p>
      <label>{t('片段', 'Insert')}<select aria-label={t('片段', 'Insert')} disabled={!editable} value={s.config.insert}
        onChange={e => send({ type: 'edit', insert: e.target.value as Insert, direction: s.config.direction })}>
        {(['none','twin','split'] as const).map(i => <option value={i} key={i}>{insertName(i)}</option>)}</select></label>
      <label>{t('方向', 'Direction')}<select aria-label={t('方向', 'Direction')} disabled={!editable || !ends} value={s.config.direction}
        onChange={e => send({ type: 'edit', insert: s.config.insert, direction: e.target.value as Direction })}>
        <option value="forward">→</option><option value="reverse">←</option></select></label>
      <p>{t('片段接口（左 / 右）', 'Insert interfaces (left / right)')} <b>{ends?.join(' / ') ?? '—'}</b></p>
      <label>{t('我的预测', 'My prediction')}<select value={s.prediction || ''} disabled={!s.editing} onChange={e => send({ type: 'predict', value: e.target.value as Outcome })}>
        <option value="" disabled>{t('选择预期结果', 'Choose an expected result')}</option>{outcomeIds.map(o => <option key={o} value={o}>{tr(outcomeLabels[o])}</option>)}</select></label>
      {s.editing && <button className="ws-primary" disabled={!s.prediction || unchanged} onClick={() => send({type:'run'})}>{t('运行示意组装', 'Run assembly')}</button>}
      {s.editing && unchanged && <p>{t('改动一个条件，再预测修订后的结果。', 'Change one condition, then predict the revised result.')}</p>}
    </section><section className="workshop-panel workshop-map"><h2>{t('构建图谱', 'Assembly map')}</h2>
      <ConstructView config={s.config} result={result} frame={s.editing ? 0 : frame} label={mapText()} />
      <p aria-live="polite"><strong>{mapText()}</strong></p>
      {currentResult && <><label>{tr(stageLabels[frame])}<input aria-label={t('图谱回看', 'Map playback')} type="range" min="0" max="3" value={frame}
        onChange={e => { setPlaying(false); setFrame(Number(e.target.value)); }} /></label>
      <div className="ws-buttons"><button disabled={frame === 0} onClick={() => { setPlaying(false); setFrame(frame - 1); }}>← {t('上一步','Back')}</button>
        <button onClick={() => { if (frame === 3) setFrame(0); setPlaying(!playing); }}>{playing ? t('暂停','Pause') : t('播放','Play')}</button>
        <button disabled={frame === 3} onClick={() => { setPlaying(false); setFrame(frame + 1); }}>{t('下一步','Next')} →</button></div></>}
    </section></div>
    {currentResult && <section className="workshop-panel"><h2>{t('核查与交接', 'Inspection and handover')}</h2>
      <div className="ws-evidence">{evidenceIds.map(e => <div key={e}><small>{tr(evidenceLabels[e])}</small><strong>{
        e === 'ends' ? (ends ? socket.map((v,i) => v === ends[i] ? '✓' : '×').join(' / ') : t('无插入接口', 'No insert interfaces')) :
        e === 'index' ? (result === 'empty' ? '∅' : result === 'open' ? t('无闭合产物', 'No closed product') : 'GFP × 1') :
        e === 'arrow' ? (result === 'forward' || result === 'reverse' ? which(result) : '—') : t('来源：上一批', 'Source: prior batch')
      }</strong></div>)}</div>
      {!verified(last) ? <><div className="ws-inputs"><label>{t('我的判断','My conclusion')}<select value={claim} onChange={e=>setClaim(e.target.value as Outcome)}>
        <option value="">{t('选择判断','Select conclusion')}</option>{outcomeIds.map(o=><option value={o} key={o}>{tr(outcomeLabels[o])}</option>)}</select></label>
        <label>{t('直接支持判断的记录','Direct supporting evidence')}<select value={proof} onChange={e=>setProof(e.target.value as Evidence)}>
          <option value="">{t('选择材料','Select record')}</option>{evidenceIds.map(e=><option value={e} key={e}>{tr(evidenceLabels[e])}</option>)}</select></label></div>
        <label>{t('交接备注（可选）', 'Handover note (optional)')}<input maxLength={500} value={note} onChange={e=>setNote(e.target.value)} /></label>
        {s.attempts.length > 1 && <label>{t('与上一次相比，我改动了', 'What I changed since the last run')}<select value={change} onChange={e=>{setChange(e.target.value as Change);setChangeError(false);}}>
          <option value="">{t('选择改动','Select change')}</option>{(Object.keys(changeLabels) as Change[]).map(c=><option key={c} value={c}>{tr(changeLabels[c])}</option>)}</select></label>}
        {changeError && <p role="status">{t('再比较记录中两次使用的片段和箭头。','Compare the insert and arrow in your last two records.')}</p>}
        <button disabled={!claim || !proof || (s.attempts.length > 1 && !change)} onClick={()=>{
          if (s.attempts.length > 1 && change !== changedCondition(s.attempts[s.attempts.length-2].config,last.config)) { setChangeError(true); return; }
          if(claim && proof) send({type:'review',claim,evidence:proof,note,change:change || undefined});
        }}>{t('核对并记录','Check and record')}</button>
        {last.reviews.length > 0 && <p role="status">{t('这组判断与依据还不能共同解释本批观察。重新对照图谱与材料来源。','This conclusion and record do not jointly explain the observation. Recheck the map and batch source.')}</p>}</> :
        <><p role="status">{s.saved ? t('工单已交接。下方记录保留了原始判断和修订依据。','Handover complete. The log retains your initial conclusion and revision evidence.') :
          t('判断与所选证据一致。改动配置，再与本次结果比较。','Your conclusion fits its evidence. Revise the configuration and compare outcomes.')}</p>
          <button onClick={()=>send({type:'revise'})}>{t('修改配置','Revise configuration')}</button></>}
    </section>}
    <section className="workshop-panel"><h2>{t('环环提示', 'Circure hints')}</h2>
      {currentResult && verified(currentResult) && <WorkshopHelp key={s.attempts.length} language={language} route={origin.route} batch={batch}
        observed={currentResult.result} prediction={currentResult.prediction} onHelp={()=>send({type:'explain'})} />}
      {hintText.slice(0,s.hints).map((hint,i)=><p key={i}>{i+1}. {hint}</p>)}
      {s.hints < 3 && <button onClick={()=>send({type:'hint'})}>{t('给我一层提示','Reveal one hint')} ({s.hints}/3)</button>}
      {s.hints > 0 && <small>{t('依据：本工单的接口规则与实验 6、7 的构建图谱说明。','Source: this order’s interface rules and the map notes in experiments 6 and 7.')}</small>}</section>
    <section className="workshop-panel"><h2>{t('本批操作记录','Batch history')}</h2>
      {s.attempts.length === 0 && <p>{t('运行一次组装后，这里会出现你的预测和实际观察。','Run the assembly to record your prediction and observation here.')}</p>}
      {s.saved && <p>{s.completionHints ? t('完成时已用提示层数','Hint levels used at completion') + ' · ' + s.completionHints : t('完成时未用分层提示','Completed without tiered hints')}{s.completionExplained && t(' · 已查看现象解释',' · Observation explanation consulted')}</p>}
      {s.attempts.map((a,i)=><article className="ws-log" key={i}><strong>#{i+1} · {insertName(a.config.insert)} {a.config.insert !== 'none' && which(a.config.direction)}</strong>
        {a.reviews.some(r=>r.change) && i>0 && <p>{t('修订依据','Revision')} · {tr(changeLabels[changedCondition(s.attempts[i-1].config,a.config)])}</p>}
        <p>{t('预测','Prediction')} · {tr(outcomeLabels[a.prediction])}　{t('观察','Observation')} · {tr(outcomeLabels[a.result])}</p>
        {a.reviews.map((r,j)=><p key={j}>{j === 0 ? t('初判','Initial claim') : t('改判','Revised claim')} · {tr(outcomeLabels[r.claim])} / {tr(evidenceLabels[r.evidence])} {r.claim === a.result && r.evidence === evidenceFor(a.result) ? '✓' : '◇'} {r.note}</p>)}</article>)}
      {noStorage && <p role="alert">{t('浏览器存储不可用；此记录仅在当前打开的工单中保留。','Browser storage unavailable. This record is kept in this open order only.')}</p>}
    </section></div>;
}

