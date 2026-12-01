import { ArrowLeft, ArrowUpRight, Check, Copy, Glasses, MousePointer2 } from 'lucide-react';
import { useState } from 'react';
import './vr.css';

function Controller({ side }: { side: 'left' | 'right' }) {
  return <svg className={`vr-guide-controller vr-guide-controller--${side}`} viewBox="0 0 100 150" role="img" aria-label={side === 'left' ? '左手柄示意' : '右手柄示意'}>
    <ellipse cx="50" cy="36" rx="33" ry="26" fill="#f6f7f1" stroke="#698478" strokeWidth="4"/>
    <path d="M27 43 Q50 25 73 43 L68 76 L61 127 Q50 141 39 127 L31 77Z" fill="#e6eae0" stroke="#496b5b" strokeWidth="3"/>
    <ellipse cx="50" cy="49" rx="20" ry="15" fill="#304f40"/>
    <circle cx="43" cy="47" r="6" fill="#a6cbb4"/><circle cx="59" cy="46" r="3" fill="#f0cb82"/><circle cx="61" cy="56" r="3" fill="#f0cb82"/>
    <path d="M66 66 Q82 69 70 85" fill="#e8ba70" stroke="#a5793b" strokeWidth="2"/>
    <path d="M39 95L43 123M46 95L50 127" fill="none" stroke="#bacabc" strokeWidth="2"/>
  </svg>;
}

export default function VRPage({ onBack, onStart, backLabel = '返回平台' }: { onBack: () => void; onStart: () => void; backLabel?: string }) {
  const [copied, setCopied] = useState(false), [copyError, setCopyError] = useState('');
  const localOnly = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  const url = new URL(location.pathname, location.origin); url.searchParams.set('headset', '1');
  async function copyAddress() {
    try { await navigator.clipboard.writeText(url.href); setCopied(true); setCopyError(''); }
    catch { setCopyError('未能自动复制，请选中地址后手动复制。'); }
  }
  return <main className="vr-guide" data-no-translate>
    <header className="vr-guide-header">
      <button className="vr-guide-back" onClick={onBack}><ArrowLeft size={18}/>{backLabel}</button>
      <span className="vr-guide-brand"><Glasses size={23}/>VR 使用说明</span>
      <button className="vr-guide-primary" onClick={onStart}>进入实验目录<ArrowUpRight size={17}/></button>
    </header>
    <div className="vr-guide-content">
      <section className="vr-guide-intro">
        <span className="vr-guide-kicker">CirCure / QUICK START GUIDE</span>
        <h1>用 VR 手柄操作九个实验</h1>
        <p>原有二维画面 · 原有实验步骤<br/>手柄射线对应指针，扳机对应点击。</p>
      </section>
      <div className="vr-guide-body"><figure className="vr-guide-diagram">
        <div className="vr-guide-diagram-heading"><span className="vr-guide-section-number">01</span><MousePointer2 size={16}/><span>操作示意</span><small>第四实验原有画面</small></div>
        <div className="vr-guide-illustration">
          <div className="vr-guide-screen"><img src="./lab-assets/experiment4/preview/first-frame.png" alt="第四实验原有二维画面，包括实验台、器材和试剂"/><span>原有二维实验界面</span></div>
          <svg className="vr-guide-rays" viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true"><path d="M115 490 L362 215" stroke="#488270" strokeWidth="2" strokeDasharray="7 5" fill="none"/><path d="M884 490 L640 350" stroke="#b49053" strokeWidth="2" strokeDasharray="7 5" fill="none"/><circle cx="362" cy="215" r="8" stroke="#488270" strokeWidth="2" fill="#e9fff1"/><circle cx="640" cy="350" r="8" stroke="#b49053" strokeWidth="2" fill="#fff4d8"/></svg>
          <div className="vr-guide-hand vr-guide-hand--left"><Controller side="left"/><strong>左手柄</strong><small>射线指向目标</small></div>
          <div className="vr-guide-hand vr-guide-hand--right"><Controller side="right"/><strong>右手柄</strong><small>扳机对应鼠标点击</small></div>
        </div>
        <figcaption>手柄与射线为示意。具体可用输入由头显浏览器决定。</figcaption>
      </figure>
      <div className="vr-guide-columns">
        <section className="vr-guide-section"><h2><span className="vr-guide-section-number">02</span>如何开始</h2><ol className="vr-guide-steps">
          <li><span>1</span><div><strong>打开网页</strong><p>在 Quest / PICO 内置浏览器打开平台已发布的网址。</p></div></li>
          <li><span>2</span><div><strong>选择实验</strong><p>进入实验目录，选择课程；在头显中调整窗口大小。</p></div></li>
          <li><span>3</span><div><strong>按步骤操作</strong><p>射线指向器材或按钮，按扳机确认，跟随页面提示。</p></div></li>
        </ol></section>
        <section className="vr-guide-section"><h2><span className="vr-guide-section-number">03</span>手柄与鼠标的对应</h2><dl className="vr-guide-rules">
          <div><dt>移动射线</dt><dd>对应移动指针，指向器材或按钮。</dd></div>
          <div><dt>按一下扳机</dt><dd>对应单击；两次点击的步骤按原提示操作。</dd></div>
          <div><dt>按住并移动</dt><dd>对应鼠标拖动，仅在支持拖动的位置使用。</dd></div>
          <div><dt>翻阅与退出</dt><dd>用浏览器滚动；原按钮返回目录，系统键退出至头显界面。</dd></div>
        </dl><p className="vr-guide-note">同一步建议用一只手柄完成；网页过小时，先放大窗口。</p></section>
      </div></div>
      <section className="vr-guide-connection"><div><h2><span className="vr-guide-section-number">04</span>连接与访问</h2><p>{localOnly ? '当前为电脑本机预览。头显需打开发布后的可访问网址，不能直接使用此地址。' : '在头显浏览器打开右侧网址，再进入实验目录。'}</p><p>网页入口不会自动连接电脑与头显，指针和点击由头显浏览器提供。</p></div>
        {localOnly ? <div className="vr-guide-local"><span>本机预览地址 · 仅限当前电脑</span><code>{location.origin}</code></div> : <div className="vr-guide-address"><label htmlFor="vr-headset-url">头显访问网址</label><div><input id="vr-headset-url" value={url.href} readOnly/><button onClick={() => void copyAddress()} aria-label="复制头显访问地址">{copied ? <Check size={17}/> : <Copy size={17}/>} {copied ? '已复制' : '复制'}</button></div>{copyError && <small role="alert">{copyError}</small>}</div>}
      </section>
      <footer className="vr-guide-footer"><p>使用前先确认指向、点击和课件播放正常。</p><a href="https://developers.meta.com/vr/documentation/web/2d-web/" target="_blank" rel="noreferrer">Meta 官方说明<ArrowUpRight size={13}/></a><span>VR / 01</span></footer>
    </div>
  </main>;
}
