import * as T from 'three';

export type Pose = { x: number; z: number; yaw: number; pitch: number };
export function createScene(host: HTMLDivElement, onNear: (value: string) => void, initial: Pose | null) {
  const scene = new T.Scene();
  scene.background = new T.Color('#071b21');
  scene.fog = new T.FogExp2('#071b21', .029);
  const camera = new T.PerspectiveCamera(62, 1, .1, 90);
  camera.rotation.order = 'YXZ';
  camera.position.set(initial?.x ?? 0, 1.65, initial?.z ?? 12);
  let yaw = initial?.yaw ?? 0, pitch = initial?.pitch ?? -.025;
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  host.appendChild(renderer.domElement);
  scene.add(new T.HemisphereLight(0xb5f4eb, 0x09151b, 2.2));
  const warm = new T.PointLight(0xffce8a, 26, 28); warm.position.set(0, 4, -6); scene.add(warm);
  const mint = new T.PointLight(0x76ebca, 18, 23); mint.position.set(-3, 3, 3); scene.add(mint);
  const stone = new T.MeshStandardMaterial({ color: '#17343c', metalness: .45, roughness: .38 });
  const edge = new T.MeshStandardMaterial({ color: '#7eaa9e', metalness: .55, roughness: .32 });
  const glow = new T.MeshBasicMaterial({ color: '#92edca' });
  const gold = new T.MeshBasicMaterial({ color: '#eed09a' });
  const box = (x: number,y: number,z: number,w: number,h: number,d: number,mat: T.Material) => {
    const m = new T.Mesh(new T.BoxGeometry(w,h,d),mat); m.position.set(x,y,z); scene.add(m); return m;
  };
  box(0,-.18,-4,12,.35,38,stone);
  for (let z = 13; z >= -20; z -= 4) {
    const curve = new T.CatmullRomCurve3(Array.from({length:25},(_,i)=> {
      const a = Math.PI * i/24; return new T.Vector3(Math.cos(a)*5, .15+Math.sin(a)*6, z);
    }));
    scene.add(new T.Mesh(new T.TubeGeometry(curve,32,.13,6,false), edge));
    for (const x of [-5,5]) { box(x,1.1,z,.24,2.2,.32,stone); box(x,2.3,z,.09,.65,.1,gold); }
    box(0,.009,z,9,.015,.035,edge);
  }
  for (const x of [-3.5,3.5]) box(x,.025,-4,.045,.025,36,glow);
  // Reusable sculptural DNA, not a lab bench or a molecular-scale room model.
  const dna = new T.Group(); dna.position.set(-3.8,2.8,-2); scene.add(dna);
  const beadGeo = new T.SphereGeometry(.13,10,8);
  for(let i=0;i<32;i++) {
    const a=i*.42, y=(i-16)*.17;
    const p = new T.Vector3(Math.cos(a)*.55,y,Math.sin(a)*.55);
    const q = new T.Vector3(-p.x,y,-p.z);
    for(const [pos,mat] of [[p,glow],[q,gold]] as const) {const b=new T.Mesh(beadGeo,mat);b.position.copy(pos);dna.add(b);}
    const line=new T.Mesh(new T.CylinderGeometry(.025,.025,p.distanceTo(q),5),edge);
    line.position.copy(p).add(q).multiplyScalar(.5);line.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),q.clone().sub(p).normalize());dna.add(line);
  }
  const cellMat = new T.MeshStandardMaterial({color:'#84c7c4',transparent:true,opacity:.26,roughness:.18,metalness:.2});
  const cell = new T.Group();cell.position.set(0,2.7,-7);scene.add(cell);
  const membrane = new T.Mesh(new T.SphereGeometry(1.35,32,20),cellMat);membrane.scale.set(1.3,.8,.8);cell.add(membrane);
  const ring = new T.Mesh(new T.TorusGeometry(1.7,.028,8,80),gold);ring.rotation.x=Math.PI/2;ring.position.y=-1.25;cell.add(ring);
  const core = new T.Mesh(new T.TorusKnotGeometry(.38,.08,60,8),edge);cell.add(core);
  box(0,.15,-7,3.8,.3,3.8,stone);
  for(let i=0;i<9;i++) { const m=new T.Mesh(new T.SphereGeometry(.07,8,6),gold);m.position.set(Math.sin(i*9)*1.1,Math.cos(i*7)*.65,Math.sin(i*5)*.6);cell.add(m); }
  // One stylized record keeper; independent of the AI assistant.
  const npc=new T.Group();npc.position.set(1.6,.15,3);scene.add(npc);
  const body=new T.Mesh(new T.ConeGeometry(.35,.9,6),edge);body.position.y=.5;npc.add(body);
  const head=new T.Mesh(new T.IcosahedronGeometry(.29,1),gold);head.position.y=1.2;npc.add(head);
  for(const x of [-.1,.1]) {const eye=new T.Mesh(new T.SphereGeometry(.035,8,6),stone);eye.position.set(x,1.23,.26);npc.add(eye);}

  function label(text: string, x: number, y: number, z: number) {
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96;
    const ctx=canvas.getContext('2d')!;ctx.fillStyle='rgba(10,35,34,.85)';ctx.fillRect(0,0,512,96);ctx.font='32px "Microsoft YaHei",sans-serif';ctx.fillStyle='#e5e9cc';ctx.textAlign='center';ctx.fillText(text,256,60);
    const sprite=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthTest:false}));sprite.position.set(x,y,z);sprite.scale.set(2.1,.4,1);scene.add(sprite);
  }
  // The added props are teaching illustrations and simple stage objects.
  const photoCanvas=document.createElement('canvas');photoCanvas.width=512;photoCanvas.height=320;
  const photoCtx=photoCanvas.getContext('2d')!;photoCtx.fillStyle='#071b18';photoCtx.fillRect(0,0,512,320);
  for(let i=0;i<80;i++){const x=30+(Math.sin(i*37.1)+1)*220,y=25+(Math.cos(i*13.2)+1)*115;photoCtx.fillStyle=i%3?'#83cf8b':'#c8e7b6';photoCtx.beginPath();photoCtx.ellipse(x,y,7,3,i*.8,0,Math.PI*2);photoCtx.fill();}
  photoCtx.font='19px sans-serif';photoCtx.fillStyle='#c8d6be';photoCtx.fillText('教学示意 · 旧照片',22,302);
  box(-2.4,1.4,8,1.9,1.3,.15,edge);
  const photo=new T.Mesh(new T.PlaneGeometry(1.75,1.12),new T.MeshBasicMaterial({map:new T.CanvasTexture(photoCanvas)}));photo.position.set(-2.4,1.4,8.09);scene.add(photo);
  label('旧照片',-2.4,2.35,8);
  box(2.5,.65,8,1.8,.12,1,edge);for(const x of [1.9,3.1])box(x,.32,8,.09,.65,.7,stone);
  for(let i=0;i<3;i++)box(2+i*.35,.76,8,.28,.06,.45,i===1?gold:glow);
  label('交班台',2.5,2,8);
  label('阿沅',1.6,2.15,3);
  const white=new T.MeshStandardMaterial({color:'#cbd5c8',roughness:.7});
  const guard=new T.Group();guard.position.set(-1.9,.15,-.5);scene.add(guard);
  const guardBody=new T.Mesh(new T.ConeGeometry(.32,.9,6),white);guardBody.position.y=.5;guard.add(guardBody);
  const guardHead=new T.Mesh(new T.IcosahedronGeometry(.25,1),white);guardHead.position.y=1.2;guard.add(guardHead);
  box(-4,1.65,-.8,.18,3.3,2.2,edge);label('序白 · 观测厅侧门',-2,2.25,-.5);
  box(1.9,.32,5,1,.12,.65,edge);box(1.5,.15,5,.08,.3,.65,edge);box(2.3,.15,5,.08,.3,.65,edge);
  label('培养观察窗 · 本轮样本',0,4.1,-7);
  const hotspots=[{id:'photo',x:-2.4,z:8,r:2.5},{id:'desk',x:2.5,z:8,r:2.5},{id:'keeper',x:1.6,z:3,r:2.5},{id:'door',x:-1.9,z:-.5,r:2.5},{id:'sample',x:0,z:-7,r:3.9}];

  const positions=new Float32Array(210*3);
  for(let i=0;i<positions.length;i+=3){positions[i]=(Math.random()-.5)*11;positions[i+1]=Math.random()*6;positions[i+2]=Math.random()*36-21;}
  const particles=new T.Points(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(positions,3)),new T.PointsMaterial({color:'#c6f6de',size:.035,transparent:true,opacity:.6}));scene.add(particles);
  const resize=()=>{ const w=host.clientWidth,h=host.clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h); };
  const observer=new ResizeObserver(resize);observer.observe(host);resize();
  const keys=new Set<string>();let dragging=false,lastX=0,lastY=0,done=false,previous=performance.now(),frame=0,near='';
  const keydown=(e:KeyboardEvent)=>{if(blocked)return;if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();keys.add(e.code);}};
  const keyup=(e:KeyboardEvent)=>keys.delete(e.code);
  const blur=()=>{keys.clear();dragging=false;};
  const down=(e:PointerEvent)=>{dragging=true;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);};
  const move=(e:PointerEvent)=>{if(!dragging)return;yaw-=(e.clientX-lastX)*.004;pitch=T.MathUtils.clamp(pitch-(e.clientY-lastY)*.003,-.75,.75);lastX=e.clientX;lastY=e.clientY;};
  const up=()=>{dragging=false;};
  window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);window.addEventListener('blur',blur);
  renderer.domElement.addEventListener('pointerdown',down);renderer.domElement.addEventListener('pointermove',move);renderer.domElement.addEventListener('pointerup',up);renderer.domElement.addEventListener('pointercancel',up);
  let blocked=false;
  const animate=(now:number)=>{
    const dt=Math.min((now-previous)/1000,.04);previous=now;
    if(!blocked) {
      let f=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));
      let s=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
      const len=Math.max(1,Math.hypot(f,s));f/=len;s/=len;
      camera.position.x=T.MathUtils.clamp(camera.position.x+(s*Math.cos(yaw)-f*Math.sin(yaw))*dt*3.6,-3,3);
      camera.position.z=T.MathUtils.clamp(camera.position.z+(-f*Math.cos(yaw)-s*Math.sin(yaw))*dt*3.6,-4.6,12);
    }
    camera.rotation.set(pitch,yaw,0);dna.rotation.y=now*.00009;cell.position.y=2.7+Math.sin(now*.0007)*.1;
    npc.position.y=.15+Math.sin(now*.0015)*.04;particles.rotation.y=Math.sin(now*.00005)*.025;
    warm.intensity=T.MathUtils.lerp(warm.intensity,done?75:26,.025);mint.intensity=T.MathUtils.lerp(mint.intensity,done?42:18,.025);
    const candidate=hotspots.map(p=>({...p,d:Math.hypot(camera.position.x-p.x,camera.position.z-p.z)})).filter(p=>p.d<p.r).sort((a,b)=>a.d-b.d)[0];
    const next=candidate?.id ?? '';
    if(next!==near){near=next;onNear(next);}
    renderer.render(scene,camera);frame=requestAnimationFrame(animate);
  };frame=requestAnimationFrame(animate);
  return {
    block(value:boolean){blocked=value;if(value)blur();},
    brighten(value:boolean){done=value;},
    move(code:string,pressed:boolean){if(pressed)keys.add(code);else keys.delete(code);},
    pose():Pose{return {x:camera.position.x,z:camera.position.z,yaw,pitch};},
    dispose(){cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);window.removeEventListener('blur',blur);renderer.domElement.remove();scene.traverse(o=>{if(o instanceof T.Mesh||o instanceof T.Points){o.geometry.dispose();const mats=Array.isArray(o.material)?o.material:[o.material];mats.forEach(m=>{if(m instanceof T.MeshBasicMaterial||m instanceof T.MeshStandardMaterial)m.map?.dispose();m.dispose();});}if(o instanceof T.Sprite){o.material.map?.dispose();o.material.dispose();}});renderer.dispose();}
  };
}
