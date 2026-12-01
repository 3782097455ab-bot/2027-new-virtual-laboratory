import {buildGallery} from './gallery';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {createCharacter} from './characters';
import * as T from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { AREAS, type Area } from './worldMap';
import { atLeast, availableAreas, type Journey, type Pose } from './story';
export type Point = { id:string;label:string;x:number;z:number;r:number };
export function createWorld(host:HTMLDivElement,initial:Journey,onNear:(p:Point|null)=>void,onInteract:()=>void) {
  let state=initial,blocked=false,dragging=false,lastX=0,lastY=0,dragLength=0,frame=0,previous=performance.now(),near='';
  const area=state.area,scene=new T.Scene();
  const gallery=buildGallery(scene,area);
  const camera=new T.PerspectiveCamera(62,1,.08,85);camera.rotation.order='YXZ';
  const player=createCharacter('你');scene.add(player.root);
  player.root.traverse(o=>o.layers.set(1));
  gallery.reflectPlayer(camera);
  const pose=state.positions[area];
  const spawn=gallery.nearestWalkable(pose?.x??0,pose?.z??8.65);
  camera.position.set(spawn.x,1.65,spawn.z);
  let yaw=pose?.yaw??gallery.aim.yaw,pitch=pose?.pitch??gallery.aim.pitch;
  const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.35));renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.93;host.appendChild(renderer.domElement);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment(),env=pmrem.fromScene(room,.06);scene.environment=env.texture;scene.environmentIntensity=.38;room.dispose();pmrem.dispose();
  const composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));
  const bloom=new UnrealBloomPass(new T.Vector2(800,600),.18,.38,1.5);composer.addPass(bloom);composer.addPass(new OutputPass());
  const metal=new T.MeshStandardMaterial({color:'#899da0',metalness:.53,roughness:.35});
  const pale=new T.MeshStandardMaterial({color:'#b6c6b8',metalness:.2,roughness:.52});
  const mint=new T.MeshBasicMaterial({color:new T.Color('#74bea8').multiplyScalar(1.5)}),gold=new T.MeshBasicMaterial({color:new T.Color('#cbaa70').multiplyScalar(1.5)});
  function mesh(g:T.BufferGeometry,m:T.Material,x:number,y:number,z:number){const o=new T.Mesh(g,m);o.position.set(x,y,z);scene.add(o);return o;}
  function box(x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material){return mesh(new T.BoxGeometry(w,h,d),m,x,y,z);}
  const actors:ReturnType<typeof createCharacter>[]=[];
  const labels:T.Sprite[]=[];
  function textTexture(text:string,w=768,h=112){const c=document.createElement('canvas');c.width=w;c.height=h;const q=c.getContext('2d')!;q.fillStyle='rgba(7,27,29,.9)';q.beginPath();q.roundRect(0,0,w,h,20);q.fill();q.fillStyle='#b59c6a';q.fillRect(w*.32,4,w*.36,3);q.fillStyle='#dbe8d2';q.font=(w<=384?'60px':'52px')+' "Microsoft YaHei",sans-serif';q.textAlign='center';q.fillText(text,w/2,h*.64);const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;return texture;}
  function label(text:string,x:number,y:number,z:number){const sp=new T.Sprite(new T.SpriteMaterial({map:textTexture(text),transparent:true,depthTest:true}));sp.position.set(x,y,z);scene.add(sp);labels.push(sp);return sp;}
  const points:Point[]=[],pointLabels=new Map<string,T.Sprite>();let signMode='';
  function point(id:string,name:string,x:number,z:number,r=2.5){points.push({id,label:name,x,z,r});if(id!=='main'&&id!=='side')pointLabels.set(id,label(name,x,2.6,z));}
  function person(name:string,x:number,z:number,_color:string){const model=createCharacter(name);const group=model.root;group.position.set(x,0,z);scene.add(group);actors.push(model);const sp=label(name.split(' · ')[0],x,2.12,z);group.attach(sp);sp.material.map?.dispose();sp.material.map=textTexture(name.split(' · ')[0],320,112);sp.material.needsUpdate=true;sp.userData.character=true;return group;}
  const mainNames:Record<Area,string>={hub:'阿沅',culture:'阿沅 · 培养记录',archive:'砾工 · 载体档案',gel:'小渡 · 片段寄存',copy:'砾工 · 复制工坊',build:'砾工',passage:'小渡 · 交接',observatory:'阿沅 · 观测记录'};
  const mainActor=person(mainNames[area],.9,2,'#4f9a87');point('main','交谈 · 当前任务',.9,2,2.8);
  const lead=actors[actors.length-1];
  if(['archive','gel','copy','build','passage'].includes(area))person('阿沅',2.4,1,'#4f9a87');
  const artifactNames:Record<Area,string>={hub:'交班台与旧照片',culture:'培养与观察窗口',archive:'载体材料与旧草图',gel:'目标片段与回收记录',copy:'范围、产物与对照',build:'末端方案与交接单',passage:'候选、宿主与用途',observatory:'构建、荧光与蛋白记录'};
  point('artifact',artifactNames[area],gallery.artifact.x,gallery.artifact.z,2.2);
  pointLabels.get('artifact')?.position.setY(gallery.artifact.y??2.65);
  if(area==='hub')point('mirror','角落的镜子 · 看看自己',3.3,8.25,1.25);
  point('side','居民与未完的事',3,-3,2.6);const localCourier=!['gel','passage'].includes(area)?person('小渡',3,-3,'#9b956c'):null;
  for(const [i,destination] of AREAS[area].links.entries()){
    const {x,z}=gallery.portals[i];
    point('travel:'+destination,'前往 '+AREAS[destination].name,x,z,1.65);
    pointLabels.get('travel:'+destination)?.position.setY(2.26);
  }
  let openAreas=availableAreas(state);
  const isAvailable=(id:string)=>!id.startsWith('travel:')||openAreas.includes(id.slice(7) as Area);
  const dummy=new T.Object3D();
  const seatBack=box(2.1,1,4.22,1.6,.75,.08,pale);seatBack.visible=false;
  const seatBrace=box(2.1,.24,4,1.25,.07,.07,gold);seatBrace.visible=false;
  if(area==='hub'){
    const image=document.createElement('canvas');image.width=640;image.height=360;const q=image.getContext('2d')!;q.fillStyle='#102c26';q.fillRect(0,0,640,360);for(let i=0;i<90;i++){q.fillStyle=i%3?'#9bcda2':'#cbd5b9';q.beginPath();q.ellipse(35+(Math.sin(i*12)+1)*280,30+(Math.cos(i*19)+1)*130,6,2.5,i,0,Math.PI*2);q.fill();}q.font='22px sans-serif';q.fillText('旧照片 · 教学示意',20,340);
    const photoTexture=new T.CanvasTexture(image);photoTexture.colorSpace=T.SRGBColorSpace;box(-2.5,1.75,-1.80,2.44,1.44,.1,metal);mesh(new T.PlaneGeometry(2.3,1.3),new T.MeshBasicMaterial({map:photoTexture}),-2.5,1.75,-1.737);
    box(2.1,.45,4,1.6,.12,.6,pale);box(1.5,.22,4,.08,.45,.6,pale);box(2.7,.22,4,.08,.45,.6,pale);
  }
  const board=mesh(new T.PlaneGeometry(2.6,1.35),new T.MeshBasicMaterial({map:textTexture('可以说明      仍待验证',768,256)}),-3.8,2,-5.6);board.rotation.y=.25;
  const wallPage=mesh(new T.PlaneGeometry(2.6,1.35),new T.MeshBasicMaterial({map:textTexture('我们当时怎么想',768,256)}),3.8,2,-5.6);wallPage.rotation.y=-.25;
  const guardian=person('序白',-4,3,'#bbc5ba');guardian.visible=false;let guardProgress=0;
  if(area==='observatory')person('砾工',2.6,.4,'#a7976c');
  function hologram(name:string,x:number,z:number){const root=person(name,x,z,'#648fa0');root.scale.setScalar(.77);root.traverse(o=>{if(o instanceof T.Mesh){const mat=o.material as T.MeshStandardMaterial;mat.transparent=true;mat.opacity=.76;if(mat.emissive)mat.emissive.set('#204743');}});const base=mesh(new T.CylinderGeometry(.43,.48,.1,40),metal,x,.05,z);root.attach(base);const halo=mesh(new T.TorusGeometry(.43,.018,7,40),mint,x,.12,z);halo.rotation.x=Math.PI/2;root.attach(halo);return root;}
  let qiaoProgress=(initial.flags.qiaoEntered===true||atLeast(initial,'N60'))?1:0;
  const communication=hologram('乔禾 · 通讯',4.4,5.9);
  let predecessor:T.Group|null=null;
  const reunion:T.Group[]=[];
  function addReunion(){
    reunion.push(person('砾工',-2.3,1.5,'#a7976c'),person('小渡',3.4,-.3,'#b6b57e'),
      person('闻舟 · 通讯',2.1,4,'#87afbd'),person('乔禾',-3.6,4.7,'#a2beb8'));
    reunion[2].traverse(o=>{if(o instanceof T.Mesh){const mat=o.material as T.MeshStandardMaterial;mat.transparent=true;mat.opacity=.62;mat.emissive?.set('#1d5553');}});
    for(const group of reunion)group.traverse(setShadow);
  }

  const particleGeo=new T.BufferGeometry(),positions=new Float32Array(170*3);for(let i=0;i<positions.length;i+=3){positions[i]=(Math.random()-.5)*10;positions[i+1]=Math.random()*6;positions[i+2]=Math.random()*26-12;}particleGeo.setAttribute('position',new T.BufferAttribute(positions,3));
  const particleMat=new T.ShaderMaterial({uniforms:{time:{value:0},tint:{value:new T.Color(area==='gel'?'#92c9dc':'#d3c89a')}},vertexShader:'uniform float time; varying float fade; void main(){vec3 p=position;p.x+=sin(time*.18+position.z)*.12;p.y+=sin(time*.25+position.x)*.12;vec4 mv=modelViewMatrix*vec4(p,1.0);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(24.0/-mv.z,1.2,5.0);fade=.3+.3*sin(position.x*11.0+time);}',fragmentShader:'uniform vec3 tint; varying float fade; void main(){float d=length(gl_PointCoord-.5);float a=(1.0-smoothstep(0.0,.5,d))*fade;gl_FragColor=vec4(tint,a);}',transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  scene.add(new T.Points(particleGeo,particleMat));
  function setShadow(o:T.Object3D){if(o instanceof T.Mesh){const m=Array.isArray(o.material)?o.material[0]:o.material;const solid=!m.transparent&&!(m instanceof T.MeshBasicMaterial)&&!(m instanceof T.ShaderMaterial);o.castShadow=solid&&!o.userData.noCast;o.receiveShadow=solid;}}
  scene.traverse(setShadow);
  const keys=new Set<string>();
  const keydown=(e:KeyboardEvent)=>{if(blocked)return;if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();keys.add(e.code);}};
  const keyup=(e:KeyboardEvent)=>keys.delete(e.code);const clear=()=>{keys.clear();dragging=false;};
  const down=(e:PointerEvent)=>{if(blocked)return;dragging=true;dragLength=0;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);};
  const move=(e:PointerEvent)=>{if(!dragging||blocked)return;const dx=e.clientX-lastX,dy=e.clientY-lastY;dragLength+=Math.abs(dx)+Math.abs(dy);yaw-=dx*.004;pitch=T.MathUtils.clamp(pitch-dy*.003,-.8,.8);lastX=e.clientX;lastY=e.clientY;};
  const up=()=>{if(dragging&&dragLength<6&&near)onInteract();dragging=false;};
  window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);window.addEventListener('blur',clear);renderer.domElement.addEventListener('pointerdown',down);renderer.domElement.addEventListener('pointermove',move);renderer.domElement.addEventListener('pointerup',up);renderer.domElement.addEventListener('pointercancel',clear);
  const resize=()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);composer.setSize(w,h);};const observer=new ResizeObserver(resize);observer.observe(host);resize();
  function pageTexture(title:string,text:string){const c=document.createElement('canvas');c.width=768;c.height=384;const q=c.getContext('2d')!;q.fillStyle='#173c38';q.fillRect(0,0,768,384);q.fillStyle='#e2dfb8';q.font='32px "Microsoft YaHei",sans-serif';q.fillText(title,28,48);q.font='26px "Microsoft YaHei",sans-serif';q.fillStyle='#ccded4';let y=96,line='';for(const char of text){if(char==='\n'||q.measureText(line+char).width>700){q.fillText(line,28,y);y+=36;line=char==='\n'?'':char;}else line+=char;if(y>365)break;}if(y<=365)q.fillText(line,28,y);const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;return texture;}
  function refresh(s:Journey){state=s;openAreas=availableAreas(s);board.visible=Boolean(s.board)&&(area==='hub'||area==='observatory'||area==='build');wallPage.visible=Boolean(s.wall)&&area==='hub';guardian.visible=(area==='hub'&&(s.flags.guardArrived===true||['P03','M31','M42'].includes(s.node)))||(area==='culture'&&['M20','M21'].includes(s.node))||(area==='copy'&&s.node==='M41')||(area==='observatory'&&s.node==='M70');if(area==='hub'&&atLeast(s,'E00')&&!reunion.length)addReunion();for(const group of reunion)group.visible=area==='hub'&&atLeast(s,'E00');if(localCourier)localCourier.visible=!(area==='hub'&&atLeast(s,'E00'));if(area==='hub'&&atLeast(s,'E00')){const side=points.find(p=>p.id==='side');if(side){side.x=3.4;side.z=-.3;}}if(reunion[3])reunion[3].visible=(s.flags.qiaoEntered===true||atLeast(s,'N60'));communication.visible=!atLeast(s,'E00');const hasCall=['M43','M62','M72'].includes(s.node);if(hasCall&&!predecessor){predecessor=hologram('闻舟 · 通讯',-4.6,3.45);predecessor.traverse(setShadow);}if(predecessor)predecessor.visible=hasCall;seatBack.visible=area==='hub'&&s.side.chair==='repaired';seatBrace.visible=area==='hub'&&Boolean(s.side.chair);
    if(s.side.signs&&signMode!==s.side.signs){signMode=s.side.signs;for(const p of points)if(p.id.startsWith('travel:')){const destination=p.id.slice(7) as Area,index=(Object.keys(AREAS) as Area[]).indexOf(destination);p.label=(signMode==='numbers'?String(index+1).padStart(2,'0'):['○','△','□','◇','☆','⬡','◒','✧'][index])+' → '+AREAS[destination].name;const sp=pointLabels.get(p.id);if(sp){sp.material.map?.dispose();sp.material.map=textTexture(p.label);sp.material.needsUpdate=true;}}}
    if(wallPage.visible&&!points.some(p=>p.id==='wall'))point('wall','我们当时怎么想',3.8,-5.6,2.5);
    if(board.visible){const mat=board.material as T.MeshBasicMaterial;mat.map?.dispose();mat.map=pageTexture(s.board?.layout==='stages'?'按阶段：可以说明 / 仍待验证':'可以说明的阶段 / 仍待验证',`构建核查：${atLeast(s,'M70')?'题设信息已对上':'待后续核对'}\n蛋白条带身份：${s.flags.protein==='limited'?'仍待特异核查':'未确认'}\n荧光观察：${s.flags.observed?'本次条件下已观察':'等待本次观察'}`);mat.needsUpdate=true;}
    if(wallPage.visible){const mat=wallPage.material as T.MeshBasicMaterial;mat.map?.dispose();const j=s.wall?s.judgments[s.wall.page]:null;mat.map=s.wall?.visibility==='personal'?pageTexture('阿沅的页','当时：他不想再来了。\n后来：我没做完，也没交清楚。今晚能在线。'):pageTexture('我们当时怎么想',`当时：${j?.initial??'先核对材料来路'}\n后来：${j?.current??'保留仍然不知道的部分'}\n证据：${j?.evidence??'对应来源与结论'}`);mat.needsUpdate=true;}
  }refresh(state);
  const animate=(now:number)=>{
    const dt=Math.min((now-previous)/1000,.06);previous=now;
    if(!blocked){let f=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown')),r=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));const l=Math.max(1,Math.hypot(f,r));f/=l;r/=l;const x=camera.position.x,z=camera.position.z;
      const nx=x+(r*Math.cos(yaw)-f*Math.sin(yaw))*dt*3.8;
      const nz=z+(-f*Math.cos(yaw)-r*Math.sin(yaw))*dt*3.8;
      if(gallery.canStand(nx,z))camera.position.x=nx;
      if(gallery.canStand(camera.position.x,nz))camera.position.z=nz;
    }
    camera.rotation.set(pitch,yaw,0);
    player.root.position.set(camera.position.x,0,camera.position.z);
    player.root.rotation.y=yaw+Math.PI;
    player.update(now*.001,state.lowMotion,!blocked&&keys.size>0);
    if(!state.lowMotion)particleMat.uniforms.time.value=now*.001;
    for(const sp of labels){const distance=sp.getWorldPosition(dummy.position).distanceTo(camera.position),k=Math.max(.12,distance/9);sp.visible=distance<(sp.userData.character?8.8:10);sp.scale.set(k*(sp.userData.character?.92:2.35),k*(sp.userData.character?.18:.35),1);}
    if(reunion[3]?.visible){qiaoProgress=state.lowMotion?1:Math.min(1,qiaoProgress+dt*.32);reunion[3].position.set(T.MathUtils.lerp(-5.9,-3.6,qiaoProgress),0,T.MathUtils.lerp(8.5,4.7,qiaoProgress));}
    const toX=camera.position.x-mainActor.position.x,toZ=camera.position.z-mainActor.position.z;
    if(toX*toX+toZ*toZ<10){
      const target=Math.atan2(toX,toZ),delta=target-mainActor.rotation.y;
      mainActor.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(state.lowMotion?1:Math.min(dt*4,1));
    }
    for(const actor of actors)if(actor.root.visible)actor.update(now*.001,state.lowMotion,actor.root===reunion[3]&&qiaoProgress<1);
    const observed=area==='observatory'&&state.flags.observed===true;
    gallery.update(now*.001,state.lowMotion,observed,observed&&!state.flags.lights);
    for(const [id,sprite] of pointLabels)if(!isAvailable(id))sprite.visible=false;
    if(guardian.visible&&state.flags.guardArrived===true){guardProgress=Math.min(1,guardProgress+dt*.35);guardian.position.x=T.MathUtils.lerp(-4,-1.4,guardProgress);}
    const p=points.filter(p=>isAvailable(p.id)).map(p=>({...p,d:Math.hypot(camera.position.x-p.x,camera.position.z-p.z)})).filter(p=>p.d<p.r).sort((a,b)=>a.d-b.d)[0]??null;
    if((p?.id??'')!==near){near=p?.id??'';if(near==='main')lead.respond('point');onNear(p);}
    if(state.lowMotion)renderer.render(scene,camera);else composer.render(dt);if(host.dataset.worldReady!=='true')host.dataset.worldReady='true';frame=requestAnimationFrame(animate);
  };frame=requestAnimationFrame(animate);
  return { respond:lead.respond, suspend(value:boolean){
    if(value){cancelAnimationFrame(frame);frame=0;clear();}
    else if(!frame){previous=performance.now();frame=requestAnimationFrame(animate);}
  },lookInMirror(){camera.position.set(3.3,1.65,8.25);yaw=-2.43;pitch=-.10;},focusSample(){camera.position.set(gallery.focus.x,1.65,gallery.focus.z);yaw=0;pitch=-.19;},update:refresh,block(v:boolean){blocked=v;if(v)clear();},move(code:string,pressed:boolean){if(pressed)keys.add(code);else keys.delete(code);},pose():Pose{return{x:camera.position.x,z:camera.position.z,yaw,pitch};},dispose(){cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);window.removeEventListener('blur',clear);renderer.domElement.remove();const geos=new Set<T.BufferGeometry>(),mats=new Set<T.Material>(),textures=new Set<T.Texture>();scene.traverse(o=>{if(o instanceof T.Mesh||o instanceof T.Points||o instanceof T.Sprite){if('geometry'in o)geos.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material]){mats.add(m);if('map'in m&&m.map)textures.add(m.map as T.Texture);if('bumpMap'in m&&m.bumpMap)textures.add(m.bumpMap as T.Texture);}}});geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());env.dispose();gallery.dispose();bloom.dispose();composer.dispose();renderer.dispose();} };
}
