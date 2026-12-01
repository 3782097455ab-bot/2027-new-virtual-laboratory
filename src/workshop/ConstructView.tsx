import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { Config, Outcome } from './construction';

type Props = { config: Config; result: Outcome; frame: number; label: string };

export function ConstructView({ config, result, frame, label }: Props) {
  const mount = useRef<HTMLDivElement>(null);
  const engine = useRef<{
    render: (c: Config, r: Outcome, f: number) => void;
  } | null>(null);
  useEffect(() => {
    const host = mount.current;
    if (!host) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); }
    catch { return; } // The text map beneath the scene carries the same observations.
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    host.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 30);
    camera.position.set(0, 1.6, 6.8);
    camera.lookAt(0, 0.44, 0);
    const fixture = new THREE.Group();
    fixture.rotation.set(-0.25, 0.16, 0);
    scene.add(fixture, new THREE.HemisphereLight(0xe3fffb, 0x233c48, 2.6));
    const light = new THREE.DirectionalLight(0xffffff, 2);
    light.position.set(-2, 4, 3);
    scene.add(light);
    function arc(start: number, length: number, color: number) {
      const mesh = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.13, 14, 80, length),
        new THREE.MeshStandardMaterial({ color, roughness: 0.38 }));
      mesh.rotation.z = start;
      return mesh;
    }
    const backbone = arc(Math.PI * .75, Math.PI * 1.5, 0x58b9b4);
    const insert = new THREE.Group();
    const segment = arc(Math.PI * .25, Math.PI * .5, 0xf6b458);
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(.29, .52, 12), new THREE.MeshStandardMaterial({ color: 0xfff0c7 }));
    arrow.position.set(0, 1.29, .14);
    insert.add(segment, arrow);
    fixture.add(backbone, insert);
    const closure = arc(Math.PI * .25, Math.PI * .5, 0x58b9b4);
    fixture.add(closure);
    function draw(c: Config, r: Outcome, f: number) {
      arrow.rotation.z = c.direction === 'forward' ? -Math.PI / 2 : Math.PI / 2;
      insert.visible = c.insert !== 'none';
      closure.visible = c.insert === 'none' && r === 'empty' && f === 3;
      insert.position.y = f === 3 && r !== 'open' ? 0 : [0.9, 0.67, 0.36, 0.5][f];
      renderer.render(scene, camera);
    }
    let redraw = () => renderer.render(scene, camera);
    function size() {
      const w = Math.max(1, host!.clientWidth), h = Math.max(1, host!.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      redraw();
    }
    engine.current = { render(c, r, f) { redraw = () => draw(c, r, f); redraw(); } };
    const observer = new ResizeObserver(size);
    observer.observe(host); size();
    return () => {
      observer.disconnect(); engine.current = null;
      for (const mesh of [backbone, segment, arrow, closure]) { mesh.geometry.dispose(); mesh.material.dispose(); }
      renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove();
    };
  }, []);
  useEffect(() => engine.current?.render(config, result, frame), [config, result, frame]);
  return <div className="construct-view" ref={mount} role="img" aria-label={label} />;
}

