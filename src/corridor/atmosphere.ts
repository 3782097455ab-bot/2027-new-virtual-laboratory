import * as T from 'three';
import type {Area} from './worldMap';
export function atmosphere(scene:T.Scene,area:Area){
 const glass=new T.MeshPhysicalMaterial({color:'#8bc4bc',roughness:.17,metalness:.12,transparent:true,opacity:.075,depthWrite:false,side:T.DoubleSide});
 const gold=new T.MeshStandardMaterial({color:'#bd9863',metalness:.8,roughness:.27});
 const dark=new T.MeshStandardMaterial({color:'#153638',metalness:.35,roughness:.4});
 const add=(g:T.BufferGeometry,m:T.Material,x:number,y:number,z:number)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);scene.add(o);return o;};
 // Curved glass exhibition canopy with structural brass rings.
 if(['culture','observatory','archive'].includes(area)){
  const dome=add(new T.SphereGeometry(2.05,48,32,0,Math.PI*2,0,Math.PI*.62),glass,.2,1.9,-4);dome.scale.y=1.15;
  for(const y of [.35,1.25,3.45]){const ring=add(new T.TorusGeometry(y===3.45?1.38:2,.016,8,96),gold,.2,y,-4);ring.rotation.x=Math.PI/2;}
  for(let i=0;i<4;i++){const a=i*Math.PI/2;add(new T.CylinderGeometry(.025,.035,1.1,10),gold,.2+Math.cos(a)*1.85,.8,-4+Math.sin(a)*1.85);}
 }
 // Deep celestial window; points are art, not an astronomical chart.
 const stars=new Float32Array(180*3);for(let i=0;i<180;i++){const a=i*2.39996+Math.sin(i*11)*.7,r=Math.sqrt((Math.sin(i*127.1)*43758.5453%1+1)%1)*1.35;stars[i*3]=Math.cos(a)*r;stars[i*3+1]=2.15+Math.sin(a)*r;stars[i*3+2]=-11.7;}
 const sg=new T.BufferGeometry();sg.setAttribute('position',new T.BufferAttribute(stars,3));scene.add(new T.Points(sg,new T.PointsMaterial({color:'#b4e1e6',size:.02,transparent:true,opacity:.65,depthWrite:false})));
 const time={value:0},energy={value:0};
 const motes=new T.BufferGeometry(),positions=new Float32Array(420*3),phase=new Float32Array(420);
 for(let i=0;i<420;i++){positions[i*3]=i%3;positions[i*3+1]=(i%140)/140;positions[i*3+2]=Math.sin(i*12.7);phase[i]=i*.73;}
 motes.setAttribute('position',new T.BufferAttribute(positions,3));motes.setAttribute('phase',new T.BufferAttribute(phase,1));
 const flow=new T.ShaderMaterial({uniforms:{time,energy},transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`uniform float time;uniform float energy;attribute float phase;varying float alpha;void main(){float t=fract(position.y+time*.035);float a=t*12.566+phase*.025;float r=1.7+sin(phase)*.12;vec3 p=vec3(.2+cos(a)*r,.35+t*3.8,-4.+sin(a)*r);vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp((16.+energy*18.)/-mv.z,1.,5.);alpha=sin(t*3.14159)*(.25+energy*.45);}`,fragmentShader:`uniform float energy;varying float alpha;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(mix(vec3(.35,.72,.78),vec3(.28,1.,.48),energy),(1.-smoothstep(.05,.5,d))*alpha);}`});
 const stream=new T.Points(motes,flow);scene.add(stream);stream.visible=['culture','observatory','archive','copy','passage'].includes(area);
 // Soft vertical illumination avoids full-screen flashes.
 const shaft=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{energy},vertexShader:'varying vec2 uvv;void main(){uvv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 uvv;uniform float energy;void main(){float a=pow(sin(uvv.x*3.14159),3.)*sin(uvv.y*3.14159)*.035;gl_FragColor=vec4(.55,.8,.74,a*(1.+energy));}'});
 for(const x of [-4.7,4.7]){add(new T.PlaneGeometry(.8,4.5),shaft,x,2.4,-2);const lamp=new T.PointLight('#d8c79e',9,6,2);lamp.position.set(x,2.5,-2);scene.add(lamp);}
 // Spherical ribosomes and a folded polymer in the transparent sample.
 const sample=new T.Group();sample.position.set(.2,2.8,-4);scene.add(sample);sample.visible=['culture','observatory'].includes(area);
 const ribo=new T.MeshStandardMaterial({color:'#7dafac',roughness:.45,metalness:.15});
 for(let i=0;i<32;i++){const a=i*2.399,r=.45+(i%7)*.09;const o=new T.Mesh(new T.SphereGeometry(.032+(i%3)*.009,10,8),ribo);o.position.set(Math.cos(a)*r,Math.sin(i*7)*.48,Math.sin(a)*r*.65);sample.add(o);}
 const polymer=new T.CatmullRomCurve3(Array.from({length:80},(_,i)=>{const a=i*.23;return new T.Vector3(Math.cos(a)*(.35+.12*Math.sin(i*.7)),Math.sin(i*.41)*.26,Math.sin(a)*.4);}));sample.add(new T.Mesh(new T.TubeGeometry(polymer,160,.014,6,false),gold));
 // Wall consoles use actual thickness and an inset illuminated surface.
 for(const x of [-4.7,4.7]){const pedestal=add(new T.BoxGeometry(.75,.8,.65),dark,x,.45,1);pedestal.rotation.y=x>0?-.2:.2;const top=add(new T.BoxGeometry(.8,.035,.7),gold,x,.87,1);top.rotation.y=pedestal.rotation.y;}
 return {update(t:number,observing:boolean,still:boolean){time.value=still?0:t;energy.value=T.MathUtils.lerp(energy.value,observing?1:0,.06);stream.visible=!still&&['culture','observatory','archive','copy','passage'].includes(area);sample.rotation.y=still?0:Math.sin(t*.13)*.06;}};
}

export function surfaceTexture(kind:'stone'|'metal'){
 const c=document.createElement('canvas');c.width=c.height=256;const q=c.getContext('2d')!;q.fillStyle=kind==='stone'?'#b7b7ad':'#a2a2a0';q.fillRect(0,0,256,256);
 let seed=1937;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<14000;i++){const a=rand();q.fillStyle=`rgba(${a>.5?'255,255,255':'0,0,0'},${kind==='stone'?.025:.035})`;q.fillRect(rand()*256,rand()*256,kind==='metal'?12:2,1);}
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(kind==='stone'?4:1,4);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
