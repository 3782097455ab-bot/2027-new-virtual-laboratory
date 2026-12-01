export type Area = 'hub' | 'culture' | 'archive' | 'gel' | 'copy' | 'build' | 'passage' | 'observatory';
export const AREAS: Record<Area, { name: string; description: string; color: string; links: Area[] }> = {
  hub: { name: '中央环庭', description: '交班、等人和留下记录的地方。', color: '#153b39', links: ['culture', 'archive', 'gel', 'build', 'observatory'] },
  culture: { name: '培养聚落与观察巷', description: '保存株、培养记录与观察窗口。', color: '#173c39', links: ['hub', 'archive'] },
  archive: { name: '载体档案库', description: '载体、草图和没有交完的记录。', color: '#203442', links: ['hub', 'gel', 'copy'] },
  gel: { name: '凝胶浅湾', description: '目标片段与相邻带纹，要看清再留下。', color: '#153f47', links: ['hub', 'archive', 'copy'] },
  copy: { name: '复制工坊', description: '确认复制范围，比较完整产物与对照。', color: '#1c3049', links: ['archive', 'gel', 'build'] },
  build: { name: '修配工坊', description: '末端处理、连接，以及后面的交接。', color: '#443929', links: ['hub', 'copy', 'passage'] },
  passage: { name: '膜际渡口', description: '材料进了门，问题还没有全部回答。', color: '#183945', links: ['build', 'observatory'] },
  observatory: { name: '观测厅', description: '让每份证据回到它能支持的问题。', color: '#162a3e', links: ['passage', 'hub'] },
};
export const EXPERIMENT_NAMES = ['', '菌株复苏与活化培养', '菌落观察与革兰氏染色', '质粒提取与电泳检测', 'GFP片段凝胶回收', 'PCR扩增与产物验证', '双酶切', '载体与片段连接', '感受态制备与转化', '阳性克隆鉴定与表达验证'];
export const SIDE_NAMES: Record<string, string> = { parcel: '送错的包裹', chair: '没有搬走的椅子', signs: '看得清的路', crop: '只拍中间那一条', dark: '没有绿光的那份', credit: '谁的名字写在这里' };
