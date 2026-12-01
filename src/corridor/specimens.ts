import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import type {Area} from './worldMap';

// Enlarged conceptual exhibits; these are not molecular-scale reconstructions.
export function specimens(scene:T.Scene,area:Area){
 const group=new T.Group();group.position.set(.2,0,-4);scene.add(group);
 const pearl=new T.MeshStandardMaterial({color:'#a3c8bd',roughness:.38,metalness:.12});
 const gold=new T.MeshStandardMaterial({color:'#c6a467',roughness:.34,metalness:.48});
 const dark=new T.MeshStandardMaterial({color:'#183638',roughness:.42,metalness:.22});
 const blue=new T.MeshStandardMaterial({color:'#72aabb',roughness:.38,metalness:.1});
 const glow=new T.MeshStandardMaterial({color:'#88c2b3',emissive:'#3c857c',emissiveIntensity:.4,roughness:.4});
 const glass=new T.MeshPhysicalMaterial({color:'#b5d6d0',transparent:true,opacity:.15,depthWrite:false,roughness:.14,metalness:.08,side:T.DoubleSide});
 const add=(geo:T.BufferGeometry,mat:T.Material,x:number,y:number,z:number,parent:T.Object3D=group)=>{const o=new T.Mesh(geo,mat);o.position.set(x,y,z);parent.add(o);return o;};
 const tube=(points:T.Vector3[],r:number,mat:T.Material,parent:T.Object3D=group)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(points),96,r,8,false),mat,0,0,0,parent);
 const rotating:T.Group[]=[];
 if(area==='culture'){
  // Two side specimens: a culture dish and a capped archive tube.
  const dish=new T.Group();dish.position.set(2.35,1.1,-1.3);dish.rotation.x=.32;group.add(dish);
  add(new T.CylinderGeometry(.56,.56,.09,64),glass,0,0,0,dish);
  add(new T.CylinderGeometry(.53,.53,.035,64),new T.MeshStandardMaterial({color:'#ad9970',roughness:.65}),0,-.015,0,dish);
  const lip=add(new T.TorusGeometry(.56,.022,8,64),pearl,0,.04,0,dish);lip.rotation.x=Math.PI/2;
  for(let i=0;i<17;i++){const a=i*2.4,r=Math.sqrt((i+.5)/17)*.45;const c=add(new T.SphereGeometry(.045+(i%3)*.012,12,8),pearl,Math.cos(a)*r,.025,Math.sin(a)*r,dish);c.scale.y=.35;}
  add(new T.CylinderGeometry(.7,.78,.95,48),dark,2.35,.58,-1.3);
 }
 if(area==='archive'){
  for(let n=0;n<3;n++){
   const plasmid=new T.Group();plasmid.position.set(-.9+n*.9,2+n*.35,0);plasmid.rotation.set(.3+n*.2,.3,n*.3);group.add(plasmid);rotating.push(plasmid);
   for(let strand=0;strand<2;strand++)tube(Array.from({length:121},(_,i)=>{const a=i*Math.PI*2/120,r=.58+.035*Math.cos(a*16+strand*Math.PI);return new T.Vector3(Math.cos(a)*r,Math.sin(a)*r,Math.sin(a*16+strand*Math.PI)*.035);}),.018,strand?gold:pearl,plasmid);
   for(let i=0;i<12;i++){const a=i*Math.PI/6;const feature=add(new T.TorusGeometry(.59,.045,8,8,Math.PI*.095),i%3===0?blue:gold,0,0,0,plasmid);feature.rotation.z=a;}
  }
 }
 if(area==='copy'||area==='build'){
  for(let strand=0;strand<2;strand++){
   const molecule=new T.Group();group.add(molecule);
   const start=area==='build'?(strand?-1.7:.35):-1.5;
   const height=area==='build'?2.35:2.05+strand*.65;
   for(let rail=0;rail<2;rail++){
    const pts=Array.from({length:70},(_,i)=>{const x=start+i*(area==='build'?1.25:3)/69,a=i*.19+rail*Math.PI;return new T.Vector3(x,height+Math.sin(a)*.22,Math.cos(a)*.22);});
    tube(pts,.035,strand?gold:pearl,molecule);
   }
   for(let i=0;i<20;i++){const x=start+i*(area==='build'?1.25:3)/19,a=i*.69;const r=add(new T.CylinderGeometry(.018,.018,.44,8),i%3?blue:gold,x,height,0,molecule);r.rotation.x=a;}
  }
  // Alignment guide is visibly a display instrument, distinct from the molecules.
  for(const x of [-1.9,1.9]){add(new T.CylinderGeometry(.14,.18,1.25,24),dark,x,.94,0);const ring=add(new T.TorusGeometry(.5,.035,8,48),gold,x,2.35,0);ring.rotation.y=Math.PI/2;}
  const plate=add(new RoundedBoxGeometry(3.9,.12,1.3,3,.05),dark,0,1.3,0);plate.receiveShadow=true;
 }
 if(area==='passage'){
  // Two leaflets and hydrophobic tails provide a readable membrane cross-section.
  const heads=new T.InstancedMesh(new T.SphereGeometry(.075,12,8),pearl,240);
  const tails=new T.InstancedMesh(new T.CylinderGeometry(.014,.014,.21,6),gold,480);group.add(heads,tails);const d=new T.Object3D();
  for(let i=0;i<120;i++)for(let side=0;side<2;side++){
   const x=(i%15-7)*.23,y=1.2+Math.floor(i/15)*.22,z=Math.sin(x*.7)*.35+(side?-.18:.18);
   d.position.set(x,y,z);d.rotation.set(0,0,0);d.updateMatrix();heads.setMatrixAt(i*2+side,d.matrix);
   for(let t=0;t<2;t++){d.position.set(x+(t?-.022:.022),y,z+(side?.1:-.1));d.rotation.x=Math.PI/2;d.updateMatrix();tails.setMatrixAt((i*2+side)*2+t,d.matrix);}
  }
  for(const x of [-.8,.8]){const pore=add(new T.TorusGeometry(.24,.07,12,40),blue,x,2.1,Math.sin(x*.7)*.35);pore.scale.y=1.2;}
 }
 if(area==='gel'){
  add(new RoundedBoxGeometry(5.1,.18,5,3,.07),dark,0,.22,0);
  add(new RoundedBoxGeometry(4.65,.11,4.6,3,.04),glass,0,.35,0);
  for(let lane=0;lane<5;lane++){
   add(new T.BoxGeometry(.44,.025,.15),dark,-1.7+lane*.85,.42,-1.8);
   const count=lane===0?7:3;
   for(let j=0;j<count;j++){const z=-1.3+j*(lane===0?.45:1.05)+(lane%2)*.11;add(new RoundedBoxGeometry(.42,.015,.055,2,.007),glow,-1.7+lane*.85,.423,z);}
  }
  for(const x of [-2.48,2.48])for(let i=0;i<18;i++)add(new T.BoxGeometry(i%5===0?.14:.07,.01,.015),gold,x,.32,-2+i*.23);
 }
 return {update(t:number,still:boolean){if(!still)rotating.forEach((g,i)=>g.rotation.y=Math.sin(t*.14+i)*.22+.2);}};
}
