// Shows pre-rendered 360° room panoramas (equirectangular, cropped in latitude)
// and glides between them. Loaded on demand from InteriorTour.
import * as THREE from 'three';

export interface PanoStop {
  id: string;
  src: string;
  heading: number; // plan heading the image centre faces (radians)
}

const LAT_MIN = -60;
const LAT_MAX = 50;
const BASE_FOV = 72;

export class PanoViewer {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private loader = new THREE.TextureLoader();
  private cache = new Map<string, Promise<THREE.Texture>>();
  private front: THREE.Mesh;
  private back: THREE.Mesh;
  private yaw = 0; // radians, + turns right
  private pitch = -0.08;
  private fov = BASE_FOV;
  private dragging = false;
  private last = { x: 0, y: 0 };
  private running = true;
  private raf = 0;
  private drift = 0;
  private lastT = 0;
  private ro: ResizeObserver;
  private reduced: boolean;
  onLook?: (yaw: number) => void;

  constructor(private host: HTMLElement, opts: { reducedMotion: boolean }) {
    this.reduced = opts.reducedMotion;
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    const c = this.renderer.domElement;
    c.style.position = 'absolute';
    c.style.inset = '0';
    c.style.width = '100%';
    c.style.height = '100%';
    c.style.touchAction = 'pan-y';
    c.style.cursor = 'grab';
    host.appendChild(c);
    this.camera = new THREE.PerspectiveCamera(BASE_FOV, 1, 0.1, 100);

    const geo = new THREE.SphereGeometry(
      20, 96, 48, 0, Math.PI * 2,
      THREE.MathUtils.degToRad(90 - LAT_MAX), THREE.MathUtils.degToRad(LAT_MAX - LAT_MIN),
    );
    geo.scale(-1, 1, 1);
    const mk = (order: number) => {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
      m.renderOrder = order;
      this.scene.add(m);
      return m;
    };
    this.back = mk(0);
    this.front = mk(1);
    this.scene.background = new THREE.Color(0x1a1a18);

    c.addEventListener('pointerdown', this.down);
    window.addEventListener('pointermove', this.move);
    window.addEventListener('pointerup', this.up);
    c.addEventListener('wheel', this.wheel, { passive: false });
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(host);
    this.resize();
    this.raf = requestAnimationFrame(this.tick);
  }

  private resize() {
    const w = this.host.clientWidth || 1;
    const h = this.host.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  private load(src: string) {
    let p = this.cache.get(src);
    if (!p) {
      p = new Promise<THREE.Texture>((res, rej) => this.loader.load(src, (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
        res(t);
      }, undefined, rej));
      this.cache.set(src, p);
    }
    return p;
  }

  preload(src: string) { this.load(src).catch(() => {}); }

  private tween(ms: number, fn: (k: number) => void) {
    return new Promise<void>((res) => {
      if (ms <= 0) { fn(1); res(); return; }
      const t0 = performance.now();
      const step = () => {
        const k = Math.min(1, (performance.now() - t0) / ms);
        fn(k);
        if (k < 1) requestAnimationFrame(step); else res();
      };
      requestAnimationFrame(step);
    });
  }

  /** Glide to a stop: lean in toward the next room, cross-fade, settle. */
  async show(stop: PanoStop, instant = false) {
    const tex = await this.load(stop.src);
    const first = !(this.front.material as THREE.MeshBasicMaterial).map;
    const fm = this.front.material as THREE.MeshBasicMaterial;
    const bm = this.back.material as THREE.MeshBasicMaterial;
    if (first || instant || this.reduced) {
      const ms = first || instant ? 0 : 450;
      bm.map = fm.map; bm.opacity = fm.map ? 1 : 0; bm.needsUpdate = true;
      fm.map = tex; fm.opacity = 0; fm.needsUpdate = true;
      this.yaw = 0; this.pitch = -0.08; this.fov = BASE_FOV;
      await this.tween(ms, (k) => { fm.opacity = k; });
      return;
    }
    // 1. lean in (narrow the view, like walking forward)
    const f0 = this.fov;
    await this.tween(520, (k) => { this.fov = f0 + (48 - f0) * ease(k); });
    // 2. swap: old view stays behind, new room fades in already zoomed
    bm.map = fm.map; bm.opacity = 1; bm.needsUpdate = true;
    fm.map = tex; fm.opacity = 0; fm.needsUpdate = true;
    const y0 = this.yaw;
    this.yaw = 0; this.pitch = -0.08;
    this.back.rotation.y = -y0; // keep the old view where it was while it fades
    await this.tween(650, (k) => {
      fm.opacity = ease(k);
      this.fov = 48 + (BASE_FOV - 48) * ease(k);
    });
    this.back.rotation.y = 0;
    bm.opacity = 0;
  }

  setDrift(on: boolean) { this.drift = on && !this.reduced ? 1 : 0; }

  private tick = (t: number) => {
    this.raf = requestAnimationFrame(this.tick);
    const dt = this.lastT ? Math.min(0.05, (t - this.lastT) / 1000) : 0;
    this.lastT = t;
    if (!this.running) return;
    if (this.drift && !this.dragging) { this.yaw += dt * 0.035; this.onLook?.(this.yaw); }
    // image centre sits at -X on the mirrored sphere
    const cp = Math.cos(this.pitch);
    const dir = new THREE.Vector3(-Math.cos(this.yaw) * cp, Math.sin(this.pitch), -Math.sin(this.yaw) * cp);
    this.camera.position.set(0, 0, 0);
    this.camera.lookAt(dir);
    if (this.camera.fov !== this.fov) { this.camera.fov = this.fov; this.camera.updateProjectionMatrix(); }
    this.renderer.render(this.scene, this.camera);
  };

  private down = (e: PointerEvent) => {
    this.dragging = true;
    this.last = { x: e.clientX, y: e.clientY };
    this.renderer.domElement.style.cursor = 'grabbing';
    this.renderer.domElement.setPointerCapture?.(e.pointerId);
  };
  private move = (e: PointerEvent) => {
    if (!this.dragging) return;
    const s = (this.fov / BASE_FOV) * 0.0042;
    this.yaw -= (e.clientX - this.last.x) * s;
    this.pitch = THREE.MathUtils.clamp(this.pitch + (e.clientY - this.last.y) * s, -0.75, 0.55);
    this.last = { x: e.clientX, y: e.clientY };
    this.onLook?.(this.yaw);
  };
  private up = () => {
    this.dragging = false;
    this.renderer.domElement.style.cursor = 'grab';
  };
  private wheel = (e: WheelEvent) => {
    e.preventDefault();
    this.fov = THREE.MathUtils.clamp(this.fov + e.deltaY * 0.03, 40, 85);
  };

  setRunning(on: boolean) { this.running = on; }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    window.removeEventListener('pointermove', this.move);
    window.removeEventListener('pointerup', this.up);
    this.cache.forEach((p) => p.then((t) => t.dispose()).catch(() => {}));
    this.front.geometry.dispose();
    (this.front.material as THREE.Material).dispose();
    (this.back.material as THREE.Material).dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}

function ease(k: number) { return k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; }
