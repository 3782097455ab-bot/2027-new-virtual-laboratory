import {useEffect,useRef,useState} from 'react';
import * as T from 'three';
import {CAST,createCharacter,disposeCharacter} from './characters';
import './cast.css';
function Portrait({name}:{name:string}){
 const host=useRef<HTMLDivElement>(null); const [close,setClose]=useState(false);
 useEffect(()=>{
  const el=host.current;if(!el)return;
  let renderer:T.WebGLRenderer;try{renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});}catch{el.textContent='当前浏览器无法显示三维人物';return;}
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;el.appendChild(renderer.domElement);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.1,20);camera.position.set(0,close?1.64:1.05,close?1.03:3.8);camera.lookAt(0,close?1.64:.91,0);
  scene.add(new T.HemisphereLight('#fff6e7','#687f86',1.6));const key=new T.DirectionalLight('#ffe9cc',2.6);key.position.set(3,5,4);scene.add(key);const rim=new T.DirectionalLight('#9accc5',2);rim.position.set(-3,3,-2);scene.add(rim);
  const model=createCharacter(name);model.root.rotation.y=-.17;scene.add(model.root);if(close){const eye=1.615*model.root.scale.y;camera.position.y=eye;camera.lookAt(0,eye,0);}
  const render=()=>renderer.render(scene,camera),resize=()=>{const w=el.clientWidth,h=el.clientHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();render();};const ro=new ResizeObserver(resize);ro.observe(el);resize();
  let drag=false,x=0;const down=(e:PointerEvent)=>{drag=true;x=e.clientX;renderer.domElement.setPointerCapture(e.pointerId);};const move=(e:PointerEvent)=>{if(!drag)return;model.root.rotation.y+=(e.clientX-x)*.015;x=e.clientX;render();};const up=()=>{drag=false;};
  renderer.domElement.addEventListener('pointerdown',down);renderer.domElement.addEventListener('pointermove',move);renderer.domElement.addEventListener('pointerup',up);renderer.domElement.addEventListener('pointercancel',up);
  return()=>{ro.disconnect();disposeCharacter(model.root);renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();};
 },[name,close]);
 return <div><button className="cast-view-toggle" onClick={()=>setClose(v=>!v)}>{close?'看全身':'看面部'}</button><div className="cast-portrait" ref={host} role="img" aria-label={name+'的三维人物，拖动可旋转'}/></div>;
}
export default function CastGallery({onBack}:{onBack:()=>void}){return <main className="cast-page"><header><button onClick={onBack}>← 返回回廊</button><span>CIRCURE / NIGHT SHIFT</span><p>人物图鉴</p></header><section className="cast-title"><div><small>THE PEOPLE ON THIS SHIFT</small><h1>这一夜的同行者</h1></div><p>拖动人物，可以转到背面查看。<br/>含你扮演的主角，可查看面部细节。</p></section><section className="cast-grid">{CAST.map((p,i)=><article key={p.name} style={{'--cast-accent':p.color} as React.CSSProperties}><div className="cast-number">0{i+1}<span>{p.role}</span></div><Portrait name={p.name}/><div className="cast-copy"><h2>{p.name}<span>{p.detail}</span></h2><p>{p.bio}</p></div></article>)}</section><footer>基因回廊 · 夜班记录 <span>角色造型与服装为本项目原创设计</span></footer></main>;}
