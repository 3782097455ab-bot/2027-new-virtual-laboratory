import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import type {Area} from './worldMap';

// Original conservatory architecture. All fittings sit outside the walking lane.
export function architecture(scene:T.Scene,area:Area){
 const palette:Record<Area,[string,string]>={hub:['#344c49','#d2bb88'],culture:['#294c44','#b8c99d'],archive:['#35414f','#c7af8a'],gel:['#253e49','#a7cbd1'],copy:['#323e52','#bac9df'],build:['#514237','#d7b081'],passage:['#2d474d','#b9d1c9'],observatory:['#293b50','#bacbdf']};
 const [base,accent]=palette[area];
 const panel=new T.MeshStandardMaterial({color:base,roughness:.56,metalness:.12});
 const ivory=new T.MeshStandardMaterial({color:'#bfbba9',roughness:.64});
 const brass=new T.MeshStandardMaterial({color:'#a88e60',metalness:.82,roughness:.28});
 const dark=new T.MeshStandardMaterial({color:'#111f26',roughness:.6});
 const glow=new T.MeshStandardMaterial({color:accent,emissive:accent,emissiveIntensity:1.3,roughness:.4});
 const glass=new T.MeshPhysicalMaterial({color:'#78959e',metalness:.12,roughness:.16,transparent:true,opacity:.2,depthWrite:false,side:T.DoubleSide});
 const put=(g:T.BufferGeometry,m:T.Material,x:number,y:number,z:number)=>{const a=new T.Mesh(g,m);a.position.set(x,y,z);scene.add(a);return a;};
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material,r=.025)=>put(new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/3,h/3,d/3)),m,x,y,z);
 const line=(p:T.Vector3[],radius:number,m:T.Material)=>put(new T.TubeGeometry(new T.CatmullRomCurve3(p),64,radius,8,false),m,0,0,0);
 // A closed curved vault with recessed ribs gives the room a real silhouette.
 // Leave two clerestory bands open; window assemblies close them below.
 const vertices:number[]=[],indices:number[]=[];
 for(let z=0;z<2;z++)for(let i=0;i<=48;i++){const a=i*Math.PI/48;vertices.push(5.65*Math.cos(a),.1+6.15*Math.sin(a),z?13:-13);}
 for(let i=0;i<48;i++){if((i>=9&&i<=12)||(i>=35&&i<=38))continue;const a=i,b=i+49;indices.push(a,a+1,b,a+1,b+1,b);}
 const vault=new T.BufferGeometry();vault.setAttribute('position',new T.Float32BufferAttribute(vertices,3));vault.setIndex(indices);vault.computeVertexNormals();
 const roofMat=panel.clone();roofMat.side=T.DoubleSide;put(vault,roofMat,0,0,0);
 for(const z of [-12,-8,-4,0,4,8,12]){
  for(const offset of [-.12,.12])line(Array.from({length:33},(_,i)=>{const a=i*Math.PI/32;return new T.Vector3(5.45*Math.cos(a),.1+6.02*Math.sin(a),z+offset);}),.022,brass);
  for(const side of [-1,1]){
   box(side*5.32,2,z,.31,3.9,.42,ivory,.07);
   box(side*5.3,.2,z,.42,.4,.53,dark,.045);
   box(side*5.3,3.95,z,.43,.14,.55,brass);
  }
 }
 for(const side of [-1,1]){
  box(side*5.65,1.55,0,.16,3.1,26,panel);
  for(const y of [.13,.28,1.05,3.05])box(side*5.51,y,0,.055,.035,26,brass,.01);
  for(const z of [-10,-6,-2,2,6,10]){
   const windowStart=scene.children.length;
   // Upper clerestory windows: deep frames, separate glass and exterior panorama.
   box(side*4.54,3.95,z,.14,1.68,3.98,dark,.06);
   for(const dz of [-1.94,0,1.94])box(side*4.45,3.95,z+dz,.17,1.56,.055,brass);
   for(const y of [3.2,4.7])box(side*4.45,y,z,.17,.055,3.92,brass);
   const windowPane=put(new T.PlaneGeometry(3.8,1.42),glass,side*4.4,3.95,z);windowPane.rotation.y=-side*Math.PI/2;
   const sky=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{warm:{value:new T.Color(accent)}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform vec3 warm;float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}void main(){vec3 c=mix(vec3(.012,.028,.054),vec3(.06,.13,.18),v.y);float band=exp(-pow((v.y-.45-sin(v.x*3.)*.1)*8.,2.));c+=warm*band*.1;vec2 grid=v*vec2(90.,50.);float star=step(.985,hash(floor(grid)))*(1.-smoothstep(.01,.12,length(fract(grid)-.5)));c+=vec3(star*.65);gl_FragColor=vec4(c,1.);}'});
   const outside=put(new T.PlaneGeometry(3.8,1.42),sky,side*4.415,3.95,z);outside.rotation.y=-side*Math.PI/2;
   const assembly=new T.Group();for(const part of scene.children.slice(windowStart)){part.position.sub(new T.Vector3(side*4.45,3.95,z));assembly.add(part);}assembly.position.set(side*4.15,4.2,z);assembly.rotation.z=side*.72;scene.add(assembly);
   // Faceted reading lamp with its own bracket and diffuser.
   box(side*5.1,2.65,z,.3,.06,.16,brass);
   put(new T.CylinderGeometry(.15,.23,.35,12),ivory,side*4.94,2.58,z);
   put(new T.CircleGeometry(.2,24),glow,side*4.94,2.399,z).rotation.x=-Math.PI/2;
  }
 }
 // Suspended architectural lights, not floating point-light dots.
 for(const z of [-7,1,9]){
  box(0,5.55,z,.035,.9,.035,brass);
  for(const y of [4.96,5.16]){const ring=put(new T.TorusGeometry(.62,.023,8,64),brass,0,y,z);ring.rotation.x=Math.PI/2;}
  const diff=put(new T.CylinderGeometry(.6,.6,.12,48,1,true),glow,0,5.06,z);diff.material.side=T.DoubleSide;
  for(let i=0;i<8;i++){const a=i*Math.PI/4;box(Math.cos(a)*.61,5.06,z+Math.sin(a)*.61,.02,.21,.02,brass,.005);}
 }
 // Inlaid compass at the arrival end, with a modest amount of polished metal.
 for(const radius of [1.22,1.28]){const o=put(new T.TorusGeometry(radius,.012,6,96),brass,0,.025,8);o.rotation.x=Math.PI/2;}
 for(let i=0;i<8;i++){const a=i*Math.PI/4;const tick=box(Math.sin(a)*1.05,.026,8+Math.cos(a)*1.05,.025,.01,.2,brass,.002);tick.rotation.y=a;}
 // Curved pedestal layers and small recessed fasteners give displays manufactured edges.
 if(area!=='gel')for(const y of [.08,.18,.28]){const pedestal=put(new T.CylinderGeometry(1.87,1.92,.08,80),y===.18?brass:panel,.2,y,-4);pedestal.receiveShadow=true;}
 if(area!=='gel')for(let i=0;i<12;i++){const a=i*Math.PI/6;put(new T.SphereGeometry(.022,8,6),brass,.2+Math.cos(a)*1.84,.32,-4+Math.sin(a)*1.84);}
 // Perimeter floor border leaves the full navigation path intact.
 for(const x of [-3.35,3.35])box(x,.018,0,.25,.02,25,panel,.006);
 return {palette:accent};
}
