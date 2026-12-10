// three.js scene for the listing tour. Loaded only when the tour opens.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { Layout, Room, TourStop } from '@/lib/tour/layout';
import { rng } from '@/lib/tour/layout';

type Opts = { reducedMotion: boolean; dark: boolean };

const WALL_H = 2.7;
const WALL_T = 0.1;
const EXT_T = 0.16;

const PALETTES = {
  timber: { floor: '#D8BE93', floor2: '#CDAF80', wall: '#F6F1E7', accent: '#7FA7A3', fabric: '#E9E1D2', wood: '#A9825A', metal: '#C9B48A' },
  oak: { floor: '#B88A5C', floor2: '#A97C50', wall: '#F2ECE3', accent: '#8C6B4A', fabric: '#D9CFC0', wood: '#6E4E33', metal: '#B79A62' },
  stone: { floor: '#CFC8BD', floor2: '#C2BAAE', wall: '#ECE8E2', accent: '#2F3134', fabric: '#BFB6A8', wood: '#5A4636', metal: '#B08D57' },
  concrete: { floor: '#BEB9B1', floor2: '#B3ADA4', wall: '#F4F2EE', accent: '#1F1F1F', fabric: '#8E8A84', wood: '#7A6450', metal: '#2A2A2A' },
} as const;

function canvasTex(draw: (g: CanvasRenderingContext2D, s: number) => void, size = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  draw(g, size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function planks(a: string, b: string, seed: number) {
  const r = rng(seed);
  return canvasTex((g, s) => {
    const rows = 8;
    for (let i = 0; i < rows; i++) {
      const y = (i * s) / rows;
      let x = -r() * s * 0.5;
      while (x < s) {
        const len = s * (0.35 + r() * 0.45);
        g.fillStyle = r() > 0.5 ? a : b;
        g.fillRect(x, y, len, s / rows);
        g.globalAlpha = 0.08;
        g.fillStyle = '#000';
        for (let k = 0; k < 6; k++) g.fillRect(x, y + r() * (s / rows), len, 1);
        g.globalAlpha = 0.25;
        g.fillRect(x, y, 1, s / rows);
        g.globalAlpha = 1;
        x += len;
      }
      g.globalAlpha = 0.2;
      g.fillStyle = '#000';
      g.fillRect(0, y, s, 1);
      g.globalAlpha = 1;
    }
  });
}

function tiles(a: string, b: string, n: number, grout = '#ffffff') {
  return canvasTex((g, s) => {
    g.fillStyle = grout;
    g.fillRect(0, 0, s, s);
    const t = s / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      g.fillStyle = (i + j) % 3 === 0 ? b : a;
      g.fillRect(i * t + 1.5, j * t + 1.5, t - 3, t - 3);
    }
  });
}

function noise(a: string, seed: number) {
  const r = rng(seed);
  return canvasTex((g, s) => {
    g.fillStyle = a;
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 2600; i++) {
      g.globalAlpha = 0.04 + r() * 0.05;
      g.fillStyle = r() > 0.5 ? '#000' : '#fff';
      g.fillRect(r() * s, r() * s, 1 + r() * 2, 1 + r() * 2);
    }
    g.globalAlpha = 1;
  });
}

