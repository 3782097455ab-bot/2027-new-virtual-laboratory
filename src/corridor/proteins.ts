import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import structures from './protein-structures.json';

export function proteinModel(kind: 'polymerase' | 'ligase', color: string) {
  const data = structures[kind];
  const root = new T.Group();
  root.userData = { pdb: data.pdb, source: data.source, chain: data.chain };
  const base = new T.Color(color);
  const materials = ['helix','sheet','loop'].map((_, i) => new T.MeshPhysicalMaterial({
    color: base.clone().offsetHSL(i === 1 ? -.025 : .012, -.03, i === 2 ? -.08 : 0),
    roughness: .32, metalness: .23, clearcoat: .3, clearcoatRoughness: .3,
    emissive: base, emissiveIntensity: .08, side: T.DoubleSide,
  }));
  const edgeMaterial = new T.MeshStandardMaterial({color:base.clone().offsetHSL(0,-.1,.15),roughness:.35,metalness:.1});
  const parts: T.BufferGeometry[][] = [[], [], [], []];
  for (const segment of data.segments) {
    const points = segment.points.map(p => new T.Vector3(p[0],p[1],p[2]));
    const curve = new T.CatmullRomCurve3(points, false, 'centripetal');
    const steps = Math.max(8, points.length * 5);
    if (segment.kind === 'loop') {
      parts[2].push(new T.TubeGeometry(curve, steps, .011, 6, false));
      continue;
    }
    const directions = segment.normals.map(p => new T.Vector3(p[0],p[1],p[2]).normalize());
    for(let i=1;i<directions.length;i++) if(directions[i].dot(directions[i-1])<0)directions[i].negate();
    const vertices:number[] = [], indices:number[] = [], edges:[T.Vector3[],T.Vector3[]]=[[],[]];
    for(let i=0;i<=steps;i++){
      const t=i/steps, u=t*(points.length-1), lower=Math.min(Math.floor(u),directions.length-2);
      const point=curve.getPoint(t), tangent=curve.getTangent(t);
      const side=directions[lower].clone().lerp(directions[lower+1],u-lower);
      side.addScaledVector(tangent,-side.dot(tangent)).normalize();
      const sheet=segment.kind==='sheet';
      const taper=sheet&&t>.78?Math.max(.04,(1-t)/.22):1;
      const width=(sheet?.061:.037)*taper;
      for(let s=0;s<2;s++){
        const p=point.clone().addScaledVector(side,(s?1:-1)*width);
        vertices.push(p.x,p.y,p.z);edges[s].push(p);
      }
      if(i<steps)indices.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geometry.setIndex(indices);geometry.computeVertexNormals();
    parts[segment.kind==='sheet'?1:0].push(geometry);
    for(const path of edges)parts[3].push(new T.TubeGeometry(new T.CatmullRomCurve3(path),steps,.0038,4,false));
  }
  // Merge ribbons by material so the molecular display adds only four draw calls.
  for (const [i, list] of parts.entries()) {
    if (!list.length) continue;
    for (const geometry of list) geometry.deleteAttribute('uv');
    const geometry = mergeGeometries(list);
    if (geometry) root.add(new T.Mesh(geometry, i === 3 ? edgeMaterial : materials[i]));
    for (const part of list) part.dispose();
  }
  return root;
}

