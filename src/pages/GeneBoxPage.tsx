import { ArrowLeft, Dna } from 'lucide-react';
import './gene-box.css';

export default function GeneBoxPage({ onClose }: { onClose: () => void }) {
  return (
    <main className="lab-gene-box" aria-label="基因盒子" lang="zh-CN" data-no-translate>
      <header className="lab-gene-box-bar">
        <button type="button" onClick={onClose}><ArrowLeft size={16} aria-hidden="true" />返回实验室</button>
        <span><Dna size={16} aria-hidden="true" />基因盒子</span>
      </header>
      <iframe
        title="基因盒子 · 碱基筑造师"
        src={`${import.meta.env.BASE_URL}gene-box/index.html`}
      />
    </main>
  );
}
