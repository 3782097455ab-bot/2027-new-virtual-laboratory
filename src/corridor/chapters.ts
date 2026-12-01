import {ORDER,NODE_AREAS,type Journey,type NodeId} from './story.ts';
import {storyChapter} from './episodes.ts';

export type ChapterStatus='必经'|'可跳';
type JudgmentType='identity'|'stages';
export type ChapterPlan={id:number;title:string;status?:ChapterStatus;manualDecision?:boolean;judgmentType?:JudgmentType;reason:string;nodes:readonly NodeId[];next:NodeId|null;narration?:string};
const REASONS:Record<number,string>={
 0:'保留人物关系、旧照片冲突和第一次对象归属初判。',
 1:'第一次完整拼合灯光、时间和喊话证据，保留因果推断。',
 2:'对象归属的首次判断留在序章，第十章还要亲自判断相似位置的条带身份。',
 3:'保留两路主动取证与乔禾取页被揭开的首次正面冲突。',
 4:'没有新增的玩家科学判断，旧图、邀请与协作在后续继续使用。',
 5:'材料路线由人决定；本次不替玩家选择备份或复核批次。',
 6:'提前核查入口由人决定；同时承担闻舟首次接通。',
 7:'保留早发稿的代价、实际材料核对和玩家首次制定展板规则。',
 8:'阶段边界在第七章建立，第十章还要亲自区分已有证据与待核结论。',
 9:'没有新增的玩家科学判断，共同开场与闻舟在线在后续兑现。',
 10:'亲自综合判断身份、对照与阶段结论，并保留围巾场景。',
 11:'亲手留下调查页、启动观察，保留玩家自己的作品。',
 12:'保留等人、进门与重聚的收束。',
};
const BASE_RECAPS:Partial<Record<number,string>>={
 2:'你当时把两份材料的观察图摆在了一起。它们来路不同，菌落却长得像，染出的颜色也接近，两只盒子编号不同。你选择了分开登记，各留一页，来源那栏空着，只写了待核。阿沅把挤在一起的照片揭开，贴回各自的编号下面。小渡从相框背面取来半个封套，你们换了方向才对上，纸上露出“参考样本”。阿沅想问是不是借来的图，你把封套夹在两页中间，没有合并材料。乔禾发来了载体库和浅湾的入口，他拿起笔：“先去哪边？”',
 4:'你当时陪阿沅翻回了那页旧笔记。旧纸写着，参考样本亮过，上一班的新构建还缺验证。他圈起怀疑闻舟借图的那行，没有撕掉。你留在桌边等他补上更正，又听他问乔禾，为什么替自己决定哪些话能听。乔禾的语音停了半截。你随后选择了当晚发出邀请，阿沅删掉“大家”，署上自己的名字，把整理出的几份记录夹在信后。回执亮起时，乔禾传来了复制工坊的入口。阿沅把本子夹到腋下，伸手拿走桌上的两份袋号单。',
 8:'你当时把三份候选分开登记，各自的编号留在了记录上。旧材料的用途卡写着构建保存，本轮候选另有编号。你对过构建页、宿主交接和检测说明：本轮已核查的构建接到了相应的T7表达宿主，观察那格还空着。你选择了把旧用途卡放回原档，本轮另开一张交接单。阿沅摘下“待丢弃”，没有把不亮写成整轮失败。两份单子没合在一页。乔禾传来开场稿，主讲栏空着，阿沅把接收单塞进夹子：“这张带着。”',
 9:'你当时把两个人署名的开场稿收进了夹子，前一版和更正都留在后面。你选择了让乔禾先说明两次改动，再由阿沅接着讲材料路线，给来访者的提问留出时间。乔禾删掉一页重复介绍，课表上空出一格。你们随后又问闻舟，哪些交接还能确认。他回了句“我没做完，也没交清楚”，说会在线等到观测时。你把那条回复留在窗口最上面，收好接收单。临出门，课表旁亮起了序白的消息：“门边好了。”',
};
const labels=[...new Set(ORDER.map(storyChapter))];
export const CHAPTERS:readonly ChapterPlan[]=labels.map((title,id)=>({
 id,title,status:id===5||id===6?undefined:[2,4,8,9].includes(id)?'可跳':'必经',manualDecision:id===5||id===6,
 judgmentType:id===2?'identity':id===8?'stages':undefined,reason:REASONS[id],
 nodes:ORDER.filter(node=>storyChapter(node)===title),
 next:id+1<labels.length?ORDER.find(node=>storyChapter(node)===labels[id+1])!:null,narration:BASE_RECAPS[id],
}));
export function chapterForNode(node:NodeId):ChapterPlan{return CHAPTERS.find(c=>c.nodes.includes(node))??CHAPTERS[0];}
export function chapterSkipBlocker(s:Journey):string|null {
 const c=chapterForNode(s.node);
 if(c.status!=='可跳'||c.manualDecision)return '本章保留亲自经历。';
 if(s.entry)return '先从当前操作页返回。';
 if(s.flags['chapterDefault_'+c.id]===true)return '这段已留在记录册里。';
 if(c.judgmentType&&s.flags['chapterSkippedType_'+c.judgmentType]===true)return '这一类判断的补叙机会已用过。';
 if(c.id===2&&!s.judgments.photo)return '先在交班台留下旧盒与展签的初判，再读本章补叙。';
 if(c.id===8&&!s.board)return '先在前面的故事里建立自己的展板。';
 if(c.id===8&&typeof s.flags.decision_host==='string'&&!['keep','compare'].includes(s.flags.decision_host))return '先核对已有的用途展示安排。';
 if(c.id===9&&typeof s.flags.openingPlan==='string'&&s.flags.openingPlan!=='shared')return '先核对已有的开场安排。';
 return null;
}
export function canSkipChapter(s:Journey):boolean {const c=chapterForNode(s.node);return Boolean(c.narration&&c.next)&&chapterSkipBlocker(s)===null;}

