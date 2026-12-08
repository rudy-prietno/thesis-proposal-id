// Thin wrapper around three.js for container/box scenes.
// Thesis coordinates (mm): x = length, y = width, z = height (up).
// Scene coordinates (m):   X = x, Y = z, Z = −y  (a proper rotation, not a mirror).

import * as THREE from 'three';
import { OrbitControls } from 'three/orbit';

const MM = 0.001;
const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
const UNIT_EDGES = new THREE.EdgesGeometry(UNIT_BOX);
const SPHERE = new THREE.SphereGeometry(1, 16, 12);

export const toScene = ([x, y, z]) => new THREE.Vector3(x * MM, z * MM, -y * MM);
const add3 = (a, b = [0, 0, 0]) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

export class Viewer3D {
  /**
   * @param {HTMLElement} host   Element that receives the canvas (position: relative).
   * @param {object} [o]
   * @param {() => number} [o.scale]  Current deck scale, for a sharp canvas.
   */
  constructor(host, { scale = () => 1, background = 0xebe8e0 } = {}) {
    this.host = host;
    this.scale = scale;
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setClearColor(background);
    host.prepend(this.renderer.domElement);

    this.labelsEl = document.createElement('div');
    this.labelsEl.className = 'v3d-labels';
    host.append(this.labelsEl);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.005, 200);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.addEventListener('change', () => this.requestRender());

    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xcfc8b8, 2.4));
    const sun = new THREE.DirectionalLight(0xffffff, 1.6);
    sun.position.set(2, 5, 4);
    this.scene.add(sun);

    this.layers = new Map();
    this.labels = [];
    this.tweens = [];
    this.frameRequested = false;

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(host);
    this.onScale = () => this.resize();
    window.addEventListener('deck:scale', this.onScale);
    this.resize();
  }

  // ------------------------------------------------------------ lifecycle

  resize() {
    const w = this.host.clientWidth;
    const h = this.host.clientHeight;
    if (!w || !h) return;
    this.renderer.setPixelRatio(Math.min(3, window.devicePixelRatio * this.scale()));
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.requestRender();
  }

  requestRender() {
    if (this.frameRequested || this.disposed) return;
    this.frameRequested = true;
    requestAnimationFrame((now) => {
      this.frameRequested = false;
      this.stepTweens(now);
      this.renderer.render(this.scene, this.camera);
      this.placeLabels();
      if (this.tweens.length) this.requestRender();
    });
  }

  dispose() {
    this.disposed = true;
    window.removeEventListener('deck:scale', this.onScale);
    this.resizeObserver.disconnect();
    this.controls.dispose();
    for (const name of [...this.layers.keys()]) this.clear(name);
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
    this.labelsEl.remove();
  }

  // --------------------------------------------------------------- layers

  layer(name) {
    if (!this.layers.has(name)) {
      const group = new THREE.Group();
      this.scene.add(group);
      this.layers.set(name, group);
    }
    return this.layers.get(name);
  }

  clear(name) {
    const group = this.layers.get(name);
    if (group) {
      group.traverse((o) => {
        if (o.material) o.material.dispose();
        if (o.geometry && ![UNIT_BOX, UNIT_EDGES, SPHERE].includes(o.geometry)) o.geometry.dispose();
      });
      group.clear();
    }
    this.labels = this.labels.filter((l) => {
      if (l.layer !== name) return true;
      l.el.remove();
      return false;
    });
    this.tweens = this.tweens.filter((t) => t.layer !== name);
    this.requestRender();
  }

  // ------------------------------------------------------------- drawing

  /** Container outline with floor tint; door marks the +X face. */
  container(layerName, size, { offset, door = false, color = 0x17191e, label, dashed = false } = {}) {
    const group = this.layer(layerName);
    const center = toScene(add3(size.map((v) => v / 2), offset));
    const dims = new THREE.Vector3(size[0] * MM, size[2] * MM, size[1] * MM);
    const material = dashed
      ? new THREE.LineDashedMaterial({ color, dashSize: 0.012, gapSize: 0.008 })
      : new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.85 });
    const edges = new THREE.LineSegments(UNIT_EDGES, material);
    edges.scale.copy(dims);
    edges.position.copy(center);
    if (dashed) edges.computeLineDistances();
    group.add(edges);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(dims.x, dims.z),
      new THREE.MeshBasicMaterial({ color: 0xdcd7cb, transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(center.x, center.y - dims.y / 2 + 0.0005, center.z);
    group.add(floor);

    if (door) {
      const doorFrame = new THREE.LineSegments(UNIT_EDGES, new THREE.LineBasicMaterial({ color: 0xb8461b }));
      doorFrame.scale.set(0.0001, dims.y, dims.z);
      doorFrame.position.set(center.x + dims.x / 2, center.y, center.z);
      group.add(doorFrame);
      this.label(layerName, add3([size[0] + 30, size[1] / 2, size[2] + 40], offset), 'pintu +X', 'door');
    }
    if (label) this.label(layerName, add3([0, 0, size[2] + 25], offset), label, 'tag');
    return group;
  }

  /** Axis arrows along the container edges from its origin, extending past it, labelled x, y, z. */
  axes(layerName, size, offset) {
    const group = this.layer(layerName);
    const origin = add3([0, 0, 0], offset);
    const head = Math.min(...size) * 0.08;
    [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach((d, i) => {
      const length = size[i] + head * 2.5;
      const from = toScene(origin);
      const to = toScene(add3(d.map((v) => v * length), origin));
      group.add(new THREE.ArrowHelper(to.clone().sub(from).normalize(), from, from.distanceTo(to),
        0x17191e, head * MM, head * 0.55 * MM));
      this.label(layerName, add3(d.map((v) => v * (length + head * 1.2)), origin), 'xyz'[i], 'axis');
    });
  }

  /** Solid box with crisp edges. Returns the mesh group. */
  box(layerName, point, size, { offset, color = '#9aa', opacity = 1, edge = 0x17191e, edgeOpacity = 0.55,
    animate = false } = {}) {
    const group = new THREE.Group();
    const center = toScene(add3(point.map((v, d) => v + size[d] / 2), offset));
    const dims = new THREE.Vector3(size[0] * MM, size[2] * MM, size[1] * MM);
    const mesh = new THREE.Mesh(UNIT_BOX, new THREE.MeshLambertMaterial({
      color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1,
    }));
    mesh.scale.copy(dims);
    const lines = new THREE.LineSegments(UNIT_EDGES, new THREE.LineBasicMaterial({
      color: edge, transparent: true, opacity: edgeOpacity,
    }));
    lines.scale.copy(dims).multiplyScalar(1.001);
    group.add(mesh, lines);
    group.position.copy(center);
    this.layer(layerName).add(group);
    if (animate) this.tween(layerName, group, 'drop', dims.y * 1.2);
    return group;
  }

  point(layerName, p, { offset, color = 0x17191e, radius = 6 } = {}) {
    const mesh = new THREE.Mesh(SPHERE, new THREE.MeshBasicMaterial({ color }));
    mesh.scale.setScalar(radius * MM);
    mesh.position.copy(toScene(add3(p, offset)));
    this.layer(layerName).add(mesh);
    return mesh;
  }

  line(layerName, from, to, { offset, color = 0x17191e, dashed = false, opacity = 1 } = {}) {
    const geometry = new THREE.BufferGeometry().setFromPoints([toScene(add3(from, offset)), toScene(add3(to, offset))]);
    const material = dashed
      ? new THREE.LineDashedMaterial({ color, dashSize: 0.01, gapSize: 0.006, transparent: true, opacity })
      : new THREE.LineBasicMaterial({ color, transparent: true, opacity });
    const line = new THREE.Line(geometry, material);
    if (dashed) line.computeLineDistances();
    this.layer(layerName).add(line);
    return line;
  }

  /** A visible thick segment (WebGL lines are always 1 px wide). */
  segment(layerName, from, to, { offset, color = 0x2b5d7c, radius = 2.5 } = {}) {
    const a = toScene(add3(from, offset));
    const b = toScene(add3(to, offset));
    const length = a.distanceTo(b);
    if (length < 1e-6) return null;
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius * MM, radius * MM, length, 8),
      new THREE.MeshBasicMaterial({ color }));
    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    this.layer(layerName).add(mesh);
    return mesh;
  }

  label(layerName, p, text, kind = '', { offset, className = '' } = {}) {
    const el = document.createElement('div');
    el.className = `v3d-label${kind ? ` v3d-label--${kind}` : ''} ${className}`;
    el.textContent = text;
    this.labelsEl.append(el);
    this.labels.push({ layer: layerName, position: toScene(add3(p, offset)), el });
    this.requestRender();
    return el;
  }

  placeLabels() {
    const w = this.host.clientWidth;
    const h = this.host.clientHeight;
    const v = new THREE.Vector3();
    for (const l of this.labels) {
      v.copy(l.position).project(this.camera);
      const visible = v.z < 1;
      l.el.style.display = visible ? '' : 'none';
      if (visible) {
        l.el.style.left = `${((v.x + 1) / 2) * w}px`;
        l.el.style.top = `${((1 - v.y) / 2) * h}px`;
      }
    }
  }

  // ------------------------------------------------------------- tweening

  /** 'drop' lowers an object onto its place; 'slide' moves it out along +X and fades it. */
  tween(layerName, object, kind, distance, duration = 320) {
    const target = object.position.clone();
    this.tweens.push({ layer: layerName, object, kind, distance, duration, target, start: null });
    this.requestRender();
  }

  stepTweens(now) {
    this.tweens = this.tweens.filter((t) => {
      t.start ??= now;
      const k = Math.min(1, (now - t.start) / t.duration);
      const ease = 1 - (1 - k) ** 3;
      if (t.kind === 'drop') {
        t.object.position.y = t.target.y + t.distance * (1 - ease);
      } else if (t.kind === 'slide') {
        t.object.position.x = t.target.x + t.distance * ease;
        t.object.traverse((o) => { if (o.material) { o.material.transparent = true; o.material.opacity = 1 - ease; } });
      }
      return k < 1;
    });
  }

  // --------------------------------------------------------------- camera

  /**
   * Fit the camera to a thesis-coordinate bounding box, viewed from front-right-above.
   * The distance is the smallest one at which all eight corners project inside the
   * view (with a margin), for both the vertical and the horizontal field of view.
   */
  frame(min, max, { direction = [0.62, 0.72, 1], margin = 1.12 } = {}) {
    const a = toScene(min);
    const b = toScene(max);
    const center = a.clone().add(b).multiplyScalar(0.5);
    const dir = new THREE.Vector3(...direction).normalize();
    const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), dir).normalize();
    const up = new THREE.Vector3().crossVectors(dir, right).normalize();
    const tanV = Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2) / margin;
    const tanH = tanV * this.camera.aspect;
    let fit = 0;
    for (const x of [a.x, b.x]) for (const y of [a.y, b.y]) for (const z of [a.z, b.z]) {
      const v = new THREE.Vector3(x, y, z).sub(center);
      const depth = v.dot(dir);
      fit = Math.max(fit, depth + Math.abs(v.dot(right)) / tanH, depth + Math.abs(v.dot(up)) / tanV);
    }
    this.camera.position.copy(center).addScaledVector(dir, fit);
    this.camera.near = fit / 100;
    this.camera.far = fit * 10;
    this.camera.updateProjectionMatrix();
    this.controls.target.copy(center);
    this.controls.update();
    this.requestRender();
  }
}
