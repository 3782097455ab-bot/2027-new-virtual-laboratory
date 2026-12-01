import { cases, restore, storageKey, task, type Mode, type Origin } from './construction';

import {packet,recoverSheet,sheetKey,verificationCases} from './verification';
import {batchId,cellCases,cellKey,readCell} from './expression';
import {copyCases,copyKey,copyOrder,loadCopy} from './copy';
import {levels,caseKey,dossier,recoverCase} from './casefiles';

export function WorkshopJournal({ run }: { run?: string }) {
  if (!run) return null;
  const rows = [], evidenceRows = [], cellRows = [], copyRows = [], files = [];
  try {
    for (const batch of [undefined, 'backup', 'current'] as const) {
      const origin: Origin = { route: 'story', run, batch };
      for(const id of [...levels.identity,...levels.control]){
        const k=caseKey(origin,id),raw=localStorage.getItem(k);if(!raw)continue;
        const {state}=recoverCase(raw,id,origin.route);
        if(state.initial)files.push(<li key={k}>{dossier(id,'story').batch} · 已查 {state.inspected.length} 件资料 · {state.completionHints===null?'待核查':'已交接'}</li>);
      }
      for(const id of copyCases) for(const mode of ['guided','explore','check'] as Mode[]){
        const k=copyKey(origin,id,mode),raw=localStorage.getItem(k);if(!raw)continue;
        const {state}=loadCopy(raw,id,mode);
        if(state.runs.length)copyRows.push(<li key={k}>{copyOrder(id,mode).batch} · {state.runs.length} 次范围模拟 · {state.complete===null?'待修订':'已归档'}</li>);
      }
      for(const id of cellCases) for(const mode of ['guided','explore','check'] as Mode[]){
        const k=cellKey(origin,id,mode),raw=localStorage.getItem(k);if(!raw)continue;
        const {state}=readCell(raw,id,mode);
        if(state.prediction)cellRows.push(<li key={k}>{batchId(id,mode)} · 核对 {state.entries.length} 份记录 · {state.completion===null?'待核查':'已归档'}</li>);
      }
      for(const id of verificationCases) for(const mode of ['guided','explore','check'] as Mode[]){
        const k=sheetKey(origin,id,mode),raw=localStorage.getItem(k);
        if(!raw)continue;
        const spec=packet(id,mode),{state}=recoverSheet(raw,spec);
        if(state.prediction)evidenceRows.push(<li key={k}><strong>{spec.batch}</strong> · 核对 {state.lanes.length} 条泳道 · 追加 {state.checks.length} 项核查 · {state.completionHints===null?'待核查':state.completionHints?'提示辅助完成':mode==='check'?'独立检查完成':'练习完成'} · 修订记录 {state.reviews.length} 条</li>);
      }
      for (const id of cases) for (const mode of ['guided','explore','check'] as Mode[]) {
        const k = storageKey(origin, id, mode);
        const raw = localStorage.getItem(k);
        if (!raw) continue;
        const { state } = restore(raw, id, mode);
        if (state.attempts.length) rows.push(<li key={k}><strong>{task(id, mode).id}</strong> ·
          {batch === 'backup' ? '浅湾备份' : batch === 'current' ? '本轮登记材料' : '课程示例'} ·
          {state.attempts.length} 次组装 · {state.saved ? '已核查并修订' : '待交接'} ·
          {state.hints ? '使用提示 ' + state.hints + ' 层' : '未用提示'}</li>);
      }
    }
  } catch { return null; }
  return <>{rows.length>0&&<section><h3>修配工坊交接记录</h3><ul>{rows}</ul></section>}{evidenceRows.length>0&&<section><h3>结果验证记录</h3><ul>{evidenceRows}</ul></section>}{cellRows.length>0&&<section><h3>细胞与表达记录</h3><ul>{cellRows}</ul></section>}{copyRows.length>0&&<section><h3>复制范围记录</h3><ul>{copyRows}</ul></section>}{files.length>0&&<section><h3>材料与对照交接记录</h3><ul>{files}</ul></section>}</>;
}

