import { useEffect, useRef, useState, type Ref, type RefObject } from 'react';
import { ArrowDown, ArrowLeft, ArrowUp, ArrowUpRight, BookOpen, Check, ChevronRight, CircleHelp, Dna, Expand, FlaskConical, Leaf, LoaderCircle, MessageCircle, Plus, Settings2, ShieldCheck, Square, Unplug, X } from 'lucide-react';
import './assistant.css';

type Citation = { id: string; title: string; source: string; location: string; excerpt: string; url: string | null };
type Message = { id: string; role: 'user' | 'assistant'; content: string; citations?: Citation[]; mode?: 'library' | 'model'; error?: boolean };
type Status = { configured: boolean; model: string; provider: string; baseUrl: string; documents: number; sources: { title: string; count: number }[] };
const EXPERIMENTS = ['菌株复苏与活化', '菌落观察与革兰氏染色', '质粒提取与电泳检测', 'GFP 目的片段胶回收', 'GFP 的 PCR 扩增', '载体与片段双酶切', '重组质粒连接', '感受态制备与转化', '克隆鉴定与表达验证'];
const TOPICS = [
  { id: 'all', label: '从一个问题开始', icon: MessageCircle, prompts: ['九个实验是怎样连成一门课的？', 'PCR 为什么需要引物？', '合成生物学和基因工程有什么关系？', '怎么回顾已经做过的步骤？'] },
  { id: 'synthetic', label: '合成生物学', icon: Leaf, prompts: ['什么是合成生物学？', 'DBTL 工程循环是什么意思？', 'GFP 为什么适合用作报告蛋白？', '合成生物学和基因编辑有什么区别？'] },
  { id: 'engineering', label: '基因工程', icon: Dna, prompts: ['什么是基因工程？', '质粒在基因工程中起什么作用？', '为什么要先酶切再连接？', '基因克隆和基因编辑是同一回事吗？'] },
  { id: 'guide', label: '使用与学习指南', icon: CircleHelp, prompts: ['怎么开始第一个实验？', '怎样重新开始当前实验？', '怎么切换中英文？', '本地问答和连接 AI 有什么区别？'] },
];
const PRESETS = [
  { name: 'DeepSeek', baseUrl: 'https://api.deepseek.com', model: 'deepseek-flash' },
  { name: '通义千问', baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1', model: 'qwen-plus' },
  { name: '本机 Ollama', baseUrl: 'http://127.0.0.1:11434/v1', model: '' },
  { name: '其他兼容服务', baseUrl: '', model: '' },
];
const AVATAR = './assistant/huanhuan.png';
const STORAGE = 'circure-assistant-conversation-v1';
const uid = () => crypto.randomUUID();
function readConversation(): Message[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(STORAGE) ?? '[]');
    return Array.isArray(value) ? value.filter((m): m is Message => Boolean(m && typeof m === 'object' && ['user', 'assistant'].includes(m.role) && typeof m.content === 'string')).slice(-40) : [];
  } catch { return []; }
}