// The preview and the committed transition share this plan. Existing choices win;
// merely opening the preview never writes it, and the accepted prose is frozen.
function plan(s:Journey,id:number):{flags:Journey['flags'];text:string} {
 const flags={...s.flags};let text=BASE_RECAPS[id]??'';
 const fill=(key:string,value:string|boolean)=>{if(flags[key]===undefined)flags[key]=value;};
 if(id===2){
  const retained=s.flags.identity==='separate';
  fill('identity','separate');fill('materialPairCount','two');fill('materialPairNumbering','distinct');fill('materialPairSource','pending');fill('referenceEnvelopeSeen',true);
  flags.chapterChoice_2='separate';flags.case2=true;flags.caseRecap2=true;
  if(retained)text=text.replace('你选择了分开登记，各留一页','你沿用了先前分开登记的选择，各留一页');
 }
 if(id===4){
  if(s.flags.invited===true){
   flags.chapterChoice_4='retain-sent';
   text=text.replace('你随后选择了当晚发出邀请，阿沅删掉“大家”，署上自己的名字，把整理出的几份记录夹在信后。回执亮起时，','你选择了沿用先前发出的邀请，核对回执后，把新整理的记录留作问话时用。阿沅没再发一封，他在信旁添了几行要问的话。随后，');
  }else if(s.flags.inviteLater===true){
   flags.chapterChoice_4='retain-later';
   text=text.replace('你随后选择了当晚发出邀请，阿沅删掉“大家”，署上自己的名字，把整理出的几份记录夹在信后。回执亮起时，','你保留了先整理记录再联系的选择。阿沅把邀请放回待发夹，删掉“大家”，署上自己的名字，又把几份记录夹在信后。随后，');
  }else{
   flags.chapterChoice_4='send-now';flags.invited=true;flags.inviteLater=false;fill('invitationSentAt','chapter4-recap');
  }
 }
 if(id===8){
  const decision=s.flags.decision_host==='compare'?'compare':'keep';
  fill('host','checked');fill('decision_host',decision);fill('candidateRegisterAvailable',true);fill('oldMaterialPurpose','construct-storage');fill('expressionHandover','verified');
  flags.chapterChoice_8=decision;flags.case8=true;flags.caseRecap8=true;
  if(decision==='compare')text=text.replace('你选择了把旧用途卡放回原档，本轮另开一张交接单。','你保留了先前做对照页的选择，把两份材料的编号和用途排成两栏，原卡仍放回档案。');
  else if(s.flags.decision_host==='keep')text=text.replace('你选择了把旧用途卡放回原档，本轮另开一张交接单。','你保留了先前的选择，旧用途卡仍在原档，本轮另开一张交接单。');
 }
 if(id===9){
  fill('openingPlan','shared');fill('contactFollowup','specific-questions');flags.chapterChoice_9='shared';
  if(s.flags.openingPlan==='shared')text=text.replace('你选择了让乔禾先说明两次改动','你沿用了先前共同开场的选择，让乔禾先说明两次改动');
 }
 return {flags,text};
}
export function chapterNarration(s:Journey,id=chapterForNode(s.node).id):string {
 const stored=s.flags['chapterRecap_'+id];
 return typeof stored==='string'?stored:plan(s,id).text;
}
export function skipChapter(s:Journey,id=chapterForNode(s.node).id):Journey {
 const c=chapterForNode(s.node);
 if(c.id!==id||!canSkipChapter(s)||!c.next)return s;
 const {flags,text}=plan(s,id);
 flags['chapterDefault_'+id]=true;flags['chapterRecap_'+id]=text;
 if(c.judgmentType)flags['chapterSkippedType_'+c.judgmentType]=true;
 return {...s,node:c.next,area:NODE_AREAS[c.next],positions:{...s.positions},seen:[...new Set([...s.seen,...c.nodes])],flags};
}
