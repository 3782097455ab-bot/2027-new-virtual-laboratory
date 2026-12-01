import * as T from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { surfaceTexture } from './atmosphere';
import { proteinModel } from './proteins';
import type { Area } from './worldMap';

type Footprint = { x: number; z: number; w: number; d: number };
type Station = { x: number; z: number; y?: number };
const PALETTE = {
  hub:        ['#e4f4ff', '#263d35', '#90745b', '#aba69d', '#fff1cc', '#83c8bd'],
  culture:    ['#e0f1ff', '#66745a', '#b0a293', '#a6a39a', '#fff2cc', '#bade68'],
  archive:    ['#211c33', '#51465e', '#8d839e', '#898192', '#ffdfeb', '#c898ef'],
  gel:        ['#dcefff', '#34696a', '#8a9ca2', '#a4aeb4', '#fff2d7', '#52daeb'],
  copy:       ['#162d3d', '#274c5d', '#8b9ba4', '#8b969f', '#fff0dc', '#4ad8f6'],
  build:      ['#dce9f0', '#785740', '#a18870', '#a29285', '#ffe0b0', '#ffb752'],
  passage:    ['#102d35', '#224750', '#8c9ba0', '#909b9e', '#ffecd9', '#5bddda'],
  observatory:['#111a36', '#263343', '#79818e', '#838991', '#ffe9d4', '#91df60'],
} as const;

