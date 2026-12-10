// Live 3D view (three.js r128, loaded as the global THREE). Z is up, like the model.
// Left-drag orbits, middle-drag pans, the wheel zooms at the cursor, a click selects.
import { meshData } from './mesh-data.js';

const SELECTED = 0x2878B0;
const EDGE = 0x3A3F45;

export class View3D {
  constructor(container, model, { onPick } = {}) {
    const THREE = window.THREE;
    this.THREE = THREE;
    this.container = container;
    this.model = model;
    this.onPick = onPick;
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(window.devicePixelRatio || 1);
    this.renderer.setClearColor(0xFFFFFF);
    container.append(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.add(new THREE.AmbientLight(0xFFFFFF, 0.62));
    const sun = new THREE.DirectionalLight(0xFFFFFF, 0.5);
    sun.position.set(0.6, -1.0, 1.4);
    this.scene.add(sun);
    const fill = new THREE.DirectionalLight(0xFFFFFF, 0.18);
    fill.position.set(-1, 0.8, 0.5);
    this.scene.add(fill);

    this.camera = new THREE.PerspectiveCamera(40, 1, 0.05, 2000);
    this.camera.up.set(0, 0, 1);
    this.target = new THREE.Vector3(0, 0, 0);
    this.orbit = { theta: -Math.PI / 4, phi: 1.05, radius: 25 };
    this.group = new THREE.Group();
    this.scene.add(this.group);
    this.pickables = [];
    this.selection = new Set();
    this.firstFit = true;

    new ResizeObserver(() => this.resize()).observe(container);
    this.resize();
    this._wire();
  }

  resize() {
    const r = this.container.getBoundingClientRect();
    if (!r.width || !r.height) return;
    this.renderer.setSize(r.width, r.height);
    this.camera.aspect = r.width / r.height;
    this.camera.updateProjectionMatrix();
    this.draw();
  }

  /** Rebuilds the scene from the model and draws it. */
  render(selection = this.selection) {
    const THREE = this.THREE;
    this.selection = selection;
    for (const child of [...this.group.children]) {
      child.geometry?.dispose();
      child.material?.dispose();
      this.group.remove(child);
    }
    this.pickables = [];
    for (const m of meshData(this.model)) {
      const geom = new THREE.BufferGeometry();
      geom.setAttribute('position', new THREE.BufferAttribute(m.positions, 3));
      geom.setIndex(new THREE.BufferAttribute(m.indices, 1));
      geom.computeVertexNormals();
      const picked = selection.has(m.id);
      const transparent = m.opacity < 1;
      const mat = new THREE.MeshLambertMaterial({
        color: picked && !transparent ? SELECTED : m.color,
        transparent, opacity: transparent ? (picked ? 0.6 : m.opacity) : 1,
        side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
      });
      if (picked && transparent) mat.color.set(SELECTED);
      const mesh = new THREE.Mesh(geom, mat);
      mesh.userData.id = m.id;
      if (transparent) mesh.renderOrder = 1;
      this.group.add(mesh);
      this.pickables.push(mesh);
      if (!transparent) {
        const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geom, 20), new THREE.LineBasicMaterial({ color: picked ? 0x1B5680 : EDGE }));
        this.group.add(edges);
      }
    }
    if (this.firstFit && this.pickables.length) { this.firstFit = false; this.zoomExtents(); return; }
    this.draw();
  }

  zoomExtents() {
    const THREE = this.THREE;
    const box = new THREE.Box3().setFromObject(this.group);
    if (box.isEmpty()) { this.target.set(0, 0, 0); this.orbit.radius = 25; this.draw(); return; }
    const centre = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3()).length();
    this.target.copy(centre);
    // fit the bounding sphere in the narrower of the two fields of view
    const vfov = (this.camera.fov * Math.PI) / 180;
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * this.camera.aspect);
    this.orbit.radius = Math.max(3, (size / 2 / Math.sin(Math.min(vfov, hfov) / 2)) * 1.05);
    this.draw();
  }

  draw() {
    const { theta, phi, radius } = this.orbit;
    this.camera.position.set(
      this.target.x + radius * Math.sin(phi) * Math.cos(theta),
      this.target.y + radius * Math.sin(phi) * Math.sin(theta),
      this.target.z + radius * Math.cos(phi),
    );
    this.camera.lookAt(this.target);
    this.renderer.render(this.scene, this.camera);
  }

  _pick(e) {
    const THREE = this.THREE;
    const r = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, this.camera);
    const hit = ray.intersectObjects(this.pickables, false)[0];
    return hit?.object.userData.id ?? null;
  }

  _wire() {
    const el = this.renderer.domElement;
    let drag = null;
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('pointerdown', (e) => {
      drag = { x: e.clientX, y: e.clientY, button: e.button, moved: false, orbit: { ...this.orbit }, target: this.target.clone() };
      el.setPointerCapture(e.pointerId);
      if (e.button === 1) e.preventDefault();
    });
    el.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
      if (!drag.moved) return;
      if (drag.button === 0) {
        this.orbit.theta = drag.orbit.theta - dx * 0.008;
        this.orbit.phi = Math.min(Math.PI - 0.05, Math.max(0.05, drag.orbit.phi - dy * 0.008));
      } else if (drag.button === 1 || drag.button === 2) {
        const THREE = this.THREE;
        const h = this.container.clientHeight || 1;
        const perPixel = (2 * this.orbit.radius * Math.tan((this.camera.fov * Math.PI) / 360)) / h;
        const right = new THREE.Vector3().setFromMatrixColumn(this.camera.matrix, 0);
        const up = new THREE.Vector3().setFromMatrixColumn(this.camera.matrix, 1);
        this.target.copy(drag.target).addScaledVector(right, -dx * perPixel).addScaledVector(up, dy * perPixel);
      }
      this.draw();
    });
    el.addEventListener('pointerup', (e) => {
      if (drag && !drag.moved && drag.button === 0) this.onPick?.(this._pick(e), { ctrl: e.ctrlKey || e.metaKey, shift: e.shiftKey });
      drag = null;
    });
    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.orbit.radius = Math.min(1500, Math.max(0.5, this.orbit.radius * (e.deltaY < 0 ? 1 / 1.15 : 1.15)));
      this.draw();
    }, { passive: false });
  }
}
