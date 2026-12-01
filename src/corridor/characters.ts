import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const CAST = [
 {name:'阿沅',role:'夜班记录员',color:'#367c72',hair:'#332a26',skin:'#dcb392',detail:'偏瘦的身形、翘起的短发、墨绿短夹克',bio:'本子里夹着没寄出的邀请。他很会替别人留位置，轮到自己开口，常常先笑一下。'},
 {name:'序白',role:'核查与交接',color:'#c9cbbd',hair:'#a6afad',skin:'#dfc3ae',detail:'修长脸型、银灰短波发、窄框眼镜与长工作服',bio:'她把每张纸都收得很齐，唯独撤牌的原因没当面说清。她以为大家会来问。'},
 {name:'乔禾',role:'课程组织者',color:'#82515c',hair:'#30272c',skin:'#c99276',detail:'高挑肩线、侧分束发、莓色长马甲与耳麦',bio:'她能记住所有人的排期。别人问明天能看到什么，她却替尚未发生的结果作了保证。'},
 {name:'砾工',role:'装配与材料交接',color:'#a96d42',hair:'#303431',skin:'#c69b77',detail:'宽颌厚眉、短鬓发、结实工装与磨旧皮围裙',bio:'手边的东西修得快，留下记录总是慢一步。旧椅子的撑杆，他其实早就备好了。'},
 {name:'小渡',role:'回廊运送与签收',color:'#b89958',hair:'#674b36',skin:'#deb18d',detail:'圆颊雀斑、蓬松卷发、短款信使服与高帮鞋',bio:'他知道每只箱子经过哪条路。别人追问展签，他却总把自己的名字填进“送错”那一栏。'},
 {name:'闻舟',role:'上一班的组织者',color:'#4a657d',hair:'#27343d',skin:'#caa88e',detail:'长脸低眉、后梳发、蓝灰风衣与旧目录夹',bio:'他把通讯稿改了很多遍，始终没有按发送。今晚目录又少一页，他终于得从那一页说起。'},
 {name:'你',role:'本轮调查者',color:'#5d7377',hair:'#312b2a',skin:'#cba78a',detail:'柔和方脸、分层短发、浅灰工作衫与青灰夹克',bio:'新来的夜班成员。镜中是你这一晚穿过回廊的样子，记录册由你自己来写。'},
] as const;

type Profile = readonly [number, number, number, number?];
const v = (x=0,y=0,z=0) => new T.Vector3(x,y,z);
const styles = {
 阿沅:{mouth:.029,smile:.006,noseWidth:.021,eyeWidth:.035,cheek:.025,height:1,face:.96,jaw:.77,eye:.018,arch:.008,tilt:.02,nose:.026,chin:.99,iris:'#596e5a',stance:.04},
 序白:{mouth:.025,smile:0,noseWidth:.018,eyeWidth:.034,cheek:.009,height:1.025,face:.87,jaw:.81,eye:.012,arch:.003,tilt:-.07,nose:.033,chin:1.07,iris:'#647c7c',stance:0},
 乔禾:{mouth:.033,smile:.003,noseWidth:.020,eyeWidth:.040,cheek:.032,height:1.06,face:.91,jaw:.73,eye:.014,arch:.014,tilt:.10,nose:.028,chin:1.01,iris:'#82705b',stance:-.025},
 砾工:{mouth:.036,smile:-.003,noseWidth:.031,eyeWidth:.032,cheek:.015,height:1.055,face:1.13,jaw:1.06,eye:.011,arch:.002,tilt:-.05,nose:.04,chin:1.03,iris:'#504d40',stance:.085},
 小渡:{mouth:.026,smile:.008,noseWidth:.019,eyeWidth:.041,cheek:.058,height:.93,face:1.04,jaw:.92,eye:.020,arch:.011,tilt:.03,nose:.020,chin:.93,iris:'#81583b',stance:.07},
 闻舟:{mouth:.028,smile:-.004,noseWidth:.022,eyeWidth:.034,cheek:-.018,height:1.07,face:.90,jaw:.88,eye:.011,arch:.005,tilt:-.08,nose:.036,chin:1.11,iris:'#5a6c7b',stance:.025},
 你:{mouth:.030,smile:.002,noseWidth:.023,eyeWidth:.037,cheek:.012,height:1,face:.99,jaw:.91,eye:.015,arch:.007,tilt:0,nose:.028,chin:1,iris:'#696957',stance:.02},
} as const;

