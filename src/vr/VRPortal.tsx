import { Glasses, ArrowUpRight } from 'lucide-react';
import './vr.css';
export function VRPortal({ onEnter }: { onEnter: () => void }) {
  return <button type="button" className="vr-portal" data-no-translate onClick={onEnter}><span className="vr-portal-top"><Glasses size={18}/><span>头显操作</span><ArrowUpRight size={18}/></span><strong>VR 入口</strong><span className="vr-portal-desc">连接方式、手柄示意与操作说明</span></button>;
}