export function buildGallery(scene: T.Scene, area: Area) {
  const [sky, wallColor, trimColor, floorColor, white, accent] = PALETTE[area];
  const daylight = ['hub', 'culture', 'gel', 'build'].includes(area);
  const room = new T.Group();
  const reflectors: Reflector[] = [];
  scene.add(room);
  scene.background = new T.Color(sky);
  scene.fog = new T.FogExp2(sky, .003);
  const standard = (color: string, metalness = .12, roughness = .5) =>
    new T.MeshStandardMaterial({ color, metalness, roughness });
  const lit = (color: string, strength = 2) =>
    new T.MeshStandardMaterial({color, emissive: color, emissiveIntensity: strength * .34, roughness: .36});
  const pane = (color: string, opacity: number) =>
    new T.MeshPhysicalMaterial({ color, transparent: true, opacity, depthWrite: false, roughness: .17, metalness: .12, side: T.DoubleSide });
  const wall = standard(wallColor, .15), trim = standard(trimColor, .57, .3);
  const cabinet = standard('#9c9c98', .59, .33), rubber = standard('#242c31', .2);
  const porcelain = standard('#e1dfd3', .22, .32), brass = standard('#c49a47', .6, .33);
  const warm = lit(white, .95), bio = lit(accent, .26), glass = pane('#a6e5ed', .085);
  const steelGrain = surfaceTexture('metal');
  trim.bumpMap = cabinet.bumpMap = steelGrain;
  trim.bumpScale = cabinet.bumpScale = .018;
  wall.bumpMap=steelGrain;wall.bumpScale=.025;
  const floorTexture = surfaceTexture('stone');
  floorTexture.repeat.set(5, 7);
  const floor = standard(floorColor, .24, .48);
  floor.map = floor.bumpMap = floorTexture;
  floor.bumpScale = .035;
  const footprints: Footprint[] = [];
  const motion: Array<(t: number) => void> = [];
  const previewLights: T.PointLight[] = [];
  const add = (g: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0, parent: T.Object3D = room) => {
    const o = new T.Mesh(g, m);
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  };
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, m: T.Material, parent?: T.Object3D) =>
    add(new T.BoxGeometry(w, h, d), m, x, y, z, parent);
  const rounded = (x: number, y: number, z: number, w: number, h: number, d: number, m: T.Material, parent?: T.Object3D) =>
    add(new RoundedBoxGeometry(w, h, d, 2, Math.min(.13, w / 5, h / 5, d / 5)), m, x, y, z, parent);
  const cylinder = (x: number, y: number, z: number, r: number, h: number, m: T.Material, parent?: T.Object3D, r2 = r) =>
    add(new T.CylinderGeometry(r, r2, h, 40), m, x, y, z, parent);
  const ring = (x: number, y: number, z: number, r: number, thickness: number, m: T.Material, parent?: T.Object3D) => {
    const o = add(new T.TorusGeometry(r, thickness, 8, 72), m, x, y, z, parent);
    o.rotation.x = Math.PI / 2;
    return o;
  };
  const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x,y,z);
  const pipe = (pts: T.Vector3[], r: number, m: T.Material, parent?: T.Object3D) =>
    add(new T.TubeGeometry(new T.CatmullRomCurve3(pts), Math.max(12, pts.length * 3), r, 7, false), m, 0, 0, 0, parent);
  function beam(a: T.Vector3, b: T.Vector3, width: number, m: T.Material) {
    const center = a.clone().lerp(b, .5);
    const o = box(center.x, center.y, center.z, width, a.distanceTo(b), width, m);
    o.quaternion.setFromUnitVectors(vec(0, 1, 0), b.clone().sub(a).normalize());
  }
  function pointLight(x: number, y: number, z: number, color: string, intensity: number, range: number) {
    const lamp = new T.PointLight(color, intensity * .26, range);
    lamp.position.set(x,y,z);
    lamp.userData.fullIntensity = intensity * .26;
    scene.add(lamp);
    previewLights.push(lamp);
  }
  function cabinetDesk(x: number, z: number, w: number, d: number, height = .94) {
    rounded(x, height / 2, z, w, height, d, cabinet);
    rounded(x, height + .04, z, w + .1, .12, d + .1, porcelain);
    box(x, .1, z + d/2 + .01, w - .12, .047, .021, warm);
    const bays = Math.max(2, Math.round(w / .85));
    for (let i = 0; i < bays; i++) {
      const xx = x + ((i + .5)/bays - .5)*w;
      for (let row = 0; row < 2; row++) {
        rounded(xx, .31 + row*.33, z + d/2, w/bays-.04, .31, .045, cabinet);
        box(xx, .40 + row*.33, z+d/2+.04, .24, .025, .04, trim);
      }
    }
    footprints.push({x,z,w:w+.12,d:d+.12});
  }
  function casework(x: number, z: number, r: number, h: number) {
    cylinder(x,.27,z,r+.14,.54,cabinet);
    ring(x,.15,z,r+.15,.036,warm);
    cylinder(x,h/2+.54,z,r,h,glass);
    ring(x,.55+h,z,r,.06,trim);
    ring(x,.55,z,r,.06,trim);
    for(let i=0;i<6;i++) {
      const a=i*Math.PI/3;
      box(x+Math.cos(a)*r,h/2+.54,z+Math.sin(a)*r,.035,h,.035,trim);
    }
    footprints.push({x,z,w:r*1.8,d:r*1.8});
  }
  function labScreen(x: number, y: number, z: number, kind: 'cycle'|'gel'|'photo', s=1, tilt=0, angle=0) {
    const canvas = document.createElement('canvas');
    canvas.width=384; canvas.height=240;
    const ctx=canvas.getContext('2d')!;
    ctx.fillStyle='#102332';ctx.fillRect(0,0,384,240);
    ctx.strokeStyle='#37566a';ctx.lineWidth=1;
    for(let i=0;i<7;i++){ctx.beginPath();ctx.moveTo(32,34+i*27);ctx.lineTo(355,34+i*27);ctx.stroke();}
    if(kind==='cycle'){
      ctx.strokeStyle='#68e4f8';ctx.lineWidth=4;ctx.beginPath();
      for(let i=0;i<16;i++){const px=35+i*20; const py=[175,55,55,130,130,90,90,55][i%8];ctx.lineTo(px,py);}ctx.stroke();
    } else if(kind==='gel'){
      for(let i=0;i<6;i++)for(let j=0;j<7;j++)if(i===0||(i*3+j*7)%5<2){

        ctx.fillStyle=j%2?'#9edfff':'#c6baf9';ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=9;ctx.fillRect(37+i*51,36+j*25,28,4);
      }
    } else {
      for(let i=0;i<65;i++){
        ctx.fillStyle=i%4?'#7db993':'#d3d5b2';ctx.beginPath();
        ctx.ellipse(18+(Math.sin(i*11)+1)*174,18+(Math.cos(i*23)+1)*99,4,2,i,0,Math.PI*2);ctx.fill();
      }
    }
    const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
    const g=new T.Group();g.position.set(x,y,z);g.rotation.set(tilt,angle,0,'YXZ');room.add(g);
    rounded(0,0,0,1.16*s,.76*s,.08*s,rubber,g);
    add(new T.PlaneGeometry(1.08*s,.67*s),new T.MeshBasicMaterial({map:texture}),0,0,.045*s,g);
  }
  function tubeVial(x:number,y:number,z:number,r:number,h:number,m:T.Material,parent?:T.Object3D) {
    const profile=[new T.Vector2(0,0),new T.Vector2(r*.22,h*.04),new T.Vector2(r*.9,h*.53),new T.Vector2(r,h*.95),new T.Vector2(r,h)];
    add(new T.LatheGeometry(profile,28),m,x,y,z,parent);
    cylinder(x,y+h,z,r*1.08,h*.045,porcelain,parent);
    ring(x,y+h*.61,z,r*.9,Math.max(.007,r*.026),bio,parent);
  }
  function benchTubes(x:number,y:number,z:number) {
    rounded(x,y+.045,z,.58,.09,.38,trim);
    for(let a=0;a<4;a++)for(let b=0;b<2;b++)tubeVial(x+(a-1.5)*.135,y+.05,z+(b-.5)*.16,.042,.24,glass);
  }
  function microscope(x:number,y:number,z:number) {
    rounded(x,y+.055,z,.78,.11,.72,rubber);
    rounded(x+.24,y+.42,z-.11,.18,.75,.35,porcelain);
    rounded(x,y+.82,z-.14,.57,.22,.34,porcelain);
    rounded(x-.02,y+.36,z+.04,.54,.045,.43,rubber);
    cylinder(x-.03,y+.56,z+.02,.13,.17,cabinet);
    for(const offset of [-.07,.07]) {
      const barrel=cylinder(x+offset,y+.93,z+.08,.069,.31,rubber);
      barrel.rotation.x=Math.PI*.28;
    }
    cylinder(x-.025,y+.394,z+.05,.14,.025,bio);
  }
  function thermalCycler(x:number,y:number,z:number) {
    rounded(x,y+.16,z,1.12,.31,.83,porcelain);
    rounded(x,y+.325,z-.04,.77,.035,.48,rubber);
    for(let a=0;a<6;a++)for(let b=0;b<4;b++)
      cylinder(x+(a-2.5)*.112,y+.37,z-.05+(b-1.5)*.095,.036,.092,porcelain);
    const lid=rounded(x,y+.68,z-.36,1.04,.63,.105,porcelain);
    lid.rotation.x=-.36;
    const inner=rounded(x,y+.68,z-.298,.86,.49,.035,cabinet);
    inner.rotation.x=-.36;
    labScreen(x,y+.23,z+.426,'cycle',.56,-.27);
  }
  function plant(x: number, z: number, s=1, inRoom=true) {
    if(inRoom) cylinder(x,.22*s,z,.38*s,.44*s,porcelain);
    const colors=[standard('#566929',0,.75),standard('#728438',0,.74),standard('#304b2c',0,.73)];
    const leafGeometry=new T.PlaneGeometry(1,1,6,12);
    const v=leafGeometry.attributes.position;
    for(let i=0;i<v.count;i++){const yy=v.getY(i)+.5,xx=v.getX(i);
      v.setXYZ(i,xx*Math.pow(Math.sin(Math.PI*yy),.7)*.8,yy,Math.abs(xx)*.16+yy*yy*.22);}
    leafGeometry.computeVertexNormals();
    const material=colors[Math.floor((x+z+100)%3)];material.side=T.DoubleSide;
    const leaves=new T.InstancedMesh(leafGeometry,material,inRoom?25:43);
    const p=new T.Object3D();
    if(inRoom)pipe([vec(x,.38*s,z),vec(x+.03*s,.8*s,z),vec(x,1.54*s,z)],.017*s,colors[2]);
    for(let i=0;i<leaves.count;i++){
      const a=i*2.39996,h=(.42+i/leaves.count*.87)*s;
      p.position.set(x+Math.cos(a)*.12*s,h,z+Math.sin(a)*.12*s);
      p.rotation.set(.45+(i%5)*.18,a,(i%2?.18:-.18));
      p.scale.set(.52*s,.76*s,1);p.updateMatrix();leaves.setMatrixAt(i,p.matrix);
    }
    room.add(leaves);
  }
  function capsid(x:number,y:number,z:number,r:number,open:boolean,wire=false) {
    const shape=new T.IcosahedronGeometry(1,0);
    const positions=shape.getAttribute('position');
    const group=new T.Group();group.position.set(x,y,z);group.rotation.set(.15,.15,.1);room.add(group);
    const colors=['#af9dea','#827cca','#cfabed','#d8c5a7'].map(c=>lit(c,.12));
    const beads:Array<{p:T.Vector3;r:number}>[]=colors.map(()=>[]);
    for(let i=0;i<positions.count;i+=3){
      const [a,b,c]=[0,1,2].map(j=>vec().fromBufferAttribute(positions,i+j));
      const center=a.clone().add(b).add(c).multiplyScalar(1/3);
      if(open&&center.z>.48&&center.y>.02)continue;
      if(wire){
        for(const [start,end] of [[a,b],[b,c],[c,a]])pipe([start.clone().multiplyScalar(r),end.clone().multiplyScalar(r)],r*.047,colors[3],group);
        continue;
      }
      for(let j=0;j<=6;j++)for(let k=0;k<=6-j;k++){
        const edge=j===0||k===0||j+k===6;
        const p=a.clone().multiplyScalar(1-(j+k)/6).addScaledVector(b,j/6).addScaledVector(c,k/6).multiplyScalar(r*.96);
        beads[edge?3:(i/3)%3].push({p,r:r*(edge?.077:.087)});
      }
    }
    shape.dispose();
    const matrix=new T.Matrix4();
    for(let i=0;i<4;i++)if(beads[i].length){
      const cloud=new T.InstancedMesh(new T.SphereGeometry(1,9,7),colors[i],beads[i].length);
      beads[i].forEach(({p,r},j)=>cloud.setMatrixAt(j,matrix.makeScale(r,r,r).setPosition(p)));
      group.add(cloud);
    }
    motion.push(t=>{group.rotation.y=.16+Math.sin(t*.17)*.32;});
  }
  function cell(x:number,y:number,z:number,r:number,color:string,seed:number) {
    const group=new T.Group();group.position.set(x,y,z);room.add(group);
    const skin=add(new T.SphereGeometry(r,36,22),pane(color,.17),0,0,0,group);
    skin.scale.set(1,1.08,.87);

    const mantle=new T.MeshPhysicalMaterial({color,roughness:.28,metalness:.12,emissive:color,emissiveIntensity:.20});
    const bead=add(new T.IcosahedronGeometry(r*.44,3),mantle,.1*r,.04*r,.02*r,group);bead.scale.set(1,.9,.8);
    const specks=new T.InstancedMesh(new T.SphereGeometry(1,10,8),mantle,52);
    const p=new T.Object3D();
    for(let i=0;i<52;i++){
      const a=i*2.39996+seed, h=(i/51)*2-1, dist=Math.sqrt(1-h*h);
      p.position.set(Math.cos(a)*dist*r*.79,h*r*.87,Math.sin(a)*dist*r*.66);
      p.scale.setScalar(r*(.065+.065*(.5+.5*Math.sin(i*7))));p.updateMatrix();specks.setMatrixAt(i,p.matrix);
    }
    group.add(specks);
    // Irregular membrane filaments: different axes avoid a stacked-ring silhouette.
    const filament=lit(color,.45);
    for(let band=0;band<10;band++){
      const axis=vec(Math.sin(band*2.4+seed),Math.cos(band*1.7),Math.sin(band*3.1)).normalize();
      const orient=new T.Quaternion().setFromUnitVectors(vec(0,1,0),axis);
      const path=Array.from({length:33},(_,i)=>{
        const a=i/32*Math.PI*2, ripple=1+.025*Math.sin(a*5+band);
        const p=vec(Math.cos(a)*r*ripple,.07*r*Math.sin(a*3+band),Math.sin(a)*r*ripple).applyQuaternion(orient);
        return p.multiply(vec(1,1.08,.87));
      });
      pipe(path,r*.006,filament,group);
    }
    const folds=lit(color,.24);
    for(let i=0;i<7;i++){
      const a=i*2.39996+seed;
      const end=vec(Math.cos(a)*r*.74,Math.sin(a*1.9)*r*.65,Math.sin(a)*r*.65);
      pipe([vec(.08*r,.06*r,0),end.clone().multiplyScalar(.45).add(vec(0,r*.15,0)),end],r*.014,folds,group);
    }
    motion.push(t=>{group.position.y=y+Math.sin(t*.48+seed)*r*.065;group.rotation.y=Math.sin(t*.23+seed)*.4;});
  }
  function bubbles(x:number,y:number,z:number,rx:number,ry:number,rz:number,count:number) {
    const positions=new Float32Array(count*3);
    for(let i=0;i<count;i++){
      positions[i*3]=x+Math.sin(i*18.26)*rx;
      positions[i*3+1]=y+Math.cos(i*31.16)*ry;
      positions[i*3+2]=z+Math.sin(i*13.19)*rz;
    }
    const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(positions,3));
    const material=new T.ShaderMaterial({
      uniforms:{time:{value:0},color:{value:new T.Color(accent)},height:{value:ry},center:{value:y}},
      vertexShader:'uniform float time;uniform float height;uniform float center;varying float a;void main(){vec3 p=position;p.y=center+mod(p.y-center+height+time*.16,height*2.)-height;p.x+=sin(time+p.z*5.)*.04;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(16./-mv.z,1.2,6.);a=.25+.27*sin(position.z*17.);}',
      fragmentShader:'uniform vec3 color;varying float a;void main(){float s=1.-smoothstep(0.,.5,length(gl_PointCoord-.5));gl_FragColor=vec4(color,s*a);}',
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    });
    room.add(new T.Points(geometry,material));
    motion.push(t=>{material.uniforms.time.value=t;});
  }

  if(daylight) {
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
    const q=canvas.getContext('2d')!,gradient=q.createLinearGradient(0,0,0,256);
    gradient.addColorStop(0,'#76a0c5');gradient.addColorStop(.45,'#b9d5e4');gradient.addColorStop(1,'#ecdfc5');
    q.fillStyle=gradient;q.fillRect(0,0,512,256);
    for(let i=0;i<40;i++){const x=(i*127)%512,y=25+(i*23)%115;
      const cloud=q.createRadialGradient(x,y,0,x,y,44);cloud.addColorStop(0,'rgba(255,255,255,.18)');cloud.addColorStop(1,'rgba(255,255,255,0)');
      q.fillStyle=cloud;q.fillRect(x-45,y-45,90,90);}
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
    add(new T.SphereGeometry(65,40,20),new T.MeshBasicMaterial({map,side:T.BackSide}),0,0,0).userData.noCast=true;
  }
  const chamberHeight = area==='observatory'?4.7:area==='copy'||area==='passage'?4.1:4.7;
  box(0,-.14,0,15.4,.28,27.4,floor).userData.noCast=true;
  const mirror = new Reflector(new T.PlaneGeometry(14.35,26.5),{
    textureWidth:512,textureHeight:512,multisample:0,clipBias:.003,shader:{
      uniforms:{color:{value:new T.Color('#b0aca5')},tDiffuse:{value:null},textureMatrix:{value:null}},
      vertexShader:'uniform mat4 textureMatrix;varying vec4 r;varying float facing;void main(){r=textureMatrix*vec4(position,1.);vec4 p=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);facing=1.-abs(dot(n,normalize(-p.xyz)));gl_Position=projectionMatrix*p;}',
      fragmentShader:'uniform sampler2D tDiffuse;varying vec4 r;varying float facing;void main(){vec2 uv=r.xy/r.w;vec3 c=texture2D(tDiffuse,uv).rgb*.34;c+=texture2D(tDiffuse,uv+vec2(.002,0.)).rgb*.165;c+=texture2D(tDiffuse,uv-vec2(.002,0.)).rgb*.165;c+=texture2D(tDiffuse,uv+vec2(0.,.003)).rgb*.165;c+=texture2D(tDiffuse,uv-vec2(0.,.003)).rgb*.165;gl_FragColor=vec4(c,.055+.14*pow(facing,3.));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>}',
    },
  });
  const mirrorMaterial=mirror.material as T.ShaderMaterial;
  mirrorMaterial.transparent=true;mirrorMaterial.depthWrite=false;mirrorMaterial.polygonOffset=true;mirrorMaterial.polygonOffsetFactor=-1;
  mirror.position.y=.007;mirror.rotation.x=-Math.PI/2;mirror.renderOrder=1;room.add(mirror);
  reflectors.push(mirror);
  for(let x=-6;x<=6;x+=2)box(x,.001,0,.014,.006,26.9,trim);
  for(let z=-12;z<=12;z+=2)box(0,.001,z,15,.006,.015,trim);
  const portals:Station[]=[
    {x:-6.45,z:7.7},{x:6.45,z:7.7},{x:-6.45,z:-9.9},{x:6.45,z:-9.9},{x:0,z:-11.7},
  ];
  // Set actual architectural thresholds and align the interaction anchors to them.
  const gate = (x:number,z:number,side:boolean) => {
    const p=new T.Group();p.position.set(x,0,z);p.rotation.y=side?Math.PI/2:0;room.add(p);
    rounded(-.98,1.23,0,.17,2.46,.23,trim,p);
    rounded(.98,1.23,0,.17,2.46,.23,trim,p);
    rounded(0,2.51,0,2.12,.21,.25,trim,p);
    box(0,2.42,.025,1.7,.05,.12,warm,p);
    box(0,.018,0,1.72,.024,.42,brass,p);
  };
  const solidBack = !['culture','observatory','hub'].includes(area);
  for(const side of [-1,1]){
    const sideExhibit=(side<0&&['hub','passage','gel','culture'].includes(area))||(side>0&&area==='copy');
    for(let i=0;i<12;i++){
      const z=12.1-i*2.2, nearDoor=Math.abs(z-7.7)<1.13||Math.abs(z+9.9)<1.13;
      if(nearDoor){box(side*7.28,3.65,z,.22,2.04,2.18,wall);continue;}
      if(sideExhibit&&z<5&&z>-9){
        box(side*7.23,.26,z,.19,.52,2.19,trim);
        box(side*7.23,chamberHeight-.17,z,.2,.34,2.19,trim);
      }else box(side*7.26,chamberHeight/2,z,.23,chamberHeight,2.18,wall);
      box(side*7.08,.12,z,.14,.24,2.18,trim);
      box(side*7.09,.24,z,.038,.03,1.28,warm);
    }
    for(const z of [7.7,-9.9]){
      gate(side*7.05,z,true);
      box(side*8,1.48,z,.2,2.96,2.12,rubber);
    }
  }
  for(let x=-6.6;x<=6.7;x+=2.2){
    if(Math.abs(x)<.1){gate(0,-12.83,false);box(0,3.61,-13.03,2.19,2.2,.23,wall);continue;}
    box(x,solidBack?chamberHeight/2:.26,-13.03,2.19,solidBack?chamberHeight:.52,.25,solidBack?wall:trim);
    if(!solidBack)box(x,chamberHeight*.5,-13.06,2.15,chamberHeight*.91,.024,glass);
    box(x-1.08,chamberHeight/2,-12.92,.10,chamberHeight,.18,trim);
  }
  box(0,1.5,-14.2,2.1,3,.2,rubber);
  box(0,chamberHeight*.5,13.49,15.2,chamberHeight,.23,wall);
  if(daylight||area==='observatory'){
    const radial=area==='hub'||area==='observatory';
    if(radial){
      const radius=area==='hub'?13.3:14.5, z0=-2.1;
      const dome=add(new T.SphereGeometry(radius,48,24,0,Math.PI*2,0,Math.PI*.5),
        area==='hub'?glass:new T.MeshBasicMaterial({color:sky,side:T.BackSide}),0,3,z0);
      dome.scale.y=area==='hub'?.47:.37;
      for(let i=0;i<14;i++){
        const a=i*Math.PI/7;
        pipe(Array.from({length:21},(_,j)=>{const u=j*Math.PI/40;return vec(Math.cos(a)*Math.sin(u)*radius,3+Math.cos(u)*radius*dome.scale.y,z0+Math.sin(a)*Math.sin(u)*radius);}),.085,trim);
      }
      for(let i=1;i<=5;i++){
        const a=i*.25;ring(0,3+Math.cos(a)*radius*dome.scale.y,z0,Math.sin(a)*radius,.05,trim);
      }
      ring(0,3+radius*dome.scale.y-.45,z0,2,.13,trim);
      ring(0,3+radius*dome.scale.y-.59,z0,1.97,.032,warm);
      if(area==='observatory'){
        const stars=new Float32Array(880*3);
        for(let i=0;i<880;i++){
          const a=i*2.39996,b=.1+(i%101)/101*1.45;
          stars.set([Math.cos(a)*Math.sin(b)*(radius-.22),3+Math.cos(b)*(radius-.24)*dome.scale.y,z0+Math.sin(a)*Math.sin(b)*(radius-.22)],i*3);
        }
        const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(stars,3));
        room.add(new T.Points(g,new T.PointsMaterial({color:'#c5d8fc',size:.037,transparent:true,opacity:.74})));
      }
    } else {
      const roofY=(x:number)=>chamberHeight+2.1*Math.sqrt(Math.max(0,1-(x/7.36)**2));
      for(let z=13;z>=-13;z-=3.25){
        const arc=Array.from({length:19},(_,i)=>{const x=-7.34+i*14.68/18;return vec(x,roofY(x),z);});
        pipe(arc,.13,trim);
      }
      for(let i=0;i<=16;i++){
        const x=-7.2+i*.9;beam(vec(x,roofY(x),13),vec(x,roofY(x),-13),i%4===0?.12:.057,trim);
      }
    }
    if(area!=='observatory') for(let i=0;i<24;i++) plant(-14+i*1.24,-15-(i%3)*1.2,2.5+(i%4)*.57,false);
  }else{
    const vault=area==='archive';
    box(0,chamberHeight+.18,0,vault?10.4:15,.28,27,wall);

    for(const z of [12,7.5,3,-1.5,-6,-10.5]){
      if(vault) for(const side of [-1,1])beam(vec(side*5.1,chamberHeight,z),vec(side*7.17,3.2,z),.25,trim);
      box(0,chamberHeight-.03,z,vault?10.5:14.5,.16,.23,trim);
      if(area!=='archive')rounded(-.6,chamberHeight-.13,z,2.4,.044,.36,warm);
      else for(const side of [-1,1])rounded(side*3.6,chamberHeight-.13,z,1.65,.045,.24,warm);
    }
  }
  if(['hub','archive','build','observatory'].includes(area)){
    const r=area==='hub'?4.65:area==='archive'?3.13:area==='build'?3.05:3.9;
    ring(0,.012,-2,r,.024,brass);
  }else for(const x of [-2.85,2.85])box(x,.012,0,.051,.013,25.3,brass);
  let artifact: Station={x:-2.5,z:-1};
  let focus: Station={x:.2,z:.5};
  let aim = {yaw:0,pitch:.02};
  if(area==='hub'){
    const mirrorStand = new T.Group();
    mirrorStand.position.set(5.1,0,10.35);mirrorStand.rotation.y=-2.43;room.add(mirrorStand);
    rounded(0,1.37,-.045,2.49,2.57,.11,trim,mirrorStand);
    rounded(0,1.37,.018,2.37,2.45,.035,rubber,mirrorStand);
    const dressingMirror=new Reflector(new T.PlaneGeometry(2.28,2.36),{color:0x808080,clipBias:.003,textureWidth:768,textureHeight:768,multisample:0});
    dressingMirror.position.set(0,1.37,.044);mirrorStand.add(dressingMirror);reflectors.push(dressingMirror);
    for(const x of [-1.215,1.215])box(x,1.37,.048,.024,2.44,.028,warm,mirrorStand);
    rounded(0,.07,.04,2.7,.12,.7,trim,mirrorStand);
    footprints.push({x:5.1,z:10.35,w:1.9,d:1.5});
    const exhibit=new T.Group();exhibit.position.set(-6.08,3,-2.85);exhibit.rotation.y=Math.PI/2;room.add(exhibit);
    rounded(0,0,-.86,10.6,4.6,.25,wall,exhibit);
    rounded(0,0,.5,10.6,4.6,.04,glass,exhibit);
    for(const x of [-5.34,5.34])box(x,0,.47,.17,4.73,.27,trim,exhibit);
    for(const y of [-2.31,2.31])box(0,y,.47,10.85,.16,.27,trim,exhibit);
    const dnaColors=[lit('#71d6c8',.7),lit('#ad92d2',.58)];
    for(let s=0;s<2;s++)pipe(Array.from({length:101},(_,i)=>{
      const a=i*.131+s*Math.PI;return vec(-4.85+i*.097,Math.sin(a)*.91,Math.cos(a)*.41);
    }),.101,lit('#d7c17b',.27),exhibit);
    for(let i=0;i<25;i++){
      const a=i*.53,x=-4.7+i*.39;
      pipe([vec(x,Math.sin(a)*.87,Math.cos(a)*.39),vec(x,-Math.sin(a)*.87,-Math.cos(a)*.39)],.053,dnaColors[i%2],exhibit);
    }
    footprints.push({x:-6.3,z:-2.85,w:1.2,d:10.8});
    cabinetDesk(-2.55,-1.25,2.2,.92,.94);
    cabinetDesk(4.1,-6.2,2.4,.9);
    for(const z of [-10,4.5])for(const x of [-5.1,5.3])plant(x,z,.93);
    pointLight(-4.9,2.85,-2.6,accent,28,11);
    aim={yaw:.18,pitch:.06};
  }
  if(area==='culture'){
    for(const [i,z] of [4,-2.2,-8.1].entries()){
      const radius=1.4-i*.13, height=4.6-i*.27,x=-4.7+i*.20;
      casework(x,z,radius,height);
      cylinder(x,height+.64,z,radius+.07,.2,trim);
      ring(x,height+.53,z,radius+.08,.044,warm);
      pipe([vec(x+.8,.53,z+1),vec(x+1.22,.42,z+1.18),vec(x+1.48,.18,z+1.44)],.095,trim);
      for(let j=0;j<6;j++){
        const a=j*2.4;
        cell(x+Math.cos(a)*.57,2.7+j%3*.54,z+Math.sin(a)*.55,.48+j%3*.075,j%3===0?'#cda94e':accent,j+i*3);
      }
      bubbles(x,2.64,z,radius*.84,1.85,radius*.84,105);
      pointLight(x,2.3,z,accent,i===0?26:14,8);
    }
    cabinetDesk(4.9,-.8,3.35,1.05);microscope(4.54,1.01,-.75);benchTubes(5.5,.99,-.6);
    artifact={x:4.67,z:-.03,y:2.28};
    for(const z of [-10,-7,-4,3.4,6.3])plant(6.53,z,1.07);
    aim={yaw:.12,pitch:.06};
  }
  if(area==='archive'){
    casework(0,-4.3,1.46,4.02);
    ring(0,4.58,-4.3,1.32,.047,warm);
    capsid(0,3.58,-4.3,1.04,true);capsid(0,2.31,-4.3,.72,false);capsid(0,1.22,-4.3,.40,false,true);
    pointLight(.4,3.73,-3.5,accent,34,10);
    for(const side of [-1,1])for(const z of [-6.45,-3.4,-.35,2.7]){
      box(side*6.58,1.76,z,.75,3.49,2.84,trim);
      for(let row=0;row<8;row++)for(let col=0;col<3;col++){
        const d=z+(col-1)*.92,y=.27+row*.41;
        box(side*6.14,y,d,.1,.38,.88,cabinet);
        box(side*6.075,y+.045,d,.035,.035,.22,porcelain);
      }
      box(side*6.08,3.53,z,.075,.056,2.5,warm);
    }
    cabinetDesk(-3.65,-.65,1.84,.86);labScreen(-3.7,1.42,-.66,'photo',.68);
    artifact={x:-3.65,z:.1,y:2.08};
    const ringLight=add(new T.TorusGeometry(2.32,.052,8,8),warm,0,4.54,-4.3);
    ringLight.rotation.x=Math.PI/2;
  }
  if(area==='gel'){
    const water = new T.ShaderMaterial({
      uniforms:{time:{value:0}},
      vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec2 v;uniform float time;void main(){float a=sin(v.x*32.+sin(v.y*37.+time*.5)*2.);float b=sin(v.y*71.+sin(v.x*41.-time*.6)*2.);float f=pow(max(0.,a*.5+b*.5),8.);gl_FragColor=vec4(vec3(.033,.30,.35)+vec3(.31,.64,.66)*f,1.);}',
    });
    motion.push(t=>{water.uniforms.time.value=t;});
    for(const [x,z,w,d] of [[-5.03,-2.7,3.1,8.4],[5.05,3.85,2.7,3.25]]){
      rounded(x,.16,z,w,.33,d,trim);
      add(new T.PlaneGeometry(w-.17,d-.17),water,x,.336,z).rotation.x=-Math.PI/2;
      footprints.push({x,z,w,d});
    }
    const slabGeometry = new T.BoxGeometry(5.6,3.05,.35,28,20,2);
    const vertices=slabGeometry.attributes.position;
    for(let i=0;i<vertices.count;i++){
      const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i);
      vertices.setXYZ(i,x+Math.sin(y*8+x*2.5)*.049,y+Math.cos(x*6+y*4)*.075,z+Math.sin(y*10-x*8)*.065);
    }
    slabGeometry.computeVertexNormals();
    const slab=new T.Group();slab.position.set(-5.06,2.02,-2.7);slab.rotation.y=Math.PI/2;room.add(slab);
    const hydrogel=pane('#43dce9',.38);hydrogel.emissive.set('#26a4b9');hydrogel.emissiveIntensity=.45;
    add(slabGeometry,hydrogel,0,0,0,slab);
    const bandMaterial=lit('#d498ff',1.75), well=lit('#57e5ff',.55);
    for(let lane=0;lane<7;lane++){
      const x=-2.32+lane*.77;
      rounded(x,1.1,.23,.43,.19,.085,rubber,slab);rounded(x,.99,.277,.43,.025,.02,well,slab);
      for(let j=0;j<6;j++)if(lane===0||(lane*7+j*4)%7<3||(lane+j)%4===0){
        const band=rounded(x,.69-j*.34+(lane%3)*.065,.26,.45,.053,.027,bandMaterial,slab);
        band.rotation.z=Math.sin(lane*2.7+j)*.024;
      }
    }
    bubbles(-5.05,2.12,-2.7,.45,1.56,2.88,130);
    cabinetDesk(4.45,-2.85,3.75,1.03);
    rounded(3.62,1.12,-2.89,.84,.24,.59,glass);rounded(3.62,1.10,-2.89,.71,.075,.44,bio);
    rounded(4.46,1.16,-2.89,.49,.33,.45,porcelain);
    for(const [i,c] of ['#a74235','#22262b'].entries())pipe([vec(4.27+i*.15,1.22,-2.67),vec(4.13+i*.05,1.53,-2.61),vec(3.8+i*.15,1.25,-2.85)],.018,standard(c));
    labScreen(5.44,1.47,-2.86,'gel',.86);
    artifact={x:4.36,z:-2.02,y:2.18};
    pointLight(-4.65,2.1,-2.45,accent,28,10);
    aim={yaw:.08,pitch:.035};
  }
  if(area==='copy'){
    cabinetDesk(-1.98,-1.42,2.8,1.54);
    thermalCycler(-1.48,1.01,-1.3);benchTubes(-2.79,1.01,-.95);
    artifact={x:-1.6,z:-.33,y:2.18};
    box(6.77,2.17,-2.76,.12,3.65,11.9,wall);
    rounded(5.79,.62,-2.9,1.59,1.21,10.8,cabinet);
    box(4.99,.44,-2.9,.04,.075,10.1,lit('#ffad45',2.3));
    for(let i=0;i<7;i++) {
      const z=1.93-i*1.49,hero=i===1,r=hero?.64:.33,h=hero?2.81:1.55;

      cylinder(5.69,1.31,z,r+.13,.17,trim);
      tubeVial(5.69,1.34,z,r,h,pane(accent,.17));
      if(hero){
        const protein=proteinModel('polymerase',accent);
        protein.position.set(5.69,2.72,z);protein.scale.setScalar(.68);protein.rotation.z=Math.PI/2;room.add(protein);
        motion.push(t=>{protein.rotation.y=.55+Math.sin(t*.36)*.42;protein.position.y=2.72+Math.sin(t*.72)*.049;});
        add(new T.SphereGeometry(.09,18,12),lit('#ff9a31',3),5.45,2.7,z+.28);
        bubbles(5.69,2.59,z,.39,1.02,.39,85);
      }
    }
    footprints.push({x:5.85,z:-2.9,w:1.87,d:10.8});
    pointLight(4.54,2.7,.46,accent,48,11);
    aim={yaw:-.16,pitch:.04};
  }
  if(area==='build'){
    const x=0,z=-3.8;
    cylinder(x,.49,z,1.69,.97,cabinet);
    cylinder(x,1,z,1.77,.13,porcelain);
    ring(x,.12,z,1.72,.045,warm);
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5;
      const panel=rounded(x+Math.sin(a)*1.68,.53,z+Math.cos(a)*1.68,.91,.71,.065,cabinet);
      panel.rotation.y=a;
    }
    footprints.push({x,z,w:2.98,d:2.98});
    microscope(-.72,1.07,-3.75);benchTubes(.75,1.07,-3.43);
    rounded(.25,1.27,-4.43,.8,.4,.6,glass);
    const protein=proteinModel('ligase',accent);
    protein.position.set(x,3.99,z);protein.scale.setScalar(2.12);protein.rotation.z=-.42;room.add(protein);
    motion.push(t=>{protein.rotation.y=.2+Math.sin(t*.24)*.22;protein.position.y=3.99+Math.sin(t*.55)*.045;});
    ring(x,5.78,z,2.83,.092,trim);ring(x,5.70,z,2.82,.034,warm);
    for(let i=0;i<5;i++){
      const a=i*Math.PI*2/5;
      cylinder(Math.cos(a)*2.32,5.41,z+Math.sin(a)*2.32,.07,.59,trim);
    }
    cabinetDesk(-4.4,-1,2.23,1);labScreen(-4.45,1.43,-1,'photo',.63);
    cabinetDesk(4.62,-7.6,3.1,1);thermalCycler(4.65,1.01,-7.7);
    artifact={x:-4.35,z:-.25,y:2.14};
    pointLight(0,3.88,-3.12,accent,54,11);
    aim={yaw:0,pitch:.09};
  }
  if(area==='passage'){
    box(-7.2,2.12,-2.5,.16,3.76,11.6,standard('#236c75',.32,.4));
    box(-4.8,2.1,-2.5,.028,3.65,11.55,glass);
    for(const y of [.18,.8,1.16,3.96])box(-4.73,y,-2.5,.08,.06,11.55,y===.18?warm:trim);
    for(let i=0;i<6;i++)box(-4.72,1.98,3.2-i*2.25,.11,3.96,.095,trim);
    const lipid=new T.InstancedMesh(new T.SphereGeometry(.15,13,9),lit('#cdcc85',.19),40*3*2);
    const tails=new T.InstancedMesh(new T.CylinderGeometry(.019,.022,.47,6),lit('#a6c38a',.28),40*3*2);
    const dummy=new T.Object3D();
    for(let i=0;i<40;i++)for(let j=0;j<3;j++)for(let side=0;side<2;side++){
      const z=2.95-i*.279,x=-6.76+j*.44,y=2.68+(side?1:-1)*.52+Math.sin(i*.27)*.095;
      const index=(i*3+j)*2+side;
      const visible=Math.abs(z+1.5)>.70||j===0;
      dummy.position.set(x,y,z);dummy.scale.setScalar(visible?1:.01);dummy.rotation.z=0;dummy.updateMatrix();lipid.setMatrixAt(index,dummy.matrix);
      dummy.position.y+=side?-.34:.34;dummy.rotation.z=(side?1:-1)*.19;dummy.updateMatrix();tails.setMatrixAt(index,dummy.matrix);
    }
    room.add(lipid,tails);
    for(let lobe=0;lobe<8;lobe++){
      const a=lobe*Math.PI/4,x=-6.14+Math.sin(a)*.44,z=-1.5+Math.cos(a)*.53;
      const mesh=add(new T.IcosahedronGeometry(.5,3),lit('#2392ab',.17),x,2.68,z);mesh.scale.set(.69,1.68,.64);
    }
    cell(-5.97,1.12,-4.46,.56,'#947dd3',4);cell(-6.08,1.31,.75,.47,'#a38bcd',6);
    footprints.push({x:-6.13,z:-2.5,w:2.75,d:11.6});
    bubbles(-5.95,2.07,-2.6,1.0,1.76,5.5,175);
    cabinetDesk(4.4,-1.1,3.18,1.0);
    for(const [i,c] of ['#55768a','#b7a48a','#986255'].entries()){
      const bin=standard(c,.25);
      box(3.35+i*.48,1.06,-1.07,.42,.10,.38,bin);
      for(const side of [-1,1])box(3.35+i*.48+side*.19,1.17,-1.07,.055,.26,.39,bin);
    }
    rounded(5.11,1.27,-1.22,.59,.48,.4,glass);
    pipe([vec(4.94,1.49,-1.2),vec(4.94,1.73,-1.2),vec(5.21,1.73,-1.22),vec(5.27,1.46,-1.22)],.033,trim);
    artifact={x:4.5,z:-.33,y:2.15};
    pointLight(-4.44,2.67,-1.89,accent,43,12);
    aim={yaw:.10,pitch:.055};
  }
  if(area==='observatory'){
    const mx=0,mz=-4.5;
    casework(mx,mz,1.41,1.96);
    microscope(mx,.57,mz);
    labScreen(.98,.99,mz+.99,'photo',.5,-.4);
    artifact={x:0,z:-2.88,y:2.35};focus={x:.1,z:-1.55};
    for(const x of [-4.8,4.8]){
      cabinetDesk(x,-6.5,2.9,1.09);
      labScreen(x-.62,1.55,-6.51,x<0?'photo':'gel',.83);
      labScreen(x+.64,1.55,-6.51,x<0?'photo':'gel',.83);
    }
    const background=standard('#20494b',.2,.4);
    box(0,2.29,-12.96,13.4,3.76,.19,background);
    box(0,2.29,-11.28,13.46,3.82,.04,pane('#71c7c6',.07));
    for(let x=-6.65;x<=6.65;x+=2.66)box(x,2.26,-11.19,.115,4.06,.14,trim);
    for(const y of [.54,1.11,4.2])box(0,y,-11.13,13.5,.07,.12,trim);
    footprints.push({x:0,z:-12.25,w:13.4,d:1.72});
    for(let i=0;i<9;i++)cell(-5.76+i*1.42,1.9+Math.sin(i*2.31)*1.02,-12.0,.64+i%3*.18,accent,i);
    const fiber=lit('#89cb59',.48);
    for(let i=0;i<6;i++)pipe(Array.from({length:31},(_,j)=>{
      const x=-6.45+j*.43;return vec(x,2.42+Math.sin(x*.56+i*.45)*.85+i*.145,-12.51+Math.sin(x*.86+i)*.24);
    }),.05,fiber);
    bubbles(0,2.45,-11.86,6.4,1.51,.42,180);
    const sample=add(new T.SphereGeometry(.116,20,12),lit('#59ff80',3.3),-.027,.984,mz+.053);
    sample.visible=false;
    pointLight(0,2.25,-3.28,'#75ff9a',14,8);
    pointLight(1.8,3,-10.7,'#69c69b',35,12);
    motion.push(t=>{sample.scale.setScalar(1+.1*Math.sin(t*3.5));});
    room.userData.sample=sample;
    aim={yaw:0,pitch:.045};
  }

  // Fill visible room panels using a single off-axis shadow source in daylight rooms.
  const sun = new T.DirectionalLight(daylight?'#fff1d1':'#e7edff',daylight?1.9:.65);
  sun.position.set(-7,10,5);sun.target.position.set(1,0,-3);
  sun.castShadow=daylight;sun.shadow.mapSize.set(1536,1536);
  Object.assign(sun.shadow.camera,{left:-13,right:13,top:14,bottom:-14,near:1,far:38});
  sun.shadow.normalBias=.028;sun.shadow.bias=-.00014;sun.shadow.camera.updateProjectionMatrix();
  scene.add(sun,sun.target);
  const skyFill=new T.HemisphereLight(daylight?'#dbeaff':white,daylight?'#797a72':'#5f5667',daylight?.79:.47);
  scene.add(skyFill);
  for(const z of [6,-5])pointLight(area==='passage'?1.1:0,chamberHeight-.64,z,white,daylight?29:48,17);
  function canStand(x:number,z:number,radius=.25) {
    if(x<-6.69||x>6.69||z<-12.05||z>11.5)return false;
    return !footprints.some(f=>Math.abs(x-f.x)<f.w/2+radius&&Math.abs(z-f.z)<f.d/2+radius);
  }
  function nearestWalkable(x:number,z:number){
    if(canStand(x,z))return {x,z};
    for(let r=.25;r<5;r+=.25)for(let i=0;i<32;i++){
      const a=i*Math.PI/16,nx=x+Math.cos(a)*r,nz=z+Math.sin(a)*r;
      if(canStand(nx,nz))return {x:nx,z:nz};
    }
    return {x:0,z:9};
  }
  return {

    portals,artifact,focus,aim,canStand,nearestWalkable,
    reflectPlayer(camera:T.Camera){for(const reflector of reflectors)reflector.getReflectionCamera(camera).layers.enable(1);},
    update(t:number,still:boolean,observed:boolean,observing:boolean){
      if(!still)for(const animate of motion)animate(t);
      const sample=room.userData.sample as T.Mesh|undefined;
      if(sample)sample.visible=observed;
      skyFill.intensity=observing?.11:daylight?.79:.47;
      sun.intensity=observing?.13:daylight?2.9:1.05;
      for(const lamp of previewLights)lamp.intensity=observing?lamp.userData.fullIntensity*(lamp.color.g>lamp.color.r?.72:.09):lamp.userData.fullIntensity;
    },
    dispose(){sun.shadow.dispose();for(const reflector of reflectors)reflector.dispose();},
  };
}