// Surfaces are shaped from garment sections and sculpted head coordinates. Props
// share the same small geometry helpers; face and body proportions vary per person.
export function createCharacter(name:string){
 const who=CAST.find(p=>name.startsWith(p.name))??CAST[6], style=styles[who.name];
 const root=new T.Group(),body=new T.Group();root.add(body);root.scale.setScalar(style.height);
 root.userData.character=who.name;
 const mat=(color:string,roughness=.72,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const skin=mat(who.skin,.67),hair=mat(who.hair,.8),cloth=mat(who.color),lining=mat('#cbc6b3'),ink=mat('#283337'),metal=mat('#9d967f',.36,.62),sole=mat('#26312f'),paper=mat('#d7cdb4');
 const add=(g:T.BufferGeometry,m:T.Material,x=0,y=0,z=0,parent:T.Object3D=body)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o;};
 const box=(w:number,h:number,d:number,m:T.Material,x=0,y=0,z=0,parent:T.Object3D=body)=>add(new RoundedBoxGeometry(w,h,d,2,Math.min(.025,w/5,h/5,d/5)),m,x,y,z,parent);
 const ellipsoid=(r:number,s:T.Vector3,m:T.Material,p:T.Vector3,parent:T.Object3D=body)=>{const o=add(new T.SphereGeometry(r,20,14),m,p.x,p.y,p.z,parent);o.scale.copy(s);return o;};
 const line=(points:T.Vector3[],radius:number,m:T.Material,parent:T.Object3D=body)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(points),Math.max(12,points.length*4),radius,6,false),m,0,0,0,parent);
 function sections(profile:Profile[],m:T.Material,parent:T.Object3D=body,sides=32){
  const pos:number[]=[],uv:number[]=[],idx:number[]=[];
  for(let i=0;i<profile.length;i++){
   const [y,wx,dz,cz=0]=profile[i];
   for(let j=0;j<=sides;j++){
    const a=j/sides*Math.PI*2,pleat=1+.009*Math.cos(a*8+i*.8);
    pos.push(Math.sin(a)*wx*pleat,y,Math.cos(a)*dz*pleat+cz);uv.push(j/sides,i/(profile.length-1));
    if(i<profile.length-1&&j<sides){const k=i*(sides+1)+j;const tri=[k,k+1,k+sides+1,k+1,k+sides+2,k+sides+1];if(profile.at(-1)![0]<profile[0][0]){for(let t=0;t<6;t+=3)[tri[t+1],tri[t+2]]=[tri[t+2],tri[t+1]];}idx.push(...tri);}
   }
  }
  const ascending=profile.at(-1)![0]>profile[0][0];
  for(const end of [0,profile.length-1]){
   const center=pos.length/3,[y,,,cz=0]=profile[end];pos.push(0,y,cz);uv.push(.5,.5);
   const reverse=(end===0)===ascending;
   for(let j=0;j<sides;j++){const a=end*(sides+1)+j,b=a+1;idx.push(center,reverse?b:a,reverse?a:b);}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return add(g,m,0,0,0,parent);
 }
 const seam=mat(new T.Color(who.color).offsetHSL(0,-.05,.1).getStyle());
 const wide=who.name==='砾工',slim=who.name==='序白'||who.name==='乔禾';
 const shoulder=wide?.255:slim?.202:.219, waist=wide?.212:slim?.149:.174;
 const hips=wide?.206:.175;
 const legs:T.Group[]=[];
 for(const sign of [-1,1]){
  const leg=new T.Group();leg.position.set(sign*(wide?.112:.096),.88,0);body.add(leg);legs.push(leg);
  sections([[0,.092,.094],[-.06,.091,.095],[-.18,.077,.081],[-.37,.067,.071],[-.42,.068,.068],[-.55,.061,.063],[-.72,.056,.058],[-.79,.061,.061]],ink,leg,24);
  line([v(sign*.081,-.09,0),v(sign*.066,-.4,.006),v(sign*.054,-.72,.003)],.0025,seam,leg);
  const shoe=sections([[-.84,.063,.135,.033],[-.81,.074,.145,.036],[-.75,.07,.13,.024],[-.70,.059,.07,-.009]],sole,leg,30);
  shoe.rotation.z=-sign*.015;
  sections([[-.858,.066,.139,.034],[-.841,.073,.146,.034],[-.83,.074,.146,.034]],lining,leg,30);
  for(let i=0;i<3;i++)line([v(-.037,-.747+i*.015,.092-i*.012),v(.037,-.747+i*.015,.092-i*.012)],.0035,metal,leg);
 }
 const longCoat=who.name==='序白'||who.name==='闻舟';
 sections([[longCoat?.67:.88,longCoat?.228:hips,.114],[.92,waist*1.03,.111],[1.04,waist,.108],[1.16,waist*1.09,.115],[1.29,shoulder*.99,.125],[1.39,shoulder,.104],[1.43,.105,.077]],cloth);
 sections([[.89,waist*.88,.113],[1.19,.14,.125],[1.38,.132,.106],[1.435,.065,.065]],lining);
 const leftLapel=sections([[1.03,.012,.012,.13],[1.22,.048,.012,.14],[1.38,.051,.014,.12],[1.43,.019,.012,.07]],cloth);leftLapel.position.x=-.072;leftLapel.rotation.z=-.12;
 const rightLapel=leftLapel.clone();rightLapel.position.x=.072;rightLapel.rotation.z=.12;body.add(rightLapel);
 for(const sign of [-1,1]){
  line([v(sign*.06,1.41,.102),v(sign*.11,1.25,.145),v(sign*.076,1.07,.129)],.0035,seam);
  line([v(sign*waist,.97,.048),v(sign*waist*1.04,1.12,.06),v(sign*shoulder*.94,1.31,.058)],.0024,seam);
  box(.105,.008,.009,seam,sign*.12,1.02,.108);
 }
 sections([[1.42,.055,.057],[1.49,.057,.06],[1.51,.058,.063]],skin);
 const arms:T.Group[]=[],hands:T.Group[]=[];
 for(const sign of [-1,1]){
  const arm=new T.Group();arm.position.set(sign*(shoulder-.017),1.345,0);arm.rotation.z=sign*.13;body.add(arm);arms.push(arm);
  sections([[.025,.054,.062],[-.035,.068,.069],[-.14,.065,.063],[-.28,.055,.056],[-.34,.051,.051],[-.43,.048,.049],[-.47,.046,.046]],cloth,arm,24);
  sections([[-.463,.048,.048],[-.505,.046,.046]],lining,arm,24);
  const hand=new T.Group();hand.position.set(0,-.535,.01);arm.add(hand);hands.push(hand);
  const palm=sections([[.033,.039,.026],[.009,.042,.029],[-.035,.036,.025],[-.056,.025,.018]],skin,hand,24);palm.rotation.x=-.08;
  for(let i=0;i<4;i++){
   const x=(i-1.5)*.019,length=[.056,.071,.065,.05][i];
   const finger=sections([[0,.009,.011],[-length*.45,.0095,.0105,.005],[-length,.0075,.008,.012],[-length-.005,.001,.001,.012]],skin,hand,12);finger.position.set(x,-.04,.004);
   line([v(x-.006,-.055,.015),v(x+.006,-.055,.015)],.0012,mat('#a17c63'),hand);
  }
  const thumb=sections([[0,.014,.013],[-.035,.013,.012,.006],[-.06,.007,.008,.021]],skin,hand,12);thumb.position.set(-sign*.037,.002,.014);thumb.rotation.z=sign*-.55;
 }
 const head=new T.Group();head.position.set(0,1.615,0);body.add(head);
 const headGeo=new T.SphereGeometry(1,56,40), hp=headGeo.getAttribute('position'),colors:number[]=[];
 const baseColor=new T.Color(who.skin),blush=new T.Color(who.name==='砾工'?'#b8866c':'#d79b89');
 for(let i=0;i<hp.count;i++){
  const x=hp.getX(i),y=hp.getY(i),z=hp.getZ(i),jaw=y<-.2?T.MathUtils.lerp(style.jaw,1,(y+1)/.8):1;
  const xx=x*.137*style.face*jaw*(1+style.cheek*Math.exp(-(((y+.04)/.35)**2))),yy=y*.169*style.chin;
  let zz=z*.127;
  if(z>0){
   const nose=style.nose*Math.exp(-((xx/style.noseWidth)**2)-((y+.04)/.29)**2);
   const bridge=.012*Math.exp(-((xx/.017)**2)-((y-.25)/.4)**2);
   const muzzle=.008*Math.exp(-((xx/.055)**2)-((y+.46)/.2)**2);
   zz+=(nose+bridge+muzzle)*Math.max(0,z);
  }
  hp.setXYZ(i,xx,yy,zz);
  const cheek=Math.exp(-(((Math.abs(xx)-.085)/.034)**2)-((y+.23)/.22)**2)*Math.max(0,z)*.31;
  const col=baseColor.clone().lerp(blush,cheek);if(y<-.65&&who.name==='闻舟')col.multiplyScalar(.95);colors.push(col.r,col.g,col.b);
 }
 headGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3));headGeo.computeVertexNormals();
 const faceMaterial=skin.clone();faceMaterial.vertexColors=true;faceMaterial.color.set('white');add(headGeo,faceMaterial,0,0,0,head);
 for(const sign of [-1,1]){
  const ear=ellipsoid(.031,v(.50,1,.56),skin,v(sign*.135*style.face,-.004,-.007),head);
  ear.rotation.z=sign*-.15;
  line([v(sign*.141*style.face,.018,.003),v(sign*.148*style.face,.005,.011),v(sign*.14*style.face,-.018,.008)],.0038,mat('#bd907b'),head);
 }
 const lids:T.Group[]=[];
 for(const sign of [-1,1]){
  const eye=new T.Group();eye.position.set(sign*.060*style.face,.033,.118);eye.rotation.y=sign*.15;eye.rotation.z=sign*style.tilt;head.add(eye);lids.push(eye);
  const w=style.eyeWidth,h=style.eye;
  const shape=new T.Shape();shape.moveTo(-w,0);shape.quadraticCurveTo(0,h*1.75,w,0);shape.quadraticCurveTo(0,-h*1.5,-w,0);
  add(new T.ShapeGeometry(shape,18),mat('#e7e3d5',.48),0,0,0,eye);
  const iris=ellipsoid(.0115,v(1,1,.25),mat(style.iris,.4),v(-sign*.001,0,.003),eye);
  const pupil=ellipsoid(.0055,v(1,1.1,.25),ink,v(-sign*.001,0,.0063),eye);pupil.userData.eye=true;
  ellipsoid(.0024,v(1,1,1),mat('#f7f3de',.2),v(-.003,.0035,.008),eye);
  iris.userData.eye=true;
  line([v(-w,0,.001),v(-w*.48,h*.74,.003),v(w*.13,h*.85,.003),v(w,0,.001)],who.name==='乔禾'?.0028:.002,who.name==='序白'?hair:mat('#5b4036'),eye);
  line([v(-w,0,0),v(0,-h*.70,.002),v(w,0,0)],.0016,mat('#b4826d'),eye);
  line([v(-w*.96,h+.021,.002),v(-w*.25,h+.024+style.arch,.001),v(w*.91,h+.02,-.001)],wide?.006:who.name==='序白'?.0028:.004,hair,eye);
 }
 const lips=mat(who.name==='乔禾'?'#925f5d':'#a77365',.72);
 const mw=style.mouth,my=-.066*style.chin,corner=my+style.smile;
 line([v(-mw,corner,.118),v(-mw*.43,my-.001,.132),v(0,my+.002,.136),v(mw*.44,my-.002,.132),v(mw,corner,.118)],who.name==='乔禾'?.0031:.0022,lips,head);
 line([v(-mw*.78,corner-.004,.12),v(0,my-.009,.132),v(mw*.78,corner-.004,.12)],who.name==='乔禾'?.0031:.0019,lips,head);
 if(who.name==='砾工'||who.name==='闻舟')for(const sign of [-1,1]){
  const crease=mat(who.name==='砾工'?'#b38568':'#b28e76');
  line([v(sign*.044,.006,.119),v(sign*.066,.002,.112),v(sign*.086,.006,.099)],.0015,crease,head);
 }
 if(who.name==='砾工')line([v(-.025,.092,.101),v(0,.096,.105),v(.025,.092,.101)],.0012,mat('#b58b6b'),head);
 for(const sign of [-1,1])line([v(sign*.012,-.015,.145),v(sign*.017,-.019,.143)],.0018,mat('#9d715c'),head);
 if(who.name==='小渡')for(let i=0;i<12;i++)ellipsoid(.0019,v(1,.7,.3),mat('#9b7158'),v((i<6?-1:1)*(.069+(i%3)*.012),-.022+Math.floor(i%6/3)*.012,.104-(i%3)*.006),head);
 const capGeo=new T.SphereGeometry(1,48,28,0,Math.PI*2,0,1.84), cp=capGeo.getAttribute('position');
 for(let i=0;i<cp.count;i++){
  const x=cp.getX(i),y=cp.getY(i),z=cp.getZ(i),wave=1+.019*Math.sin(x*35+z*13);
  const theta=Math.acos(Math.max(-1,Math.min(1,y))),az=Math.atan2(x,z);
  const limit=1.88-.76*Math.pow(Math.max(0,Math.cos(az)),3),angle=theta/1.84*limit;
  cp.setXYZ(i,Math.sin(angle)*Math.sin(az)*.146*style.face*wave,Math.cos(angle)*.177+.018,Math.sin(angle)*Math.cos(az)*.138-.008);
 }
 capGeo.computeVertexNormals();add(capGeo,hair,0,0,0,head);
 function lock(points:T.Vector3[],width:number,depth:number){
  const curve=new T.CatmullRomCurve3(points),frames=curve.computeFrenetFrames(24,false),pos:number[]=[],idx:number[]=[];
  for(let i=0;i<=24;i++){
   const p=curve.getPointAt(i/24),taper=.001+.999*Math.sin(i/24*Math.PI)**.65;
   for(let j=0;j<9;j++){
    const a=j/8*Math.PI*2,pt=p.clone().addScaledVector(frames.normals[i],Math.cos(a)*width*taper).addScaledVector(frames.binormals[i],Math.sin(a)*depth*taper);
    pos.push(pt.x,pt.y,pt.z);if(i<24&&j<8){const k=i*9+j;idx.push(k,k+1,k+9,k+1,k+10,k+9);}
   }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();add(geo,hair,0,0,0,head);
 }
 if(who.name==='你'){
  for(let i=0;i<6;i++){const x=(i-2.5)*.036;lock([v(x+.04,.155,.02),v(x+.015,.13,.10),v(x-.033,.083+Math.abs(i-2)*.012,.125)],.029,.014);}
 }else if(who.name==='阿沅'){
  for(let i=0;i<7;i++){const x=(i-3)*.035;lock([v(x-.02,.15,.035),v(x+.018,.125,.11),v(x+.03,.075+Math.abs(i-3)*.008,.13)],.028,.012);}
  lock([v(.02,.16,-.025),v(.045,.225,-.005),v(.072,.235,.01)],.024,.014);
 }else if(who.name==='序白'){
  for(const sign of [-1,1])for(let i=0;i<4;i++)lock([v(sign*.08,.15,-.06+i*.025),v(sign*.15,.05,-.07+i*.025),v(sign*.14,-.105,-.065+i*.025),v(sign*.11,-.125,-.055+i*.025)],.025,.013);
  for(let i=0;i<5;i++)lock([v(-.065+i*.03,.15,.07),v(-.09+i*.03,.105,.13),v(-.118+i*.033,.062,.125)],.029,.012);
 }else if(who.name==='小渡'){
  for(let i=0;i<14;i++){const a=i*2.39996;lock([v(Math.cos(a)*.08,.13,Math.sin(a)*.07),v(Math.cos(a)*.135,.14+Math.sin(a*2)*.02,Math.sin(a)*.115),v(Math.cos(a)*.13,.075,Math.sin(a)*.13)],.032,.024);}
 }else{
  for(let i=0;i<9;i++){
   const x=(i-4)*.029;
   lock([v(x,.145,.075),v(x+.025,.17,.003),v(x+.01,.10,-.12)],wide?.021:.025,.012);
  }
  if(who.name==='乔禾')for(let i=0;i<5;i++)lock([v(.06,.06,-.115),v(.08,-.02,-.185),v(.06,-.2,-.19),v(.03,-.26,-.17)],.035-i*.003,.02);
 }
 const books:T.Group[]=[];
 const book=(x:number,y:number,z:number,color:string)=>{
  const g=new T.Group();g.position.set(x,y,z);g.rotation.set(-.1,0,-.08);body.add(g);books.push(g);
  box(.20,.28,.028,mat(color),0,0,0,g);box(.177,.255,.019,paper,.004,0,.019,g);
  line([v(-.078,-.12,.031),v(-.078,.12,.031)],.003,metal,g);
  for(let i=0;i<5;i++)box(.13,.003,.001,seam,.01,.08-i*.033,.031,g);
  return g;
 };
 function glasses(square=false){
  const g=new T.Group();head.add(g);
  for(const sign of [-1,1]){
   if(square)line([v(sign*.06-.047,.061,.13),v(sign*.06+.043,.061,.13),v(sign*.06+.044,.01,.133),v(sign*.06-.045,.01,.133),v(sign*.06-.047,.061,.13)],.0032,metal,g);
   else{const ring=add(new T.TorusGeometry(.044,.0025,8,40),metal,sign*.06,.035,.135,g);ring.scale.y=.72;}
   line([v(sign*.106,.046,.13),v(sign*.143,.043,-.005)],.0028,metal,g);
  }
  line([v(-.015,.044,.137),v(0,.05,.148),v(.015,.044,.137)],.0027,metal,g);
 }
 if(who.name==='阿沅'||who.name==='你'){
  line([v(-.17,1.39,.097),v(.01,1.17,.15),v(.19,.92,.09)],.015,ink);
  box(.19,.20,.085,mat('#8b7053'),.2,.91,.0);box(.194,.059,.092,cloth,.2,1.0,.004);
  if(who.name==='阿沅'){book(-.16,1.02,.19,'#315e54');arms[0].rotation.x=-.26;}
  else {box(.06,.09,.009,paper,-.114,1.29,.128);box(.051,.018,.01,cloth,-.114,1.31,.135);}
 }
 if(who.name==='序白'){
  glasses();book(-.1,1.1,.21,'#485c58');arms[0].rotation.set(-.46,0,-.22);
  for(const sign of [-1,1])line([v(sign*.038,1.4,.114),v(sign*.06,1.19,.12),v(sign*.035,.72,.124)],.003,ink);
  for(let i=0;i<4;i++)ellipsoid(.006,v(1,1,.3),metal,v(.038,1.3-i*.14,.126));
 }
 if(who.name==='乔禾'){
  const tablet=book(.10,1.06,.20,'#273a42');tablet.rotation.x=-.15;
  arms[1].rotation.set(-.38,0,.17);
  const band=line([v(-.142,.03,-.01),v(-.14,.17,-.02),v(0,.201,-.02),v(.14,.17,-.02),v(.142,.03,-.01)],.007,ink,head);band.userData.headset=true;
  for(const sign of [-1,1])ellipsoid(.026,v(.45,1,.8),ink,v(sign*.147,.027,-.003),head);
  line([v(-.147,.015,.005),v(-.13,-.04,.065),v(-.055,-.06,.14)],.0038,metal,head);
  ellipsoid(.012,v(1,.6,.6),ink,v(-.053,-.06,.14),head);
 }
 if(who.name==='砾工'){
  sections([[.76,.195,.045,.10],[.92,.196,.035,.11],[1.15,.167,.024,.128],[1.3,.115,.018,.12]],mat('#72533c'));
  for(const sign of [-1,1])line([v(sign*.09,1.32,.122),v(sign*.13,1.42,.02),v(sign*.16,1.26,-.105)],.01,mat('#624934'));
  box(.23,.15,.025,mat('#8b6746'),0,.99,.151);
  for(let i=0;i<3;i++)box(.027,.15+i*.018,.024,metal,-.07+i*.066,1.03,.18);
  for(const sign of [-1,1]){const glass=add(new T.TorusGeometry(.043,.008,8,28),metal,sign*.053,.138,.103,head);glass.rotation.x=-.25;}
  arms[1].rotation.x=-.12;
 }
 if(who.name==='小渡'){
  // Cap sits behind the curls; the face and silhouette remain recognisable bareheaded.
  const cap=sections([[.10,.149,.13,-.03],[.13,.15,.134,-.03],[.18,.10,.09,-.03],[.20,.015,.015,-.03]],cloth,head);
  cap.rotation.z=-.11;
  box(.22,.014,.105,cloth,0,.10,.128,head).rotation.x=.16;
  line([v(.16,1.39,.09),v(0,1.16,.149),v(-.18,.95,.07)],.014,mat('#6e5b41'));
  box(.23,.23,.095,mat('#786644'),-.2,.88,-.025);book(.17,1.02,.18,'#b5a17a');
  arms[1].rotation.x=-.28;
 }
 if(who.name==='闻舟'){
  glasses(true);book(-.13,1.03,.17,'#3d5260');arms[0].rotation.x=-.24;
  line([v(-.06,1.43,.1),v(-.075,1.26,.143),v(-.035,.73,.126)],.007,ink);
  box(.06,.24,.02,ink,0,1.28,.12);
 }
 const badge=add(new T.CircleGeometry(.017,20),metal,.12,1.31,.12);badge.rotation.y=.12;
 const shadow=add(new T.CircleGeometry(.29,40),new T.MeshBasicMaterial({color:'#162326',transparent:true,opacity:.17,depthWrite:false}),0,.006,0,root);shadow.rotation.x=-Math.PI/2;
 // Preserve the authored resting pose while allowing the notebook to follow its hand.
 for(const book of books){
  const position=book.getWorldPosition(new T.Vector3());
  const hand=hands.reduce((best,candidate)=>candidate.getWorldPosition(new T.Vector3()).distanceToSquared(position)<best.getWorldPosition(new T.Vector3()).distanceToSquared(position)?candidate:best);
  hand.attach(book);
 }
 let gesture:'handover'|'point'|'inspect'='point', gestureTime=-Infinity;
 const phase=CAST.indexOf(who)*.73;
 const resting=arms.map(a=>a.rotation.clone());
 const eyelids=lids.map(eye=>eye.scale.clone());
 return {root,respond(action:'handover'|'point'|'inspect'){gesture=action;gestureTime=performance.now()/1000;},update(t:number,still=false,moving=false){
  const b=still?0:Math.sin(t*1.6+phase);
  body.position.y=b*.0035;body.rotation.z=style.stance*(still?.10:.1+Math.sin(t*.33+phase)*.05);
  head.rotation.y=still?0:Math.sin(t*.34+phase)*.045;head.rotation.x=still?0:Math.sin(t*.61+phase)*.011;
  for(let i=0;i<lids.length;i++){const blink=!still&&((t+phase*2)%5.3)<.13;lids[i].scale.copy(eyelids[i]);lids[i].scale.y=blink?.10:1;}
  for(let i=0;i<arms.length;i++)arms[i].rotation.x=resting[i].x+(moving?Math.sin(t*7+i*Math.PI)*.22:still?0:b*.014);
  const elapsed=t-gestureTime;
  const weight=elapsed>=0&&elapsed<2.1?(still?1:Math.min(1,elapsed/.28,(2.1-elapsed)/.45)):0;
  const reach=gesture==='handover'?.85:gesture==='point'?1.14:.46;
  const hand=gesture==='point'?1:0;
  for(let i=0;i<arms.length;i++)arms[i].rotation.z=resting[i].z;
  arms[hand].rotation.x-=weight*reach;
  arms[hand].rotation.z+=weight*(gesture==='point'?.25:.08);
  head.rotation.x+=weight*(gesture==='inspect'?.22:.025);
  for(let i=0;i<legs.length;i++)legs[i].rotation.x=moving?Math.sin(t*7+i*Math.PI)*.20:0;
 }};
}

export function disposeCharacter(root:T.Object3D){
 const gs=new Set<T.BufferGeometry>(),ms=new Set<T.Material>(),ts=new Set<T.Texture>();
 root.traverse(o=>{if(o instanceof T.Mesh){gs.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material]){ms.add(m);const map=(m as T.MeshStandardMaterial).map;if(map)ts.add(map);}}});
 gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>t.dispose());
}
