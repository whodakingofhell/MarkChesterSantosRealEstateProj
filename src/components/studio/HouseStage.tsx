'use client';
import { useEffect, useRef, useState } from 'react';
import type * as THREE from 'three';

/** Real-time 3D model of a two-storey modern house, built for this site (not a listing).
 *  Turns slowly; drag to look around. Renders only while on screen. Still frame under reduced motion. */
export function HouseStage({ className = '' }: { className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const root = box.current;
    if (!root) return;
    let dispose = () => {};
    let cancelled = false;
    (async () => {
      const THREE = await import('three');
      if (cancelled) return;
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const dark = () => document.documentElement.classList.contains('dark');
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      root.appendChild(renderer.domElement);
      renderer.domElement.setAttribute('aria-hidden', 'true');

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
      const world = new THREE.Group();
      scene.add(world);

      const mat = (color: string, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...o });
      const plaster = mat('#EFE9DF');
      const stone = mat('#CFC6B6', { roughness: 0.95 });
      const wood = mat('#9A7046', { roughness: 0.7 });
      const dark1 = mat('#2A2724', { roughness: 0.6 });
      const gold = mat('#C19F68', { roughness: 0.35, metalness: 0.6 });
      const glass = new THREE.MeshPhysicalMaterial({ color: '#AFC3C9', roughness: 0.08, metalness: 0.1, transmission: 0, transparent: true, opacity: 0.55, clearcoat: 1 });
      const water = new THREE.MeshPhysicalMaterial({ color: '#7FB3BF', roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.85 });
      const leaf = mat('#5F7552', { roughness: 0.9 });
      const lawn = mat('#B9BF9B', { roughness: 1 });

      const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = world) => {
        const mesh = new THREE.Mesh(geo, m);
        mesh.position.set(x, y, z);
        mesh.castShadow = true; mesh.receiveShadow = true;
        parent.add(mesh);
        return mesh;
      };
      const B = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);

      // Lot
      const plinth = add(new THREE.CylinderGeometry(4.6, 4.75, 0.3, 64), stone, 0, -0.15, 0);
      plinth.castShadow = false;
      add(new THREE.CylinderGeometry(4.4, 4.4, 0.02, 64), lawn, 0, 0.01, 0).castShadow = false;
      // Ground floor: stone base volume + glass front
      add(B(4.2, 1.3, 2.6), stone, -0.2, 0.67, -0.2);
      add(B(3.9, 1.1, 0.04), glass, -0.2, 0.67, 1.12);
      for (let i = 0; i < 5; i++) add(B(0.05, 1.1, 0.06), dark1, -2.15 + i * 0.97, 0.67, 1.13);
      // Upper floor: cantilevered plaster box
      add(B(4.6, 1.15, 2.4), plaster, 0.45, 1.92, -0.05);
      add(B(2.4, 0.8, 0.04), glass, 1.3, 1.95, 1.17);
      // Wood slat screen on upper floor
      for (let i = 0; i < 12; i++) add(B(0.06, 0.95, 0.06), wood, -1.55 + i * 0.13, 1.92, 1.2);
      // Roof slab + gold fascia line
      add(B(4.9, 0.12, 2.7), dark1, 0.45, 2.56, -0.05);
      add(B(4.92, 0.03, 0.03), gold, 0.45, 2.49, 1.31);
      // Side wing
      add(B(1.3, 1.3, 1.6), plaster, 2.55, 0.67, -0.7);
      add(B(0.04, 0.9, 1.2), glass, 3.21, 0.7, -0.7);
      // Pool + deck
      add(B(2.8, 0.06, 1.1), wood, -0.4, 0.05, 2.25);
      add(B(2.4, 0.04, 0.8), water, -0.4, 0.09, 2.25).castShadow = false;
      // Trees
      const tree = (x: number, z: number, s: number) => {
        add(new THREE.CylinderGeometry(0.05 * s, 0.07 * s, 0.9 * s, 8), wood, x, 0.45 * s, z);
        add(new THREE.IcosahedronGeometry(0.55 * s, 1), leaf, x, 1.15 * s, z);
      };
      tree(-3.1, 1.2, 1.1); tree(3.2, 1.6, 0.8); tree(-2.6, -2.4, 1.3); tree(2.2, -2.7, 0.9);
      // Path
      add(B(0.7, 0.03, 1.4), stone, 2.6, 0.03, 1.2);

      // Light
      const hemi = new THREE.HemisphereLight('#FFF6E6', '#8C7B66', 1.1);
      scene.add(hemi);
      const sun = new THREE.DirectionalLight('#FFE7C2', 2.6);
      sun.position.set(6, 9, 5);
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.camera.left = -6; sun.shadow.camera.right = 6; sun.shadow.camera.top = 6; sun.shadow.camera.bottom = -6;
      sun.shadow.bias = -0.0005; sun.shadow.radius = 4;
      scene.add(sun);
      const warm = new THREE.PointLight('#FFC98A', 0, 6);
      warm.position.set(-0.2, 1, 0.4);
      scene.add(warm);

      const applyTheme = () => {
        const d = dark();
        hemi.intensity = d ? 0.35 : 1.1;
        sun.intensity = d ? 0.5 : 2.6;
        warm.intensity = d ? 6 : 0;
        glass.color.set(d ? '#E8C98F' : '#AFC3C9');
        glass.emissive = new THREE.Color(d ? '#6E542D' : '#000000');
      };
      applyTheme();
      const mo = new MutationObserver(applyTheme);
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

      const size = () => {
        const w = root.clientWidth, h = root.clientHeight;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        const far = w / h < 1 ? 17 : 14.5;
        camera.position.set(0, far * 0.42, far);
        camera.lookAt(0, 0.9, 0);
        camera.updateProjectionMatrix();
      };
      size();
      const ro = new ResizeObserver(size);
      ro.observe(root);

      // Drag to orbit; otherwise a slow turntable.
      let yaw = -0.5, vel = reduce ? 0 : 0.0016, dragging = false, lastX = 0;
      const down = (e: PointerEvent) => { dragging = true; lastX = e.clientX; root.setPointerCapture(e.pointerId); };
      const move = (e: PointerEvent) => { if (!dragging) return; const dx = e.clientX - lastX; lastX = e.clientX; yaw += dx * 0.01; vel = dx * 0.0006; };
      const up = () => { dragging = false; if (!reduce) vel = Math.sign(vel || 1) * Math.max(Math.abs(vel), 0.0016); };
      root.addEventListener('pointerdown', down);
      root.addEventListener('pointermove', move);
      root.addEventListener('pointerup', up);
      root.addEventListener('pointercancel', up);

      let raf = 0, visible = false, t = 0;
      const frame = () => {
        t += 1;
        if (!dragging) { yaw += vel; if (!reduce) vel += (Math.sign(vel || 1) * 0.0016 - vel) * 0.02; }
        world.rotation.y = yaw;
        world.position.y = reduce ? 0 : Math.sin(t / 120) * 0.04;
        renderer.render(scene, camera);
        if (visible && !reduce) raf = requestAnimationFrame(frame);
      };
      const io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        cancelAnimationFrame(raf);
        if (visible) raf = requestAnimationFrame(frame);
      });
      io.observe(root);
      renderer.render(scene, camera);
      setReady(true);
      // Reduced motion: re-render on drag only.
      const rmMove = () => { if (reduce && dragging) { world.rotation.y = yaw; renderer.render(scene, camera); } };
      root.addEventListener('pointermove', rmMove);

      dispose = () => {
        cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); mo.disconnect();
        root.removeEventListener('pointerdown', down); root.removeEventListener('pointermove', move);
        root.removeEventListener('pointerup', up); root.removeEventListener('pointercancel', up); root.removeEventListener('pointermove', rmMove);
        scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } });
        renderer.dispose(); renderer.domElement.remove();
      };
    })();
    return () => { cancelled = true; dispose(); };
  }, []);

  return (
    <figure className={`house-stage ${className}`}>
      <div ref={box} className={`house-canvas ${ready ? 'is-ready' : ''}`} role="img" aria-label="3D model of a two-storey modern house with a pool, turning slowly. Drag to look around." />
      <figcaption className="mt-3 text-xs text-secondary-500 dark:text-secondary-400">3D model made for this site, not a listing. Drag to turn it.</figcaption>
    </figure>
  );
}