function textSprite(text: string, color = '#1a1a1a') {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = 'rgba(255,255,255,0.88)';
  g.beginPath();
  g.roundRect(8, 24, 496, 80, 40);
  g.fill();
  g.fillStyle = color;
  g.font = '600 52px system-ui, -apple-system, Segoe UI, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 256, 66);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false }));
  sp.scale.set(9, 2.25, 1);
  return sp;
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export class TourScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private floors: THREE.Group[] = [];
  private floorOpacity: number[] = [];
  private floorOpacityTarget: number[] = [];
  private fadeMats: THREE.Material[][] = [];
  private raf = 0;
  private clock = new THREE.Clock();
  private tween: null | { from: THREE.Vector3; ctrl: THREE.Vector3; to: THREE.Vector3; tFrom: THREE.Vector3; tTo: THREE.Vector3; start: number; dur: number; done: () => void } = null;
  private bob = new THREE.Vector3();
  private dragging = false;
  private running = true;
  private water?: THREE.Mesh;
  private pal: (typeof PALETTES)[keyof typeof PALETTES];
  private r: () => number;
  private resizeObs: ResizeObserver;

  constructor(private el: HTMLElement, private layout: Layout, private opts: Opts) {
    this.pal = PALETTES[layout.finish];
    this.r = rng(layout.seed);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = opts.dark ? 0.9 : 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.position = 'absolute';
    this.renderer.domElement.style.inset = '0';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.setAttribute('aria-hidden', 'true');
    el.appendChild(this.renderer.domElement);

    this.camera = new THREE.PerspectiveCamera(62, 1, 0.05, 2000);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.rotateSpeed = 0.55;
    this.controls.minDistance = 0.4;
    this.controls.maxDistance = 400;
    this.controls.addEventListener('start', () => (this.dragging = true));
    this.controls.addEventListener('end', () => (this.dragging = false));

    this.build();
    const first = layout.stops[0];
    this.camera.position.set(...first.pos);
    this.controls.target.set(...first.target);
    this.applyFloorFocus(first, true);

    this.resizeObs = new ResizeObserver(() => this.resize());
    this.resizeObs.observe(el);
    this.resize();
    this.loop();
  }

  // ---------- public ----------
  goTo(stop: TourStop, instant = false): Promise<void> {
    this.applyFloorFocus(stop, instant || this.opts.reducedMotion);
    const to = new THREE.Vector3(...stop.pos);
    const tTo = new THREE.Vector3(...stop.target);
    if (instant || this.opts.reducedMotion) {
      this.camera.position.copy(to);
      this.controls.target.copy(tTo);
      this.tween = null;
      return Promise.resolve();
    }
    const from = this.camera.position.clone().sub(this.bob);
    const dist = from.distanceTo(to);
    const ctrl = from.clone().add(to).multiplyScalar(0.5);
    ctrl.y = Math.max(from.y, to.y) + 1.2 + Math.min(dist * 0.18, 8); // the hover arc
    return new Promise((resolve) => {
      this.tween = {
        from, ctrl, to, tFrom: this.controls.target.clone(), tTo,
        start: performance.now(), dur: Math.min(3400, 1500 + dist * 70), done: resolve,
      };
    });
  }

  setRunning(on: boolean) {
    if (on === this.running) return;
    this.running = on;
    if (on) { this.clock.getDelta(); this.loop(); } else cancelAnimationFrame(this.raf);
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.resizeObs.disconnect();
    this.controls.dispose();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => {
        Object.values(x).forEach((v) => v instanceof THREE.Texture && v.dispose());
        x.dispose();
      });
    });
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  // ---------- loop ----------
  private loop = () => {
    if (!this.running) return;
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.elapsedTime;

    if (this.tween) {
      const k = Math.min(1, (performance.now() - this.tween.start) / this.tween.dur);
      const e = ease(k);
      const { from, ctrl, to } = this.tween;
      const a = from.clone().lerp(ctrl, e);
      const b = ctrl.clone().lerp(to, e);
      this.camera.position.copy(a.lerp(b, e));
      this.controls.target.lerpVectors(this.tween.tFrom, this.tween.tTo, e);
      this.bob.set(0, 0, 0);
      if (k >= 1) { const d = this.tween.done; this.tween = null; d(); }
    } else if (!this.opts.reducedMotion && !this.dragging) {
      // gentle hover while idle
      const nb = new THREE.Vector3(Math.sin(t * 0.35) * 0.04, Math.sin(t * 0.9) * 0.035, Math.cos(t * 0.3) * 0.04);
      this.camera.position.add(nb.clone().sub(this.bob));
      this.bob.copy(nb);
    }

    // floor fades
    this.floorOpacity.forEach((o, i) => {
      const target = this.floorOpacityTarget[i];
      if (Math.abs(o - target) < 0.005) return;
      const n = o + (target - o) * Math.min(1, dt * 4);
      this.floorOpacity[i] = n;
      this.setFloorOpacity(i, n);
    });

    if (this.water && !this.opts.reducedMotion) {
      (this.water.material as THREE.MeshStandardMaterial).map!.offset.set(t * 0.004, t * 0.006);
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  };

  private resize() {
    const w = this.el.clientWidth || 1;
    const h = this.el.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  private applyFloorFocus(stop: TourStop, instant: boolean) {
    const overview = stop.id === 'overview';
    this.floors.forEach((_, i) => {
      const target = overview || i <= stop.floor ? 1 : 0.08;
      this.floorOpacityTarget[i] = target;
      if (instant) { this.floorOpacity[i] = target; this.setFloorOpacity(i, target); }
    });
  }

  private setFloorOpacity(i: number, o: number) {
    this.fadeMats[i]?.forEach((m) => {
      m.transparent = o < 0.999 || (m.userData.baseOpacity ?? 1) < 1;
      m.opacity = (m.userData.baseOpacity ?? 1) * o;
      m.depthWrite = o > 0.5;
    });
    this.floors[i].visible = o > 0.02;
  }

  // ---------- building ----------
  private mat(color: string, opts: Partial<THREE.MeshStandardMaterialParameters> = {}, floor?: number) {
    const m = new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...opts });
    m.userData.baseOpacity = opts.opacity ?? 1;
    if (floor != null) (this.fadeMats[floor] ||= []).push(m);
    return m;
  }

  private box(w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D, shadow = true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y, z);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  private build() {
    const L = this.layout;
    const dark = this.opts.dark;
    const sky = L.outlook === 'sea' ? (dark ? '#1d2a3a' : '#cfe0ea') : dark ? '#1a1c22' : '#e7e2d8';
    this.scene.background = new THREE.Color(sky);
    this.scene.fog = new THREE.Fog(sky, 60, L.mode === 'plot' ? 260 : 420);

    const hemi = new THREE.HemisphereLight(dark ? '#8fa0c8' : '#fff6e8', dark ? '#2a2620' : '#b9ad98', dark ? 0.55 : 1.0);
    this.scene.add(hemi);
    const sun = new THREE.DirectionalLight(dark ? '#9fb3ff' : '#fff1d6', dark ? 0.6 : 2.4);
    const span = Math.max(L.footprint.w, L.footprint.d, L.plot ? Math.max(L.plot.w, L.plot.d) : 0);
    sun.position.set(L.footprint.w / 2 - span, L.elevation + span * 1.4 + 10, L.footprint.d / 2 - span * 0.8);
    sun.target.position.set(L.footprint.w / 2, L.elevation, L.footprint.d / 2);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera;
    sc.left = sc.bottom = -span * 1.2 - 6;
    sc.right = sc.top = span * 1.2 + 6;
    sc.far = span * 6 + 200;
    sun.shadow.bias = -0.0004;
    this.scene.add(sun, sun.target);

    if (L.mode === 'plot') this.buildPlot();
    else {
      this.buildSurroundings();
      for (let f = 0; f < L.floorsCount; f++) {
        const g = new THREE.Group();
        this.floors.push(g);
        this.floorOpacity.push(1);
        this.floorOpacityTarget.push(1);
        this.scene.add(g);
        L.rooms.filter((r) => r.floor === f).forEach((r) => this.buildRoom(r, g));
        this.buildSlab(f, g);
      }
      if (L.floorsCount > 1) this.buildStairs();
    }
  }

  private buildSlab(f: number, g: THREE.Group) {
    const L = this.layout;
    const y = L.elevation + f * L.floorHeight;
    const { w, d } = L.footprint;
    // structural slab edge (visible from outside)
    this.box(w + 0.3, 0.25, d + 0.3, this.mat(this.opts.dark ? '#3a3732' : '#d9d3c8', {}, f), w / 2, y - 0.13, d / 2, g);
    // ceiling for this floor (only visible from below)
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(w, d), this.mat('#f7f4ee', { side: THREE.FrontSide, roughness: 1 }, f));
    ceil.rotation.x = Math.PI / 2;
    ceil.position.set(w / 2, y + WALL_H + 0.01, d / 2);
    if (f === L.floorsCount - 1) g.add(ceil);
  }

  private floorMaterial(r: Room) {
    const p = this.pal;
    const seed = this.layout.seed + r.x * 13 + r.z * 7;
    let tex: THREE.Texture;
    let rep = 1.6;
    if (r.kind === 'bath') { tex = tiles('#e9e6e0', '#dcd7cf', 8); rep = 1.2; }
    else if (r.kind === 'kitchen' || r.kind === 'pantry') { tex = tiles(p.floor, p.floor2, 4, '#bfb7aa'); rep = 2.2; }
    else if (r.kind === 'garage' || r.kind === 'storage') { tex = noise('#a9a49b', seed); rep = 4; }
    else if (r.kind === 'balcony' || r.kind === 'lanai') { tex = planks('#8f7354', '#86694b', seed); rep = 1.4; }
    else if (this.layout.finish === 'stone' || this.layout.finish === 'concrete') { tex = this.layout.finish === 'stone' ? tiles(p.floor, p.floor2, 2, '#b6ad9f') : noise(p.floor, seed); rep = 3; }
    else tex = planks(p.floor, p.floor2, seed);
    tex.repeat.set(r.w / rep, r.d / rep);
    const m = this.mat('#ffffff', { map: tex, roughness: r.kind === 'bath' ? 0.35 : 0.7 }, r.floor);
    return m;
  }

  private buildRoom(r: Room, g: THREE.Group) {
    const L = this.layout;
    const y = L.elevation + r.floor * L.floorHeight;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(r.w, r.d), this.floorMaterial(r));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(r.x + r.w / 2, y + 0.005, r.z + r.d / 2);
    floor.receiveShadow = true;
    g.add(floor);

    const wallM = this.mat(r.kind === 'bath' ? '#efece6' : this.pal.wall, { roughness: 0.92 }, r.floor);
    const glassM = this.mat('#bcd6df', { roughness: 0.05, metalness: 0.2, opacity: 0.22 }, r.floor);
    const frameM = this.mat(L.finish === 'concrete' ? '#1d1d1d' : '#2b2a28', { roughness: 0.4, metalness: 0.6 }, r.floor);
    const open = r.kind === 'balcony' || r.kind === 'lanai';

    const edges: Array<{ side: 'n' | 's' | 'e' | 'w'; len: number; horizontal: boolean }> = [
      { side: 'n', len: r.w, horizontal: true },
      { side: 's', len: r.w, horizontal: true },
      { side: 'w', len: r.d, horizontal: false },
      { side: 'e', len: r.d, horizontal: false },
    ];
    for (const e of edges) {
      const ext = r.exterior[e.side];
      if (!ext && (e.side === 'n' || e.side === 'w')) continue; // built by neighbour
      const px = e.side === 'e' ? r.x + r.w : e.side === 'w' ? r.x : r.x + r.w / 2;
      const pz = e.side === 's' ? r.z + r.d : e.side === 'n' ? r.z : r.z + r.d / 2;
      const t = ext ? EXT_T : WALL_T;
      if (ext) {
        if (open) {
          // railing
          this.segment(e.horizontal, e.len, 1.05, 0.05, px, y + 0.52, pz, glassM, g, false);
          this.segment(e.horizontal, e.len, 0.05, 0.08, px, y + 1.07, pz, frameM, g, false);
          continue;
        }
        const glassy = L.glassWalls && (r.kind === 'living' || r.kind === 'dining' || r.kind === 'bedroom' || r.kind === 'showroom');
        const storefront = r.kind === 'showroom' && e.side === 'n';
        if (glassy || storefront) {
          this.segment(e.horizontal, e.len, WALL_H, 0.04, px, y + WALL_H / 2, pz, glassM, g, false);
          const n = Math.max(2, Math.round(e.len / 1.6));
          for (let i = 0; i <= n; i++) {
            const o = -e.len / 2 + (i * e.len) / n;
            this.box(e.horizontal ? 0.06 : 0.1, WALL_H, e.horizontal ? 0.1 : 0.06, frameM, px + (e.horizontal ? o : 0), y + WALL_H / 2, pz + (e.horizontal ? 0 : o), g);
          }
          this.segment(e.horizontal, e.len, 0.08, 0.12, px, y + WALL_H - 0.04, pz, frameM, g);
        } else {
          // wall with a window in the middle
          const winW = Math.min(e.len * 0.5, r.kind === 'garage' ? 0 : 2.4);
          const side = (e.len - winW) / 2;
          const off = (e.len - side) / 2;
          for (const s of [-1, 1]) {
            this.segment(e.horizontal, side, WALL_H, t, px + (e.horizontal ? s * off : 0), y + WALL_H / 2, pz + (e.horizontal ? 0 : s * off), wallM, g);
          }
          if (winW > 0) {
            this.segment(e.horizontal, winW, 0.9, t, px, y + 0.45, pz, wallM, g);
            this.segment(e.horizontal, winW, 0.5, t, px, y + WALL_H - 0.25, pz, wallM, g);
            this.segment(e.horizontal, winW, 1.3, 0.03, px, y + 1.55, pz, glassM, g, false);
            this.segment(e.horizontal, winW + 0.08, 0.05, t + 0.06, px, y + 0.9, pz, frameM, g);
          }
        }
      } else {
        // internal wall with a doorway
        const door = Math.min(1, e.len * 0.4);
        const doorAt = (this.r() - 0.5) * (e.len - door - 0.6) * 0.6;
        const left = e.len / 2 + doorAt - door / 2;
        const right = e.len - left - door;
        const start = -e.len / 2;
        if (left > 0.05) this.segment(e.horizontal, left, WALL_H, t, px + (e.horizontal ? start + left / 2 : 0), y + WALL_H / 2, pz + (e.horizontal ? 0 : start + left / 2), wallM, g);
        if (right > 0.05) this.segment(e.horizontal, right, WALL_H, t, px + (e.horizontal ? e.len / 2 - right / 2 : 0), y + WALL_H / 2, pz + (e.horizontal ? 0 : e.len / 2 - right / 2), wallM, g);
        const lintelC = start + left + door / 2;
        this.segment(e.horizontal, door, WALL_H - 2.15, t, px + (e.horizontal ? lintelC : 0), y + 2.15 + (WALL_H - 2.15) / 2, pz + (e.horizontal ? 0 : lintelC), wallM, g);
      }
    }
    this.furnish(r, g, y);
  }

  private segment(horizontal: boolean, len: number, h: number, t: number, x: number, y: number, z: number, m: THREE.Material, g: THREE.Object3D, shadow = true) {
    return this.box(horizontal ? len : t, h, horizontal ? t : len, m, x, y, z, g, shadow);
  }

  private light(x: number, y: number, z: number, g: THREE.Object3D, floor: number, intensity = 6) {
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.2, 20, 1, true), this.mat(this.pal.metal, { metalness: 0.7, roughness: 0.3, side: THREE.DoubleSide }, floor));
    lamp.position.set(x, y + 2.3, z);
    g.add(lamp);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3), this.mat('#222', {}, floor));
    cord.position.set(x, y + 2.55, z);
    g.add(cord);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), new THREE.MeshBasicMaterial({ color: '#fff3d6' }));
    bulb.position.set(x, y + 2.22, z);
    g.add(bulb);
    const p = new THREE.PointLight('#ffd9a8', this.opts.dark ? intensity * 1.6 : intensity, 9, 1.6);
    p.position.set(x, y + 2.1, z);
    g.add(p);
  }

  // ---------- furniture ----------
  private furnish(r: Room, g: THREE.Group, y: number) {
    const p = this.pal;
    const f = r.floor;
    const cx = r.x + r.w / 2;
    const cz = r.z + r.d / 2;
    const fab = this.mat(p.fabric, { roughness: 0.95 }, f);
    const wood = this.mat(p.wood, { roughness: 0.6 }, f);
    const metal = this.mat(p.metal, { roughness: 0.3, metalness: 0.8 }, f);
    const white = this.mat('#f4f2ee', { roughness: 0.35 }, f);
    const accent = this.mat(p.accent, { roughness: 0.9 }, f);
    const plant = () => {
      const px = r.x + 0.45, pz = r.z + r.d - 0.45;
      this.box(0.36, 0.42, 0.36, this.mat('#d8d2c6', {}, f), px, y + 0.21, pz, g);
      const leaves = new THREE.Mesh(new THREE.IcosahedronGeometry(0.38, 1), this.mat('#5f7d4f', { flatShading: true }, f));
      leaves.position.set(px, y + 0.85, pz);
      leaves.scale.set(1, 1.3, 1);
      leaves.castShadow = true;
      g.add(leaves);
    };
    const rug = (w: number, d: number, x = cx, z = cz) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), this.mat(p.fabric, { roughness: 1 }, f));
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, y + 0.012, z);
      m.receiveShadow = true;
      g.add(m);
    };

    switch (r.kind) {
      case 'living': {
        const sw = Math.min(2.6, r.w * 0.55);
        rug(sw + 0.8, Math.min(2.4, r.d * 0.55));
        // sofa facing north
        const sz = cz + 0.75;
        this.box(sw, 0.42, 0.9, fab, cx, y + 0.21, sz, g);
        this.box(sw, 0.45, 0.22, fab, cx, y + 0.62, sz + 0.34, g);
        this.box(0.22, 0.25, 0.9, fab, cx - sw / 2 + 0.11, y + 0.55, sz, g);
        this.box(0.22, 0.25, 0.9, fab, cx + sw / 2 - 0.11, y + 0.55, sz, g);
        for (let i = 0; i < 2; i++) this.box(0.42, 0.38, 0.12, accent, cx - 0.5 + i, y + 0.6, sz + 0.18, g);
        // coffee table
        this.box(1.1, 0.06, 0.6, wood, cx, y + 0.42, cz - 0.25, g);
        this.box(0.9, 0.36, 0.45, this.mat(p.metal, { metalness: 0.6, roughness: 0.4 }, f), cx, y + 0.2, cz - 0.25, g);
        // media console on the far wall
        this.box(Math.min(2, r.w * 0.5), 0.45, 0.4, wood, cx, y + 0.23, r.z + 0.35, g);
        this.box(1.3, 0.75, 0.04, this.mat('#111', { roughness: 0.2 }, f), cx, y + 1.25, r.z + 0.2, g);
        // floor lamp
        this.box(0.04, 1.5, 0.04, metal, r.x + r.w - 0.5, y + 0.75, sz + 0.2, g);
        const shade = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.28, 20, 1, true), this.mat('#efe7d8', { side: THREE.DoubleSide }, f));
        shade.position.set(r.x + r.w - 0.5, y + 1.55, sz + 0.2);
        g.add(shade);
        plant();
        this.light(cx, y, cz, g, f, 7);
        break;
      }
      case 'dining': {
        const tw = Math.min(2, r.w * 0.6);
        this.box(tw, 0.05, 0.95, wood, cx, y + 0.75, cz, g);
        for (const s of [-1, 1]) this.box(0.08, 0.72, 0.7, wood, cx + s * (tw / 2 - 0.2), y + 0.36, cz, g);
        const n = Math.max(2, Math.floor(tw / 0.65));
        for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
          const x = cx - tw / 2 + 0.35 + (i * (tw - 0.7)) / Math.max(1, n - 1);
          this.box(0.44, 0.05, 0.44, fab, x, y + 0.46, cz + s * 0.72, g);
          this.box(0.44, 0.45, 0.05, fab, x, y + 0.7, cz + s * 0.93, g);
          for (const lx of [-0.18, 0.18]) for (const lz of [-0.18, 0.18]) this.box(0.03, 0.45, 0.03, metal, x + lx, y + 0.22, cz + s * 0.72 + lz, g, false);
        }
        this.light(cx - tw / 4, y, cz, g, f, 4);
        this.light(cx + tw / 4, y, cz, g, f, 4);
        break;
      }
      case 'kitchen': {
        const counterM = this.mat(this.layout.finish === 'stone' ? '#f1efea' : '#e8e2d6', { roughness: 0.25 }, f);
        const cab = this.mat(this.layout.finish === 'oak' ? '#5b4a3a' : this.layout.finish === 'timber' ? '#e5ddcf' : '#2f3134', { roughness: 0.55 }, f);
        // counter along north wall
        this.box(r.w - 0.3, 0.88, 0.62, cab, cx, y + 0.44, r.z + 0.38, g);
        this.box(r.w - 0.3, 0.04, 0.65, counterM, cx, y + 0.9, r.z + 0.38, g);
        this.box(r.w - 0.3, 0.7, 0.35, cab, cx, y + 1.95, r.z + 0.25, g);
        // hob + sink
        this.box(0.6, 0.01, 0.5, this.mat('#111', { roughness: 0.1 }, f), cx - r.w * 0.2, y + 0.925, r.z + 0.38, g, false);
        this.box(0.55, 0.02, 0.4, metal, cx + r.w * 0.2, y + 0.925, r.z + 0.38, g, false);
        // island
        if (r.d > 3) {
          const iw = Math.min(2.2, r.w * 0.55);
          this.box(iw, 0.9, 0.85, cab, cx, y + 0.45, cz + 0.4, g);
          this.box(iw + 0.1, 0.05, 0.95, counterM, cx, y + 0.92, cz + 0.4, g);
          for (let i = 0; i < 3; i++) {
            const sx = cx - iw / 2 + 0.35 + (i * (iw - 0.7)) / 2;
            this.box(0.36, 0.05, 0.36, wood, sx, y + 0.7, cz + 1.1, g);
            this.box(0.03, 0.68, 0.03, metal, sx, y + 0.34, cz + 1.1, g, false);
          }
        }
        // fridge
        this.box(0.75, 1.9, 0.68, this.mat('#cfd0cf', { metalness: 0.7, roughness: 0.3 }, f), r.x + r.w - 0.5, y + 0.95, r.z + 0.4, g);
        this.light(cx, y, cz + 0.4, g, f, 5);
        break;
      }
      case 'bedroom': {
        const master = /1$/.test(r.label) || r.label === 'Bedroom';
        const bw = master ? 1.85 : 1.25;
        const bz = r.z + 0.25 + 1.05;
        rug(bw + 1.2, 2.4, cx, bz + 0.3);
        this.box(bw + 0.2, 1.05, 0.1, master ? accent : fab, cx, y + 0.55, r.z + 0.2, g);
        this.box(bw, 0.32, 2.05, wood, cx, y + 0.16, bz, g);
        this.box(bw - 0.05, 0.22, 1.95, white, cx, y + 0.43, bz + 0.03, g);
        this.box(bw - 0.04, 0.06, 1.2, fab, cx, y + 0.57, bz + 0.4, g);
        for (let i = 0; i < (master ? 2 : 1); i++) this.box(0.6, 0.14, 0.38, white, cx + (master ? (i ? 0.42 : -0.42) : 0), y + 0.62, r.z + 0.5, g);
        for (const s of [-1, 1]) {
          this.box(0.45, 0.5, 0.4, wood, cx + s * (bw / 2 + 0.38), y + 0.25, r.z + 0.4, g);
          const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.22, 16), this.mat('#f2ead9', {}, f));
          lamp.position.set(cx + s * (bw / 2 + 0.38), y + 0.65, r.z + 0.4);
          g.add(lamp);
        }
        // wardrobe
        if (r.w > 3) this.box(0.6, 2.2, Math.min(2.2, r.d * 0.5), wood, r.x + r.w - 0.4, y + 1.1, r.z + r.d - Math.min(1.2, r.d * 0.3), g);
        if (master) this.light(cx, y, bz + 0.6, g, f, 3.5);
        break;
      }
      case 'bath': {
        this.box(Math.min(1.4, r.w - 0.4), 0.85, 0.5, wood, cx, y + 0.43, r.z + 0.3, g);
        this.box(Math.min(1.4, r.w - 0.4) + 0.04, 0.05, 0.54, white, cx, y + 0.88, r.z + 0.3, g);
        this.box(Math.min(1.1, r.w - 0.5), 0.8, 0.03, this.mat('#dfe6e8', { metalness: 0.9, roughness: 0.05 }, f), cx, y + 1.55, r.z + 0.1, g);
        if (r.label !== 'Powder room' && r.d > 2) {
          // shower glass + tray
          this.box(Math.min(1.2, r.w - 0.3), 0.04, 1, white, cx, y + 0.02, r.z + r.d - 0.6, g);
          this.box(0.02, 2, 1, this.mat('#cfe2e6', { opacity: 0.25, roughness: 0.05 }, f), cx - Math.min(0.6, (r.w - 0.3) / 2), y + 1, r.z + r.d - 0.6, g, false);
        }
        const toilet = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.4, 16), white);
        toilet.position.set(r.x + r.w - 0.35, y + 0.2, cz);
        toilet.castShadow = true;
        g.add(toilet);
        break;
      }
      case 'garage': {
        const cars = Math.max(1, Math.round((r.w - 0.6) / 2.8));
        const colors = ['#2c3e50', '#8b8f94', '#e9e7e2'];
        for (let i = 0; i < Math.min(cars, 3); i++) {
          const x = r.x + (i + 0.5) * (r.w / Math.min(cars, 3));
          const body = this.mat(colors[(i + this.layout.seed) % 3], { metalness: 0.6, roughness: 0.35 }, f);
          this.box(1.8, 0.6, 4.2, body, x, y + 0.5, cz, g);
          this.box(1.6, 0.5, 2.2, this.mat('#1e2a33', { roughness: 0.1, metalness: 0.4 }, f), x, y + 1.02, cz + 0.2, g);
          for (const sx of [-0.8, 0.8]) for (const sz of [-1.4, 1.4]) {
            const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 18), this.mat('#151515', {}, f));
            wheel.rotation.z = Math.PI / 2;
            wheel.position.set(x + sx, y + 0.32, cz + sz);
            g.add(wheel);
          }
        }
        this.box(r.w - 0.4, 1.4, 0.4, this.mat('#7d776e', {}, f), cx, y + 0.7, r.z + r.d - 0.3, g);
        break;
      }
      case 'lanai':
      case 'balcony': {
        for (let i = 0; i < 2; i++) {
          const x = cx + (i ? 0.55 : -0.55);
          this.box(0.65, 0.35, 0.65, this.mat('#c7b79e', {}, f), x, y + 0.3, cz, g);
          this.box(0.65, 0.4, 0.1, wood, x, y + 0.55, cz + 0.3, g);
        }
        const t = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.45, 20), wood);
        t.position.set(cx, y + 0.22, cz - 0.6);
        g.add(t);
        plant();
        break;
      }
      case 'showroom': {
        // columns, counter, display plinths
        const cols = Math.max(1, Math.floor(r.w / 6));
        for (let i = 1; i <= cols; i++) this.box(0.45, WALL_H, 0.45, this.mat('#e3dfd8', {}, f), r.x + (i * r.w) / (cols + 1), y + WALL_H / 2, cz, g);
        this.box(2.4, 1.05, 0.7, this.mat('#1f1f1f', { roughness: 0.4 }, f), r.x + r.w - 2, y + 0.52, r.z + r.d - 1.2, g);
        this.box(2.5, 0.05, 0.8, wood, r.x + r.w - 2, y + 1.07, r.z + r.d - 1.2, g);
        for (let i = 0; i < 3; i++) this.box(0.8, 0.9, 0.8, white, r.x + 1.6 + i * 2.2, y + 0.45, r.z + 2, g);
        for (let i = 0; i < 4; i++) this.light(r.x + ((i + 0.5) * r.w) / 4, y, cz - 0.8, g, f, 5);
        break;
      }
      case 'office': {
        this.box(1.4, 0.04, 0.7, wood, cx, y + 0.74, r.z + 0.6, g);
        for (const s of [-1, 1]) this.box(0.04, 0.72, 0.65, metal, cx + s * 0.66, y + 0.36, r.z + 0.6, g, false);
        this.box(0.55, 0.32, 0.03, this.mat('#111', { roughness: 0.2 }, f), cx, y + 1.0, r.z + 0.45, g);
        this.box(0.5, 0.08, 0.5, fab, cx, y + 0.48, r.z + 1.2, g);
        this.box(0.5, 0.5, 0.06, fab, cx, y + 0.78, r.z + 1.43, g);
        if (r.floor > 0) { this.box(Math.min(2, r.w * 0.5), 0.4, 0.85, fab, cx, y + 0.2, r.z + r.d - 0.7, g); }
        plant();
        break;
      }
      case 'pantry': {
        this.box(r.w - 0.3, 0.9, 0.55, this.mat('#d8d3cb', {}, f), cx, y + 0.45, r.z + 0.35, g);
        this.box(0.6, 0.04, 0.6, wood, cx, y + 0.74, cz + 0.4, g);
        break;
      }
    }
  }

  private buildStairs() {
    const L = this.layout;
    // straight run along the west wall of the living room
    const living = L.rooms.find((r) => r.kind === 'living' && r.floor === 0);
    if (!living) return;
    const g = this.floors[0];
    const m = this.mat(this.pal.wood, { roughness: 0.55 }, 0);
    const steps = 16;
    for (let i = 0; i < steps; i++) {
      this.box(0.95, 0.04, 0.28, m, living.x + 0.6, L.elevation + (i + 1) * (L.floorHeight / steps), living.z + living.d - 0.4 - i * 0.26, g);
    }
  }

  // ---------- outside ----------
  private buildSurroundings() {
    const L = this.layout;
    const { w, d } = L.footprint;
    const cx = w / 2, cz = d / 2;
    const r = this.r;
    const dark = this.opts.dark;

    if (L.elevation > 0) {
      // condo: tower core below, city far below
      const tower = this.mat(dark ? '#2c2c2e' : '#d4d0c8', { roughness: 0.6 });
      this.box(w + 0.4, L.elevation, d + 0.4, tower, cx, L.elevation / 2 - 0.25, cz, this.scene, false);
      for (let i = 0; i < L.elevation / 3; i++) this.box(w + 0.5, 0.06, d + 0.5, this.mat('#9aa7ad', { metalness: 0.5, roughness: 0.2 }), cx, i * 3 + 1.5, cz, this.scene, false);
    }

    const groundColor = L.outlook === 'sea' ? '#e3d3b0' : L.outlook === 'garden' ? '#7f9a63' : '#9b968d';
    const groundTex = noise(groundColor, L.seed);
    groundTex.repeat.set(120, 120);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshStandardMaterial({ map: groundTex, roughness: 1 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(cx, -0.02, cz);
    ground.receiveShadow = true;
    this.scene.add(ground);

    if (L.outlook === 'city' || L.outlook === 'street') {
      const count = L.outlook === 'city' ? 140 : 40;
      const geo = new THREE.BoxGeometry(1, 1, 1);
      geo.translate(0, 0.5, 0);
      const tints = dark ? ['#2d3136', '#363a40', '#24272b'] : ['#c9c6bf', '#b8b6b1', '#d9d6cf', '#a9adb1'];
      const mats = tints.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, metalness: 0.2, emissive: dark ? '#ffcf8a' : '#000', emissiveIntensity: dark ? 0.06 : 0 }));
      for (let i = 0; i < count; i++) {
        const a = r() * Math.PI * 2;
        const dist = (L.outlook === 'city' ? 45 : 18) + r() * (L.outlook === 'city' ? 260 : 60);
        const bx = cx + Math.cos(a) * dist;
        const bz = cz + Math.sin(a) * dist;
        if (L.outlook === 'street' && bz < 2) continue; // keep the street clear
        const h = L.outlook === 'city' ? 15 + Math.pow(r(), 1.6) * 150 : 4 + r() * 8;
        const b = new THREE.Mesh(geo, mats[i % mats.length]);
        b.scale.set(10 + r() * 22, h, 10 + r() * 22);
        b.position.set(bx, 0, bz);
        b.castShadow = h < 40;
        this.scene.add(b);
      }
    }

    if (L.outlook === 'street') {
      // road + sidewalk on the shopfront (north) side
      const road = new THREE.Mesh(new THREE.PlaneGeometry(400, 12), new THREE.MeshStandardMaterial({ color: '#3c3d3f', roughness: 0.9 }));
      road.rotation.x = -Math.PI / 2;
      road.position.set(cx, 0.0, -9);
      road.receiveShadow = true;
      this.scene.add(road);
      this.box(400, 0.15, 3, new THREE.MeshStandardMaterial({ color: '#cfcac1' }), cx, 0.07, -1.8, this.scene, false);
      for (let i = -10; i < 10; i++) this.box(3, 0.01, 0.2, new THREE.MeshBasicMaterial({ color: '#e6e2d6' }), cx + i * 8, 0.02, -9, this.scene, false);
      // neighbours either side
      this.box(14, 9, d + 2, this.mat(dark ? '#3a3a3c' : '#d2cdc4'), -7.2, 4.5, cz, this.scene);
      this.box(14, 12, d + 2, this.mat(dark ? '#333336' : '#c4c0b8'), w + 7.2, 6, cz, this.scene);
      // building above the unit
      this.box(w + 0.4, 9, d + 0.4, this.mat(dark ? '#2f2f31' : '#e4e0d8'), cx, WALL_H + 0.1 + 4.5, cz, this.scene, false);
    }

    if (L.outlook === 'sea') {
      const wt = canvasTex((g, s) => {
        g.fillStyle = '#3f86a8';
        g.fillRect(0, 0, s, s);
        for (let i = 0; i < 400; i++) {
          g.globalAlpha = 0.15;
          g.fillStyle = '#d8f0f6';
          g.fillRect(Math.random() * s, Math.random() * s, 6 + Math.random() * 20, 1);
        }
      });
      wt.repeat.set(40, 40);
      this.water = new THREE.Mesh(new THREE.PlaneGeometry(900, 500), new THREE.MeshStandardMaterial({ map: wt, roughness: 0.15, metalness: 0.2 }));
      this.water.rotation.x = -Math.PI / 2;
      this.water.position.set(cx, 0.01, d + 30 + 250);
      this.scene.add(this.water);
    }

    if (L.outlook === 'garden' || L.outlook === 'sea' || L.garden) {
      // trees and hedges
      const trunk = new THREE.MeshStandardMaterial({ color: '#6b5440' });
      const leaf = new THREE.MeshStandardMaterial({ color: L.outlook === 'sea' ? '#6f8f4a' : '#58733f', flatShading: true });
      for (let i = 0; i < 26; i++) {
        const a = r() * Math.PI * 2;
        const dist = Math.max(w, d) * 0.9 + 4 + r() * 30;
        const tx = cx + Math.cos(a) * dist, tz = cz + Math.sin(a) * dist;
        if (L.outlook === 'sea' && tz > d + 20) continue;
        const h = 2.5 + r() * 4;
        const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, h, 8), trunk);
        tr.position.set(tx, h / 2, tz);
        tr.castShadow = true;
        this.scene.add(tr);
        const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.2 + r() * 1.2, 1), leaf);
        crown.position.set(tx, h + 0.6, tz);
        crown.castShadow = true;
        this.scene.add(crown);
      }
      if (L.elevation === 0) {
        const hedge = new THREE.MeshStandardMaterial({ color: '#4f6b3a', roughness: 1 });
        this.box(w + 12, 1, 0.6, hedge, cx, 0.5, d + 7, this.scene);
        this.box(0.6, 1, d + 12, hedge, -5.6, 0.5, cz + 1, this.scene);
        this.box(0.6, 1, d + 12, hedge, w + 5.6, 0.5, cz + 1, this.scene);
      }
    }

    if (L.privatePool) {
      const pool = new THREE.Mesh(new THREE.BoxGeometry(Math.min(8, w * 0.7), 0.1, 3.4), new THREE.MeshStandardMaterial({ color: '#5fb3c9', roughness: 0.05, metalness: 0.1 }));
      pool.position.set(cx, 0.02, d + 3.2);
      this.scene.add(pool);
      this.box(Math.min(8, w * 0.7) + 1, 0.06, 4.4, new THREE.MeshStandardMaterial({ color: '#e8e2d6' }), cx, 0.0, d + 3.2, this.scene, false);
    }
  }

  // ---------- plot ----------
  private buildPlot() {
    const L = this.layout;
    const p = L.plot!;
    const r = this.r;
    const g = new THREE.Group();
    this.floors.push(g);
    this.floorOpacity.push(1);
    this.floorOpacityTarget.push(1);
    this.scene.add(g);

    const grassT = noise(p.seaSide ? '#a8ab6e' : '#7e9a5c', L.seed);
    grassT.repeat.set(80, 80);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), new THREE.MeshStandardMaterial({ map: grassT, roughness: 1 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(p.w / 2, -0.02, p.d / 2);
    ground.receiveShadow = true;
    g.add(ground);

    // the lot itself, a touch lighter
    const lotT = noise(p.seaSide ? '#d9c9a0' : '#93ad6c', L.seed + 1);
    lotT.repeat.set(p.w / 3, p.d / 3);
    const lot = new THREE.Mesh(new THREE.PlaneGeometry(p.w, p.d), new THREE.MeshStandardMaterial({ map: lotT, roughness: 1 }));
    lot.rotation.x = -Math.PI / 2;
    lot.position.set(p.w / 2, 0.01, p.d / 2);
    lot.receiveShadow = true;
    g.add(lot);

    // boundary posts + rope
    const post = new THREE.MeshStandardMaterial({ color: '#f1ece2' });
    const tip = new THREE.MeshStandardMaterial({ color: '#c0563a' });
    const rope = new THREE.MeshStandardMaterial({ color: '#e7c66b' });
    const corners: Array<[number, number]> = [[0, 0], [p.w, 0], [p.w, p.d], [0, p.d]];
    corners.forEach(([x, z], i) => {
      const [nx, nz] = corners[(i + 1) % 4];
      const len = Math.hypot(nx - x, nz - z);
      const n = Math.max(1, Math.round(len / 4));
      for (let k = 0; k < n; k++) {
        const px = x + ((nx - x) * k) / n, pz = z + ((nz - z) * k) / n;
        this.box(0.12, k === 0 ? 1.4 : 0.9, 0.12, post, px, (k === 0 ? 1.4 : 0.9) / 2, pz, g);
        if (k === 0) this.box(0.16, 0.2, 0.16, tip, px, 1.45, pz, g);
      }
      const ropeM = new THREE.Mesh(new THREE.BoxGeometry(len, 0.03, 0.03), rope);
      ropeM.position.set((x + nx) / 2, 0.8, (z + nz) / 2);
      ropeM.rotation.y = -Math.atan2(nz - z, nx - x);
      g.add(ropeM);
    });

    // dimension labels
    const top = textSprite(`${Math.round(p.w)} m`);
    top.position.set(p.w / 2, 3, -0.5);
    g.add(top);
    const side = textSprite(`${Math.round(p.d)} m`);
    side.position.set(p.w + 1, 3, p.d / 2);
    g.add(side);
    const area = textSprite(`${Math.round(p.w * p.d).toLocaleString()} sqm`, '#7a5a2a');
    area.position.set(p.w / 2, 6, p.d / 2);
    area.scale.set(13, 3.25, 1);
    g.add(area);

    // road on the near side
    const road = new THREE.Mesh(new THREE.PlaneGeometry(400, 7), new THREE.MeshStandardMaterial({ color: '#4a4a48', roughness: 0.95 }));
    road.rotation.x = -Math.PI / 2;
    road.position.set(p.w / 2, 0.0, -5.5);
    road.receiveShadow = true;
    g.add(road);

    if (p.seaSide) {
      const sand = new THREE.Mesh(new THREE.PlaneGeometry(700, 26), new THREE.MeshStandardMaterial({ color: '#efe3c4', roughness: 1 }));
      sand.rotation.x = -Math.PI / 2;
      sand.position.set(p.w / 2, 0.005, p.d + 13);
      sand.receiveShadow = true;
      g.add(sand);
      const wt = canvasTex((gg, s) => {
        gg.fillStyle = '#2f8fb0';
        gg.fillRect(0, 0, s, s);
        for (let i = 0; i < 400; i++) {
          gg.globalAlpha = 0.18;
          gg.fillStyle = '#e4f7fb';
          gg.fillRect(Math.random() * s, Math.random() * s, 6 + Math.random() * 20, 1);
        }
      });
      wt.repeat.set(50, 30);
      this.water = new THREE.Mesh(new THREE.PlaneGeometry(900, 500), new THREE.MeshStandardMaterial({ map: wt, roughness: 0.12, metalness: 0.2 }));
      this.water.rotation.x = -Math.PI / 2;
      this.water.position.set(p.w / 2, 0.0, p.d + 26 + 250);
      g.add(this.water);
    }

    // trees (coconut palms near the sea, round trees inland)
    const trunk = new THREE.MeshStandardMaterial({ color: '#8b6d4c' });
    const leaf = new THREE.MeshStandardMaterial({ color: '#5d8a3a', flatShading: true, side: THREE.DoubleSide });
    for (let i = 0; i < p.trees + 14; i++) {
      const inside = i < p.trees;
      const tx = inside ? 1 + r() * (p.w - 2) : p.w / 2 + (r() - 0.5) * 120;
      const tz = inside ? 1 + r() * (p.d - 2) : p.seaSide ? p.d + 2 + r() * 14 : -12 - r() * 60;
      if (!inside && !p.seaSide && Math.abs(tz + 5.5) < 5) continue;
      const h = 5 + r() * 5;
      const tilt = (r() - 0.5) * 0.35;
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, h, 8), trunk);
      tr.position.set(tx, h / 2, tz);
      tr.rotation.z = tilt;
      tr.castShadow = true;
      g.add(tr);
      const topX = tx - Math.sin(tilt) * h / 2;
      if (p.seaSide) {
        for (let k = 0; k < 7; k++) {
          const fr = new THREE.Mesh(new THREE.ConeGeometry(0.35, 3, 4, 1, true), leaf);
          fr.position.set(topX, h - 0.1, tz);
          fr.rotation.z = Math.PI / 2 - 0.5;
          fr.rotation.y = (k / 7) * Math.PI * 2;
          fr.geometry.translate(0, 1.5, 0);
          fr.castShadow = true;
          g.add(fr);
        }
      } else {
        const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6 + r(), 1), leaf);
        crown.position.set(topX, h, tz);
        crown.castShadow = true;
        g.add(crown);
      }
    }

    if (p.farm) {
      const crop = new THREE.MeshStandardMaterial({ color: '#6c9a3c' });
      for (let z = 2; z < p.d - 1; z += 1.6) this.box(p.w - 3, 0.35, 0.5, crop, p.w / 2, 0.18, z, g);
    }
  }
}
