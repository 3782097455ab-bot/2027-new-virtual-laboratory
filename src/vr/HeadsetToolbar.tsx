import { Expand, Glasses, Minimize, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import './vr.css';
export function HeadsetToolbar({ onHelp, onExit }: { onHelp: () => void; onExit: () => void }) {
  const [full, setFull] = useState(!!document.fullscreenElement), [error, setError] = useState('');
  useEffect(() => { const update = () => setFull(!!document.fullscreenElement); document.addEventListener('fullscreenchange', update); return () => document.removeEventListener('fullscreenchange', update); }, []);
  async function toggleFullscreen() {
    try { setError(''); if (document.fullscreenElement) await document.exitFullscreen(); else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen(); else setError('请在头显浏览器的窗口菜单中调整显示大小。'); }
    catch { setError('请在头显浏览器的窗口菜单中调整显示大小。'); }
  }
  return <aside className="vr-headset-tools" aria-label="头显操作工具" data-no-translate>
    <button onClick={onHelp}><Glasses size={18}/>VR 说明</button>
    <button onClick={() => void toggleFullscreen()}>{full ? <Minimize size={17}/> : <Expand size={17}/>} {full ? '退出全屏' : '全屏显示'}</button>
    <button onClick={() => { if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); onExit(); }} aria-label="关闭头显操作工具"><X size={17}/></button>
    {error && <p role="status">{error}</p>}
  </aside>;
}
