import {surfaceTexture} from './atmosphere';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as T from 'three';
import type { Area } from './worldMap';
export function furnishGallery(scene:T.Scene,area:Area){
 const stone=new T.MeshStandardMaterial({color:'#c4c8b5',roughness:.83}),teal=new T.MeshStandardMaterial({color:'#254c4a',roughness:.68}),bronze=new T.MeshStandardMaterial({color:'#ae9462',metalness:.55,roughness:.4}),wood=new T.MeshStandardMaterial({color:'#74624b',roughness:.75}),leaf=new T.MeshStandardMaterial({color:'#446e5b',roughness:.85}),paper=new T.MeshStandardMaterial({color:'#d6cbb0',roughness:.9}),light=new T.MeshBasicMaterial({color:'#e2d7b0'});
 const mesh=(g:T.BufferGeometry,m:T.Material,x:number,y:number,z:number)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);scene.add(o);return o;};
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material)=>mesh(new RoundedBoxGeometry(w,h,d,2,Math.min(.035,w/4,h/4,d/4)),m,x,y,z);
 // Furniture stays outside the central walking strip and existing interaction points.
 for(const side of [-1,1]){
  for(const z of [8,2,-4,-10]){
   box(side*5.25,1.35,z,.26,2.7,.34,stone);box(side*5.25,2.8,z,.45,.12,.5,bronze);box(side*5.25,.15,z,.46,.3,.55,teal);box(side*5.05,1.7,z,.05,.7,.1,light);
   box(side*5.64,1.4,z-1.8,.12,2.8,2.8,stone);box(side*5.55,1.5,z-1.8,.08,1.9,2.25,teal);
   for(const y of [.65,1.45,2.25])box(side*5.3,y,z-1.8,.55,.07,2.1,wood);
   for(let i=0;i<5;i++){
    const book=box(side*5.32,.88+(i%2)*.8,z-2.55+i*.31,.28,.36+(i%3)*.06,.11,i%2?bronze:paper);book.rotation.x=(i%2?1:-1)*.07;
   }
  }
  for(const z of [5,-7]){
   mesh(new T.CylinderGeometry(.3,.23,.48,24),teal,side*4.85,.26,z);mesh(new T.TorusGeometry(.295,.025,6,30),bronze,side*4.85,.5,z).rotation.x=Math.PI/2;
   for(let i=0;i<6;i++){const l=mesh(new T.SphereGeometry(.24,10,8),leaf,side*4.85+Math.cos(i*2.4)*.2,.7+i*.075,z+Math.sin(i*2.4)*.2);l.scale.set(.5,1.7,.18);l.rotation.set(.3,i*2.4,.3);}
  }
 }
 const tileTexture=surfaceTexture('stone');tileTexture.repeat.set(1,1);
 for(let z=10;z>=-10;z-=2)for(const x of [-2,0,2])box(x,-.004,z,1.97,.014,1.97,new T.MeshStandardMaterial({color:(z/2+x)%2?'#829389':'#89988b',roughness:.58,metalness:.09,map:tileTexture,bumpMap:tileTexture,bumpScale:.018}));
 for(const x of [-3.1,3.1])box(x,.01,0,.018,.012,25,bronze);
 box(0,2,-12,11,4,.2,teal);box(0,.25,-11.85,11,.5,.15,stone);
 mesh(new T.CircleGeometry(1.46,64),teal,0,2.15,-11.84);mesh(new T.TorusGeometry(1.46,.045,8,80),bronze,0,2.15,-11.81);
 for(let i=0;i<16;i++){const a=i*2.4;mesh(new T.SphereGeometry(.035,8,6),light,Math.cos(a)*(i%3+.7)*.36,2.15+Math.sin(a)*(i%3+.7)*.36,-11.73);}
 // Framed evidence table and a usable lower shelf.
 for(const x of [-3.12,-1.88])for(const z of [-1.36,-.64])box(x,.35,z,.065,.7,.065,bronze);
 box(-2.5,.24,-1,1.32,.06,.82,teal);box(-2.5,.74,-1,1.57,.06,1.05,wood);
 for(let i=0;i<3;i++){const p=box(-2.75+i*.22,.78,-.91,.25,.017,.31,paper);p.rotation.y=(i-1)*.15;}
 if(area==='hub'){
  for(const z of [3.8,4.2])box(2.1,.62,z,1.65,.045,.055,bronze);
  box(2.1,.51,4,1.62,.08,.62,wood);box(2.1,.35,4,1.4,.07,.12,teal);
 }
 // Scientific displays have a distinct base rather than floating into a workbench.
 const base=mesh(new T.CylinderGeometry(1.85,2.02,.22,64),teal,.2,.12,-4);base.userData.exhibit=true;
 if(area!=='gel')mesh(new T.TorusGeometry(1.9,.02,8,80),bronze,.2,.24,-4).rotation.x=Math.PI/2;
 if(area==='gel')base.visible=false;
}