function RichText({ text }: { text: string }) {
  return <div className="huan-rich-text">{text.split(/\n\s*\n/).map((block, i) => <p key={i}>{block.split('\n').map((line, j) => <span className="huan-rich-line" key={j}>{line.replace(/^#{1,4}\s*/, '').split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, k) => part.startsWith('**') ? <strong key={k}>{part.slice(2, -2)}</strong> : part.startsWith('`') ? <code key={k}>{part.slice(1, -1)}</code> : part)}</span>)}</p>)}</div>;
}

export function AssistantEntry({ buttonRef }: { buttonRef: Ref<HTMLButtonElement> }) {
  return (
    <button ref={buttonRef} type="button" className="lab-home-tool lab-home-assistant" aria-label="打开环环学习助手"
      data-no-translate onClick={() => window.dispatchEvent(new CustomEvent('circure:open-assistant', { detail: { view: 'dock' } }))}>
      <MessageCircle size={17} aria-hidden="true" /><span>环环</span>
    </button>
  );
}

function ConnectionDialog({ status, onClose, onConnected }: { status: Status | null; onClose: () => void; onConnected: () => void }) {
  const [preset, setPreset] = useState(status?.provider || 'DeepSeek');
  const [baseUrl, setBaseUrl] = useState(status?.baseUrl || PRESETS[0].baseUrl);
  const [model, setModel] = useState(status?.model || PRESETS[0].model);
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const dialog = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    dialog.current?.focus();
    return () => previous?.focus();
  }, []);
  async function connect(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const response = await fetch('/api/assistant/config', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ provider: preset, baseUrl, model, apiKey: key }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setKey(''); onConnected(); onClose();
    } catch (e) { setError(e instanceof Error ? e.message : '连接失败，请重试。'); }
    finally { setBusy(false); }
  }
  async function disconnect() {
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/assistant/config', { method: 'DELETE' });
      if (!response.ok) throw new Error('暂时无法断开，请重试。');
      onConnected(); onClose();
    } catch (e) { setError(e instanceof Error ? e.message : '操作失败，请重试。'); }
    finally { setBusy(false); }
  }
  return <div className="huan-modal-backdrop" onClick={event => { if (event.target === event.currentTarget && !busy) onClose(); }}>
    <div className="huan-connection" ref={dialog} role="dialog" aria-modal="true" aria-labelledby="huan-connection-title" tabIndex={-1} onKeyDown={event => trapFocus(event, dialog.current)}>
      <div className="huan-dialog-top"><span className="huan-small-icon"><Settings2 size={21} /></span><button type="button" aria-label="关闭连接设置" disabled={busy} onClick={onClose}><X size={19} /></button></div>
      <p className="huan-eyebrow">CONNECT YOUR OWN AI</p><h2 id="huan-connection-title">连接你的 AI</h2>
      <p className="huan-dialog-description">使用自己的模型服务，与环环展开更自由的讨论。课程资料会随问题一起提供给模型。</p>
      <form onSubmit={connect}>
        <label>模型服务<select aria-label="模型服务" value={preset} onChange={e => { const p = PRESETS.find(p => p.name === e.target.value)!; setPreset(p.name); setBaseUrl(p.baseUrl); setModel(p.model); setError(''); }}>{PRESETS.map(p => <option key={p.name}>{p.name}</option>)}</select></label>
        <label>服务地址<input aria-label="服务地址" type="url" required value={baseUrl} onChange={e => setBaseUrl(e.target.value)} placeholder="https://服务商地址/v1" autoComplete="off" /></label>
        <label>模型名称<input aria-label="模型名称" required value={model} onChange={e => setModel(e.target.value)} placeholder="填写服务商提供的模型名" autoComplete="off" /></label>
        <label>API 密钥 {preset === '本机 Ollama' && <small>（通常可留空）</small>}<input aria-label="API 密钥" type="password" required={preset !== '本机 Ollama'} value={key} onChange={e => setKey(e.target.value)} placeholder="仅用于本次会话" autoComplete="off" spellCheck={false} /></label>
        <div className="huan-key-note"><ShieldCheck size={17} /><span>密钥保存在服务端会话内存中，不写入网页存储或项目文件。服务重启后需要重新连接。</span></div>
        {error && <p className="huan-error" role="alert">{error}</p>}
        <button className="huan-primary" type="submit" disabled={busy}>{busy ? <><LoaderCircle size={17} className="huan-spin" /> 正在测试连接…</> : <><Check size={17} /> 测试并连接</>}</button>
        {status?.configured && <button type="button" className="huan-disconnect" disabled={busy} onClick={disconnect}><Unplug size={15} /> 断开当前服务</button>}
      </form>
      <p className="huan-compatibility">支持 Chat Completions 兼容接口。没有 API 也可以使用本地课程资料问答。</p>
    </div>
  </div>;
}

function trapFocus(event: React.KeyboardEvent, root: HTMLElement | null) {
  if (event.key !== 'Tab' || !root) return;
  const nodes = [...root.querySelectorAll<HTMLElement>('button:not([disabled]), input, select, textarea, a[href], summary, [tabindex="0"]')].filter(el => el.offsetParent !== null);
  if (!nodes.length) return;
  if (event.shiftKey && (document.activeElement === nodes[0] || document.activeElement === root)) { event.preventDefault(); nodes.at(-1)?.focus(); }
  else if (!event.shiftKey && document.activeElement === nodes.at(-1)) { event.preventDefault(); nodes[0].focus(); }
}

export function Assistant({ experimentId, catalogLauncher }: {
  experimentId: string | null;
  catalogLauncher?: RefObject<HTMLButtonElement | null>;
}) {
  const [view, setView] = useState<'closed' | 'dock' | 'full'>(() => new URLSearchParams(window.location.search).has('assistant') ? 'full' : 'closed');
  const [settings, setSettings] = useState(false);
  const [messages, setMessages] = useState<Message[]>(readConversation);
  const [status, setStatus] = useState<Status | null>(null);
  const [mode, setMode] = useState<'library' | 'model'>('library');
  const [topic, setTopic] = useState('all');
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [connectionError, setConnectionError] = useState('');
  const [showScroll, setShowScroll] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const shell = useRef<HTMLDivElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const scrollArea = useRef<HTMLDivElement>(null);
  const number = Number(String(experimentId ?? '').replace(/\D/g, ''));
  const selected = TOPICS.find(item => item.id === topic) ?? TOPICS[0];
  const prompts = topic.startsWith('exp') ? [`实验${topic.slice(3)}主要学什么？`, `实验${topic.slice(3)}的原理是什么？`, '这一步和后面的实验有什么关系？'] : selected.prompts;

  async function refreshStatus() {
    try {
      const response = await fetch('/api/assistant/status');
      if (!response.ok) throw new Error();
      const value: Status = await response.json(); setStatus(value); setMode(value.configured ? 'model' : 'library'); setConnectionError('');
    } catch { setConnectionError('问答服务暂未连接，请通过开发服务打开实验室。'); }
  }
  useEffect(() => { void refreshStatus(); const open = (event: Event) => setView((event as CustomEvent<{view?: 'dock' | 'full'}>).detail?.view ?? 'full'); window.addEventListener('circure:open-assistant', open); return () => { window.removeEventListener('circure:open-assistant', open); abort.current?.abort(); }; }, []);
  useEffect(() => { try { localStorage.setItem(STORAGE, JSON.stringify(messages.slice(-40))); } catch { /* Restricted browser storage still permits the current conversation. */ } }, [messages]);
  useEffect(() => { if (view !== 'closed') { void refreshStatus(); setTimeout(() => textarea.current?.focus(), 100); } }, [view]);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [messages, busy]);
  useEffect(() => {
    if (view === 'closed') return;
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault(); event.stopPropagation();
      if (settings) setSettings(false); else close();
    };
    window.addEventListener('keydown', escape, true);
    return () => window.removeEventListener('keydown', escape, true);
  }, [view, settings]);
  function close() { setView('closed'); setTimeout(() => (catalogLauncher?.current ?? launcher.current)?.focus(), 0); }
  function clear() { abort.current?.abort(); setBusy(false); setMessages([]); setInput(''); textarea.current?.focus(); }
  async function send(value = input) {
    if (!value.trim() || busy) return;
    const user: Message = { id: uid(), role: 'user', content: value.trim().slice(0, 4000) };
    const history = [...messages, user]; setMessages(history); setInput(''); setBusy(true);
    const controller = new AbortController(); abort.current = controller;
    const stepTitle = document.querySelector('[aria-current="step"] .lab-step__title')?.textContent ?? '';
    try {
      const response = await fetch('/api/assistant/chat', { method: 'POST', signal: controller.signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: history.filter(m => !m.error).slice(-12).map(m => ({ role: m.role, content: m.content.slice(0, 2400) })), mode, context: { experimentId: topic.startsWith('exp') ? topic : experimentId, stepTitle } }) });
      const value = await response.json();
      if (!response.ok) throw new Error(value.error || '暂时无法回答，请重试。');
      setMessages(current => [...current, { id: uid(), role: 'assistant', content: value.answer, citations: value.citations, mode: value.mode }]);
    } catch (error) {
      if (!controller.signal.aborted) setMessages(current => [...current, { id: uid(), role: 'assistant', content: error instanceof Error ? error.message : '网络连接中断，请重试。', error: true }]);
    } finally { if (abort.current === controller) { setBusy(false); abort.current = null; } }
  }

  return <div className="huan-root" data-no-translate>
    {view === 'closed' && !catalogLauncher && <button ref={launcher} type="button" className="huan-launcher" aria-label="打开环环学习助手" onClick={() => setView('dock')}><span className="huan-launcher-hint">有问题，问环环</span><img src={AVATAR} alt="环环，实验室学习伙伴" /><span className="huan-launcher-bubble"><MessageCircle size={17} /></span></button>}
    {view !== 'closed' && <div className={`huan-shell huan-shell--${view}`} ref={shell} role="dialog" aria-modal={view === 'full'} aria-label="环环学习助手" onKeyDown={event => { if (view === 'full' && !settings) trapFocus(event, shell.current); }}>
      <header className="huan-header"><div className="huan-header-brand">{view === 'full' ? <button type="button" className="huan-back" onClick={close}><ArrowLeft size={18} /> 返回实验室</button> : <img src={AVATAR} alt="" />}<span><strong>环环<span>学习伙伴</span></strong><small>CirCure · Ask, explore, understand.</small></span></div><div className="huan-header-actions"><button type="button" className="huan-connect-button" onClick={() => setSettings(true)}><span className={status?.configured ? 'is-connected' : ''} />{status?.configured ? '我的 AI 已连接' : '连接我的 AI'}<Settings2 size={15} /></button>{view === 'dock' && <button type="button" className="huan-icon" aria-label="展开独立问答页面" onClick={() => setView('full')}><Expand size={17} /></button>}<button type="button" className="huan-icon" aria-label="关闭学习助手" onClick={close}><X size={19} /></button></div></header>
      <div className="huan-layout">
        {view === 'full' && <aside className="huan-sidebar"><div className="huan-sidebar-title"><span className="huan-dna-mark"><Dna size={24} /></span><span>问题，让理解发生。<small>YOUR LEARNING NOTEBOOK</small></span></div><button className="huan-new-chat" type="button" onClick={clear}><Plus size={17} /> 开启新对话</button><p className="huan-section-label">一起探索</p><nav aria-label="问答主题">{TOPICS.map(item => <button key={item.id} type="button" aria-pressed={topic === item.id} className={topic === item.id ? 'is-active' : ''} onClick={() => setTopic(item.id)}><item.icon size={17} />{item.label}<ChevronRight size={13} /></button>)}</nav><p className="huan-section-label huan-experiment-label">九个实验，一条路线</p><nav className="huan-experiments" aria-label="九实验问答范围">{EXPERIMENTS.map((name, i) => <button key={name} type="button" className={topic === `exp${i + 1}` ? 'is-active' : ''} aria-pressed={topic === `exp${i + 1}`} onClick={() => setTopic(`exp${i + 1}`)}><span>{String(i + 1).padStart(2, '0')}</span>{name}</button>)}</nav><div className="huan-sidebar-foot"><BookOpen size={17} /><span>以课程资料为起点<small>把操作与原理连起来</small></span></div></aside>}
        <main className="huan-main">
          <div className="huan-conversation-bar"><span><span className="huan-live-dot" />{topic.startsWith('exp') ? `实验 ${topic.slice(3)} · ${EXPERIMENTS[Number(topic.slice(3)) - 1]}` : number ? `正在陪伴你学习实验 ${number}` : '每一个问题，都可以从这里开始'}</span><div className="huan-mode-switch" aria-label="回答方式"><button type="button" className={mode === 'library' ? 'is-active' : ''} onClick={() => setMode('library')}>课程资料</button><button type="button" className={mode === 'model' ? 'is-active' : ''} onClick={() => status?.configured ? setMode('model') : setSettings(true)}>我的 AI</button></div></div>
          <div className="huan-chat-scroll" ref={scrollArea} onScroll={() => { const el = scrollArea.current; if (el) setShowScroll(el.scrollHeight - el.scrollTop - el.clientHeight > 180); }}>
            {!messages.length ? <div className="huan-welcome"><div className="huan-mascot-stage"><span className="huan-orbit huan-orbit-one" /><span className="huan-orbit huan-orbit-two" /><span className="huan-mascot-caption">A LITTLE CURIOSITY, A BIG DISCOVERY.</span><img src={AVATAR} alt="环环，带着DNA环的小精灵" /><span className="huan-specimen-tag">GFP · PLASMID · CURIOSITY</span></div><p className="huan-eyebrow">HELLO, CURIOUS MIND</p><h1>你好，我是环环。<br /><span>一起把实验弄明白。</span></h1><p className="huan-welcome-copy">从第一次认识质粒，到理解基因如何表达。<br />关于实验、原理和生命科学，我们慢慢聊。</p><div className="huan-prompts">{prompts.map((question, i) => <button type="button" key={question} onClick={() => void send(question)}><span>{[<FlaskConical size={17} />, <Dna size={17} />, <Leaf size={17} />, <CircleHelp size={17} />][i % 4]}</span>{question}<ArrowUpRight size={15} /></button>)}</div></div> : <div className="huan-messages">{messages.map(message => <article key={message.id} className={`huan-message huan-message--${message.role}${message.error ? ' huan-message--error' : ''}`}><div className="huan-message-avatar">{message.role === 'assistant' ? <img src={AVATAR} alt="环环" /> : <span>你</span>}</div><div className="huan-message-body"><div className="huan-message-meta">{message.role === 'assistant' ? <><strong>环环</strong><span>{message.error ? '请求未完成' : message.mode === 'model' ? status?.model || '我的 AI' : '本地课程资料'}</span></> : <strong>我的问题</strong>}</div><RichText text={message.content} />{message.citations && message.citations.length > 0 && <div className="huan-citations"><span><BookOpen size={12} /> 回答参考</span>{message.citations.map((source, i) => <details key={`${source.id}-${i}`}><summary>[{i + 1}] {source.title}<ChevronRight size={12} /></summary><p className="huan-citation-source">{source.source}{source.location && ` · ${source.location}`}</p><p>{source.excerpt}</p>{source.url && /^https:\/\//.test(source.url) && <a href={source.url} target="_blank" rel="noreferrer">查看原始资料 <ArrowUpRight size={12} /></a>}</details>)}</div>}</div></article>)}{busy && <article className="huan-message huan-message--assistant"><div className="huan-message-avatar"><img src={AVATAR} alt="" /></div><div className="huan-message-body huan-thinking" role="status"><span /><span /><span />{mode === 'model' ? '环环正在整理思路…' : '正在翻阅课程资料…'}</div></article>}</div>}
            <div ref={end} />
          </div>
          {showScroll && <button type="button" className="huan-scroll-bottom" aria-label="滚动到最新消息" onClick={() => end.current?.scrollIntoView({ behavior: 'smooth' })}><ArrowDown size={17} /></button>}
          <div className="huan-composer-wrap">{connectionError && <p className="huan-error" role="alert">{connectionError}<button type="button" onClick={() => void refreshStatus()}>重试</button></p>}<form className="huan-composer" onSubmit={event => { event.preventDefault(); void send(); }}><textarea ref={textarea} aria-label="向环环提问" value={input} maxLength={4000} rows={2} placeholder={number ? `关于实验 ${number}，有什么想问的？` : '问一个问题，或分享你刚刚发现的疑惑…'} onChange={event => setInput(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); void send(); } }} /><div className="huan-composer-bottom"><span><BookOpen size={13} />{mode === 'model' ? '结合课程资料回答' : '本地资料问答 · 无需 API'}</span>{busy ? <button type="button" className="huan-send" aria-label="停止回答" onClick={() => { abort.current?.abort(); setBusy(false); }}><Square size={15} /></button> : <button className="huan-send" type="submit" disabled={!input.trim() || Boolean(connectionError)} aria-label="发送问题"><ArrowUp size={19} /></button>}</div></form><div className="huan-composer-note"><span>Enter 发送 · Shift + Enter 换行</span><span>学习解释需结合课程核对</span></div></div>
        </main>
        {view === 'full' && <aside className="huan-source-sidebar"><p className="huan-eyebrow">GROUNDED IN YOUR COURSE</p><h2>有出处的好奇心</h2><p>从课程出发，让每个回答都能找到依据。</p><div className="huan-source-stack"><div><span>01</span><BookOpen size={20} /><strong>九个实验的课程资料</strong><p>实验目的、操作流程、仪器试剂和复习问题。</p></div><div><span>02</span><Dna size={20} /><strong>生命科学基础</strong><p>合成生物学、基因工程及它们之间的联系。</p></div><div><span>03</span><CircleHelp size={20} /><strong>实验室使用指南</strong><p>学习路线、界面操作与常见问题。</p></div></div><div className="huan-source-foot"><span>{status?.documents ?? '—'}<small>条可检索资料</small></span><p>包含新补充的实验 PPT。<br />回答下方可以展开查看来源。</p></div><div className="huan-mode-note"><Leaf size={18} /><strong>{mode === 'model' ? '你的模型，课程的陪伴' : '先从已有知识出发'}</strong><p>{mode === 'model' ? '模型会收到与你的问题相关的资料片段，帮助把实验和原理联系起来。' : '当前直接检索与展示课程资料。连接自己的模型后，可以进行更开放的对话。'}</p></div></aside>}
      </div>
      {settings && <ConnectionDialog status={status} onClose={() => setSettings(false)} onConnected={() => void refreshStatus()} />}
    </div>}
  </div>;
}
