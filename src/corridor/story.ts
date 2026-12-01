import type { Area } from './worldMap';
export const STORY_SAVE = 'circure-night-shift-playtest-1';
export type Pose = { x: number; z: number; yaw: number; pitch: number };
export const ORDER = ['P00','P01','P02','P03','N01','M10','N02','M11','M12','N03','M20','M21','M22','M30','N10','N11','M31','N12','M32','M40','N20','M41','N21','M42','N22','M43','N30','M50','N31','M51','M52','N32','M60','N33','M61','N40','N41','M62','N42','M70','N50','M71','N51','M72','N52','M73','N53','M74','E00','E01','N60','E02'] as const;
export type NodeId = typeof ORDER[number];
export type Judgment = { initial: string; initialEvidence?: string; evidence: string; current: string };
export type Journey = {
  schema: 2; node: NodeId; area: Area; positions: Partial<Record<Area, Pose>>;
  findings: string[]; seen: string[]; completed: number[]; visited: number[];
  entry: { id: number; node: NodeId; area: Area; pose: Pose | null; replay: boolean } | null;
  flags: Record<string, string | boolean>;
  side: Record<string, string>; judgments: Record<string, Judgment>;
  board: { layout: 'columns' | 'stages'; source: 'designed' | 'template' } | null;
  wall: { page: string; visibility: 'named' | 'anonymous' | 'personal' } | null;
  sound: boolean; lowMotion: boolean; volume: number; soundCaptions: boolean;
};
export function freshJourney(): Journey {
  return { schema: 2, node: 'P00', area: 'hub', positions: {}, findings: [], seen: [], completed: [], visited: [], entry: null, flags: {}, side: {}, judgments: {}, board: null, wall: null, sound: false, lowMotion: false, volume: 50, soundCaptions: false };
}
export function rank(s: Journey) { return ORDER.indexOf(s.node); }
export function atLeast(s: Journey, node: NodeId) { return rank(s) >= ORDER.indexOf(node); }
export function availableAreas(s: Journey): Area[] {
  const result: Area[] = ['hub'];
  if (atLeast(s,'M10')) result.push('culture');
  if (atLeast(s,'M30')) result.push('archive','gel','copy');
  if (atLeast(s,'M50')) result.push('build');
  if (atLeast(s,'M60')) result.push('passage');
  if (atLeast(s,'M70')) result.push('observatory');
  return result;
}
export const NODE_AREAS: Record<NodeId, Area> = { N01:'hub',N02:'culture',N03:'culture',N10:'archive',N11:'hub',N12:'hub',N20:'copy',N21:'copy',N22:'hub',N30:'hub',N31:'build',N32:'build',N33:'passage',N40:'passage',N41:'passage',N42:'passage',N50:'observatory',N51:'observatory',N52:'observatory',N53:'hub',N60:'hub',P00:'hub',P01:'hub',P02:'hub',P03:'hub',M10:'culture',M11:'culture',M12:'culture',M20:'culture',M21:'culture',M22:'culture',M30:'archive',M31:'hub',M32:'hub',M40:'copy',M41:'copy',M42:'hub',M43:'hub',M50:'build',M51:'build',M52:'build',M60:'passage',M61:'passage',M62:'passage',M70:'observatory',M71:'observatory',M72:'observatory',M73:'hub',M74:'observatory',E00:'hub',E01:'hub',E02:'hub' };
export function relevantExperiments(s: Journey): number[] {
  const map: Partial<Record<NodeId, number[]>> = {M11:[1],M21:[2],M30:[3,4],M40:[5],M50:[6],M51:[7],M60:[8],M71:[9]};
  return map[s.node] ?? [];
}
export function experimentSatisfied(s:Journey,id:number){return s.completed.includes(id)||s.flags['case'+id]===true;}
export function canAdvance(s: Journey): boolean {
  const inquiryGate:Partial<Record<NodeId,string>>={N02:'lamp',N11:'paper',N21:'queue',N32:'draft',N41:'host',N51:'band'};
  const inquiry=inquiryGate[s.node];
  if(inquiry)return s.flags['solved_'+inquiry]===true&&typeof s.flags['decision_'+inquiry]==='string';
  switch(s.node) {
    case 'P02': return Boolean(s.judgments.photo)&&['nameplate','invite','lost'].filter(x=>s.findings.includes(x)).length>=2;
    case 'M11': return experimentSatisfied(s,1);
    case 'M20': return s.flags.identity==='separate';
    case 'M21': return experimentSatisfied(s,2);
    case 'M30': return experimentSatisfied(s,3)&&experimentSatisfied(s,4);
    case 'M40': return s.flags.range==='target'&&experimentSatisfied(s,5);
    case 'M41': return ['backup','review'].includes(String(s.flags.material))&&s.flags.scopeChecked===true;
    case 'M42': return s.flags.photoVerified===true;
    case 'M50': return s.flags.ends==='compatible'&&experimentSatisfied(s,6);
    case 'M51': return s.flags.handover===true&&experimentSatisfied(s,7);
    case 'M52': return s.flags.correction===true&&s.board!==null;
    case 'M60': return experimentSatisfied(s,8);
    case 'M61': return s.flags.host==='checked';
    case 'M71': return s.board!==null&&experimentSatisfied(s,9)&&s.flags.protein==='limited';
    case 'M73': return s.wall!==null;
    case 'M74': return Array.from({length:9},(_,i)=>i+1).every(id=>experimentSatisfied(s,id))&&s.flags.observed===true&&s.flags.lights===true;
    case 'E00': return s.flags.guardArrived===true;
    case 'E01': return s.flags.qiaoEntered===true;
    case 'E02': return false;
    default:return true;
  }
}
export function inviteQiao(s:Journey):Journey {
  if(s.node!=='E01'||s.flags.qiaoEntered===true)return s;
  return {...s,flags:{...s.flags,qiaoEntered:true}};
}
export function chooseInvitation(s:Journey,choice:'now'|'later'):Journey {
  if(s.flags.invited===true)return s;
  return {...s,flags:{...s.flags,invited:choice==='now',inviteLater:choice==='later',...(choice==='now'?{invitationSentAt:s.node}:{})}};
}
export function nextJourney(s: Journey): Journey {
  if(!canAdvance(s))return s;
  const node=ORDER[Math.min(rank(s)+1,ORDER.length-1)];
  const area=NODE_AREAS[node];
  const flags={...s.flags};
  if(node==='M43'&&flags.invited!==true){flags.invited=true;flags.invitationSentAt='M43';}
  if(node==='M62'&&flags.contactFollowup===undefined)flags.contactFollowup='specific-questions';
  if(node==='N42'&&flags.openingPlan===undefined)flags.openingPlan='shared';
  return {...s,node,area,flags,seen:[...new Set([...s.seen,s.node])],positions:{...s.positions}};
}
export function enterExperiment(s: Journey,id:number,pose:Pose|null):Journey {
  if(!Number.isInteger(id)||id<1||id>9||!([...relevantExperiments(s),...s.visited].includes(id)||s.flags['case'+id]===true))return s;
  return {...s,visited:[...new Set([...s.visited,id])],entry:{id,node:s.node,area:s.area,pose,replay:s.completed.includes(id)},flags:{...s.flags,...(id===7?{draftSent:true}:{})}};
}
export function viewCase(s:Journey,id:number):Journey {
  if(!relevantExperiments(s).includes(id))return s;
  return {...s,flags:{...s.flags,['case'+id]:true,...(id===7?{draftSent:true}:{})}};
}
export function finishExperiment(s:Journey,id:number):Journey {
  if(s.entry?.id!==id||s.completed.includes(id))return s;
  return {...s,completed:[...new Set([...s.completed,id])].sort((a,b)=>a-b)};
}
export function patchFlags(s:Journey,flags:Journey['flags']):Journey {return {...s,flags:{...s.flags,...flags}};}
export function judge(s:Journey,key:string,answer:string,evidence:string):Journey {
  const previous=s.judgments[key];
  return {...s,judgments:{...s.judgments,[key]:{initial:previous?.initial??answer,initialEvidence:previous?.initialEvidence??previous?.evidence??evidence,evidence,current:answer}}};
}
export function readableMaterial(s:Journey) {return s.flags.material==='backup'?'浅湾回收的备份片段':'重新复核的扩增片段';}
export function writeJourney(s: Journey) {
  const clean:Journey={schema:2,node:s.node,area:s.area,positions:s.positions,findings:s.findings,seen:s.seen,completed:s.completed,visited:s.visited,entry:s.entry,flags:s.flags,side:s.side,judgments:s.judgments,board:s.board,wall:s.wall,sound:s.sound,lowMotion:s.lowMotion,volume:s.volume,soundCaptions:s.soundCaptions};
  try{localStorage.setItem(STORY_SAVE,JSON.stringify(clean));}catch{/* Storage disabled: current session still works. */}
}
function validPose(p:unknown):p is Pose {const v=p as Pose;return Boolean(v&&[v.x,v.z,v.yaw,v.pitch].every(Number.isFinite));}
export function readJourney():Journey {
  try {
    const raw=JSON.parse(localStorage.getItem(STORY_SAVE)||'null');
    if(!raw){const s=freshJourney();writeJourney(s);return s;}
    if(raw.schema===1){
      const s=freshJourney();s.findings=Array.isArray(raw.findings)?raw.findings.filter((x:unknown)=>typeof x==='string'):[];
      if(raw.interpretation)s.judgments.photo={initial:String(raw.interpretation),evidence:'交班台同处发现的盒子与展签',current:String(raw.interpretation)};
      const map:Record<string,NodeId>={arrival:'P00',investigate:raw.metKeeper?'P02':'P01',door:'P03',culture:'M10',practice:'M11',complete:'M20'};
      s.node=map[raw.phase]??'P00';s.area=NODE_AREAS[s.node];
      if(raw.exp1==='completed')s.completed=[1];if(raw.exp1==='visited'||raw.exp1==='completed')s.visited=[1];
      if(s.node==='M20'&&!s.completed.includes(1))s.node='M11';
      if(validPose(raw.pose))s.positions[s.area]=raw.pose;
      if(raw.inExperiment)s.entry={id:1,node:s.node,area:s.area,pose:validPose(raw.pose)?raw.pose:null,replay:s.completed.includes(1)};
      writeJourney(s);return s;
    }
    if(raw.schema!==2||!ORDER.includes(raw.node))return freshJourney();
    const s:Journey={...freshJourney(),node:raw.node,area:Object.values(NODE_AREAS).concat('gel').includes(raw.area)?raw.area:NODE_AREAS[raw.node as NodeId],findings:Array.isArray(raw.findings)?raw.findings.filter((v:unknown)=>typeof v==='string'):[],seen:Array.isArray(raw.seen)?raw.seen.filter((v:unknown)=>typeof v==='string'):[],completed:Array.isArray(raw.completed)?[...new Set<number>(raw.completed.filter((v:number)=>Number.isInteger(v)&&v>=1&&v<=9))].sort((a,b)=>a-b):[],visited:Array.isArray(raw.visited)?[...new Set<number>(raw.visited.filter((v:number)=>Number.isInteger(v)&&v>=1&&v<=9))]:[],flags:raw.flags&&typeof raw.flags==='object'&&!Array.isArray(raw.flags)?Object.fromEntries(Object.entries(raw.flags).filter(([,v])=>typeof v==='boolean'||typeof v==='string')) as Record<string,string|boolean>:{},side:raw.side&&typeof raw.side==='object'&&!Array.isArray(raw.side)?Object.fromEntries(Object.entries(raw.side).filter(([,v])=>typeof v==='string')) as Record<string,string>:{},sound:raw.sound===true,lowMotion:raw.lowMotion===true};
    if(Number.isFinite(raw.volume))s.volume=Math.max(0,Math.min(100,Math.round(raw.volume)));
    s.soundCaptions=raw.soundCaptions===true;
    if(raw.positions)for(const [area,pose]of Object.entries(raw.positions))if(Object.values(NODE_AREAS).concat('gel').includes(area as Area)&&validPose(pose))s.positions[area as Area]=pose;
    if(raw.board&&['columns','stages'].includes(raw.board.layout)&&['designed','template'].includes(raw.board.source))s.board=raw.board;
    if(raw.wall&&typeof raw.wall.page==='string'&&['named','anonymous','personal'].includes(raw.wall.visibility))s.wall=raw.wall;
    if(raw.judgments&&typeof raw.judgments==='object')for(const [key,j]of Object.entries(raw.judgments)){const v=j as Judgment;if(typeof v?.initial==='string'&&typeof v.evidence==='string'&&typeof v.current==='string')s.judgments[key]=v;}
    if(raw.entry&&Number.isInteger(raw.entry.id)&&raw.entry.id>=1&&raw.entry.id<=9&&ORDER.includes(raw.entry.node)&&Object.values(NODE_AREAS).concat('gel').includes(raw.entry.area))s.entry={id:raw.entry.id,node:raw.entry.node,area:raw.entry.area,pose:validPose(raw.entry.pose)?raw.entry.pose:null,replay:raw.entry.replay===true};
    if(!availableAreas(s).includes(s.area))s.area=NODE_AREAS[s.node];
    return s;
  }catch{return freshJourney();}
}
export function markJourneyExperimentComplete(id:number){const s=readJourney();const next=finishExperiment(s,id);if(next!==s)writeJourney(next);}

