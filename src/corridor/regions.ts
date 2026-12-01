import * as T from 'three';
import type {Area} from './worldMap';
export const REGION_STYLE:Record<Area,{sky:string;floor:string;key:string;fill:string}>={
 hub:{sky:'#153b39',floor:'#536f67',key:'#ffe6bc',fill:'#c7ede0'},
 culture:{sky:'#072c25',floor:'#254d40',key:'#bfe7b4',fill:'#6ecbb1'},
 archive:{sky:'#1b132e',floor:'#332b46',key:'#ddc5fb',fill:'#a6a3dd'},
 gel:{sky:'#051f38',floor:'#17374b',key:'#a6d8ef',fill:'#78c1dd'},
 copy:{sky:'#101f3c',floor:'#233448',key:'#bacaff',fill:'#829ee4'},
 build:{sky:'#30201b',floor:'#493a32',key:'#ffd2a1',fill:'#d3b39b'},
 passage:{sky:'#052b31',floor:'#18494a',key:'#a9eee1',fill:'#79cfc7'},
 observatory:{sky:'#080f29',floor:'#202a41',key:'#c5d1fc',fill:'#92ace2'}
};
export function regionalWorld(scene:T.Scene,area:Area){
 const style=REGION_STYLE[area],moving:T.Object3D[]=[],waves:{value:number}={value:0};
 const mat=(c:string,metalness=.1,roughness=.55)=>new T.MeshStandardMaterial({color:c,metalness,roughness});
 const shell=mat(style.floor,.25),trim=mat(area==='build'?'#bf8b51':'#a9c7bd',.65,.3),ink=mat('#10232d',.3),glow=new T.MeshStandardMaterial({color:style.fill,emissive:style.fill,emissiveIntensity:1.2});
 const glass=new T.MeshPhysicalMaterial({color:style.fill,roughness:.25,transparent:true,opacity:.12,depthWrite:false,side:T.DoubleSide});
 const add=(g:T.BufferGeometry,m:T.Material,x:number,y:number,z:number)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);scene.add(o);return o;};
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material)=>add(new T.BoxGeometry(w,h,d),m,x,y,z);
 const tube=(pts:T.Vector3[],r:number,m:T.Material)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(pts),60,r,9,false),m,0,0,0);
 const ring=(x:number,y:number,z:number,r:number,m:T.Material)=>add(new T.TorusGeometry(r,.055,10,80),m,x,y,z);
 // A shared ground plane is kept navigable; surrounding volumes carry the regional identity.
 if(area==='hub')return {update(_t:number,_still:boolean){}};
 if(area==='culture'){
  // Organic ribs and cell-like alcoves form a living canopy rather than a museum roof.
  for(const side of [-1,1])for(let i=0;i<6;i++){
   const z=10-i*4;
   tube([new T.Vector3(side*5.5,0,z),new T.Vector3(side*5,2.8,z-.3),new T.Vector3(side*3.5,5,z+.2),new T.Vector3(side*.6,6.1,z-.5)],.18,shell);
   const sac=add(new T.SphereGeometry(1.25,32,22),glass,side*6,2.7,z);sac.scale.set(1,1.6,1);moving.push(sac);
   for(let j=0;j<7;j++){const a=j*2.4;add(new T.SphereGeometry(.09,12,8),glow,side*5.65+Math.cos(a)*.4,1.6+j*.31,z+Math.sin(a)*.75);}
   for(let j=0;j<3;j++){const leaf=add(new T.SphereGeometry(.55,20,12),mat(j%2?'#45794e':'#30645d'),side*(4.9+j*.3),.5+j*.65,z+.9);leaf.scale.set(.4,1.8,.15);leaf.rotation.z=side*(.5+j*.2);}
  }
  for(let i=0;i<12;i++){const a=i*Math.PI/6;const o=add(new T.SphereGeometry(.28,16,12),glass,Math.cos(a)*4.7,4.5+Math.sin(i)*.6,-5+Math.sin(a)*3);moving.push(o);}
 }
 if(area==='archive'){
  // Tall violet archive stacks, floating cards, and a suspended circular index.
  for(const side of [-1,1])for(const z of [9,3,-3,-9]){
   box(side*5.35,2.4,z,.55,4.8,2.8,shell);
   for(let y=0;y<6;y++){box(side*5, .45+y*.72,z,.15,.61,2.5,ink);for(let j=0;j<4;j++)box(side*4.89,.45+y*.72,z-.95+j*.62,.06,.38,.38,j%3?trim:glow);}
   const orbit=ring(side*5.05,4.9,z,.64,trim);orbit.rotation.y=Math.PI/2;
  }
  for(const radius of [2.1,2.35,2.6]){const r=ring(.2,4.95,-4,radius,trim);r.rotation.x=Math.PI/2;moving.push(r);}
  for(let i=0;i<12;i++){const a=i*Math.PI/6;const card=box(.2+Math.cos(a)*2.8,4.75,-4+Math.sin(a)*2.8,.42,.57,.025,i%3?trim:glow);card.rotation.y=-a;}
  box(0,5.9,0,11,.2,26,ink);
 }
 if(area==='gel'){
  // A cyan shallow bay surrounds an opaque raised walkway.
  const water=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:waves},vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;uniform float time;void main(){float w=pow(.5+.5*sin(p.x*3.+sin(p.y*2.+time*.4)+time*.3),9.);float fine=pow(.5+.5*sin(p.y*9.-time*.8),22.);gl_FragColor=vec4(vec3(.025,.18,.28)+vec3(.1,.45,.52)*(w*.4+fine*.12),.88);}'});
  for(const side of [-1,1]){const pool=add(new T.PlaneGeometry(8,28,1,1),water,side*7.5,-.04,0);pool.rotation.x=-Math.PI/2;box(side*3.85,.015,0,.12,.12,27,trim);}
  for(const side of [-1,1])for(let i=0;i<6;i++){
   const z=10-i*4;const rock=add(new T.DodecahedronGeometry(1.1,0),mat('#173d52',.3),side*(6.6+i%2),.6,z);rock.scale.y=1.6;
   for(let j=0;j<4;j++)box(side*(5.5+j*.22),1.2+j*.35,z,.055,1.6+j*.3,.055,j%2?trim:glow);
  }
  for(let i=0;i<5;i++){const arc=ring(0,1.5,-11-i*.25,3.8+i*.22,trim);arc.scale.y=.75;}
 }
 if(area==='copy'){
  // Repeating angular portals and overhead travelling markers evoke iterative copying.
  for(const z of [10,5,0,-5,-10]){
   const pts=[[-5,0],[-5,3.8],[-2.6,6],[2.6,6],[5,3.8],[5,0]].map(([x,y])=>new T.Vector3(x,y,z));
   for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],beam=add(new T.CylinderGeometry(.13,.13,a.distanceTo(b),6),shell,0,0,0);beam.position.copy(a).add(b).multiplyScalar(.5);beam.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize());}
   for(const x of [-4.9,4.9])box(x,2.4,z,.06,2.2,.13,glow);
  }
  for(const side of [-1,1])for(let i=0;i<16;i++){const z=11-i*1.5;box(side*5.6,1.2,z,.4,2.4,.4,ink);box(side*5.35,1.7,z,.1,.3,.65,i%3?trim:glow);}
  for(let i=0;i<12;i++){const o=add(new T.OctahedronGeometry(.09),glow,(i%3-1)*1.2,5.35,10-i*2);moving.push(o);}
 }
 if(area==='build'){
  // Warm industrial workshop: structural gantry, ducts, riveted panels and tool storage.
  for(const side of [-1,1]){
   for(const y of [4.9,5.3])tube([new T.Vector3(side*4.8,y,12),new T.Vector3(side*4.8,y,0),new T.Vector3(side*4.8,y,-12)],.14,trim);
   for(const z of [8,0,-8]){box(side*5.3,2.2,z,.5,4.4,.5,shell);box(side*5.1,1.4,z-1.8,.7,2.8,2.6,ink);for(let j=0;j<4;j++){box(side*4.7,.55+j*.58,z-1.8,.06,.45,2.3,shell);box(side*4.64,.55+j*.58,z-1.8,.07,.035,.35,trim);}}
  }
  for(const z of [7,-1,-9]){box(0,4.55,z,10,.35,.45,shell);for(const x of [-3,0,3])box(x,4.3,z,1.2,.07,.3,glow);}
  for(const side of [-1,1])for(let i=0;i<20;i++){const stripe=box(side*3.8,.012,10-i*1.1,.22,.02,.5,i%2?trim:ink);stripe.rotation.y=.6;}
  for(let i=0;i<3;i++){const gear=ring(-5,3.2,-6+i*.3,.8+i*.14,trim);gear.rotation.y=Math.PI/2;}
 }
 if(area==='passage'){
  // The visitor walks through an enlarged membrane channel, between two curved leaflets.
  const heads=new T.InstancedMesh(new T.SphereGeometry(.16,14,10),trim,360),d=new T.Object3D();scene.add(heads);let n=0;
  for(const side of [-1,1])for(let z=0;z<18;z++)for(let y=0;y<10;y++){
   const yy=.35+y*.48,xx=side*(5.3+Math.sin(yy)*.32);d.position.set(xx,yy,11-z*1.35);d.updateMatrix();heads.setMatrixAt(n++,d.matrix);
  }
  for(const z of [8,0,-8]){const a=ring(0,2.5,z,5.2,glass);a.scale.y=.84;const b=ring(0,2.5,z-.25,5.2,trim);b.scale.y=.84;}
  for(const side of [-1,1])for(let i=0;i<8;i++){const vesicle=add(new T.SphereGeometry(.48,24,16),glass,side*6.5,1.3+(i%3)*1.2,9-i*2.8);add(new T.SphereGeometry(.11,12,8),glow,side*6.5,1.3+(i%3)*1.2,9-i*2.8);moving.push(vesicle);}
 }
 if(area==='observatory'){
  // Open planetarium silhouette, without the long corridor ceiling or library walls.
  const dome=add(new T.SphereGeometry(17,48,32),new T.MeshBasicMaterial({color:'#080f25',side:T.BackSide}),0,0,-2);dome.scale.y=.8;
  for(const z of [-12]){const a=ring(0,3.2,z,5.3,trim);a.scale.y=.8;}
  for(let i=0;i<5;i++){const a=ring(.2,.05,-4,2.4+i*.65,i===0?glow:trim);a.rotation.x=Math.PI/2;}
  const starGeo=new T.BufferGeometry(),p=new Float32Array(540*3);for(let i=0;i<540;i++){const a=i*2.39996,y=.1+(i%71)/71*1.3;p[i*3]=Math.cos(a)*Math.cos(y)*16;p[i*3+1]=Math.sin(y)*12;p[i*3+2]=-2+Math.sin(a)*Math.cos(y)*16;}starGeo.setAttribute('position',new T.BufferAttribute(p,3));scene.add(new T.Points(starGeo,new T.PointsMaterial({color:'#bdcfee',size:.04,transparent:true,opacity:.8})));
  for(const side of [-1,1])for(const z of [7,0,-7]){box(side*5.2,.4,z,.7,.8,1.5,ink);const lens=ring(side*5.2,1.5,z,.52,trim);lens.rotation.y=-side*.6;add(new T.CircleGeometry(.48,40),glass,side*5.2,1.5,z+.02);}
 }
 return {update(t:number,still:boolean){waves.value=still?0:t;moving.forEach((o,i)=>{if(!o.userData.baseY)o.userData.baseY=o.position.y;o.position.y=o.userData.baseY+(still?0:Math.sin(t*.35+i)*.09);if(!still&&area==='copy')o.rotation.y=t*.15;});}};
}
